
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, verifyUserSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AchievementManager } from '@/lib/achievements/manager';
import { logActivity } from '@/lib/activity-logger';
import { notifyFollowersAboutPublish } from '@/lib/notifications';

// Tüm rotaları getir
export async function GET() {
  try {
    const routes = await prisma.route.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        markers: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    
    return NextResponse.json(routes);
  } catch (error) {
    console.error('Rotalar alınırken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Rotalar alınırken bir hata oluştu.' },
      { status: 500 }
    );
  }
}

// Yeni rota oluştur
export async function POST(request: NextRequest) {
  try {
    const { session, error, status } = await verifyUserSession();
    
    if (error || !session?.user?.id) {
      return NextResponse.json(
        { message: error || 'Yetkilendirme hatası' },
        { status: status || 401 }
      );
    }
    
    const data = await request.json();
    
    // Gerekli alanların kontrolü
    if (!data.title || !data.markerIds || !Array.isArray(data.markerIds) || data.markerIds.length < 2) {
      return NextResponse.json(
        { message: 'Geçerli bir başlık ve en az 2 işaretçi gereklidir.' },
        { status: 400 }
      );
    }
    
    // Kullanıcı ID'sini session'dan al
    const userId = (session.user as { id?: string }).id;
    
    if (!userId) {
      return NextResponse.json(
        { message: 'Geçersiz kullanıcı oturumu' },
        { status: 401 }
      );
    }
    
    // Önce rota oluştur
    const route = await prisma.route.create({
      data: {
        title: data.title,
        description: data.description || '',
        userId: userId,
        markers: {
          connect: data.markerIds.map((id: string) => ({ id })),
        },
      },
      include: {
        markers: true,
      },
    });

    // Track achievement
    await AchievementManager.trackEvent(userId, 'CREATE_ROUTE');

    // Log activity
    await logActivity({
      userId: userId,
      action: "USER_ROUTE_ADD",
      entityType: "ROUTE",
      entityId: route.id,
      entityName: data.title,
    });

    // Notify followers
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true }
      });
      await notifyFollowersAboutPublish({
        creatorId: userId,
        creatorName: user?.name || session.user.name || "Bir kullanıcı",
        entityType: "route",
        entityTitle: data.title,
        url: `/harita/rotalar/${route.id}`
      });
    } catch (notifErr) {
      console.error("Failed to notify followers about route:", notifErr);
    }
    
    return NextResponse.json(route, { status: 201 });
  } catch (error) {
    console.error('Rota oluşturulurken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Rota oluşturulurken bir hata oluştu.' },
      { status: 500 }
    );
  }
}