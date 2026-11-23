import { NextRequest, NextResponse } from 'next/server';
import { OpenRouter } from '@openrouter/sdk';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

import { AI_MODELS } from '@/lib/ai-config';
import { requireBrowserSession } from "@/lib/api-gateway/session";

export async function POST(request: NextRequest) {
  const authCheck = await requireBrowserSession();
  if (authCheck.error) return authCheck.error;

  try {
    const body = await request.json();
    const { action, text } = body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json(
        { error: 'Geliştirilecek metin içeriği gereklidir.' },
        { status: 400 }
      );
    }

    if (!OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: 'AI servisi yapılandırılmamış (API anahtarı eksik).' },
        { status: 500 }
      );
    }

    const cleanText = text.trim();

    let systemPrompt = '';
    let userPrompt = '';

    switch (action) {
      case 'refine':
        systemPrompt = `Sen Türk edebiyatı uzmanı ve usta bir yazarsın. Görevin verilen metni anlamını ve duygusunu bozmadan daha edebi, akıcı, zengin ve etkileyici bir Türkçeyle yeniden kaleme almaktır. 
Sadece geliştirilmiş metni döndür. Açıklama veya tırnak işareti ekleme.`;
        userPrompt = `Aşağıdaki topluluk gönderisi metnini daha edebi, akıcı ve zenginleştirilmiş olarak yeniden yaz:\n\n${cleanText}`;
        break;

      case 'suggest_titles':
        systemPrompt = `Sen yaratıcı bir edebi içerik editörüsün. Verilen metnin ana fikrine ve tonuna uygun 3 ile 5 adet dikkat çekici, edebi başlık öner.
Yanıtını YALNIZCA geçerli bir JSON array (dizi) formatında ver. Örnek: ["Başlık 1", "Başlık 2", "Başlık 3"]`;
        userPrompt = `Bu metin için 3-5 adet başlık önerisi sun:\n\n${cleanText}`;
        break;

      case 'suggest_tags':
        systemPrompt = `Sen bir sosyal medya ve edebiyat etiketleme uzmanısın. Verilen metinden 3-6 adet alakalı Türkçe etiket (hashtag) çıkar. 
Yanıtını YALNIZCA geçerli bir JSON array (dizi) formatında ver, başında # işareti olmasın. Örnek: ["edebiyat", "siir", "kitaponerisi"]`;
        userPrompt = `Bu metinden 3-6 adet alakalı etiket çıkar:\n\n${cleanText}`;
        break;

      case 'add_quote':
        systemPrompt = `Sen Türk ve dünya edebiyatına hakim bir kütüphanecisin. Verilen metnin temasına, duygusuna veya konusuna mükemmel uyum sağlayan tanınmış bir edebi eserden gerçek veya yüksek kaliteli edebi bir alıntı öner.
Alıntıyı şu formatta düz metin olarak döndür (başka açıklama ekleme):
> "Alıntı cümlesi..."
— Yazar Adı, Eser Adı`;
        userPrompt = `Aşağıdaki metne veya konusuna uygun bir edebi alıntı bul/öner:\n\n${cleanText}`;
        break;

      case 'grammar_check':
        systemPrompt = `Sen titiz bir Türkçe dil bilgisi ve imla uzmanısın. Verilen metindeki yazım hatalarını, noktalama eksiklerini ve dil bilgisi hatalarını tespit et.
Yanıtını YALNIZCA geçerli bir JSON objesi olarak şu formatta döndür:
{
  "correctedText": "Düzeltilmiş tam metin...",
  "changes": ["Hata 1 düzeltmesi açıklaması", "Hata 2 düzeltmesi açıklaması"]
}`;
        userPrompt = `Aşağıdaki metnin imla ve gramer kontrollerini yap:\n\n${cleanText}`;
        break;

      default:
        return NextResponse.json(
          { error: 'Geçersiz işlem (action) türü.' },
          { status: 400 }
        );
    }

    let aiResultText = '';
    let lastError: any = null;

    for (const model of AI_MODELS) {
      try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://edebiharitam.com.tr',
            'X-Title': 'Edebi Haritam Post Assistant',
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: action === 'refine' ? 0.7 : 0.4,
            max_tokens: 1000,
          }),
        });

        if (!response.ok) {
          throw new Error(`Model ${model} returned HTTP ${response.status}`);
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content?.trim();
        if (content) {
          aiResultText = content;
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
        { error: 'AI servisi yanıt oluşturamadı. Lütfen tekrar deneyin.' },
        { status: 503 }
      );
    }

    // Process output based on action
    if (action === 'refine' || action === 'add_quote') {
      return NextResponse.json({
        success: true,
        action,
        result: aiResultText,
      });
    }

    if (action === 'suggest_titles' || action === 'suggest_tags') {
      try {
        const jsonMatch = aiResultText.match(/\[[\s\S]*\]/);
        const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(aiResultText);
        return NextResponse.json({
          success: true,
          action,
          result: Array.isArray(parsed) ? parsed : [parsed],
        });
      } catch (e) {
        const items = aiResultText
          .split('\n')
          .map(line => line.replace(/^[-*\d.\s"#]+/, '').trim())
          .filter(Boolean);
        return NextResponse.json({
          success: true,
          action,
          result: items,
        });
      }
    }

    if (action === 'grammar_check') {
      try {
        const jsonMatch = aiResultText.match(/\{[\s\S]*\}/);
        const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(aiResultText);
        return NextResponse.json({
          success: true,
          action,
          result: {
            correctedText: parsed.correctedText || cleanText,
            changes: Array.isArray(parsed.changes) ? parsed.changes : [],
          },
        });
      } catch (e) {
        return NextResponse.json({
          success: true,
          action,
          result: {
            correctedText: aiResultText,
            changes: ['Metin yazım ve noktalama yönünden düzenlendi.'],
          },
        });
      }
    }

    return NextResponse.json({ success: true, action, result: aiResultText });
  } catch (error: any) {
    console.error('Community Assistant API error:', error);
    return NextResponse.json(
      { error: error?.message || 'Sunucu hatası oluştu.' },
      { status: 500 }
    );
  }
}
