export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

export class WebSearchService {
  // Google Search API kullanarak web araması yap
  static async searchWeb(query: string, maxResults: number = 5): Promise<WebSearchResult[]> {
    try {
      // Eğer Google Search API anahtarı varsa, gerçek arama yap
      const googleApiKey = process.env.GOOGLE_SEARCH_API_KEY;
      const searchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID;

      if (googleApiKey && searchEngineId) {
        return await this.googleSearch(query, googleApiKey, searchEngineId, maxResults);
      }

      // Fallback: Önceden tanımlanmış edebiyat kaynaklarından döndür
      return this.getFallbackResults(query);
    } catch (error) {
      console.error('Web search error:', error);
      return this.getFallbackResults(query);
    }
  }

  private static async googleSearch(
    query: string, 
    apiKey: string, 
    searchEngineId: string, 
    maxResults: number
  ): Promise<WebSearchResult[]> {
    const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${searchEngineId}&q=${encodeURIComponent(query)}&num=${maxResults}`;
    
    const response = await fetch(searchUrl);
    
    if (!response.ok) {
      throw new Error(`Google Search API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    return data.items?.map((item: any) => ({
      title: item.title,
      url: item.link,
      snippet: item.snippet,
      source: new URL(item.link).hostname
    })) || [];
  }

  private static getFallbackResults(query: string): WebSearchResult[] {
    const literatureKeywords = [
      'edebiyat', 'şair', 'yazar', 'roman', 'şiir', 'hikaye', 'kitap', 
      'eser', 'sanatçı', 'nazım hikmet', 'orhan pamuk', 'sait faik'
    ];

    const isLiteratureQuery = literatureKeywords.some(keyword => 
      query.toLowerCase().includes(keyword)
    );

    if (isLiteratureQuery) {
      return [
        {
          title: "Türk Edebiyatı - Wikipedia",
          url: "https://tr.wikipedia.org/wiki/Türk_edebiyatı",
          snippet: "Türk edebiyatı, Türkçe yazılmış edebi eserlerin bütünüdür. Başlangıcından bugüne kadar uzanan zengin bir geçmişe sahiptir.",
          source: "wikipedia.org"
        },
        {
          title: "Türk Dil Kurumu",
          url: "https://www.tdk.gov.tr",
          snippet: "Türk Dil Kurumu resmi web sitesi. Türkçe sözlük, yazım kılavuzu ve dil bilgileri.",
          source: "tdk.gov.tr"
        },
        {
          title: "Kültür ve Turizm Bakanlığı - Edebiyat",
          url: "https://www.ktb.gov.tr",
          snippet: "Türk edebiyatının gelişimi ve desteklenen projeler hakkında bilgiler.",
          source: "ktb.gov.tr"
        },
        {
          title: "Edebiyat Haber",
          url: "https://edebiyathaber.net",
          snippet: "Edebiyat dünyasından son haberler, röportajlar ve kitap incelemeleri.",
          source: "edebiyathaber.net"
        },
        {
          title: "İstanbul Büyükşehir Belediyesi Kütüphaneleri",
          url: "https://kutuphane.ibb.gov.tr",
          snippet: "İstanbul'daki kütüphaneler ve edebiyat koleksiyonları hakkında bilgiler.",
          source: "kutuphane.ibb.gov.tr"
        }
      ];
    }

    // Genel sorular için genel sonuçlar
    return [
      {
        title: "Arama sonucu bulunamadı",
        url: "#",
        snippet: "Bu konuda detaylı araştırma yapmam gerekiyor. Lütfen daha spesifik sorular sormayı deneyin.",
        source: "edebiharitam.com.tr"
      }
    ];
  }

  // Belirli bir URL'den içerik çek (gelişmiş özellik)
  static async fetchPageContent(url: string): Promise<string | null> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; EdebiHaritam-Bot/1.0)'
        }
      });

      if (!response.ok) {
        return null;
      }

      const html = await response.text();
      
      // Basit HTML parse (gerçek projede cheerio kullanılabilir)
      const textContent = html
        .replace(/<script[^>]*>.*?<\/script>/gi, '')
        .replace(/<style[^>]*>.*?<\/style>/gi, '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      // İlk 500 karakter
      return textContent.substring(0, 500) + '...';
    } catch (error) {
      console.error('Error fetching page content:', error);
      return null;
    }
  }

  // Edebiyat spesifik arama
  static async searchLiterature(query: string): Promise<WebSearchResult[]> {
    const literatureQuery = `türk edebiyatı ${query}`;
    return await this.searchWeb(literatureQuery, 3);
  }

  // Sanatçı spesifik arama
  static async searchArtist(artistName: string): Promise<WebSearchResult[]> {
    const artistQuery = `${artistName} türk şair yazar edebiyat`;
    return await this.searchWeb(artistQuery, 3);
  }

  // Eser spesifik arama
  static async searchBook(bookName: string, authorName?: string): Promise<WebSearchResult[]> {
    const bookQuery = authorName 
      ? `"${bookName}" ${authorName} kitap roman`
      : `"${bookName}" türk edebiyat kitap`;
    return await this.searchWeb(bookQuery, 3);
  }
}
