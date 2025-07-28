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

    // Session'ları olan benzersiz kullanıcıları getir
    const usersWithSessions = await prisma.user.findMany({
      where: {
        analyticsSessions: {
          some: {}
        }
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        _count: {
          select: {
            analyticsSessions: true
          }
        }
      },
      orderBy: {
        analyticsSessions: {
          _count: 'desc'
        }
      }
    });

    // Response formatını düzenle
    const formattedUsers = usersWithSessions.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      sessionCount: user._count.analyticsSessions
    }));

    return NextResponse.json(formattedUsers);

  } catch (error) {
    console.error('Analytics users error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users data' },
      { status: 500 }
    );
  }
}
