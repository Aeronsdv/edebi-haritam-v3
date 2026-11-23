import { NextRequest, NextResponse } from 'next/server';
import { OpenRouter } from '@openrouter/sdk';
import { AI_MODELS } from '@/lib/ai-config';
import { requireBrowserSession } from "@/lib/api-gateway/session";

const openRouter = new OpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
  httpReferer: 'https://edebiharitam.com.tr',
  xTitle: 'Edebi Haritam',
});

export async function POST(request: NextRequest) {
  const authCheck = await requireBrowserSession();
  if (authCheck.error) return authCheck.error;

  try {
    const { artistName, artistContent, artistContentEdb } = await request.json();

    if (!artistName || typeof artistName !== 'string') {
      return NextResponse.json(
        { error: 'Sanatçı adı gereklidir' },
        { status: 400 }
      );
    }

    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: 'AI servisi yapılandırılmamış' },
        { status: 500 }
      );
    }

    const systemPrompt = `Sen Edebi Haritam sitesinin yapay zeka asistanısın. Türk edebiyatı konusunda uzman bir araştırmacısın.
Kullanıcı sana bir yazar/sanatçı hakkında bilgi verecek. Sen bu bilgileri kullanarak ve kendi bilginle birleştirerek kısa, öz ve etkileyici bir araştırma özeti yaz.

Kurallar:
- Türkçe yaz
- Markdown formatı kullan
- Maksimum 3-4 paragraf yaz (kısa ve öz)
- İlk paragrafta sanatçının kim olduğunu ve dönemini belirt
- İkinci paragrafta en önemli eserlerini ve edebi katkılarını belirt
- Üçüncü paragrafta ilginç bir bilgi veya az bilinen bir detay ekle
- Dördüncü paragrafta kısa bir değerlendirme yap
- Bilmediğin şeyleri uydurmak yerine bildiklerini yaz
- Sanatçı hakkında verilen içerikleri temel al ama kendi bilginle zenginleştir`;

    const userMessage = `"${artistName}" hakkında kısa bir araştırma özeti yaz.

${artistContent ? `Hakkında bilgisi:\n${artistContent.substring(0, 1500)}` : ''}
${artistContentEdb ? `\nEdebi kişiliği:\n${artistContentEdb.substring(0, 1500)}` : ''}`;

    let lastError: Error | null = null;

    for (const model of AI_MODELS) {
      try {
        const completion = await openRouter.chat.send({
          chatGenerationParams: {
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userMessage },
            ],
            stream: false,
          },
        });

        const content = (completion as any).choices?.[0]?.message?.content;
        if (content) {
          return NextResponse.json({ success: true, summary: content });
        }
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        continue;
      }
    }

    console.error('All models failed:', lastError);
    return NextResponse.json(
      { error: 'AI servisi şu anda yanıt veremiyor. Lütfen daha sonra tekrar deneyin.' },
      { status: 503 }
    );
  } catch (error) {
    console.error('Explore API error:', error);
    return NextResponse.json(
      { error: 'Bir hata oluştu' },
      { status: 500 }
    );
  }
}
