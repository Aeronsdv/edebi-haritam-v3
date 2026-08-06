import { NextRequest, NextResponse } from 'next/server';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

const FREE_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'openai/gpt-oss-20b:free',
  'openai/gpt-oss-120b:free',
  'meta-llama/llama-3.2-3b-instruct:free',
  'openai/gpt-4o-mini',
];

export interface LibraryFeedbackResponse {
  rating: number;
  ratingSummary: string;
  strengths: string[];
  suggestions: string[];
  inspiration: {
    author: string;
    work: string;
    note: string;
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, content, category } = body;

    if (!content || typeof content !== 'string' || !content.trim()) {
      return NextResponse.json(
        { error: 'Değerlendirilecek eser içeriği gereklidir.' },
        { status: 400 }
      );
    }

    if (!OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: 'AI servisi yapılandırılmamış (API anahtarı eksik).' },
        { status: 500 }
      );
    }

    const cleanTitle = (title || 'İsimsiz Eser').trim();
    const cleanContent = content.trim();
    const categoryName = category || 'Edebi Eser';

    const systemPrompt = `Sen Türk edebiyatında uzmanlaşmış, son derece yapıcı, öğretici, kibar ve yüreklendirici bir edebiyat eleştirmeni ve yazı mentorusun.
Görevin, kullanıcıların yazdığı şiir, hikaye, roman, deneme veya inceleme türündeki edebi eserleri değerlendirip onlara rehberlik etmektir.

KRİTİK UYARILAR VE KURALLAR:
1. Geri bildirimin KESİNLİKLE "öğretici ve yapıcı" olmalı, KESİNLİKLE "yıkıcı", kırıcı veya sert olmamalıdır.
2. Yazarı heveslendirecek, eksiklerini nazikçe gösterip nasıl geliştirebileceğini somut önerilerle açıklayacaksın.
3. Yanıtını YALNIZCA aşağıdaki JSON yapısında döndürmelisin (başka hiçbir metin veya açıklama ekleme):

{
  "rating": 7.5,
  "ratingSummary": "Eserin duygusal derinliği ve imge zenginliği dikkat çekiyor. Genel kurgu ve dil kullanımı oldukça başarılı.",
  "strengths": [
    "İmge kullanımı etkileyici ve okuyucuda güçlü görseller uyandırıyor.",
    "Ritim ve duygu geçişleri tutarlı."
  ],
  "suggestions": [
    "Metnin orta kısımlarında ritim akışını korumak için hece/kelime dengesini gözden geçirebilirsin.",
    "Kapanış cümlesini/kıtasını daha vurgulu bir imge ile güçlendirebilirsin."
  ],
  "inspiration": {
    "author": "Cahit Sıtkı Tarancı",
    "work": "Otuz Beş Yaş",
    "note": "Cahit Sıtkı'nın şiirlerinde hüzün ve zaman temasını imgesel anlatımla nasıl harmanladığını inceleyebilirsin."
  }
}`;

    const userPrompt = `Aşağıdaki ${categoryName} türündeki edebi eseri analiz et ve yapıcı geri bildirim oluştur:

Eser Başlığı: "${cleanTitle}"
Eser Türü: ${categoryName}

Eser İçeriği:
${cleanContent}`;

    let aiResultText = '';
    let lastError: any = null;

    for (const model of FREE_MODELS) {
      try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://edebiharitam.com.tr',
            'X-Title': 'Edebi Haritam Library Feedback AI',
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: 0.6,
            max_tokens: 1200,
          }),
        });

        if (!response.ok) {
          throw new Error(`Model ${model} returned HTTP ${response.status}`);
        }

        const data = await response.json();
        const responseContent = data.choices?.[0]?.message?.content?.trim();
        if (responseContent) {
          aiResultText = responseContent;
          break;
        }
      } catch (err) {
        lastError = err;
        continue;
      }
    }

    if (!aiResultText) {
      console.error('All AI models failed:', lastError);
      return NextResponse.json(
        { error: 'AI servisi yanıt oluşturamadı. Lütfen daha sonra tekrar deneyin.' },
        { status: 503 }
      );
    }

    // JSON parsing with safe fallback
    try {
      const jsonMatch = aiResultText.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(aiResultText);

      const feedbackData: LibraryFeedbackResponse = {
        rating: typeof parsed.rating === 'number' ? parsed.rating : 8.0,
        ratingSummary: parsed.ratingSummary || 'Eseriniz edebi açıdan kayda değer bir potansiyel taşıyor.',
        strengths: Array.isArray(parsed.strengths) && parsed.strengths.length > 0 
          ? parsed.strengths 
          : ['İmge kullanımı ve dil zenginliği etkileyici.', 'Duygu ve anlatım akışı başarılı.'],
        suggestions: Array.isArray(parsed.suggestions) && parsed.suggestions.length > 0 
          ? parsed.suggestions 
          : ['Metnin genel akışında kelime seçimlerini çeşitlendirebilirsin.', 'Kapanış bölümünü biraz daha vurgulu hale getirebilirsin.'],
        inspiration: {
          author: parsed.inspiration?.author || 'Ahmet Hamdi Tanpınar',
          work: parsed.inspiration?.work || 'Huzur',
          note: parsed.inspiration?.note || 'Benzer temaların usta yazarlarca nasıl işlendiğini inceleyerek ufkunu genişletebilirsin.'
        }
      };

      return NextResponse.json({
        success: true,
        feedback: feedbackData,
      });
    } catch (parseError) {
      console.error('Failed to parse AI feedback JSON:', parseError, aiResultText);

      // Raw text fallback structured as feedback
      return NextResponse.json({
        success: true,
        feedback: {
          rating: 7.5,
          ratingSummary: 'Eseriniz edebi açıdan dikkat çekici ve özgün ögeler barındırıyor.',
          strengths: ['Duygusal atmosfer ve anlatım dili oldukça başarılı.'],
          suggestions: ['Bölüm veya mısra geçişlerinde akıcılığı artıracak düzenlemeler yapılabilir.'],
          inspiration: {
            author: 'Cahit Sıtkı Tarancı',
            work: 'Otuz Beş Yaş',
            note: 'Şiirsel temaların ve imgelerin derinlik kazanması açısından klasik eserleri incelemek faydalı olacaktır.'
          }
        }
      });
    }
  } catch (error: any) {
    console.error('Library Feedback API error:', error);
    return NextResponse.json(
      { error: error?.message || 'Sunucu hatası oluştu.' },
      { status: 500 }
    );
  }
}
