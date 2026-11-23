import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { analyticsUserId, cleanSessionId, readAnalyticsBody } from '@/lib/analytics-server';

const MAX_DURATION = 24 * 60 * 60; // saniye

// Oturumu sonlandırır. sendBeacon düz metin gönderebildiği için gövde metin olarak okunur.
export async function POST(request: NextRequest) {
  const data = await readAnalyticsBody(request);
  const sessionId = cleanSessionId(data?.sessionId);
  const rawDuration = data?.duration;
  if (!sessionId || typeof rawDuration !== 'number' || !Number.isFinite(rawDuration)) {
    return NextResponse.json({ success: false, error: 'Geçersiz veri' }, { status: 400 });
  }
  const duration = Math.min(MAX_DURATION, Math.max(0, Math.round(rawDuration)));

  try {
    const userId = await analyticsUserId();
    await prisma.analyticsSession.updateMany({
      where: {
        sessionId,
        isActive: true,
        // Bir kullanıcıya ait oturumu yalnızca o kullanıcı kapatabilir
        OR: [{ userId: null }, ...(userId ? [{ userId }] : [])],
      },
      data: { endTime: new Date(), duration, isActive: false },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.warn('Session end tracking error:', error);
    return NextResponse.json({ success: false });
  }
}
