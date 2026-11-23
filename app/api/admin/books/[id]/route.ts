import { logActivity } from '@/lib/activity-logger';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/api-gateway/session';
import { invalidatePublicData } from '@/lib/public-data';

// Admin eser: düzenleme ve silme (eski: /api/admin/book/[id]/edit, /delete)

// Kitap güncelleme
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  // Gateway de denetler; bu ikinci katman rotanın tek başına güvenli kalmasını sağlar.
  const authCheck = await requireAdminSession();
  if (authCheck.error) return authCheck.error;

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

    invalidatePublicData('artists', 'books', 'markers');
    return NextResponse.json(book);
  } catch (error) {
    console.error('Kitap güncelleme hatası:', error);
    return NextResponse.json({ error: 'Kitap güncellenirken bir hata oluştu' }, { status: 500 });
  }
}

// Kitap silme
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;

    if (!session || !session.user) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    // Admin kontrolü
    const user = await prisma.user.findUnique({
      where: { email: session.user.email || '' },
      include: { userStats: true }
    });

    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Bu işlem için admin yetkisi gereklidir' }, { status: 403 });
    }

    // Kitabın var olup olmadığını kontrol et
    const book = await prisma.book.findUnique({
      where: { id },
      include: {
        edits: true,
        collections: true,
      }
    });

    if (!book) {
      return NextResponse.json({ error: 'Kitap bulunamadı' }, { status: 404 });
    }

    // İlişkili kayıtları sil
    await prisma.$transaction(async (prisma) => {
      // BookEdit kayıtlarını sil
      await prisma.bookEdit.deleteMany({
        where: { bookId: id }
      });

      // Koleksiyonlardan kitap ilişkisini kaldır
      for (const collection of book.collections) {
        await prisma.collection.update({
          where: { id: collection.id },
          data: {
            books: {
              disconnect: { id: book.id }
            }
          }
        });
      }

      // Kitabı sil
      await prisma.book.delete({
        where: { id }
      });
    });

    // Log activity
    await logActivity({
      userId: user.id,
      action: "ADMIN_BOOK_DELETE",
      entityType: "BOOK",
      entityId: id,
      entityName: book.name,
      isAdmin: true,
    });

    invalidatePublicData('artists', 'books', 'markers');
    return NextResponse.json({ message: 'Kitap başarıyla silindi' });
  } catch (error) {
    console.error('Kitap silme hatası:', error);
    return NextResponse.json({ error: 'Kitap silinirken bir hata oluştu' }, { status: 500 });
  }
}
