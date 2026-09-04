import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const {
      sessionId,
      userId,
      eventType,
      eventName,
      path,
      element,
      elementText,
      additionalData
    } = data;

    // Valid event types listesi
    const validEventTypes = [
      'PAGE_VIEW',
      'CLICK', 
      'FORM_SUBMIT',
      'SCROLL',
      'DOWNLOAD',
      'SEARCH',
      'LOGIN',
      'LOGOUT',
      'NAVIGATION',
      'CONVERSION'
    ];

    // EventType validation
    let validatedEventType = eventType;
    if (!validEventTypes.includes(eventType)) {
      // Eğer geçersiz bir eventType gelirse, NAVIGATION olarak kaydet
      console.warn(`Invalid eventType: ${eventType}, defaulting to NAVIGATION`);
      validatedEventType = 'NAVIGATION';
    }

    // Session kontrolü ve oluşturma (Foreign Key hatasını önlemek için)
    if (!sessionId) {
      return NextResponse.json({ success: false, message: 'SessionId gerekli' }, { status: 200 });
    }

    // Kullanıcı doğrulaması (Varsa ve geçerliyse ekle)
    let validUserId: string | null = null;
    if (userId && typeof userId === 'string') {
      try {
        const userExists = await prisma.user.findUnique({
          where: { id: userId },
          select: { id: true }
        });
        if (userExists) {
          validUserId = userId;
        }
      } catch {
        validUserId = null;
      }
    }

    // Session kaydını garantiye al
    try {
      await prisma.analyticsSession.upsert({
        where: { sessionId },
        update: {
          isActive: true,
          ...(validUserId ? { userId: validUserId } : {})
        },
        create: {
          sessionId,
          userId: validUserId,
          startTime: new Date(),
          isActive: true
        }
      });
    } catch (sessionErr) {
      console.warn('[AnalyticsEvent] Session upsert uyarı:', sessionErr);
    }

    // Event kaydı oluştur
    await prisma.analyticsEvent.create({
      data: {
        sessionId,
        userId: validUserId,
        eventType: validatedEventType,
        eventName,
        path: path || '/',
        element,
        elementText,
        data: additionalData || null,
        timestamp: new Date()
      }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.warn('Analytics event tracking non-fatal error:', error);
    // İstemcinin veya sayfa akışının bozulmaması için 200 ile güvenli dönüş yap
    return NextResponse.json(
      { success: false, error: 'Event could not be recorded' },
      { status: 200 }
    );
  }
}
