import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    // Authorization header kontrolü (cron job için)
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Bugünkü mevcut metrik kaydını kontrol et
    const existingMetric = await prisma.analyticsMetric.findUnique({
      where: { date: today }
    });

    if (existingMetric) {
      return NextResponse.json({ message: 'Metrics already calculated for today' });
    }

    // Dünkü verileri hesapla
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Toplam sayfa görüntüleme
    const totalPageViews = await prisma.analyticsPageView.count({
      where: {
        timestamp: {
          gte: yesterday,
          lt: today
        }
      }
    });

    // Benzersiz ziyaretçiler
    const uniqueSessions = await prisma.analyticsSession.findMany({
      where: {
        startTime: {
          gte: yesterday,
          lt: today
        }
      },
      select: {
        sessionId: true,
        userId: true
      }
    });

    const uniqueVisitors = new Set(
      uniqueSessions.map(s => s.userId || s.sessionId)
    ).size;

    // Toplam oturumlar
    const totalSessions = await prisma.analyticsSession.count({
      where: {
        startTime: {
          gte: yesterday,
          lt: today
        }
      }
    });

    // Ortalama oturum süresi
    const sessionDurations = await prisma.analyticsSession.findMany({
      where: {
        startTime: {
          gte: yesterday,
          lt: today
        },
        duration: { not: null }
      },
      select: { duration: true }
    });

    const avgSessionDuration = sessionDurations.length > 0 
      ? sessionDurations.reduce((sum, session) => sum + (session.duration || 0), 0) / sessionDurations.length
      : 0;

    // Bounce rate hesapla (tek sayfa ziyareti olan oturumlar)
    const singlePageSessions = await prisma.analyticsSession.count({
      where: {
        startTime: {
          gte: yesterday,
          lt: today
        },
        pageViewCount: 1
      }
    });

    const bounceRate = totalSessions > 0 ? (singlePageSessions / totalSessions) * 100 : 0;

    // Yeni ve dönen kullanıcılar
    const userSessions = await prisma.analyticsSession.findMany({
      where: {
        startTime: {
          gte: yesterday,
          lt: today
        },
        userId: { not: null }
      },
      select: {
        userId: true,
        user: {
          select: {
            createdAt: true
          }
        }
      }
    });

    let newUsers = 0;
    let returningUsers = 0;

    userSessions.forEach(session => {
      if (session.user && session.user.createdAt >= yesterday && session.user.createdAt < today) {
        newUsers++;
      } else {
        returningUsers++;
      }
    });

    // En çok ziyaret edilen sayfalar
    const topPagesData = await prisma.analyticsPageView.groupBy({
      by: ['path'],
      where: {
        timestamp: {
          gte: yesterday,
          lt: today
        }
      },
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      },
      take: 10
    });

    const topPages = topPagesData.map(page => ({
      path: page.path,
      views: page._count.id
    }));

    // En çok gerçekleşen eventler
    const topEventsData = await prisma.analyticsEvent.groupBy({
      by: ['eventType', 'eventName'],
      where: {
        timestamp: {
          gte: yesterday,
          lt: today
        }
      },
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      },
      take: 10
    });

    const topEvents = topEventsData.map(event => ({
      type: event.eventType,
      name: event.eventName,
      count: event._count.id
    }));

    // Cihaz istatistikleri
    const deviceStatsData = await prisma.analyticsSession.groupBy({
      by: ['deviceType'],
      where: {
        startTime: {
          gte: yesterday,
          lt: today
        }
      },
      _count: {
        id: true
      }
    });

    const deviceStats = deviceStatsData.reduce((acc, device) => {
      acc[device.deviceType] = device._count.id;
      return acc;
    }, {} as Record<string, number>);

    // Tarayıcı istatistikleri
    const browserStatsData = await prisma.analyticsSession.groupBy({
      by: ['browser'],
      where: {
        startTime: {
          gte: yesterday,
          lt: today
        }
      },
      _count: {
        id: true
      }
    });

    const browserStats = browserStatsData.reduce((acc, browser) => {
      if (browser.browser) {
        acc[browser.browser] = browser._count.id;
      }
      return acc;
    }, {} as Record<string, number>);

    // Metrik kaydını oluştur
    await prisma.analyticsMetric.create({
      data: {
        date: yesterday,
        totalPageViews,
        uniqueVisitors,
        totalSessions,
        avgSessionDuration,
        bounceRate,
        newUsers,
        returningUsers,
        topPages,
        topEvents,
        deviceStats,
        browserStats
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Daily metrics calculated successfully',
      data: {
        date: yesterday.toISOString(),
        totalPageViews,
        uniqueVisitors,
        totalSessions,
        avgSessionDuration,
        bounceRate,
        newUsers,
        returningUsers
      }
    });

  } catch (error) {
    console.error('Daily metrics calculation error:', error);
    return NextResponse.json(
      { error: 'Failed to calculate daily metrics' },
      { status: 500 }
    );
  }
}
