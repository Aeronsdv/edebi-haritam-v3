import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/updates/calendar
 * Takvim için güncelleme özetlerini getir
 * Hangi günlerde kaç güncelleme olduğunu döner
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const month = searchParams.get('month'); // YYYY-MM formatında
    const year = searchParams.get('year'); // YYYY formatında

    if (!month && !year) {
      return NextResponse.json(
        { error: 'Ay veya yıl parametresi gerekli' },
        { status: 400 }
      );
    }

    let startDate: Date;
    let endDate: Date;

    if (month) {
      const [yearStr, monthStr] = month.split('-');
      startDate = new Date(parseInt(yearStr), parseInt(monthStr) - 1, 1);
      endDate = new Date(parseInt(yearStr), parseInt(monthStr), 1);
    } else {
      startDate = new Date(parseInt(year!), 0, 1);
      endDate = new Date(parseInt(year!) + 1, 0, 1);
    }

    // Güncellemeleri getir
    const updates = await prisma.siteUpdate.findMany({
      where: {
        isPublished: true,
        publishedAt: {
          gte: startDate,
          lt: endDate
        }
      },
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        version: true,
        isPinned: true,
        publishedAt: true,
        views: true
      },
      orderBy: {
        publishedAt: 'desc'
      }
    });

    // Tarihe göre grupla
    const calendar: Record<string, any[]> = {};
    const summary: Record<string, number> = {};

    updates.forEach((update: any) => {
      if (update.publishedAt) {
        const dateKey = update.publishedAt.toISOString().split('T')[0]; // YYYY-MM-DD
        
        if (!calendar[dateKey]) {
          calendar[dateKey] = [];
          summary[dateKey] = 0;
        }
        
        calendar[dateKey].push(update);
        summary[dateKey]++;
      }
    });

    // İstatistikler
    const stats = {
      totalUpdates: updates.length,
      daysWithUpdates: Object.keys(calendar).length,
      categories: updates.reduce((acc: Record<string, number>, update: any) => {
        if (update.category) {
          acc[update.category] = (acc[update.category] || 0) + 1;
        }
        return acc;
      }, {}),
      pinnedCount: updates.filter((u: any) => u.isPinned).length
    };

    return NextResponse.json({
      calendar,
      summary,
      stats,
      period: {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
        month,
        year
      }
    });

  } catch (error) {
    console.error('Calendar API error:', error);
    return NextResponse.json(
      { error: 'Takvim verileri yüklenirken bir hata oluştu' },
      { status: 500 }
    );
  }
}
