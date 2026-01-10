import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';
import { logActivity } from '@/lib/activity-logger';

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

    return NextResponse.json({ message: 'Kitap başarıyla silindi' });
  } catch (error) {
    console.error('Kitap silme hatası:', error);
    return NextResponse.json({ error: 'Kitap silinirken bir hata oluştu' }, { status: 500 });
  }
}