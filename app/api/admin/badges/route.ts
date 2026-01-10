import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logActivity } from '@/lib/activity-logger';

// GET - Tüm badge'leri getir
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { isAdmin: true }
    });

    if (!user?.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const badges = await prisma.badge.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { userBadges: true }
        }
      }
    });

    return NextResponse.json({ badges });
  } catch (error) {
    console.error('Error fetching badges:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST - Yeni badge oluştur
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { isAdmin: true }
    });

    if (!user?.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { name, description, icon, color, textColor } = await request.json();

    if (!name) {
      return NextResponse.json({ error: 'Badge name is required' }, { status: 400 });
    }

    const badge = await prisma.badge.create({
      data: {
        name,
        description,
        icon: icon || 'Award',
        color: color || 'bg-blue-500',
        textColor: textColor || 'text-white'
      }
    });

    // Get user id for logging
    const adminUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true }
    });

    if (adminUser) {
      await logActivity({
        userId: adminUser.id,
        action: "ADMIN_BADGE_ADD",
        entityType: "BADGE",
        entityId: badge.id,
        entityName: badge.name,
        isAdmin: true,
      });
    }

    return NextResponse.json({ badge });
  } catch (error) {
    console.error('Error creating badge:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
