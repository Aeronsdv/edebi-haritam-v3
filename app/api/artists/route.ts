import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

// Tüm sanatçıları getirme
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const isPublished = searchParams.get('isPublished');
    const search = searchParams.get('search');
    const limit = searchParams.get('limit');
    const offset = searchParams.get('offset');
    
    const where: Prisma.ArtistWhereInput = {};
    
    if (isPublished === 'true') {
      where.isPublished = true;
    }

    if (search) {
      where.name = { contains: search };
    }
    
    const queryOptions: Prisma.ArtistFindManyArgs = {
      where,
      orderBy: {
        name: 'asc',
      },
      select: {
        id: true,
        name: true,
        image: true,
        views: true,
        createdAt: true,
        updatedAt: true,
        isPublished: true,
      }
    };

    if (limit) {
      queryOptions.take = parseInt(limit);
    }

    if (offset) {
      queryOptions.skip = parseInt(offset);
    }
    
    const artists = await prisma.artist.findMany(queryOptions);
    
    return NextResponse.json(artists);
  } catch (error) {
    console.error('Sanatçı listeleme hatası:', error);
    return NextResponse.json({ error: 'Sanatçılar listelenirken bir hata oluştu' }, { status: 500 });
  }
}

// Yeni sanatçı oluşturma
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    const {
      id,
      name,
      image,
      gallery,
      content_tr,
      content_en,
      content_edb,
      content_edb_en,
      source,
      isPublished = false
    } = body;

    if (!id || !name) {
      return NextResponse.json(
        { error: 'Sanatçı ID\'si ve adı gerekli' },
        { status: 400 }
      );
    }

    // Yeni sanatçıyı oluştur
    const newArtist = await prisma.artist.create({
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
        isPublished,
      }
    });

    return NextResponse.json(newArtist, { status: 201 });
  } catch (error) {
    console.error('Sanatçı oluşturma hatası:', error);
    
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return NextResponse.json(
          { error: 'Bu ID\'de bir sanatçı zaten mevcut' },
          { status: 400 }
        );
      }
    }
    
    return NextResponse.json(
      { error: 'Sanatçı oluşturulurken bir hata oluştu' },
      { status: 500 }
    );
  }
}