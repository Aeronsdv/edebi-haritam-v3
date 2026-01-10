import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';
import { logActivity } from '@/lib/activity-logger';

// Kitap güncelleme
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
      where: { email: session.user.email },
      include: { userStats: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 });
    }

    // Kitap güncelleyelim
    const book = await prisma.book.update({
      where: { id },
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
        lastUpdateUser: { userId: user.id, userName: user.name, userMail: user.email },
        updatedAt: new Date()
      }
    });

    // Log activity
    await logActivity({
      userId: user.id,
      action: "ADMIN_BOOK_EDIT",
      entityType: "BOOK",
      entityId: book.id,
      entityName: book.name,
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

    return NextResponse.json(book);
  } catch (error) {
    console.error('Kitap güncelleme hatası:', error);
    return NextResponse.json({ error: 'Kitap güncellenirken bir hata oluştu' }, { status: 500 });
  }
}