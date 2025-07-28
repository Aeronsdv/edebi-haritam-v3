import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const {
      sessionId,
      userId,
      path,
      title,
      userAgent,
      deviceType,
      browser,
      os,
      ip,
      referrer,
      timestamp
    } = data;

    // Session'ı kontrol et veya oluştur
    let session = await prisma.analyticsSession.findUnique({
      where: { sessionId }
    });

    if (!session) {
      // Yeni session oluştur
      session = await prisma.analyticsSession.create({
        data: {
          sessionId,
          userId,
          userAgent,
          deviceType,
          browser,
          os,
          ip,
          startTime: new Date(timestamp),
          isActive: true
        }
      });
    } else {
      // Mevcut session'ı güncelle
      await prisma.analyticsSession.update({
        where: { sessionId },
        data: {
          pageViewCount: { increment: 1 },
          isActive: true
        }
      });
    }

    // Aynı session ve path için son 5 saniye içinde page view var mı kontrol et
    const fiveSecondsAgo = new Date();
    fiveSecondsAgo.setSeconds(fiveSecondsAgo.getSeconds() - 5);
    
    const recentPageView = await prisma.analyticsPageView.findFirst({
      where: {
        sessionId,
        path,
        timestamp: {
          gte: fiveSecondsAgo
        }
      },
      orderBy: {
        timestamp: 'desc'
      }
    });

    // Eğer son 5 saniye içinde aynı sayfa için kayıt varsa, tekrar kaydetme
    if (recentPageView) {
      return NextResponse.json({ success: true, duplicate: true }, { status: 200 });
    }

    // Page view kaydı oluştur
    await prisma.analyticsPageView.create({
      data: {
        sessionId,
        userId,
        path,
        title: title || '',
        referrer,
        timestamp: new Date(timestamp)
      }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Analytics tracking error:', error);
    return NextResponse.json(
      { error: 'Failed to track analytics' },
      { status: 500 }
    );
  }
}
