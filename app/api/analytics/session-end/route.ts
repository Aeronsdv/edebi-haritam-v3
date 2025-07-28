import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const { sessionId, duration } = await request.json();

    // Session'ı sonlandır
    await prisma.analyticsSession.update({
      where: { sessionId },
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
