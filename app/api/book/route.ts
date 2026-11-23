import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

// Tüm kitapları getirme
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const isPublished = searchParams.get('isPublished');
    const artistId = searchParams.get('artistId');
    const search = searchParams.get('search') || '';
    const sortBy = searchParams.get('sortBy') || searchParams.get('sort') || 'a-z';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '12') || 12));
    const skip = (page - 1) * limit;
    
    const where: Prisma.BookWhereInput = {};
    
    if (isPublished === 'true') {
      where.isPublished = true;
    } else if (isPublished === 'false') {
      where.isPublished = false;
    }
    
    if (artistId) {
      where.artistId = artistId;
    }

    // Add search functionality
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { content: { contains: search } },
        { artist: { name: { contains: search } } }
      ];
    }

    // Tür filtresi: virgülle ayrılmış anahtar kelimelerden biri book_type içinde geçmeli
    const type = searchParams.get('type');
    if (type) {
      const keys = type.split(',').map((k) => k.trim()).filter(Boolean);
      if (keys.length) {
        where.AND = [{ OR: keys.map((k) => ({ book_type: { contains: k } })) }];
      }
    }

    // Build orderBy clause
    let orderBy: Prisma.BookOrderByWithRelationInput = { name: 'asc' };
    switch (sortBy) {
      case 'z-a':
      case 'name-desc':
        orderBy = { name: 'desc' };
        break;
      case 'popular':
      case 'views-desc':
        orderBy = { views: 'desc' };
        break;
      case 'newest':
      case 'date-desc':
        orderBy = { createdAt: 'desc' };
        break;
      case 'oldest':
      case 'date-asc':
        orderBy = { createdAt: 'asc' };
        break;
      case 'artist-asc':
        orderBy = { artist: { name: 'asc' } };
        break;
      case 'a-z':
      case 'name-asc':
      default:
        orderBy = { name: 'asc' };
        break;
    }
    
    const [books, total] = await Promise.all([
      prisma.book.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        // Liste kartları için: kısa özet alanları ve sanatçının yalnızca adı/görseli.
        // Eserin tüm bölümleri (eleştiri, edebî kişilik vb.) detay ucundadır: /api/book/[id]
        select: {
          id: true,
          name: true,
          image: true,
          content: true,
          content_info: true,
          content_summary: true,
          book_type: true,
          book_date: true,
          isPublished: true,
          views: true,
          createdAt: true,
          updatedAt: true,
          artistId: true,
          artist: { select: { id: true, name: true, image: true } },
        },
      }),
      prisma.book.count({
        where
      })
    ]);
    
    const totalPages = Math.ceil(total / limit);
    
    return NextResponse.json({
      books: books || [],
      pagination: {
        total,
        totalPages,
        currentPage: page,
        hasMore: page < totalPages,
        page,
        limit
      }
    });
  } catch (error) {
    console.error('Kitap listeleme hatası:', error);
    return NextResponse.json({ 
      books: [],
      pagination: {
        total: 0,
        totalPages: 0,
        currentPage: 1,
        hasMore: false,
        page: 1,
        limit: 12
      },
      error: 'Kitaplar listelenirken bir hata oluştu' 
    }, { status: 500 });
  }
}