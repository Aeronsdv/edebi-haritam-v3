import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getTodayDateString } from '@/lib/daily-tasks';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

const FREE_MODELS = [
  'google/gemini-2.0-flash-lite:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'openai/gpt-oss-20b:free',
  'meta-llama/llama-3.2-3b-instruct:free',
];

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  category: string;
  difficulty: 'Kolay' | 'Orta' | 'Zor';
}

export function shuffleQuestionOptions<T extends { options: string[]; correctIndex: number }>(question: T): T {
  if (!Array.isArray(question.options) || question.options.length <= 1) {
    return question;
  }

  const validCorrectIndex =
    typeof question.correctIndex === 'number' &&
    question.correctIndex >= 0 &&
    question.correctIndex < question.options.length
      ? question.correctIndex
      : 0;

  // Pair each option with whether it is the correct answer
  const paired = question.options.map((opt, idx) => ({
    text: opt,
    isCorrect: idx === validCorrectIndex,
  }));

  // Fisher-Yates shuffle algorithm
  for (let i = paired.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [paired[i], paired[j]] = [paired[j], paired[i]];
  }

  const newCorrectIndex = paired.findIndex((p) => p.isCorrect);

  return {
    ...question,
    options: paired.map((p) => p.text),
    correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
  };
}

const FALLBACK_QUESTIONS: QuizQuestion[] = [
  {
    id: 'fb-1',
    question: '"Vatan Yahut Silistre" adlı eserin yazarı kimdir?',
    options: ['Namık Kemal', 'Ziya Paşa', 'Şinasi', 'Ahmet Mithat Efendi'],
    correctIndex: 0,
    explanation: 'Namık Kemal, Tanzimat döneminin vatan ve hürriyet şairi olarak bilinir. Vatan Yahut Silistre, sahnelenen ilk Türk tiyatro eseridir.',
    category: 'Tanzimat Edebiyatı',
    difficulty: 'Kolay',
  },
  {
    id: 'fb-2',
    question: 'Türk edebiyatında ilk psikolojik roman kabul edilen "Eylül" kimin eseridir?',
    options: ['Halit Ziya Uşaklıgil', 'Mehmet Rauf', 'Peyami Safa', 'Ahmet Hamdi Tanpınar'],
    correctIndex: 1,
    explanation: 'Mehmet Rauf tarafından 1901 yılında yazılan Eylül, Türk edebiyatında bireyin iç dünyasını ve psikolojik derinliğini işleyen ilk romandır.',
    category: 'Servet-i Fünun',
    difficulty: 'Orta',
  },
  {
    id: 'fb-3',
    question: '"İnce Memed" roman serisiyle tanınan usta yazarımız kimdir?',
    options: ['Yaşar Kemal', 'Orhan Kemal', 'Kemal Tahir', 'Sabahattin Ali'],
    correctIndex: 0,
    explanation: 'Yaşar Kemal, Çukurova insanının yaşamını ve destansı başkaldırısını anlatan İnce Memed serisinin dünyaca ünlü yazarıdır.',
    category: 'Cumhuriyet Dönemi',
    difficulty: 'Kolay',
  },
  {
    id: 'fb-4',
    question: '"Saatleri Ayarlama Enstitüsü" ve "Huzur" romanlarının yazarı kimdir?',
    options: ['Ahmet Hamdi Tanpınar', 'Oğuz Atay', 'Tarık Buğra', 'Necip Fazıl Kısakürek'],
    correctIndex: 0,
    explanation: 'Ahmet Hamdi Tanpınar, Doğu-Batı çatışması, zaman, rüya ve musiki temalarını eserlerinde ustalıkla harmanlamıştır.',
    category: 'Cumhuriyet Dönemi',
    difficulty: 'Orta',
  },
  {
    id: 'fb-5',
    question: 'Türk edebiyatında "Tutunamayanlar" romanı ile tanınan öncü yazar kimdir?',
    options: ['Yusuf Atılgan', 'Oğuz Atay', 'Bilge Karasu', 'Adalet Ağaoğlu'],
    correctIndex: 1,
    explanation: 'Oğuz Atay, 1971 yılında yayımlanan Tutunamayanlar romanı ile Türk edebiyatında postmodern anlatının öncülerindendir.',
    category: 'Modern Roman',
    difficulty: 'Orta',
  },
  {
    id: 'fb-6',
    question: '"Kürk Mantolu Madonna" ve "Kuyucaklı Yusuf" adlı ölümsüz eserlerin yazarı kimdir?',
    options: ['Sabahattin Ali', 'Sait Faik Abasıyanık', 'Memduh Şevket Esendal', 'Cevat Şakir Kabaağaçlı'],
    correctIndex: 0,
    explanation: 'Sabahattin Ali, insan ruhunun derinliklerini ve toplumsal gerçekleri güçlü bir realizmle kaleme almıştır.',
    category: 'Cumhuriyet Dönemi',
    difficulty: 'Kolay',
  },
  {
    id: 'fb-7',
    question: '"Aylak Adam" ve "Anayurt Oteli" romanlarının yazarı kimdir?',
    options: ['Yusuf Atılgan', 'Peyami Safa', 'Haldun Taner', 'Kemal Bilbaşar'],
    correctIndex: 0,
    explanation: 'Yusuf Atılgan, yabancılaşma ve yalnızlık temalarını işleyen modern Türk edebiyatının kilometre taşlarındandır.',
    category: 'Modern Roman',
    difficulty: 'Orta',
  },
  {
    id: 'fb-8',
    question: 'Türk edebiyatında "Çalıkuşu" ve "Yaprak Dökümü" romanlarıyla geniş kitlelere ulaşan yazar kimdir?',
    options: ['Reşat Nuri Güntekin', 'Yakup Kadri Karaosmanoğlu', 'Halide Edib Adıvar', 'Refik Halit Karay'],
    correctIndex: 0,
    explanation: 'Reşat Nuri Güntekin, Anadolu insanını ve toplumsal dönüşümü sade bir Türkçe ile romanlarına taşımıştır.',
    category: 'Milli Edebiyat',
    difficulty: 'Kolay',
  },
  {
    id: 'fb-9',
    question: '"Yaban" ve "Kiralık Konak" romanlarında Türk toplumunun kuşak ve zihniyet çatışmalarını işleyen yazar kimdir?',
    options: ['Yakup Kadri Karaosmanoğlu', 'Falih Rıfkı Atay', 'Ruşen Eşref Ünaydın', 'Nurullah Ataç'],
    correctIndex: 0,
    explanation: 'Yakup Kadri Karaosmanoğlu, Tanzimat\'tan Cumhuriyet\'e uzanan Türk toplumundaki değişimleri nehir romanlar halinde yazmıştır.',
    category: 'Milli Edebiyat',
    difficulty: 'Orta',
  },
  {
    id: 'fb-10',
    question: 'Divan edebiyatında "Şikâyetnâme" ve "Leylâ vü Mecnûn" mesnevisi ile tanınan büyük şair kimdir?',
    options: ['Fuzûlî', 'Bâkî', 'Nedîm', 'Şeyh Gâlib'],
    correctIndex: 0,
    explanation: 'Fuzûlî, 16. yüzyıl Divan edebiyatının lirik ve tasavvufi şiir alanındaki en kudretli üstadıdır.',
    category: 'Divan Edebiyatı',
    difficulty: 'Zor',
  },
];

