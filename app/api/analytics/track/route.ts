import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  analyticsIp,
  analyticsUserId,
  cleanDeviceType,
  cleanSessionId,
  cleanText,
  cleanTimestamp,
  ensureAnalyticsSession,
  readAnalyticsBody,
} from '@/lib/analytics-server';

// Sayfa görüntüleme kaydı. Herkese açıktır; kimlik ve IP istemciden alınmaz.
export async function POST(request: NextRequest) {
  const data = await readAnalyticsBody(request);
  const sessionId = cleanSessionId(data?.sessionId);
  const path = cleanText(data?.path, 500);
  if (!data || !sessionId || !path || !path.startsWith('/')) {
    return NextResponse.json({ success: false, error: 'Geçersiz veri' }, { status: 400 });
  }

  try {
    const userId = await analyticsUserId();
    const timestamp = cleanTimestamp(data.timestamp);

    await ensureAnalyticsSession(
      {
        sessionId,
        userId,
        userAgent: cleanText(request.headers.get('user-agent'), 500),
        deviceType: cleanDeviceType(data.deviceType),
        browser: cleanText(data.browser, 50),
        os: cleanText(data.os, 50),
        ip: analyticsIp(request),
        startTime: timestamp,
      },
      { pageViewCount: { increment: 1 } }
    );

    // Aynı oturum ve sayfa için son 5 saniyede kayıt varsa tekrar yazma
    const recent = await prisma.analyticsPageView.findFirst({
      where: { sessionId, path, timestamp: { gte: new Date(Date.now() - 5000) } },
      select: { id: true },
    });
    if (recent) {
      return NextResponse.json({ success: true, duplicate: true });
    }

    await prisma.analyticsPageView.create({
      data: {
        sessionId,
        userId,
        path,
        title: cleanText(data.title, 300) ?? '',
        referrer: cleanText(data.referrer, 500),
        timestamp,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.warn('Analytics tracking error:', error);
    // Sayfa akışını bozmamak için 200 döner
    return NextResponse.json({ success: false });
  }
}
