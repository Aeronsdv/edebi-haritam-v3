import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { WebSearchService } from '@/lib/web-search';
import { OpenRouter } from '@openrouter/sdk';

const openRouter = new OpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
  httpReferer: 'https://edebiharitam.com.tr',
  xTitle: 'Edebi Haritam',
});

import { AI_MODELS } from '@/lib/ai-config';
import { requireBrowserSession } from "@/lib/api-gateway/session";

interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

async function fetchEntityData(entityId: string) {
  // Try artist first
  const artist = await prisma.artist.findUnique({
    where: { id: entityId },
    include: { books: true, markers: true },
  });
  if (artist) return { type: 'artist' as const, data: artist };

  // Then try book
  const book = await prisma.book.findUnique({
    where: { id: entityId },
    include: { artist: true },
  });
  if (book) return { type: 'book' as const, data: book };

  return null;
}

function buildEntityContext(entity: { type: 'artist' | 'book'; data: any }) {
  if (entity.type === 'artist') {
    const a = entity.data;
    const bookList = a.books?.map((b: any) => `- ${b.name} (${b.book_type || 'Belirsiz'})`).join('\n') || 'Bilgi yok';
    const markerList = a.markers?.map((m: any) => `- ${m.name} (${m.category}, ${m.city || ''})`).join('\n') || 'Bilgi yok';

    return `## Sanatçı: ${a.name}

### Hakkında (Türkçe)
${a.content_tr?.substring(0, 3000) || 'Bilgi yok'}

### Edebi Kişiliği
${a.content_edb?.substring(0, 3000) || 'Bilgi yok'}

### Eserleri
${bookList}

### Harita Noktaları
${markerList}

Görüntülenme: ${a.views || 0}
Sanatçı ID: ${a.id}
Sanatçı Sayfası: https://www.edebiharitam.com.tr/sanatci/${a.id}`;
  }

  const b = entity.data;
  return `## Eser: ${b.name}

### Yazar: ${b.artist?.name || 'Bilinmiyor'}
Yazar Sayfası: https://www.edebiharitam.com.tr/sanatci/${b.artistId}

### Eser Hakkında
${b.content?.substring(0, 2000) || 'Bilgi yok'}

### Eser Bilgisi
${b.content_info?.substring(0, 1500) || 'Bilgi yok'}

### Özet
${b.content_summary?.substring(0, 1500) || 'Bilgi yok'}

### Edebi İnceleme
${b.content_edb?.substring(0, 1500) || 'Bilgi yok'}

### Eleştiri
${b.content_critism?.substring(0, 1000) || 'Bilgi yok'}

Tür: ${b.book_type || 'Belirsiz'}
Tarih: ${b.book_date || 'Belirsiz'}
Görüntülenme: ${b.views || 0}
Eser ID: ${b.id}
Eser Sayfası: https://www.edebiharitam.com.tr/eser/${b.id}`;
}

export async function POST(request: NextRequest) {
  const authCheck = await requireBrowserSession();
  if (authCheck.error) return authCheck.error;

  try {
    const { message, conversationHistory, entityId } = await request.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Mesaj gereklidir' }, { status: 400 });
    }

    if (!entityId || typeof entityId !== 'string') {
      return NextResponse.json({ error: 'Entity ID gereklidir' }, { status: 400 });
    }

    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json({ error: 'AI servisi yapılandırılmamış' }, { status: 500 });
    }

    // Fetch entity from database
    const entity = await fetchEntityData(entityId);
    if (!entity) {
      return NextResponse.json({ error: 'İçerik bulunamadı' }, { status: 404 });
    }

    const entityContext = buildEntityContext(entity);
    const entityName = entity.type === 'artist' ? entity.data.name : entity.data.name;
    const entityTypeTr = entity.type === 'artist' ? 'sanatçı' : 'eser';

    // Decide if web search is needed
    let webResults: string = '';
    const lowerMsg = message.toLowerCase();
    const needsWebSearch = lowerMsg.includes('araştır') || lowerMsg.includes('web') || 
      lowerMsg.includes('internet') || lowerMsg.includes('güncel') ||
      lowerMsg.includes('haber') || lowerMsg.includes('detay');

    if (needsWebSearch) {
      try {
        const searchQuery = entity.type === 'artist' 
          ? `${entityName} türk edebiyat ${message}`
          : `${entityName} ${entity.data.artist?.name || ''} kitap ${message}`;
        const results = await WebSearchService.searchWeb(searchQuery, 3);
        if (results.length > 0) {
          webResults = '\n\nWeb Arama Sonuçları:\n' + results.map(
            (r: any) => `- ${r.title}: ${r.snippet} (${r.url})`
          ).join('\n');
        }
      } catch {
        // Web search failed, continue without it
      }
    }

    // Look up related entity data if asked about books (for artist) or artist (for book)
    let relatedContext = '';
    if (entity.type === 'artist' && (lowerMsg.includes('eser') || lowerMsg.includes('kitap') || lowerMsg.includes('roman') || lowerMsg.includes('şiir'))) {
      const books = entity.data.books || [];
      if (books.length > 0) {
        relatedContext = '\n\nDetaylı Eser Bilgileri:\n' + books.map((b: any) => 
          `**${b.name}** (${b.book_type || 'Tür belirsiz'}, ${b.book_date || ''}): ${(b.content_summary || b.content || '').substring(0, 500)}`
        ).join('\n\n');
      }
    }

    const systemPrompt = `Sen "${entityName}" adlı ${entityTypeTr} hakkında uzmanlaşmış bir Türk edebiyatı AI asistanısın. Edebi Haritam sitesinin yapay zeka aracısın.

Görevin: Kullanıcının bu ${entityTypeTr} hakkındaki sorularını, sana verilen veritabanı bilgilerini, edebi bilgini ve web arama sonuçlarını kullanarak yanıtlamak.

${entityContext}
${relatedContext}
${webResults}

KURALLAR:
1. Her zaman Türkçe yanıtla
2. Markdown formatı kullan (başlıklar, listeler, kalın metin vb.)
3. Veritabanındaki bilgileri temel al, kendi bilginle zenginleştir
4. Bilmediğin şeyleri uydurmak yerine bildiklerini yaz
5. Dostça, yardımsever ve bilgili ol
6. Kısa, net ve faydalı yanıtlar ver
7. URL'leri verirken markdown link formatı kullan
8. Seni geliştiren Aent Studio
9. Kullanıcı ${entityTypeTr} dışında konular sorarsa, kibarca asıl konuya yönlendir
10. Eğer kullanıcı web araması isterse, web sonuçlarını yanıtına dahil et`;

    const messages: ConversationMessage[] = [
      ...(conversationHistory || []).slice(-8),
      { role: 'user' as const, content: message + webResults }
    ];

    // Call AI with model fallback
    let lastError: Error | null = null;
    for (const model of AI_MODELS) {
      try {
        const completion = await openRouter.chat.send({
          chatGenerationParams: {
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              ...messages,
            ],
            stream: false,
          },
        });

        const content = (completion as any).choices?.[0]?.message?.content;
        if (content) {
          return NextResponse.json({
            success: true,
            message: content,
            entityType: entity.type,
            entityName,
          });
        }
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        continue;
      }
    }

    console.error('All models failed:', lastError);
    return NextResponse.json(
      { error: 'AI servisi şu anda yanıt veremiyor. Lütfen daha sonra tekrar deneyin.' },
      { status: 503 }
    );
  } catch (error) {
    console.error('Agent API error:', error);
    return NextResponse.json({ error: 'Bir hata oluştu' }, { status: 500 });
  }
}
