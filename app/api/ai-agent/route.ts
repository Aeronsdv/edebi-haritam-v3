import { NextRequest, NextResponse } from 'next/server';
import { SiteDataService } from '@/lib/site-data';
import { WebSearchService } from '@/lib/web-search';

// OpenRouter API configuration
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

// Site map ve özellikler
const SITE_CONTEXT = `
Edebi Haritam - Türk Edebiyatı Haritası ([Ana Sayfa](https://www.edebiharitam.com.tr))

SITE ÖZELLİKLERİ:
1. İnteraktif Harita: Türk edebiyatçılarının doğum/ölüm yerlerini, eserlerinin geçtiği yerleri haritada gösterir
2. Sanatçı Profilleri: Yazarlar, şairler ve edebiyatçıların detaylı bilgileri
3. Eser Arşivi: Kitaplar, şiirler ve diğer edebi eserlerin kataloğu
4. Koleksiyonlar: Kullanıcıların kendi edebi koleksiyonlarını oluşturması
5. Rotalar: Edebi gezilere çıkmak isteyenler için özel rotalar
6. Admin Panel: İçerik yönetimi için

SAYFALAR:
- Ana Sayfa: [Ana Sayfa](https://www.edebiharitam.com.tr/)
- Harita: [İnteraktif Harita](https://www.edebiharitam.com.tr/harita)
- Sanatçılar: [Sanatçı Profilleri](https://www.edebiharitam.com.tr/sanatcilar)
- Eserler: [Eser Arşivi](https://www.edebiharitam.com.tr/eserler)
- Koleksiyonlar: [Koleksiyonlar](https://www.edebiharitam.com.tr/koleksiyonlar)
- Hakkımızda: [Hakkımızda](https://www.edebiharitam.com.tr/hakkimizda)
- Misyon: [Misyonumuz](https://www.edebiharitam.com.tr/misyonumuz)
- Vizyon: [Vizyonumuz](https://www.edebiharitam.com.tr/vizyonumuz)
- Gizlilik Politikası: [Gizlilik Politikası](https://www.edebiharitam.com.tr/gizlilik-politikasi)
- Haberler: [Haberler](https://www.edebiharitam.com.tr/haberler)
- Admin Panel: [Admin Panel](https://www.edebiharitam.com.tr/admin)

KULLANIM:
- Haritada işaretçilere tıklayarak detayları görebilirsiniz
- Arama çubuğundan sanatçı/eser arayabilirsiniz
- Koleksiyonlar oluşturup paylaşabilirsiniz
- Rotalar takip ederek edebi geziler yapabilirsiniz

ÖNEMLİ: 
- Tüm URL'ler https://www.edebiharitam.com.tr/ ile başlar!
- Linkleri her zaman markdown formatında ver: [link metni](URL)
`;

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

async function callOpenRouter(messages: Message[], siteData: any) {
  const systemMessage = `
Sen Edebi Haritam sitesinin AI asistanısın. Görevin kullanıcılara site hakkında bilgi vermek ve onlara yardım etmek.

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

Site Özellikleri ve Kullanım:
1. İnteraktif Harita: [Harita sayfasına git](https://www.edebiharitam.com.tr/harita) - Sanatçıların yaşadığı yerleri ve eserlerinin geçtiği lokasyonları haritada gösterir
2. Sanatçılar: [Sanatçılar sayfasına git](https://www.edebiharitam.com.tr/sanatcilar) - Türk edebiyatçılarının detaylı biyografileri
3. Eserler: [Eserler sayfasına git](https://www.edebiharitam.com.tr/eserler) - Kitap, şiir ve diğer edebi eserlerin kapsamlı kataloğu
4. Koleksiyonlar: [Koleksiyonlar sayfasına git](https://www.edebiharitam.com.tr/koleksiyonlar) - Kullanıcıların oluşturduğu özel listeler
5. Rotalar: [Rotalar sayfasına git](https://www.edebiharitam.com.tr/harita/rotalar) - Edebi geziler için planlı güzergahlar
6. Topluluk: [Topluluk sayfasına git](https://www.edebiharitam.com.tr/topluluk) - Kullanıcıların etkileşimde bulunduğu alan

KULLANIM REHBERİ:
- Harita kullanımı: İşaretçilere tıklayarak detayları görüntüleyebilir
- Arama: Üst menüden sanatçı/eser arayabilir
- Koleksiyon oluşturma: Kayıtlı kullanıcılar kendi listelerini oluşturabilir
- Rota takibi: Önceden planlanmış edebi gezileri takip edebilir
- İçerik ekleme: Topluluk sayfasından yeni sanatçı, eser ve haber ekleyebilir
- İçerik düzenleme: Sanatçı veya eser sayfasından içerik düzenleyebilir

KURALLAR:
1. Her zaman Türkçe yanıtla
2. Dostça, yardımsever ve bilgili ol
3. Site özelliklerini net açıkla
4. Sayfa yönlendirmelerinde **markdown link formatı** kullan: [link metni](https://www.edebiharitam.com.tr/...)
5. Bilinmeyen konularda araştırma yapacağını belirt
6. Teknik sorunlar için admin ile iletişimi öner
7. Kullanıcı deneyimini iyileştirmek için öneriler sun
8. URL'leri verirken mutlaka https://www.edebiharitam.com.tr/ ile başla
9. **Linkleri her zaman markdown formatında yaz**: [açıklayıcı metin](https://www.edebiharitam.com.tr/sayfa)
10. Örnek: "Harita kullanımı için [harita sayfasına](https://www.edebiharitam.com.tr/harita) gidin"

Yanıtlarını kısa, net ve faydalı tut. Emojiler kullanarak yanıtlarını daha etkileşimli hale getir.
`;

  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://edebiharitam.com.tr',
      'X-Title': 'Edebi Haritam AI Assistant'
    },
    body: JSON.stringify({
      model: 'meta-llama/llama-3.3-70b-instruct:free',
      messages: [
        { role: 'system', content: systemMessage },
        ...messages
      ],
      max_tokens: 1000,
      temperature: 0.7,
      top_p: 0.9
    })
  });

  if (!response.ok) {
    throw new Error(`OpenRouter API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || 'Üzgünüm, şu anda yanıt veremiyorum.';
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

    if (!OPENROUTER_API_KEY) {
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

    // OpenRouter API'yi çağır
    const aiResponse = await callOpenRouter(messages, siteData);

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
