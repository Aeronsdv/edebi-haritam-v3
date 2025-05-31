import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

// Artist Ekleme
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    const { id, name, image, gallery, content_tr, content_en, content_edb, content_edb_en, map, source, isPublished } = await req.json();

    // User bilgilerini alalım
    const user = await prisma.user.findUnique({
      where: { email: session.user.email || '' }
    });

    if (!user) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 });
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
        map,
        source,
        isPublished: isPublished || false,
        lastUpdateUser: { userId: user.id, userName: user.name }
      }
    });

    return NextResponse.json(artist, { status: 201 });
  } catch (error) {
    console.error('Artist ekleme hatası:', error);
    return NextResponse.json({ error: 'Artist eklenirken bir hata oluştu' }, { status: 500 });
  }
}