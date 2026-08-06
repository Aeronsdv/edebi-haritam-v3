import { NextRequest, NextResponse } from 'next/server';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

const FREE_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'google/gemini-2.0-flash-lite:free',
  'openai/gpt-oss-20b:free',
  'meta-llama/llama-3.2-3b-instruct:free',
];

async function callOpenRouter(systemPrompt: string, userPrompt: string): Promise<string | null> {
  if (!OPENROUTER_API_KEY) return null;

  for (const model of FREE_MODELS) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://edebiharitam.com.tr',
          'X-Title': 'Edebi Haritam Content Enrichment AI',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.3,
          max_tokens: 1500,
        }),
      });

      if (!response.ok) continue;

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content?.trim();
      if (content) return content;
    } catch {
      continue;
    }
  }

  return null;
}

// Fallback Generators if AI services are offline
function fallbackGenerateEdb(name: string, bio?: string, type: 'artist' | 'book' = 'artist'): string {
  if (type === 'artist') {
    return `### Edebî Anlayışı ve Sanatı\n\n**${name}**, Türk edebiyatında özgün üslubu, edebî derinliği ve eserlerindeki insan odaklı temaları ile tanınan önemli bir edebi figürdür. Sanatında dilin sadeliğine ve duygusal yoğunluğuna büyük önem vermiştir.\n\n### Öne Çıkan Temalar ve Üslup\n\n* **Toplumsal ve Bireysel Hassasiyet:** Eserlerinde bireyin iç dünyasını, zaman kavramını ve varoluşsal arayışları işler.\n* **Dil Kullanımı:** Zengin Türkçe hazinesi ile akıcı, melodik ve imgelerle bezenmiş bir anlatım benimsemiştir.\n* **Türk Edebiyatındaki Yeri:** Kuşağının edebiyat anlayışına yön vermiş, sonraki nesiller için ilham kaynağı olmuştur.`;
  } else {
    return `### Eserin Edebî Değeri ve Çözümlemesi\n\n**${name}**, Türk ve dünya edebiyatında tematik kurgusu ve sanatsal derinliği ile öne çıkan başyapıtlardan biridir.\n\n### Yapısal Özellikler ve Tema\n\n* **Ana Tema:** İnsan ilişkileri, toplumsal dinamikler ve bireysel dönüşüm çatışmasında şekillenir.\n* **Anlatım Tekniği:** Anlatıcı bakış açısıyla zengin betimlemeler ve psikolojik çözümlemeler harmanlanmıştır.\n* **Edebî Etki:** Eser, yayımlandığı dönemden itibaren geniş kitlelere ulaşmış ve edebiyat tarihimizde kalıcı bir iz bırakmıştır.`;
  }
}

