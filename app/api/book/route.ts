import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

// Kitap Ekleme
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    const {
      id,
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

    // Kitap ekleyelim
    const book = await prisma.book.create({
      data: {
        id,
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
        isPublished: isPublished || false,
        lastUpdateUser: { userId: user.id, userName: user.name }
      }
    });

    // UserStat güncelleyelim
    if (user.userStats.length > 0) {
      await prisma.userStat.update({
        where: { id: user.id },
        data: { eser_duz: { increment: 1 } }
      });
    } else {
      await prisma.userStat.create({
        data: {
          id: user.id,
          eser_duz: 1
        }
      });
    }

    return NextResponse.json(book, { status: 201 });
  } catch (error) {
    console.error('Kitap ekleme hatası:', error);
    return NextResponse.json({ error: 'Kitap eklenirken bir hata oluştu' }, { status: 500 });
  }
}

// Tüm kitapları getirme
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const isPublished = searchParams.get('isPublished');
    const artistId = searchParams.get('artistId');
    
    const where: any = {};
    
    if (isPublished === 'true') {
      where.isPublished = true;
    }
    
    if (artistId) {
      where.artistId = artistId;
    }
    
    const books = await prisma.book.findMany({
      where,
      include: { artist: true }
    });
    
    return NextResponse.json(books);
  } catch (error) {
    console.error('Kitap listeleme hatası:', error);
    return NextResponse.json({ error: 'Kitaplar listelenirken bir hata oluştu' }, { status: 500 });
  }
}