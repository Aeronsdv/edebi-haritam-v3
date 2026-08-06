import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

const FREE_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'openai/gpt-oss-20b:free',
  'openai/gpt-oss-120b:free',
  'meta-llama/llama-3.2-3b-instruct:free',
  'openai/gpt-4o-mini',
];

export interface SmartRouteItineraryItem {
  markerId: string;
  title: string;
  timeSlot: string;
  note: string;
  category: string;
  icon?: string;
}

export interface SmartRouteResponse {
  title: string;
  description: string;
  itinerary: SmartRouteItineraryItem[];
  selectedMarkerIds: string[];
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, city, theme } = body;

    const userPromptText = (prompt || city || theme || "İstanbul'da bir günlük edebi gezi planla").trim();

    // 1. Veritabanındaki tüm aktif harita işaretçilerini çek
    const markers = await prisma.marker.findMany({
      include: {
        artist: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!markers || markers.length === 0) {
      return NextResponse.json(
        { error: 'Haritada henüz kaydedilmiş edebi nokta bulunmuyor.' },
        { status: 404 }
      );
    }

    if (!OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: 'AI servisi yapılandırılmamış (API anahtarı eksik).' },
        { status: 500 }
      );
    }

    // AI için kompakt marker listesi hazırlama
    const simplifiedMarkers = markers.map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      lat: m.lat,
      lng: m.lng,
      category: m.category,
      artist: m.artist?.name || null,
    }));

    const systemPrompt = `Sen Türkiye edebiyatı, yazarları ve edebi mekânları konusunda uzmanlaşmış akıllı bir edebi gezi rehberisin.
Sana sistemdeki edebi harita noktalarının (Marker) bir listesi verilecek.
Görevin, kullanıcının isteğine (şehir, semt, konu veya edebi tema) göre bu noktalar arasından en uygun 3-6 adedini seçip, mantıklı ve harita üzerinde coğrafi açıdan birbirine yakın, gezilebilir, saatlik bir edebi gezi rotası oluşturmaktır.

Aşağıdaki kurallara KESİNLİKLE uy:
1. SADECE sana verilen mevcud "id" değerlerine sahip marker'ları seç. Var olmayan bir id uydurma.
2. Seçilen noktaları günün saatlerine göre mantıklı sırala (Örn: "Sabah 10:00", "11:30", "Öğle 13:30", "15:30", "Akşamüstü 17:00").
3. Rotaya ilgi çekici, edebi ve vurucu bir başlık ve 1-2 cümlelik ilham verici bir açıklama yaz.
4. Her nokta için kategorisine uygun bir simge/emoji koy (Yaşadığı Yer -> 🏠, Defnedildiği Yer -> 🪦, Çalıştığı Yer / Müze / Kütüphane -> 📚 veya 🏛️, Eğitim -> 🎓).
5. Yanıtını YALNIZCA geçerli bir JSON yapısı olarak döndür (ekstra markdown açıklaması ekleme):

{
  "title": "İstanbul Beyoğlu Edebi Miras Rotası",
  "description": "Orhan Kemal'in romanlarındaki Beyoğlu sokaklarından Tanpınar'ın kütüphanesine uzanan ilham dolu bir edebi yolculuk.",
  "itinerary": [
    {
      "markerId": "marker-id-1",
      "title": "Orhan Kemal Müzesi",
      "timeSlot": "Sabah 10:00",
      "note": "Sabah kahvesinin ardından Orhan Kemal'in kişisel eşyalarını ve daktilosunu görün.",
      "category": "LIVING_PLACE",
      "icon": "🏠"
    },
    {
      "markerId": "marker-id-2",
      "title": "Yapı Kredi Kültür Sanat",
      "timeSlot": "11:30",
      "note": "İstiklal Caddesi üzerindeki edebi sergileri ve nadir eserleri ziyaret edin.",
      "category": "WORKING_PLACE",
      "icon": "📚"
    }
  ],
  "selectedMarkerIds": ["marker-id-1", "marker-id-2"]
}`;

    const userPrompt = `Kullanıcı İsteği: "${userPromptText}"

Sistemdeki Mevcut Edebi Noktalar (Marker'lar):
${JSON.stringify(simplifiedMarkers, null, 2)}`;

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
            'X-Title': 'Edebi Haritam Smart Route AI',
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: 0.5,
            max_tokens: 1500,
          }),
        });

        if (!response.ok) {
          throw new Error(`Model ${model} HTTP ${response.status} döndürdü`);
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
      console.error('All AI models failed for route generation:', lastError);
      // Heuristic fallback if AI service fails: pick top markers matching prompt city/theme or first 4
      const filtered = markers.filter(
        (m) =>
          userPromptText.toLowerCase().includes('beyoğlu')
            ? m.title.toLowerCase().includes('beyoğlu') || m.description.toLowerCase().includes('beyoğlu')
            : true
      );

      const candidateMarkers = (filtered.length >= 3 ? filtered : markers).slice(0, 4);

      const fallbackItinerary: SmartRouteItineraryItem[] = candidateMarkers.map((m, idx) => {
        const times = ['Sabah 10:00', '11:30', 'Öğle 14:00', '16:00', '17:30'];
        const icons: Record<string, string> = {
          LIVING_PLACE: '🏠',
          BURIAL_PLACE: '🪦',
          WORKING_PLACE: '📚',
          EDUCATION_RECEIVED: '🎓',
          EDUCATION_GIVEN: '🏛️',
        };
        return {
          markerId: m.id,
          title: m.title,
          timeSlot: times[idx] || `${10 + idx * 2}:00`,
          note: `${m.title} durağında edebi izleri keşfedin.`,
          category: m.category,
          icon: icons[m.category] || '📍',
        };
      });

      return NextResponse.json({
        success: true,
        route: {
          title: `${userPromptText} - Edebi Gezi Rotası`,
          description: 'AI rehberi tarafından önerilen özel edebi gezi durağı ve zaman çizelgesi.',
          itinerary: fallbackItinerary,
          selectedMarkerIds: candidateMarkers.map((m) => m.id),
        },
      });
    }

    // JSON parsing with robust extraction
    try {
      const jsonMatch = aiResultText.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(aiResultText);

      // Validate selected marker IDs exist in DB
      const validMarkerIds: string[] = (parsed.selectedMarkerIds || [])
        .filter((id: string) => markers.some((m) => m.id === id));

      const itinerary: SmartRouteItineraryItem[] = Array.isArray(parsed.itinerary)
        ? parsed.itinerary
            .filter((item: any) => markers.some((m) => m.id === item.markerId))
            .map((item: any) => ({
              markerId: item.markerId,
              title: item.title || 'Edebi Durak',
              timeSlot: item.timeSlot || '12:00',
              note: item.note || 'Edebi hatıraları ve mekan dokusunu inceleyin.',
              category: item.category || 'LIVING_PLACE',
              icon: item.icon || '📍',
            }))
        : [];

      // Ensure fallback if empty array
      const finalMarkerIds =
        validMarkerIds.length > 0 ? validMarkerIds : itinerary.map((i) => i.markerId);

      const routeResult: SmartRouteResponse = {
        title: parsed.title || `${userPromptText} - Edebi Rota`,
        description:
          parsed.description || 'AI tarafından hazırlanmış harita destekli optimal edebi gezi planı.',
        itinerary: itinerary.length > 0 ? itinerary : [],
        selectedMarkerIds: finalMarkerIds,
      };

      return NextResponse.json({
        success: true,
        route: routeResult,
      });
    } catch (parseError) {
      console.error('Failed to parse AI route response JSON:', parseError, aiResultText);

      const fallbackMarkers = markers.slice(0, 4);
      return NextResponse.json({
        success: true,
        route: {
          title: `${userPromptText} - Edebi Gezi Rotası`,
          description: 'Seçilen noktalarla hazırlanan edebi yürüyüş planı.',
          itinerary: fallbackMarkers.map((m, i) => ({
            markerId: m.id,
            title: m.title,
            timeSlot: `Saati: ${10 + i * 2}:00`,
            note: `${m.title} noktası gezisi.`,
            category: m.category,
            icon: '📍',
          })),
          selectedMarkerIds: fallbackMarkers.map((m) => m.id),
        },
      });
    }
  } catch (error: any) {
    console.error('Smart Route AI API error:', error);
    return NextResponse.json(
      { error: error?.message || 'Sunucu hatası oluştu.' },
      { status: 500 }
    );
  }
}