function cleanAndParseJson(rawText: string): any {
  if (!rawText) return null;
  let text = rawText.trim();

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

  let res = attemptParse(text);
  if (res) return res;

  let sanitized = text.replace(/,\s*([}\]])/g, '$1');
  res = attemptParse(sanitized);
  if (res) return res;

  const lineCleaned = sanitized
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/,\s*$/g, '');
  res = attemptParse(lineCleaned);
  if (res) return res;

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
  return attemptParse(repaired);
}

export async function GET() {
  return generateQuiz();
}

export async function POST() {
  return generateQuiz();
}

async function generateQuiz() {
  try {
    const today = getTodayDateString();

    // 1. Check HTTP-Only Cookie
    const cookieStore = await cookies();
    const quizCookie = cookieStore.get('edebi_quiz_completed')?.value;
    if (quizCookie === today) {
      return NextResponse.json({
        success: true,
        alreadyCompleted: true,
        message: 'Bugünün günlük edebi quizini zaten tamamladınız.',
      });
    }

    // 2. Check DB for logged-in user daily task status
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    if (userId) {
      const dailyTask = await (prisma as any).userDailyTask.findUnique({
        where: {
          userId_taskType_date: {
            userId,
            taskType: 'QUIZ',
            date: today,
          },
        },
      });

      if (dailyTask && (dailyTask.completed || dailyTask.progress >= 1)) {
        return NextResponse.json({
          success: true,
          alreadyCompleted: true,
          message: 'Bugünün günlük edebi quizini zaten tamamladınız.',
        });
      }
    }

    const [books, artists] = await Promise.all([
      prisma.book.findMany({
        take: 8,
        select: {
          name: true,
          book_type: true,
          book_date: true,
          artist: { select: { name: true } },
        },
      }),
      prisma.artist.findMany({
        take: 8,
        select: {
          name: true,
        },
      }),
    ]);

    const contextData = {
      books: books.map((b) => `${b.name} (${b.artist?.name || 'Yazar'})`),
      artists: artists.map((a) => a.name),
    };

    const systemPrompt = `Sen Türk ve Dünya edebiyatı alanında uzman bir edebi quiz hazırlayıcısısın.
Görevin, kullanıcılar için ilgi çekici, eğitici ve nitelikli 5 adet çoktan seçmeli edebi quiz sorusu hazırlamaktır.

Aşağıdaki JSON yapısında (YALNIZCA geçerli bir JSON objesi olarak, sohbet yazısı olmadan) 5 soru döndür:

{
  "questions": [
    {
      "id": "q1",
      "question": "\"Vatan Yahut Silistre\" adlı eserin yazarı kimdir?",
      "options": ["Ziya Paşa", "Şinasi", "Namık Kemal", "Ahmet Mithat Efendi"],
      "correctIndex": 2,
      "explanation": "Namık Kemal, Tanzimat döneminin en önemli tiyatro yazarlarındandır. Bu eser sahnede sergilenen ilk tiyatro eseridir.",
      "category": "Tanzimat Edebiyatı",
      "difficulty": "Orta"
    }
  ]
}

KURALLAR:
1. "options" dizisi TAM OLARAK 4 seçeneğe sahip olmalıdır.
2. "correctIndex" (0, 1, 2 veya 3) doğru cevabın "options" listesindeki gerçek indeksini belirtir.
3. ŞIK DAĞILIMI (ÇOK ÖNEMLİ): Doğru cevapların şıklara (A: 0, B: 1, C: 2, D: 3) dağılımı mutlaka rastgele ve dengeli olmalıdır. Asla tüm soruların cevabını hep A (0) veya hep B (1) yapma. Farklı sorularda doğru şıkkı C (2) veya D (3) yap.
4. "explanation" (AI Açıklama) kısmı sorunun doğru cevabını ve detay bilgisini 2 cümleyle açıklasın.
5. "difficulty" değeri "Kolay", "Orta" veya "Zor" olmalıdır.`;

    const userPrompt = `Veritabanı İçerik Örnekleri:
${JSON.stringify(contextData, null, 2)}

5 soruluk edebi quiz üret. Doğru şıkları A, B, C, D seçeneklerine dengeli dağıt.`;

    let aiResultText = '';

    if (OPENROUTER_API_KEY) {
      for (const model of FREE_MODELS) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 6000); // 6s timeout per model

          const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'https://edebiharitam.com.tr',
              'X-Title': 'Edebi Haritam Quiz Generator AI',
            },
            body: JSON.stringify({
              model,
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt },
              ],
              temperature: 0.7,
              max_tokens: 1800,
              response_format: { type: 'json_object' },
            }),
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (response.ok) {
            const data = await response.json();
            const content = data.choices?.[0]?.message?.content?.trim();
            if (content) {
              aiResultText = content;
              break;
            }
          }
        } catch (err) {
          continue;
        }
      }
    }

    const parsedData = cleanAndParseJson(aiResultText);

    if (parsedData && Array.isArray(parsedData.questions) && parsedData.questions.length >= 3) {
      const validatedQuestions: QuizQuestion[] = parsedData.questions.map((q: any, idx: number) => {
        const rawQuestion: QuizQuestion = {
          id: q.id || `ai-q-${idx + 1}`,
          question: q.question || 'Edebi soru',
          options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ['A', 'B', 'C', 'D'],
          correctIndex:
            typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex <= 3
              ? q.correctIndex
              : 0,
          explanation: q.explanation || 'Doğru cevap edebi bilgi birikiminize katkı sağlar.',
          category: q.category || 'Genel Edebiyat',
          difficulty: ['Kolay', 'Orta', 'Zor'].includes(q.difficulty) ? q.difficulty : 'Orta',
        };

        // Shuffle options so correct answer is randomly distributed across A, B, C, D
        return shuffleQuestionOptions(rawQuestion);
      });

      return NextResponse.json({
        success: true,
        questions: validatedQuestions,
        isAiGenerated: true,
      });
    }

    // Fallback: Pick 5 random questions from pool and shuffle their options
    const shuffledPool = [...FALLBACK_QUESTIONS].sort(() => Math.random() - 0.5);
    const selectedFallback = shuffledPool.slice(0, 5).map(shuffleQuestionOptions);

    return NextResponse.json({
      success: true,
      questions: selectedFallback,
      isAiGenerated: false,
    });
  } catch (error) {
    console.error('Quiz generation error:', error);
    const shuffledPool = [...FALLBACK_QUESTIONS].sort(() => Math.random() - 0.5);
    const selectedFallback = shuffledPool.slice(0, 5).map(shuffleQuestionOptions);

    return NextResponse.json({
      success: true,
      questions: selectedFallback,
      isAiGenerated: false,
    });
  }
}
