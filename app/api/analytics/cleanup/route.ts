import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    // Authorization header kontrolü (cron job için)
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 30 dakikadan eski olan aktif sessionları sonlandır
    const thirtyMinutesAgo = new Date();
    thirtyMinutesAgo.setMinutes(thirtyMinutesAgo.getMinutes() - 30);

    // Aktif olan ama uzun süredir güncellenmemiş sessionları bul
    const staleSessions = await prisma.analyticsSession.findMany({
      where: {
        isActive: true,
        startTime: { lt: thirtyMinutesAgo },
        endTime: null
      }
    });

    // Bu sessionları sonlandır
    const endTime = new Date();
    const updates = staleSessions.map(async (session) => {
      const duration = Math.round((endTime.getTime() - session.startTime.getTime()) / 1000);
      
      return prisma.analyticsSession.update({
        where: { id: session.id },
        data: {
          endTime,
          duration,
          isActive: false
        }
      });
    });

    await Promise.all(updates);

    // 90 günden eski olan page view kayıtlarını sil (opsiyonel)
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const deletedPageViews = await prisma.analyticsPageView.deleteMany({
      where: {
        timestamp: { lt: ninetyDaysAgo }
      }
    });

    // 90 günden eski olan event kayıtlarını sil (opsiyonel)
    const deletedEvents = await prisma.analyticsEvent.deleteMany({
      where: {
        timestamp: { lt: ninetyDaysAgo }
      }
    });

    // 90 günden eski olan session kayıtlarını sil (opsiyonel)
    const deletedSessions = await prisma.analyticsSession.deleteMany({
      where: {
        startTime: { lt: ninetyDaysAgo }
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Analytics cleanup completed',
      data: {
        staleSessionsUpdated: staleSessions.length,
        oldPageViewsDeleted: deletedPageViews.count,
        oldEventsDeleted: deletedEvents.count,
        oldSessionsDeleted: deletedSessions.count
      }
    });

  } catch (error) {
    console.error('Analytics cleanup error:', error);
    return NextResponse.json(
      { error: 'Failed to cleanup analytics data' },
      { status: 500 }
    );
  }
}
