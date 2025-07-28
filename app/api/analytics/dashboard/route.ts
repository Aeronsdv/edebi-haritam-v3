import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Admin yetkisi kontrolü
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id }
    });

    if (!user?.isAdmin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Genel istatistikler
    const totalPageViews = await prisma.analyticsPageView.count({
      where: {
        timestamp: { gte: startDate }
      }
    });

    // Unique ziyaretçi sayısı (userId olan sessionlar)
    const uniqueVisitorsWithUser = await prisma.analyticsSession.count({
      where: {
        startTime: { gte: startDate },
        userId: { not: null }
      }
    });

    // Toplam unique sessionlar (userId olan veya olmayan)
    const uniqueSessions = await prisma.analyticsSession.findMany({
      where: {
        startTime: { gte: startDate }
      },
      select: {
        sessionId: true,
        userId: true
      }
    });

    // Unique visitors hesapla (userId veya sessionId bazında)
    const uniqueVisitors = new Set(
      uniqueSessions.map(s => s.userId || s.sessionId)
    ).size;

    const totalSessions = await prisma.analyticsSession.count({
      where: {
        startTime: { gte: startDate }
      }
    });

    // Ortalama session süresi
    const avgSessionData = await prisma.analyticsSession.aggregate({
      where: {
        startTime: { gte: startDate },
        duration: { not: null }
      },
      _avg: {
        duration: true
      }
    });

    // En çok ziyaret edilen sayfalar
    const topPages = await prisma.analyticsPageView.groupBy({
      by: ['path'],
      where: {
        timestamp: { gte: startDate }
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

    // Cihaz türü istatistikleri
    const deviceStats = await prisma.analyticsSession.groupBy({
      by: ['deviceType'],
      where: {
        startTime: { gte: startDate }
      },
      _count: {
        id: true
      }
    });

    // Tarayıcı istatistikleri
    const browserStats = await prisma.analyticsSession.groupBy({
      by: ['browser'],
      where: {
        startTime: { gte: startDate }
      },
      _count: {
        id: true
      }
    });

    // Günlük veriler (son 30 gün) - groupBy kullanarak BigInt problemini çöz
    const dailyPageViews = await prisma.analyticsPageView.groupBy({
      by: ['timestamp'],
      where: {
        timestamp: { gte: startDate }
      },
      _count: {
        id: true
      }
    });

    // Günlük session'ları al
    const dailySessions = await prisma.analyticsSession.groupBy({
      by: ['startTime'],
      where: {
        startTime: { gte: startDate }
      },
      _count: {
        id: true
      }
    });

    // Günlük verileri formatla
    const dailyStatsMap = new Map<string, { pageViews: number; sessions: number }>();
    
    // Page view'ları günlük olarak grupla
    dailyPageViews.forEach(item => {
      const date = new Date(item.timestamp).toISOString().split('T')[0];
      if (!dailyStatsMap.has(date)) {
        dailyStatsMap.set(date, { pageViews: 0, sessions: 0 });
      }
      dailyStatsMap.get(date)!.pageViews += item._count.id;
    });

    // Session'ları günlük olarak grupla
    dailySessions.forEach(item => {
      const date = new Date(item.startTime).toISOString().split('T')[0];
      if (!dailyStatsMap.has(date)) {
        dailyStatsMap.set(date, { pageViews: 0, sessions: 0 });
      }
      dailyStatsMap.get(date)!.sessions += item._count.id;
    });

    // Map'i array'e çevir ve sırala
    const dailyStats = Array.from(dailyStatsMap.entries())
      .map(([date, stats]) => ({
        date,
        pageViews: stats.pageViews,
        sessions: stats.sessions
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // En çok gerçekleşen eventler
    const topEvents = await prisma.analyticsEvent.groupBy({
      by: ['eventType', 'eventName'],
      where: {
        timestamp: { gte: startDate }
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

    return NextResponse.json({
      summary: {
        totalPageViews,
        uniqueVisitors,
        totalSessions,
        avgSessionDuration: avgSessionData._avg.duration || 0,
        bounceRate: 0 // Bu hesaplanabilir
      },
      topPages: topPages.map(page => ({
        path: page.path,
        views: page._count.id
      })),
      deviceStats: deviceStats.map(device => ({
        type: device.deviceType,
        count: device._count.id
      })),
      browserStats: browserStats.map(browser => ({
        browser: browser.browser,
        count: browser._count.id
      })),
      dailyStats,
      topEvents: topEvents.map(event => ({
        type: event.eventType,
        name: event.eventName,
        count: event._count.id
      }))
    });

  } catch (error) {
    console.error('Analytics dashboard error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch analytics data' },
      { status: 500 }
    );
  }
}
