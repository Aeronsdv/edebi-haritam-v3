import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';
import { logActivity } from '@/lib/activity-logger';

// Artist güncelleme
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    const { name, image, gallery, content_tr, content_en, content_edb, content_edb_en, source, isPublished } = await req.json();

    // User bilgilerini alalım
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: { userStats: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 });
    }

    // Artist güncelleyelim
    const artist = await prisma.artist.update({
      where: { id },
      data: {
        name,
        image,
        gallery,
        content_tr,
        content_en,
        content_edb,
        content_edb_en,
        source,
        isPublished,
        lastUpdateUser: { userId: user.id, userName: user.name, userMail: user.email },
        updatedAt: new Date()
      }
    });

    // Log activity
    await logActivity({
      userId: user.id,
      action: "ADMIN_ARTIST_EDIT",
      entityType: "ARTIST",
      entityId: artist.id,
      entityName: artist.name,
      isAdmin: true,
    });

    // UserStat güncelleyelim
    if (user.userStats.length > 0) {
      await prisma.userStat.update({
        where: { id: user.id },
        data: { score: { increment: 5 } }
      });
    } else {
      await prisma.userStat.create({
        data: {
          id: user.id,
          score: 5
        }
      });
    }

    return NextResponse.json(artist);
  } catch (error) {
    console.error('Artist güncelleme hatası:', error);
    return NextResponse.json({ error: 'Artist güncellenirken bir hata oluştu' }, { status: 500 });
  }
}