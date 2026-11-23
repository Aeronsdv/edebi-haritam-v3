import { logActivity } from '@/lib/activity-logger';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/api-gateway/session';
import { invalidatePublicData } from '@/lib/public-data';

// Admin sanatçı: düzenleme ve silme (eski: /api/admin/artist/[id]/edit, /delete)

// Artist güncelleme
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

    invalidatePublicData('artists', 'books', 'markers');
    return NextResponse.json(artist);
  } catch (error) {
    console.error('Artist güncelleme hatası:', error);
    return NextResponse.json({ error: 'Artist güncellenirken bir hata oluştu' }, { status: 500 });
  }
}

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

    invalidatePublicData('artists', 'books', 'markers');
    return NextResponse.json({ message: 'Sanatçı ve ilişkili tüm kayıtlar (kitaplar, düzenlemeler, marker\'lar) başarıyla silindi' });
  } catch (error) {
    console.error('Sanatçı silme hatası:', error);
    return NextResponse.json({ error: 'Sanatçı silinirken bir hata oluştu' }, { status: 500 });
  }
}
