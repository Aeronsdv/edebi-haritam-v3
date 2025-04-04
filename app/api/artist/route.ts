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
      where: { email: session.user.email || '' },
      include: { userStats: true }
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

    // UserStat güncelleyelim
    if (user.userStats.length > 0) {
      await prisma.userStat.update({
        where: { id: user.id },
        data: { yazar_duz: { increment: 1 } }
      });
    } else {
      await prisma.userStat.create({
        data: {
          id: user.id,
          yazar_duz: 1
        }
      });
    }

    return NextResponse.json(artist, { status: 201 });
  } catch (error) {
    console.error('Artist ekleme hatası:', error);
    return NextResponse.json({ error: 'Artist eklenirken bir hata oluştu' }, { status: 500 });
  }
}

// Tüm artistleri getirme
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const isPublished = searchParams.get('isPublished');
    
    const where = isPublished === 'true' ? { isPublished: true } : {};
    
    const posts = await prisma.artist.findMany({
      where,
      include: { books: true }
    });
    
    return NextResponse.json(posts);
  } catch (error) {
    console.error('Artist listeleme hatası:', error);
    return NextResponse.json({ error: 'Artistler listelenirken bir hata oluştu' }, { status: 500 });
  }
}
