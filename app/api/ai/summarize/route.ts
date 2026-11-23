import { NextRequest, NextResponse } from 'next/server';
import { AI_MODELS } from '@/lib/ai-config';
import { requireBrowserSession } from "@/lib/api-gateway/session";

// OpenRouter API configuration
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

if (!OPENROUTER_API_KEY) {
  console.error('⚠️ OPENROUTER_API_KEY environment variable is not set');
}

/**
 * Dinamik AI Özetleme Servisi
 * Herhangi bir içeriği özetlemek için kullanılabilir
 */
export async function POST(request: NextRequest) {
  const authCheck = await requireBrowserSession();
  if (authCheck.error) return authCheck.error;

  try {
    const { content, maxLength = 200, context = 'genel' } = await request.json();

    if (!content || typeof content !== 'string') {
      return NextResponse.json(
        { error: 'İçerik gerekli ve metin formatında olmalıdır' },
        { status: 400 }
      );
    }

    if (!OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: 'AI servisi yapılandırılmamış' },
        { status: 500 }
      );
    }

    // Markdown işaretçilerini temizle
    const cleanContent = content
      .replace(/#{1,6}\s/g, '') // Başlıkları temizle
      .replace(/\*\*(.+?)\*\*/g, '$1') // Bold temizle
      .replace(/\*(.+?)\*/g, '$1') // Italic temizle
      .replace(/\[(.+?)\]\(.+?\)/g, '$1') // Linkleri temizle
      .replace(/`{1,3}(.+?)`{1,3}/g, '$1') // Code temizle
      .replace(/\n{3,}/g, '\n\n') // Fazla satır atlamalarını temizle
      .trim();

    // Context'e göre farklı prompt'lar
    const contextPrompts: Record<string, string> = {
      'güncelleme': 'Bu bir site güncellemesi/changelog içeriğidir. Yapılan değişiklikleri, eklenen özellikleri ve düzeltilen hataları özetle. Kullanıcıya faydalı olacak kısımları özete koy.',
      'haber': 'Bu bir haber içeriğidir. Ana konuyu, önemli detayları ve sonucu özetle.',
      'makale': 'Bu bir makale içeriğidir. Ana tezi, önemli argümanları ve sonucu özetle.',
      'eser': 'Bu bir edebi eser açıklamasıdır. Eserin konusunu, temalarını ve önemli özelliklerini özetle.',
      'sanatçı': 'Bu bir sanatçı biyografisidir. Önemli yaşam olaylarını, eserlerini ve etkisini özetle.',
      'genel': 'Bu metni özetle. En önemli noktaları vurgula.'
    };

    const contextPrompt = contextPrompts[context] || contextPrompts['genel'];

    const prompt = `${contextPrompt}

Özetleme Kuralları:
- Maksimum ${maxLength} karakter kullan
- Türkçe dilinde özetle
- Net, anlaşılır ve özlü ol
- Önemli detayları kaçırma
- Markdown kullanma, düz metin olarak yaz
- Emoji kullanma

İçerik:
${cleanContent.substring(0, 4000)}

Özet:`;

    let summary = '';
    let lastError: any = null;

    for (const model of AI_MODELS) {
      try {
        const response = await fetch(OPENROUTER_API_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://edebiharitam.com.tr',
            'X-Title': 'Edebi Haritam AI Summarizer'
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'user', content: prompt }
            ],
            max_tokens: Math.max(100, Math.floor(maxLength / 2)),
            temperature: 0.3,
          })
        });

        if (!response.ok) continue;

        const data = await response.json();
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) {
          summary = text;
          break;
        }
      } catch (err) {
        lastError = err;
      }
    }

    if (!summary) {
      throw new Error(lastError?.message || 'Özet oluşturulamadı.');
    }

    // Özet çok uzunsa kısalt
    const trimmedSummary = summary.length > maxLength 
      ? summary.substring(0, maxLength - 3) + '...'
      : summary;

    return NextResponse.json({
      success: true,
      summary: trimmedSummary,
      originalLength: content.length,
      summaryLength: trimmedSummary.length,
      compressionRatio: ((1 - (trimmedSummary.length / content.length)) * 100).toFixed(1) + '%'
    });

  } catch (error) {
    console.error('AI Summarize error:', error);
    
    return NextResponse.json(
      { 
        error: 'Özetleme işlemi başarısız oldu',
        message: error instanceof Error ? error.message : 'Bilinmeyen bir hata oluştu'
      },
      { status: 500 }
    );
  }
}
