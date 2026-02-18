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
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';
    const device = searchParams.get('device') || '';
    const browser = searchParams.get('browser') || '';
    const os = searchParams.get('os') || '';
    const status = searchParams.get('status') || 'all'; // all, registered, anonymous
    const userEmail = searchParams.get('user') || '';
    const dateFrom = searchParams.get('dateFrom') || '';
    const dateTo = searchParams.get('dateTo') || '';
    const sortBy = searchParams.get('sortBy') || 'startTime';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    const skip = (page - 1) * limit;

    // Build where condition
    const where: any = {};

    // Search filter
    if (search) {
      where.OR = [
        { sessionId: { contains: search, mode: 'insensitive' } },
        { ip: { contains: search, mode: 'insensitive' } },
        { user: { 
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } }
          ]
        }}
      ];
    }

    // Device filter
    if (device) {
      where.deviceType = { equals: device, mode: 'insensitive' };
    }

    // Browser filter
    if (browser) {
      where.browser = { contains: browser, mode: 'insensitive' };
    }

    // OS filter
    if (os) {
      where.os = { contains: os, mode: 'insensitive' };
    }

    // User status filter (registered/anonymous)
    if (status === 'registered') {
      where.userId = { not: null };
    } else if (status === 'anonymous') {
      where.userId = null;
    }

    // User filter - specific user email
    if (userEmail) {
      where.user = { email: userEmail };
    }

    // Date filters
    if (dateFrom || dateTo) {
      where.startTime = {};
      if (dateFrom) {
        where.startTime.gte = new Date(dateFrom + 'T00:00:00.000Z');
      }
      if (dateTo) {
        where.startTime.lte = new Date(dateTo + 'T23:59:59.999Z');
      }
    }

    // Count page views and events for each session
    const sessions = await prisma.analyticsSession.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          }
        },
        _count: {
          select: {
            pageViews: true,
            events: true
          }
        }
      },
      orderBy: {
        [sortBy]: sortOrder as 'asc' | 'desc'
      },
      skip,
      take: limit
    });

    // Get total count
    const total = await prisma.analyticsSession.count({ where });
    const totalPages = Math.ceil(total / limit);

    // Transform data to include counts
    const transformedSessions = sessions.map(session => ({
      id: session.id,
      sessionId: session.sessionId,
      userId: session.userId,
      startTime: session.startTime,
      endTime: session.endTime,
      duration: session.duration,
      deviceType: session.deviceType,
      browser: session.browser,
      os: session.os,
      ip: session.ip,
      userAgent: session.userAgent,
      country: session.country,
      city: session.city,
      pageViewCount: session._count.pageViews,
      eventCount: session._count.events,
      user: session.user
    }));

    return NextResponse.json({
      sessions: transformedSessions,
      total,
      totalPages,
      currentPage: page
    });

  } catch (error) {
    console.error('Analytics sessions error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sessions data' },
      { status: 500 }
    );
  }
}
