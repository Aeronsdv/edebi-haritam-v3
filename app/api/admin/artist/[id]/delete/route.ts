import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';
import { logActivity } from '@/lib/activity-logger';

// Artist silme
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params; // params'ı await ile bekle

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    // Admin kontrolü
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: { userStats: true }
    });

    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Bu işlem için admin yetkisi gereklidir' }, { status: 403 });
    }

    // Sanatçının var olup olmadığını ve ilişkili kayıtlarını kontrol et
    const artist = await prisma.artist.findUnique({
      where: { id },
      include: {
        books: true,
        edits: true,
        collections: true,
        markers: true
      }
    });

    if (!artist) {
      return NextResponse.json({ error: 'Sanatçı bulunamadı' }, { status: 404 });
    }

    // İlişkili tüm kayıtları sil
    await prisma.$transaction(async (prisma) => {
      // Önce kitaplara ait düzenlemeleri sil
      for (const book of artist.books) {
        await prisma.bookEdit.deleteMany({
          where: { bookId: book.id }
        });
      }

      // Kitapları sil
      await prisma.book.deleteMany({
        where: { artistId: id }
      });

      // Sanatçı düzenlemelerini sil
      await prisma.artistEdit.deleteMany({
        where: { artistId: id }
      });

      // Sanatçıya ait marker'ları sil
      await prisma.marker.deleteMany({
        where: { artistId: id }
      });

      // Koleksiyon ilişkilerini güncelle
      for (const collection of artist.collections) {
        await prisma.collection.update({
          where: { id: collection.id },
          data: {
            artists: {
              disconnect: { id: artist.id }
            }
          }
        });
      }

      // Son olarak sanatçıyı sil
      await prisma.artist.delete({
        where: { id }
      });
    });

    // Log activity
    await logActivity({
      userId: user.id,
      action: "ADMIN_ARTIST_DELETE",
      entityType: "ARTIST",
      entityId: id,
      entityName: artist.name,
      isAdmin: true,
    });

    return NextResponse.json({ message: 'Sanatçı ve ilişkili tüm kayıtlar (kitaplar, düzenlemeler, marker\'lar) başarıyla silindi' });
  } catch (error) {
    console.error('Sanatçı silme hatası:', error);
    return NextResponse.json({ error: 'Sanatçı silinirken bir hata oluştu' }, { status: 500 });
  }
}