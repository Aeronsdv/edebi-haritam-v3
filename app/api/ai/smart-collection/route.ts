import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

const FREE_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'google/gemini-2.0-flash-lite:free',
  'openai/gpt-oss-20b:free',
  'meta-llama/llama-3.2-3b-instruct:free',
];

function cleanAndParseJson(rawText: string): any {
  if (!rawText) return null;
  let text = rawText.trim();

  if (text.includes('```json')) {
    const parts = text.split('```json');
    if (parts[1]) text = parts[1].split('```')[0].trim();
  } else if (text.includes('```')) {
    const parts = text.split('```');
    if (parts[1]) text = parts[1].split('```')[0].trim();
  }

  const firstBrace = text.indexOf('{');
  if (firstBrace === -1) return null;
  text = text.substring(firstBrace);

  const lastBrace = text.lastIndexOf('}');
  if (lastBrace !== -1 && lastBrace > firstBrace) {
    text = text.substring(0, lastBrace + 1);
  }

  try {
    return JSON.parse(text);
  } catch {
    try {
      const sanitized = text.replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(sanitized);
    } catch {
      return null;
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt } = body as { prompt: string };

    if (!prompt || !prompt.trim()) {
      return NextResponse.json({ error: "Lütfen bir tema veya konu belirtin." }, { status: 400 });
    }

    // 1. Fetch available books and artists from DB
    const [allBooks, allArtists] = await Promise.all([
      prisma.book.findMany({
        take: 50,
        select: {
          id: true,
          name: true,
          book_type: true,
          book_date: true,
          image: true,
          content_summary: true,
          content_info: true,
          artist: {
            select: {
              name: true,
            },
          },
        },
      }),
      prisma.artist.findMany({
        take: 35,
        select: {
          id: true,
          name: true,
          image: true,
          content_tr: true,
        },
      }),
    ]);

    const formattedBooks = allBooks.map((b) => ({
      id: b.id,
      name: b.name,
      artistName: b.artist?.name || 'Bilinmeyen Yazar',
      type: b.book_type || 'Eser',
      summary: b.content_summary || b.content_info || '',
      image: b.image,
    }));

    const formattedArtists = allArtists.map((a) => ({
      id: a.id,
      name: a.name,
      bio: a.content_tr ? a.content_tr.slice(0, 150) : '',
      image: a.image,
    }));

    const systemPrompt = `Sen Türk ve Dünya edebiyatında uzmanlaşmış küratör bir edebiyat asistanısın.
Kullanıcının verdiği tema ("${prompt}") doğrultusunda veritabanında kayıtlı eserler ve sanatçılardan oluşan harika bir edebi koleksiyon oluşturacaksın.

Aşağıdaki JSON formatında (YALNIZCA geçerli bir JSON objesi) yanıt ver:

{
  "title": "Tema ile uyumlu, dikkat çekici, edebi bir koleksiyon başlığı (örn: 'Anadolu'nun Sesi')",
  "description": "Koleksiyonun ruhunu ve içeriğini anlatan 2-3 cümlelik açıklama",
  "theme": "Koleksiyon Tema Etiketi",
  "suggestedBookIds": ["Seçilen kitap id'leri dizisi (en fazla 8 adet)"],
  "suggestedArtistIds": ["Seçilen sanatçı id'leri dizisi (en fazla 5 adet)"],
  "reasons": {
    "book-id-1": "Neden bu eserin seçildiğine dair 1 cümlelik edebi gerekçe"
  }
}

KURALLAR:
1. YALNIZCA verilen veritabanı listesindeki geçerli ID'leri kullan.
2. Temayla en çok örtüşen eser ve sanatçıları seç.
3. YALNIZCA JSON objesi döndür, ekstra metin ekleme.`;

    const userPrompt = `Tema / Konu: "${prompt}"

Mevcut Kitaplar:
${JSON.stringify(formattedBooks.map((b) => ({ id: b.id, name: b.name, artist: b.artistName, summary: b.summary.slice(0, 100) })), null, 2)}

Mevcut Sanatçılar:
${JSON.stringify(formattedArtists.map((a) => ({ id: a.id, name: a.name, bio: a.bio })), null, 2)}`;

    let aiResultText = '';

    if (OPENROUTER_API_KEY) {
      for (const model of FREE_MODELS) {
        try {
          const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'https://edebiharitam.com.tr',
              'X-Title': 'Edebi Haritam Smart Collection AI',
            },
            body: JSON.stringify({
              model,
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt },
              ],
              temperature: 0.4,
              max_tokens: 1500,
              response_format: { type: 'json_object' },
            }),
          });

          if (!response.ok) continue;

          const data = await response.json();
          const responseContent = data.choices?.[0]?.message?.content?.trim();
          if (responseContent) {
            aiResultText = responseContent;
            break;
          }
        } catch {
          continue;
        }
      }
    }

    const parsedData = cleanAndParseJson(aiResultText);

    let title = parsedData?.title;
    let description = parsedData?.description;
    let theme = parsedData?.theme || prompt;
    let suggestedBookIds: string[] = Array.isArray(parsedData?.suggestedBookIds) ? parsedData.suggestedBookIds : [];
    let suggestedArtistIds: string[] = Array.isArray(parsedData?.suggestedArtistIds) ? parsedData.suggestedArtistIds : [];
    let reasons: Record<string, string> = parsedData?.reasons || {};

    // Fallback keyword matcher if AI output is empty or unavailable
    const lowerPrompt = prompt.toLowerCase();

    if (!title) {
      if (lowerPrompt.includes('anadolu')) {
        title = "Anadolu'nun Sesi ve İnsanları";
        description = "Toprağın, kır insanının ve Anadolu coğrafyasının çelişkilerini, sevdalarını ve direnişini ele alan unutulmaz yapıtlar.";
      } else if (lowerPrompt.includes('istanbul') || lowerPrompt.includes('şehir')) {
        title = "İstanbul Sokaklarında Edebiyat";
        description = "Boğaz'ın hüzünlü sularından eski İstanbul mahallelerine uzanan şiirsel ve edebi yolculuklar.";
      } else if (lowerPrompt.includes('toplum') || lowerPrompt.includes('gerçek')) {
        title = "Toplumcu Gerçekçi Eserler";
        description = "Sınıfsal dönüşümleri, işçi ve köylü hayatını tüm çıplaklığıyla gözler önüne seren ustaların külliyatı.";
      } else {
        title = `${prompt.charAt(0).toUpperCase() + prompt.slice(1)} Seçkisi`;
        description = `"${prompt}" teması etrafında şekillenen edebi eserler ve yazarlardan derlenen özel bir koleksiyon.`;
      }
    }

    if (suggestedBookIds.length === 0) {
      const matched = formattedBooks.filter(
        (b) =>
          b.name.toLowerCase().includes(lowerPrompt) ||
          b.summary.toLowerCase().includes(lowerPrompt) ||
          b.artistName.toLowerCase().includes(lowerPrompt)
      );
      suggestedBookIds = matched.length > 0 ? matched.slice(0, 6).map((b) => b.id) : formattedBooks.slice(0, 5).map((b) => b.id);
    }

    if (suggestedArtistIds.length === 0) {
      const matched = formattedArtists.filter(
        (a) => a.name.toLowerCase().includes(lowerPrompt) || a.bio.toLowerCase().includes(lowerPrompt)
      );
      suggestedArtistIds = matched.length > 0 ? matched.slice(0, 4).map((a) => a.id) : formattedArtists.slice(0, 3).map((a) => a.id);
    }

    const selectedBooks = formattedBooks
      .filter((b) => suggestedBookIds.includes(b.id))
      .map((b) => ({
        ...b,
        reason: reasons[b.id] || `${prompt} temasıyla örtüşen önemli bir yapıt.`,
      }));

    const selectedArtists = formattedArtists
      .filter((a) => suggestedArtistIds.includes(a.id))
      .map((a) => ({
        ...a,
        reason: reasons[a.id] || `${prompt} temasını eserlerinde sıkça işleyen usta isim.`,
      }));

    return NextResponse.json({
      success: true,
      recommendation: {
        title,
        description,
        theme,
        books: selectedBooks,
        artists: selectedArtists,
      },
    });
  } catch (error) {
    console.error("Smart collection error:", error);
    return NextResponse.json(
      { error: "Akıllı koleksiyon oluşturulurken bir hata oluştu." },
      { status: 500 }
    );
  }
}