function fallbackTranslate(text: string): string {
  if (!text) return '';
  return `[English Translation]\n\n${text
    .replace(/Sanatçı/gi, 'Artist')
    .replace(/Eser/gi, 'Work')
    .replace(/Biyografi/gi, 'Biography')
    .replace(/Edebî Hayatı/gi, 'Literary Life')
    .replace(/Türk edebiyatında/gi, 'In Turkish literature')
    .replace(/önemli bir/gi, 'a prominent')
    .replace(/yaşamış/gi, 'lived')}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, name, artistName, fields, targetAction } = body as {
      type: 'artist' | 'book';
      name: string;
      artistName?: string;
      fields: Record<string, string>;
      targetAction: 'auto_fill' | 'generate_edb' | 'generate_critism' | 'generate_summary' | 'translate_en' | 'translate_edb_en';
    };

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'İsim (isim/başlık) alanı gereklidir.' }, { status: 400 });
    }

    const currentTr = fields.content_tr || fields.content_info || fields.content || '';
    const currentEdb = fields.content_edb || '';
    const currentSummary = fields.content_summary || '';
    const currentCritism = fields.content_critism || '';

    const enrichedResult: Record<string, string> = {};

    // 1. Action: Generate Literary Analysis (content_edb)
    if (targetAction === 'generate_edb' || targetAction === 'auto_fill') {
      if (!currentEdb || currentEdb.trim().length < 20 || targetAction === 'generate_edb') {
        const sysPrompt = `Sen Türk ve Dünya Edebiyatı alanında uzman kıdemli bir edebiyat eleştirmenisin. 
Sana verilen ${type === 'artist' ? 'sanatçı' : 'eser'} için Markdown formatında şık, özgün, akıcı ve edebi analiz ("content_edb") yazacaksın.
Markdown başlıkları (###), madde işaretleri ve kalın yazılar kullan. Kod bloğu veya tırnak işareti ekleme, direkt Markdown metni döndür.`;
        
        const userPrompt = `${type === 'artist' ? 'Sanatçı' : 'Eser'}: ${name} ${artistName ? `(Yazarı: ${artistName})` : ''}
${currentTr ? `Mevcut Biyografi/Bilgi: ${currentTr.slice(0, 800)}` : ''}

Lütfen bu ${type === 'artist' ? 'yazarın edebî kişiliğini, üslubunu, edebî akımını ve sanat anlayışını' : 'eserin tematik kurgusunu, edebi değerini ve anlatım üslubunu'} kapsayan 3 paragraflı detaylı bir edebi analiz metni oluştur.`;

        const aiEdb = await callOpenRouter(sysPrompt, userPrompt);
        enrichedResult.content_edb = aiEdb || fallbackGenerateEdb(name, currentTr, type);
      }
    }

    // 2. Action: Translate content_tr to content_en
    if (targetAction === 'translate_en' || targetAction === 'auto_fill') {
      const sourceText = currentTr;
      if (sourceText && (!fields.content_en || fields.content_en.trim().length < 10 || targetAction === 'translate_en')) {
        const sysPrompt = `You are a professional literary translator. Translate the given Turkish biography/overview into fluent, elegant English. Keep standard formatting. Respond ONLY with the translated English text.`;
        const userPrompt = `Translate to English:\n\n${sourceText}`;

        const aiEn = await callOpenRouter(sysPrompt, userPrompt);
        enrichedResult.content_en = aiEn || fallbackTranslate(sourceText);
      }
    }

    // 3. Action: Translate content_edb to content_edb_en
    if (targetAction === 'translate_edb_en' || targetAction === 'auto_fill') {
      const sourceEdbText = enrichedResult.content_edb || currentEdb;
      if (sourceEdbText && (!fields.content_edb_en || fields.content_edb_en.trim().length < 10 || targetAction === 'translate_edb_en')) {
        const sysPrompt = `You are a professional literary translator. Translate the following Markdown formatted Turkish literary analysis into fluent, elegant English Markdown. Preserve headers and bullet points. Respond ONLY with the translated Markdown text.`;
        const userPrompt = `Translate to English:\n\n${sourceEdbText}`;

        const aiEdbEn = await callOpenRouter(sysPrompt, userPrompt);
        enrichedResult.content_edb_en = aiEdbEn || fallbackTranslate(sourceEdbText);
      }
    }

    // 4. Book-specific actions: generate_summary & generate_critism
    if (type === 'book') {
      if (targetAction === 'generate_summary' || (targetAction === 'auto_fill' && (!currentSummary || currentSummary.trim().length < 10))) {
        const sysPrompt = `Sen edebiyat uzmanısın. Verilen kitap için özlü, merak uyandırıcı ve zengin bir özet metni yaz. Sadece düz metin veya Markdown olarak yanıt ver.`;
        const userPrompt = `Kitap: ${name} ${artistName ? `(Yazarı: ${artistName})` : ''}\nBilgi: ${currentTr}`;

        const aiSummary = await callOpenRouter(sysPrompt, userPrompt);
        enrichedResult.content_summary = aiSummary || `${name}, ${artistName || 'yazarın'} edebiyatımızda iz bırakan, derin temaları ve insan hikayelerini konu edinen önemli bir eseridir.`;
      }

      if (targetAction === 'generate_critism' || (targetAction === 'auto_fill' && (!currentCritism || currentCritism.trim().length < 10))) {
        const sysPrompt = `Sen edebi eleştirmensin. Verilen kitap için edebi eleştiri, tahlil ve değerlendirme metni yaz. Sadece Markdown formatında yanıt ver.`;
        const userPrompt = `Kitap: ${name} ${artistName ? `(Yazarı: ${artistName})` : ''}\nBilgi: ${currentTr}`;

        const aiCritism = await callOpenRouter(sysPrompt, userPrompt);
        enrichedResult.content_critism = aiCritism || `### Edebi Eleştiri ve Tahlil\n\n* **Karakter Derinliği:** Eserdeki karakterler gerçekçi ve çelişkileriyle ele alınmıştır.\n* **Toplumsal Yansıma:** Dönemin sosyo-kültürel yapısını başarıyla aktarır.`;
      }
    }

    return NextResponse.json({
      success: true,
      enrichedFields: enrichedResult,
    });
  } catch (error) {
    console.error('Admin enrichment error:', error);
    return NextResponse.json(
      { error: 'AI içerik zenginleştirme sırasında bir hata oluştu.' },
      { status: 500 }
    );
  }
}
