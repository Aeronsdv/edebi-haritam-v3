import { logActivity } from '@/lib/activity-logger';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/api-gateway/session';
import { invalidatePublicData } from '@/lib/public-data';

// Admin sanatçı: ekleme (eski: POST /api/admin/artist/add)

// Artist Ekleme
export async function POST(req: NextRequest) {
  // Gateway de denetler; bu ikinci katman rotanın tek başına güvenli kalmasını sağlar.
  const authCheck = await requireAdminSession();
  if (authCheck.error) return authCheck.error;

  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    const { id, name, image, gallery, content_tr, content_en, content_edb, content_edb_en, source, isPublished } = await req.json();

    if (!id || !name) {
      return NextResponse.json({ error: 'id ve name alanları zorunlu.' }, { status: 400 });
    }

    // User bilgilerini alalım
    const user = await prisma.user.findUnique({
      where: { email: session.user.email || '' }
    });

    if (!user) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 });
    }

    // Aynı ID'ye sahip sanatçı var mı kontrol et
    const existingArtist = await prisma.artist.findUnique({ where: { id } });
    if (existingArtist) {
      return NextResponse.json({ message: `"${id}" ID'sine sahip bir sanatçı zaten mevcut. Lütfen farklı bir ID kullanın.` }, { status: 409 });
    }

    // Artist ekleyelim
    const artist = await prisma.artist.create({
      data: {
        id,
        name,
        image,
        gallery,
        content_tr,
        content_en,
        content_edb,
        content_edb_en,
        source,
        isPublished: isPublished || false,
        lastUpdateUser: { userId: user.id, userName: user.name }
      }
    });

    // Log activity
    await logActivity({
      userId: user.id,
      action: "ADMIN_ARTIST_ADD",
      entityType: "ARTIST",
      entityId: artist.id,
      entityName: artist.name,
      isAdmin: true,
    });

    invalidatePublicData('artists', 'books', 'markers');
    return NextResponse.json(artist, { status: 201 });
  } catch (error) {
    console.error('Artist ekleme hatası:', error);
    return NextResponse.json({ error: 'Artist eklenirken bir hata oluştu' }, { status: 500 });
  }
}
