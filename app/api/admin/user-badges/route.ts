import { NextRequest, NextResponse } from 'next/server';
import { logAdminAction } from "@/lib/admin-log";
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendBadgeNotification } from '@/lib/notifications';

// POST - Kullanıcıya badge ver
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const adminUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { isAdmin: true, id: true }
    });

    if (!adminUser?.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { userId, badgeId } = await request.json();

    if (!userId || !badgeId) {
      return NextResponse.json({ error: 'User ID and Badge ID are required' }, { status: 400 });
    }

    // Check if user badge already exists
    const existingUserBadge = await prisma.userBadge.findUnique({
      where: {
        userId_badgeId: {
          userId,
          badgeId
        }
      }
    });

    if (existingUserBadge) {
      return NextResponse.json({ error: 'User already has this badge' }, { status: 400 });
    }    const userBadge = await prisma.userBadge.create({
      data: {
        userId,
        badgeId,
        grantedBy: adminUser.id
      },
      include: {
        badge: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Send notification
    await sendBadgeNotification({
      userId,
      badgeName: userBadge.badge.name
    });

    await logAdminAction(request, { action: 'ADMIN_USER_BADGE_GRANT', entityType: 'USER', entityId: userId, entityName: userBadge.user?.name ?? userId, metadata: { badgeId, badgeName: userBadge.badge.name } });
    return NextResponse.json({ userBadge });
  } catch (error) {
    console.error('Error granting badge:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE - Kullanıcıdan badge kaldır
export async function DELETE(request: NextRequest) {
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

    const { userId, badgeId } = await request.json();

    if (!userId || !badgeId) {
      return NextResponse.json({ error: 'User ID and Badge ID are required' }, { status: 400 });
    }

    await prisma.userBadge.delete({
      where: {
        userId_badgeId: {
          userId,
          badgeId
        }
      }
    });

    await logAdminAction(request, { action: 'ADMIN_USER_BADGE_REVOKE', entityType: 'USER', entityId: userId, metadata: { badgeId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing badge:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
