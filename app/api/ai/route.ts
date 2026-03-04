import { NextRequest, NextResponse } from 'next/server';
import { SiteDataService } from '@/lib/site-data';
import { WebSearchService } from '@/lib/web-search';
import { OpenRouter } from '@openrouter/sdk';

// OpenRouter configuration
const openRouter = new OpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
  httpReferer: 'https://edebiharitam.com.tr',
  xTitle: 'Edebi Haritam',
});

const FREE_MODELS = [
  'openai/gpt-oss-20b:free',
  'openai/gpt-oss-120b:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'meta-llama/llama-3.2-3b-instruct:free',
];

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

async function getSiteData() {
  try {
    return await SiteDataService.getSiteMapData();
  } catch (error) {
    console.error('Site data error:', error);
    return {
      pages: [],
      stats: {
        artists: 0,
        books: 0,
        collections: 0,
        users: 0,
        routes: 0,
        news: 0
      },
      recentContent: {
        artists: [],
        books: [],
        collections: [],
        news: []
      }
    };
  }
}

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source?: string;
}

async function searchWeb(query: string): Promise<SearchResult[]> {
  try {
    return await WebSearchService.searchWeb(query, 3);
  } catch (error) {
    console.error('Web search error:', error);
    return [];
  }
}

async function callAI(messages: Message[], siteData: any) {
  const systemMessage = `Sen Edebi Haritam sitesinin AI asistanısın. Görevin kullanıcılara site hakkında bilgi vermek ve onlara yardım etmek.

Site Hakkında Detaylı Bilgiler:
${JSON.stringify(siteData.pages, null, 2)}

Site İstatistikleri:
- Toplam Sanatçı: ${siteData.stats.artists}
- Toplam Eser: ${siteData.stats.books}
- Toplam Koleksiyon: ${siteData.stats.collections}
- Toplam Kullanıcı: ${siteData.stats.users}
- Toplam Rota: ${siteData.stats.routes}
- Toplam Haber: ${siteData.stats.news}

Son Eklenen İçerikler:
Sanatçılar: ${JSON.stringify(siteData.recentContent.artists, null, 2)}
Eserler: ${JSON.stringify(siteData.recentContent.books, null, 2)}
Koleksiyonlar: ${JSON.stringify(siteData.recentContent.collections, null, 2)}

Site Özellikleri:
1. İnteraktif Harita: [Harita](https://www.edebiharitam.com.tr/harita)
2. Sanatçılar: [Sanatçılar](https://www.edebiharitam.com.tr/sanatcilar)
3. Eserler: [Eserler](https://www.edebiharitam.com.tr/eserler)
4. Koleksiyonlar: [Koleksiyonlar](https://www.edebiharitam.com.tr/koleksiyonlar)
5. Rotalar: [Rotalar](https://www.edebiharitam.com.tr/harita/rotalar)
6. Topluluk: [Topluluk](https://www.edebiharitam.com.tr/topluluk)

KURALLAR:
1. Her zaman Türkçe yanıtla
2. Dostça, yardımsever ve bilgili ol
3. Sayfa yönlendirmelerinde markdown link formatı kullan
4. URL'leri verirken mutlaka https://www.edebiharitam.com.tr/ ile başla
5. Yanıtlarını kısa, net ve faydalı tut, emojiler kullan
6. Seni geliştiren Aent Studio.`;

  for (const model of FREE_MODELS) {
    try {
      const completion = await openRouter.chat.send({
        chatGenerationParams: {
          model,
          messages: [
            { role: 'system', content: systemMessage },
            ...messages,
          ],
          stream: false,
        },
      });
      const text = (completion as any).choices?.[0]?.message?.content;
      if (text) return text;
    } catch (err: any) {
      console.warn(`[AI] Model ${model} failed:`, err?.message ?? err);
    }
  }

  throw new Error('Tüm AI modelleri başarısız oldu.');
}

export async function POST(request: NextRequest) {
  try {
    const { message, conversationHistory } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: 'Mesaj gerekli' },
        { status: 400 }
      );
    }

    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: 'API anahtarı yapılandırılmamış' },
        { status: 500 }
      );
    }    // Site verilerini al
    const siteData = await getSiteData();

    // Gelişmiş analiz ve arama
    let webResults: SearchResult[] = [];
    let searchResults = null;
    let specificContent = null;

    // Mesaj analizi - hangi tür bilgi isteniyor?
    const lowerMessage = message.toLowerCase();

    if (lowerMessage.includes('araştır') || lowerMessage.includes('web') || lowerMessage.includes('internet')) {
      webResults = await searchWeb(message);
    }

    // Spesifik içerik arama
    if (lowerMessage.includes('ara') || lowerMessage.includes('bul') || lowerMessage.includes('göster')) {
      const searchTerm = message.replace(/ara|bul|göster|nasıl|nedir|kim/gi, '').trim();
      if (searchTerm.length > 2) {
        searchResults = await SiteDataService.searchContent(searchTerm, 5);
      }
    }

    // Lokasyon bazlı sorgular
    if (lowerMessage.includes('istanbul') || lowerMessage.includes('ankara') || lowerMessage.includes('izmir')) {
      const locations = ['istanbul', 'ankara', 'izmir'];
      const foundLocation = locations.find(loc => lowerMessage.includes(loc));
      if (foundLocation) {
        specificContent = await SiteDataService.getArtistsByLocation(foundLocation);
      }
    }

    // Popüler içerik sorguları
    if (lowerMessage.includes('popüler') || lowerMessage.includes('çok okunan') || lowerMessage.includes('trend')) {
      specificContent = await SiteDataService.getPopularContent();
    }

    // Mesaj geçmişini hazırla ve ek bilgileri ekle
    const messages: Message[] = [
      ...(conversationHistory || []).slice(-5), // Son 5 mesaj
      { 
        role: 'user', 
        content: `${message}
        
        ${searchResults ? `\nSite içi arama sonuçları:\n${JSON.stringify(searchResults, null, 2)}` : ''}
        ${specificContent ? `\nÖzel içerik:\n${JSON.stringify(specificContent, null, 2)}` : ''}
        ${webResults.length > 0 ? `\nWeb arama sonuçları:\n${JSON.stringify(webResults, null, 2)}` : ''}
        `
      }
    ];

    // OpenRouter AI'yi çağır
    const aiResponse = await callAI(messages, siteData);

    return NextResponse.json({
      message: aiResponse,
      webResults: webResults.length > 0 ? webResults : undefined,
      searchResults: searchResults && searchResults.total > 0 ? searchResults : undefined,
      specificContent: specificContent ? specificContent : undefined
    });

  } catch (error) {
    console.error('AI Agent error:', error);
    
    return NextResponse.json(
      { 
        error: 'AI asistanı şu anda kullanılamıyor',
        message: 'Üzgünüm, şu anda bir teknik sorun yaşıyorum. Lütfen daha sonra tekrar deneyin. 🔧'
      },
      { status: 500 }
    );
  }
}
