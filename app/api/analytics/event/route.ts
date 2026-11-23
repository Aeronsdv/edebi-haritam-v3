import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  analyticsIp,
  analyticsUserId,
  cleanJson,
  cleanSessionId,
  cleanText,
  ensureAnalyticsSession,
  readAnalyticsBody,
} from '@/lib/analytics-server';

const EVENT_TYPES = [
  'PAGE_VIEW',
  'CLICK',
  'FORM_SUBMIT',
  'SCROLL',
  'DOWNLOAD',
  'SEARCH',
  'LOGIN',
  'LOGOUT',
  'NAVIGATION',
  'CONVERSION',
] as const;
type EventType = (typeof EVENT_TYPES)[number];

// Olay kaydı. Herkese açıktır; kullanıcı kimliği istemciden değil oturumdan alınır.
export async function POST(request: NextRequest) {
  const data = await readAnalyticsBody(request);
  const sessionId = cleanSessionId(data?.sessionId);
  if (!data || !sessionId) {
    return NextResponse.json({ success: false, error: 'Geçersiz veri' }, { status: 400 });
  }

  const eventType: EventType = EVENT_TYPES.includes(data.eventType as EventType)
    ? (data.eventType as EventType)
    : 'NAVIGATION';

  try {
    const userId = await analyticsUserId();

    await ensureAnalyticsSession({
      sessionId,
      userId,
      userAgent: cleanText(request.headers.get('user-agent'), 500),
      ip: analyticsIp(request),
    });

    const extra = cleanJson(data.additionalData);
    await prisma.analyticsEvent.create({
      data: {
        sessionId,
        userId,
        eventType,
        eventName: cleanText(data.eventName, 100) ?? eventType,
        path: cleanText(data.path, 500) ?? '/',
        element: cleanText(data.element, 300),
        elementText: cleanText(data.elementText, 300),
        ...(extra ? { data: extra as Prisma.InputJsonValue } : {}),
        timestamp: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.warn('Analytics event tracking non-fatal error:', error);
    // Sayfa akışını bozmamak için 200 döner
    return NextResponse.json({ success: false, error: 'Event could not be recorded' });
  }
}
