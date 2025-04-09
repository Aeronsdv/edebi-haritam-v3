import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

// Tek bir kitap getirme
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const book = await prisma.book.findUnique({
      where: { id: params.id },
      include: { artist: true }
    });

    if (!book) {
      return NextResponse.json({ error: 'Kitap bulunamadı' }, { status: 404 });
    }

    return NextResponse.json(book);
  } catch (error) {
    console.error('Kitap getirme hatası:', error);
    return NextResponse.json({ error: 'Kitap getirilirken bir hata oluştu' }, { status: 500 });
  }
}

// Kitap güncelleme
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    const {
      name,
      image,
      content,
      content_info,
      content_summary,
      content_section,
      content_critism,
      content_edb,
      book_type,
      book_date,
      artistId,
      isPublished
    } = await req.json();

    // User bilgilerini alalım
    const user = await prisma.user.findUnique({
      where: { email: session.user.email || '' },
      include: { userStats: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 });
    }

    // Kitap güncelleyelim
    const book = await prisma.book.update({
      where: { id: params.id },
      data: {
        name,
        image,
        content,
        content_info,
        content_summary,
        content_section,
        content_critism,
        content_edb,
        book_type,
        book_date,
        artistId,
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

    return NextResponse.json(book);
  } catch (error) {
    console.error('Kitap güncelleme hatası:', error);
    return NextResponse.json({ error: 'Kitap güncellenirken bir hata oluştu' }, { status: 500 });
  }
}

// Kitap silme
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    const data = await prisma.book.findUnique({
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

    // Kitabı sil
    await prisma.book.delete({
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

    return NextResponse.json({ message: 'Kitap başarıyla silindi' });
  } catch (error) {
    console.error('Kitap silme hatası:', error);
    return NextResponse.json({ error: 'Kitap silinirken bir hata oluştu' }, { status: 500 });
  }
}