import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    let sessionId: string;
    let duration: number;

    // Content-Type'a göre parse et
    const contentType = request.headers.get('content-type');
    
    if (contentType && contentType.includes('application/json')) {
      const data = await request.json();
      sessionId = data.sessionId;
      duration = data.duration;
    } else {
      // Beacon API text olarak gönderebilir
      const text = await request.text();
      const data = JSON.parse(text);
      sessionId = data.sessionId;
      duration = data.duration;
    }

    if (!sessionId || typeof duration !== 'number') {
      return NextResponse.json(
        { error: 'Invalid session data' },
        { status: 400 }
      );
    }

    // Session'ı sonlandır
    await prisma.analyticsSession.updateMany({
      where: { 
        sessionId,
        isActive: true // Sadece aktif session'ları güncelle
      },
      data: {
        endTime: new Date(),
        duration,
        isActive: false
      }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Session end tracking error:', error);
    return NextResponse.json(
      { error: 'Failed to end session' },
      { status: 500 }
    );
  }
}
