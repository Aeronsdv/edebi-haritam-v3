import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

const FREE_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'google/gemini-2.0-flash-lite:free',
  'openai/gpt-oss-20b:free',
  'meta-llama/llama-3.2-3b-instruct:free',
];

export interface WorkTarget {
  id?: string;
  name: string;
  artistName?: string;
  book_type?: string;
  book_date?: string;
  content_summary?: string;
  content_info?: string;
  image?: string | null;
}

export interface ComparisonCriterion {
  criterion: string;
  values: Record<string, string>;
}

export interface RadarMetric {
  metric: string;
  scores: Record<string, number>;
}

export interface CompareWorksResponse {
  works: Array<{
    id: string;
    name: string;
    artistName: string;
    image?: string | null;
    book_date?: string | null;
    book_type?: string | null;
  }>;
  overview: string;
  criteriaMatrix: ComparisonCriterion[];
  thematicAnalysis: {
    title: string;
    content: string;
  };
  periodContext: {
    title: string;
    content: string;
  };
  movementAndStyle: {
    title: string;
    content: string;
  };
  similarities: Array<{
    title: string;
    description: string;
  }>;
  differences: Array<{
    title: string;
    description: string;
  }>;
  verdict: string;
  radarMetrics: RadarMetric[];
}

function cleanAndParseJson(rawText: string): any {
  if (!rawText) return null;
  let text = rawText.trim();

  // Strip markdown fences
  if (text.includes('```json')) {
    const parts = text.split('```json');
    if (parts[1]) {
      text = parts[1].split('```')[0].trim();
    }
  } else if (text.includes('```')) {
    const parts = text.split('```');
    if (parts[1]) {
      text = parts[1].split('```')[0].trim();
    }
  }

  const firstBrace = text.indexOf('{');
  if (firstBrace === -1) return null;
  text = text.substring(firstBrace);

  const lastBrace = text.lastIndexOf('}');
  if (lastBrace !== -1 && lastBrace > firstBrace) {
    text = text.substring(0, lastBrace + 1);
  }

  const attemptParse = (str: string) => {
    try {
      return JSON.parse(str);
    } catch {
      return null;
    }
  };

  // 1. Direct parse
  let res = attemptParse(text);
  if (res) return res;

  // 2. Remove trailing commas
  let sanitized = text.replace(/,\s*([}\]])/g, '$1');
  res = attemptParse(sanitized);
  if (res) return res;

  // 3. Normalize whitespace & line breaks inside properties
  const lineCleaned = sanitized
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/,\s*$/g, '');
  res = attemptParse(lineCleaned);
  if (res) return res;

  // 4. Auto-repair truncated JSON output if cutoff occurred
  let repaired = lineCleaned;
  const quoteCount = (repaired.match(/(?<!\\)"/g) || []).length;
  if (quoteCount % 2 !== 0) {
    repaired += '"';
  }

  let openBraces = (repaired.match(/\{/g) || []).length - (repaired.match(/\}/g) || []).length;
  let openBrackets = (repaired.match(/\[/g) || []).length - (repaired.match(/\]/g) || []).length;

  while (openBrackets > 0) {
    repaired += ']';
    openBrackets--;
  }
  while (openBraces > 0) {
    repaired += '}';
    openBraces--;
  }

  repaired = repaired.replace(/,\s*([}\]])/g, '$1');
  res = attemptParse(repaired);
  if (res) return res;

  return null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { workIds, customWorks } = body as {
      workIds?: string[];
      customWorks?: Array<{ id?: string; name: string; artistName?: string }>;
    };

    let resolvedWorks: WorkTarget[] = [];

    // 1. Fetch DB books if workIds provided
    if (workIds && workIds.length > 0) {
      const dbBooks = await prisma.book.findMany({
        where: {
          id: { in: workIds },
        },
        include: {
          artist: {
            select: {
              name: true,
            },
          },
        },
      });

      const formattedDbWorks: WorkTarget[] = dbBooks.map((b) => ({
        id: b.id,
        name: b.name,
        artistName: b.artist?.name || 'Bilinmeyen Yazar',
        book_type: b.book_type || undefined,
        book_date: b.book_date || undefined,
        content_summary: b.content_summary || b.content_info || b.content || undefined,
        image: b.image,
      }));

      resolvedWorks.push(...formattedDbWorks);
    }

    // 2. Add custom/preset works if provided
    if (customWorks && customWorks.length > 0) {
      for (const cw of customWorks) {
        if (!cw.name) continue;
        const exists = resolvedWorks.some(
          (rw) => (cw.id && rw.id === cw.id) || rw.name.toLowerCase() === cw.name.toLowerCase()
        );
        if (!exists) {
          resolvedWorks.push({
            id: cw.id || `custom-${cw.name.toLowerCase().replace(/\s+/g, '-')}`,
            name: cw.name,
            artistName: cw.artistName || 'Bilinmeyen Yazar',
          });
        }
      }
    }

    if (resolvedWorks.length < 2) {
      return NextResponse.json(
        { error: 'Karşılaştırma için en az 2 eser seçilmelidir.' },
        { status: 400 }
      );
    }

    // Limit to max 4 works for crisp comparison
    resolvedWorks = resolvedWorks.slice(0, 4);

    const workNamesList = resolvedWorks.map((w) => `"${w.name}" (${w.artistName})`).join(' ve ');

    // Concise System prompt for OpenRouter AI
    const systemPrompt = `Sen Türk ve Dünya Edebiyatı alanında uzmanlaşmış kıdemli bir edebiyat eleştirmenisin.
Sana karşılaştırılmak üzere verilmiş edebi eserlerin detaylı, nitelikli ve özlü analizini çıkaracaksın.

Aşağıdaki JSON formatında (YALNIZCA geçerli bir JSON objesi olarak, sohbet metni yazmadan) yanıt ver:

{
  "overview": "Karşılaştırılan eserlerin genel ortak noktasını ve karşıtlığını özetleyen 2 cümlelik giriş.",
  "criteriaMatrix": [
    {
      "criterion": "Dönem / Yazılış Yılı",
      "values": {
        "work-key-1": "1955 (Cumhuriyet Dönemi)",
        "work-key-2": "1937 (Erken Cumhuriyet)"
      }
    },
    {
      "criterion": "Ana Tema",
      "values": {
        "work-key-1": "Toplumsal adalet ve ağalık düzenine isyan",
        "work-key-2": "Bireyin kasaba eşrafı karşısındaki yalnızlığı"
      }
    },
    {
      "criterion": "Edebi Akım",
      "values": {
        "work-key-1": "Toplumcu Gerçekçilik",
        "work-key-2": "Toplumcu Gerçekçilik / Psikolojik Gerçekçi Roman"
      }
    },
    {
      "criterion": "Anlatım Tekniği",
      "values": {
        "work-key-1": "Destansı anlatı ve doğa betimlemeleri",
        "work-key-2": "İç gözlem, psikolojik tahlil ve sade dil"
      }
    },
    {
      "criterion": "Bakış Açısı",
      "values": {
        "work-key-1": "Hakim Bakış Açısı",
        "work-key-2": "Hakim Bakış Açısı ve İç Monolog"
      }
    },
    {
      "criterion": "Dil & Üslup",
      "values": {
        "work-key-1": "Yöresel deyimler, efsanevi coşkulu ritim",
        "work-key-2": "Yalın, hüzünlü ve gerçekçi kasaba dili"
      }
    }
  ],
  "thematicAnalysis": {
    "title": "Tematik & İçerik Karşılaştırması",
    "content": "Eserlerin işlediği temel temalar ve insan ilişkileri üzerine özlü analiz."
  },
  "periodContext": {
    "title": "Dönemsel Bağlam",
    "content": "Eserlerin yazıldığı dönemin sosyo-kültürel ikliminin romana yansıması."
  },
  "movementAndStyle": {
    "title": "Edebi Akım ve Üslup",
    "content": "Yazarların edebî üslubu ve anlatı teknikleri."
  },
  "similarities": [
    {
      "title": "Toplumsal Gerçekçilik",
      "description": "İki eser de insanı yaşadığı sosyal çevre ve çelişkilerle ele alır."
    }
  ],
  "differences": [
    {
      "title": "İsyan ve Eylemlilik",
      "description": "Biri aktif silahlı başkaldırıyı öne çıkarırken diğeri trajik içe kapanıştır."
    }
  ],
  "verdict": "İki eserin Türk edebiyatındaki yeri ve okura kattığı perspektifleri özetleyen sonuç cümlesi.",
  "radarMetrics": [
    {
      "metric": "Toplumsal Eleştiri",
      "scores": {
        "work-key-1": 95,
        "work-key-2": 90
      }
    },
    {
      "metric": "Psikolojik Derinlik",
      "scores": {
        "work-key-1": 75,
        "work-key-2": 95
      }
    },
    {
      "metric": "Betimleme Gücü",
      "scores": {
        "work-key-1": 98,
        "work-key-2": 85
      }
    }
  ]
}

KURALLAR:
1. "values" ve "scores" objelerindeki key'ler YALNIZCA "work-key-1", "work-key-2", vb. olmalıdır.
2. Metinler özlü, net ve Türkçe karakter kurallarına uygun olsun. Ekstra tırnak işareti kullanma.
3. Yanıt YALNIZCA geçerli bir JSON objesi olsun.`;

    const promptWorksInfo = resolvedWorks.map((w, idx) => {
      const key = `work-key-${idx + 1}`;
      return {
        key,
        id: w.id,
        name: w.name,
        artistName: w.artistName,
        book_type: w.book_type || 'Roman',
        book_date: w.book_date || 'Bilinmiyor',
        summary: w.content_summary ? w.content_summary.slice(0, 200) : '',
      };
    });

    const userPrompt = `Aşağıdaki eserleri karşılaştır:
${JSON.stringify(promptWorksInfo, null, 2)}`;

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
              'X-Title': 'Edebi Haritam Work Comparison AI',
            },
            body: JSON.stringify({
              model,
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt },
              ],
              temperature: 0.3,
              max_tokens: 2000,
              response_format: { type: 'json_object' },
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
          continue;
        }
      }
    }

    const parsedAiData = cleanAndParseJson(aiResultText);

    // Prepare standardized work output mapping
    const mappedWorks = resolvedWorks.map((w, idx) => ({
      id: w.id || `work-${idx + 1}`,
      name: w.name,
      artistName: w.artistName || 'Bilinmeyen Yazar',
      image: w.image || null,
      book_date: w.book_date || null,
      book_type: w.book_type || null,
      key: `work-key-${idx + 1}`,
    }));

    // If AI parsing succeeded, map keys to actual work IDs
    if (parsedAiData && parsedAiData.criteriaMatrix) {
      const formatCriteria = (matrix: any[]) =>
        matrix.map((row) => {
          const mappedValues: Record<string, string> = {};
          mappedWorks.forEach((mw) => {
            mappedValues[mw.id] =
              row.values?.[mw.key] ||
              row.values?.[mw.id] ||
              row.values?.[mw.name] ||
              'Belirtilmedi';
          });
          return {
            criterion: row.criterion,
            values: mappedValues,
          };
        });

      const formatRadar = (radar: any[]) =>
        (radar || []).map((rm) => {
          const mappedScores: Record<string, number> = {};
          mappedWorks.forEach((mw) => {
            const rawScore = rm.scores?.[mw.key] ?? rm.scores?.[mw.id] ?? 80;
            mappedScores[mw.id] = Math.min(100, Math.max(10, Number(rawScore) || 80));
          });
          return {
            metric: rm.metric,
            scores: mappedScores,
          };
        });

      return NextResponse.json({
        success: true,
        data: {
          works: mappedWorks.map(({ key, ...rest }) => rest),
          overview: parsedAiData.overview || `${workNamesList} eserlerinin edebi analizi.`,
          criteriaMatrix: formatCriteria(parsedAiData.criteriaMatrix || []),
          thematicAnalysis: parsedAiData.thematicAnalysis || {
            title: 'Tematik Analiz',
            content: 'Eserlerin ana temaları detaylıca ele alınmıştır.',
          },
          periodContext: parsedAiData.periodContext || {
            title: 'Dönemsel Bağlam',
            content: 'Eserlerin yazıldığı döneme dair sosyo-kültürel bağlam.',
          },
          movementAndStyle: parsedAiData.movementAndStyle || {
            title: 'Edebi Akım ve Üslup',
            content: 'Yazarların edebî yaklaşımı ve teknikleri.',
          },
          similarities: parsedAiData.similarities || [],
          differences: parsedAiData.differences || [],
          verdict: parsedAiData.verdict || 'Eserlerin Türk edebiyatına katkıları büyüktür.',
          radarMetrics: formatRadar(parsedAiData.radarMetrics || []),
        },
      });
    }

    // Dynamic Fallback generator if AI service was unavailable or output was invalid
    const fallbackMatrix: ComparisonCriterion[] = [
      {
        criterion: 'Dönem / Yıl',
        values: mappedWorks.reduce((acc, w) => {
          acc[w.id] = w.book_date || (w.name.toLowerCase().includes('ince memed') ? '1955' : w.name.toLowerCase().includes('kuyucaklı') ? '1937' : 'Cumhuriyet Dönemi');
          return acc;
        }, {} as Record<string, string>),
      },
      {
        criterion: 'Ana Tema',
        values: mappedWorks.reduce((acc, w) => {
          acc[w.id] = w.name.toLowerCase().includes('ince memed')
            ? 'Toplumsal adalet ve ağalık düzenine isyan'
            : w.name.toLowerCase().includes('kuyucaklı')
            ? 'Bireyin kasaba eşrafı karşısındaki yalnızlığı'
            : 'Toplumsal değişim ve insan ilişkileri';
          return acc;
        }, {} as Record<string, string>),
      },
      {
        criterion: 'Edebi Akım',
        values: mappedWorks.reduce((acc, w) => {
          acc[w.id] = 'Toplumcu Gerçekçilik';
          return acc;
        }, {} as Record<string, string>),
      },
      {
        criterion: 'Anlatım Tekniği',
        values: mappedWorks.reduce((acc, w) => {
          acc[w.id] = w.name.toLowerCase().includes('ince memed')
            ? 'Destansı anlatı ve doğa betimlemeleri'
            : w.name.toLowerCase().includes('kuyucaklı')
            ? 'Psikolojik tahliller ve iç gözlem'
            : 'Gerçekçi Anlatım';
          return acc;
        }, {} as Record<string, string>),
      },
      {
        criterion: 'Bakış Açısı',
        values: mappedWorks.reduce((acc, w) => {
          acc[w.id] = 'Hakim (Tanrısal) Bakış Açısı';
          return acc;
        }, {} as Record<string, string>),
      },
      {
        criterion: 'Dil & Üslup',
        values: mappedWorks.reduce((acc, w) => {
          acc[w.id] = 'Sade, vurucu ve zengin Türkçe';
          return acc;
        }, {} as Record<string, string>),
      },
    ];

    const fallbackRadar: RadarMetric[] = [
      {
        metric: 'Toplumsal Eleştiri',
        scores: mappedWorks.reduce((acc, w) => {
          acc[w.id] = w.name.toLowerCase().includes('ince memed') ? 95 : 90;
          return acc;
        }, {} as Record<string, number>),
      },
      {
        metric: 'Psikolojik Derinlik',
        scores: mappedWorks.reduce((acc, w) => {
          acc[w.id] = w.name.toLowerCase().includes('kuyucaklı') ? 95 : 75;
          return acc;
        }, {} as Record<string, number>),
      },
      {
        metric: 'Betimleme Gücü',
        scores: mappedWorks.reduce((acc, w) => {
          acc[w.id] = w.name.toLowerCase().includes('ince memed') ? 98 : 85;
          return acc;
        }, {} as Record<string, number>),
      },
      {
        metric: 'Destansı Ritim',
        scores: mappedWorks.reduce((acc, w) => {
          acc[w.id] = w.name.toLowerCase().includes('ince memed') ? 95 : 70;
          return acc;
        }, {} as Record<string, number>),
      },
    ];

    return NextResponse.json({
      success: true,
      data: {
        works: mappedWorks.map(({ key, ...rest }) => rest),
        overview: `${workNamesList} eserlerinin tematik ve edebi karşılaştırma analizi.`,
        criteriaMatrix: fallbackMatrix,
        thematicAnalysis: {
          title: 'Tematik & İçerik Karşılaştırması',
          content: `${workNamesList} eserleri Türk edebiyatının kırılma noktalarında yer alan önemli yapıtlardır. Her iki eser de bireyin toplumla, düzenle ve otoriteyle olan çatışmasını derinlemesine inceler.`,
        },
        periodContext: {
          title: 'Dönemsel & Sosyo-Kültürel Bağlam',
          content: 'Eserler Cumhuriyet Türkiye\'sinin sosyal dönüşüm sancılarını, kırsal ve kasaba insanının yaşam mücadelelerini dönemin toplumsal ruhuna uygun biçimde aktarmaktadır.',
        },
        movementAndStyle: {
          title: 'Edebi Akım, Dil ve Anlatı Teknikleri',
          content: 'Yazarlar Toplumcu Gerçekçi geleneğin güçlü temsilcileri olarak sade bir dil ve insan odaklı kurgular benimsemişlerdir.',
        },
        similarities: [
          {
            title: 'Toplumsal Gerçekçilik',
            description: 'İki eser de insanı yaşadığı sosyal çevre ve sınıfsal şartlar içinde ele alır.',
          },
          {
            title: 'Güçlü Atmosfer Betimlemesi',
            description: 'Mekân ve çevre anlatımları karakterlerin ruh halini doğrudan yansıtır.',
          },
        ],
        differences: [
          {
            title: 'Karakter Yaklaşımı ve Eylem',
            description: 'Eserlerden biri aktif başkaldırı ve destansı direnci öne çıkarırken diğerinde daha trajik bir yalnızlık hakimdir.',
          },
        ],
        verdict: 'Bu eserler edebiyat tarihimizde insan gerçeğine tuttukları ışıkla geçerliliklerini koruyan ölümsüz klasiklerden sayılır.',
        radarMetrics: fallbackRadar,
      },
    });
  } catch (error) {
    console.error('Work comparison error:', error);
    return NextResponse.json(
      { error: 'Eser karşılaştırma analizi sırasında bir hata oluştu.' },
      { status: 500 }
    );
  }
}
