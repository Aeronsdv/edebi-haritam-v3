import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const artist = await prisma.artist.findUnique({
      where: { id: params.id },
      include: { books: true }
    });

    if (!artist) {
      return NextResponse.json({ error: 'Artist bulunamadı' }, { status: 404 });
    }

    return NextResponse.json(artist);
  } catch (error) {
    console.error('Artist getirme hatası:', error);
    return NextResponse.json({ error: 'Artist getirilirken bir hata oluştu' }, { status: 500 });
  }
}

// Artist güncelleme
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    const { name, image, gallery, content_tr, content_en, content_edb, content_edb_en, map, source, isPublished } = await req.json();

    // User bilgilerini alalım
    const user = await prisma.user.findUnique({
      where: { email: session.user.email || '' },
      include: { userStats: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 });
    }

    // Artist güncelleyelim
    const artist = await prisma.artist.update({
      where: { id: params.id },
      data: {
        name,
        image,
        gallery,
        content_tr,
        content_en,
        content_edb,
        content_edb_en,
        map,
        source,
        isPublished,
        lastUpdateUser: { userId: user.id, userName: user.name },
        updatedAt: new Date()
      }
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

// Artist silme
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    const data = await prisma.artist.findUnique({
      where: { id: params.id }
    });

    // Admin kontrolü
    const user = await prisma.user.findUnique({
      where: { email: session.user.email || '' },
      include: { userStats: true }
    });

    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Bu işlem için admin yetkisi gereklidir' }, { status: 403 });
    }

    // İlişkili kitapları önce sil
    await prisma.book.deleteMany({
      where: { artistId: params.id }
    });

    // Sanatçıyı sil
    await prisma.artist.delete({
      where: { id: params.id }
    });

    // UserStat güncelleyelim
    if (user.userStats.length > 0) {
      await prisma.userStat.update({
        where: { id: data?.lastUpdateUser?.userId },
        data: { score: { decrement: 10 } }
      });
    } else {
      await prisma.userStat.create({
        data: {
          id: data?.lastUpdateUser?.userId,
          score: -10
        }
      });
    }

    return NextResponse.json({ message: 'Artist ve ilişkili kitaplar başarıyla silindi' });
  } catch (error) {
    console.error('Artist silme hatası:', error);
    return NextResponse.json({ error: 'Artist silinirken bir hata oluştu' }, { status: 500 });
  }
}