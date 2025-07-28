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

    // Event kaydı oluştur
    await prisma.analyticsEvent.create({
      data: {
        sessionId,
        userId,
        eventType: validatedEventType,
        eventName,
        path,
        element,
        elementText,
        data: additionalData || null,
        timestamp: new Date()
      }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Analytics event tracking error:', error);
    return NextResponse.json(
      { error: 'Failed to track event' },
      { status: 500 }
    );
  }
}
