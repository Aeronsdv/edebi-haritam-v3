import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

// Tüm artistleri getirme
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const isPublished = searchParams.get('isPublished');
    const search = searchParams.get('search') || '';
    const sortBy = searchParams.get('sortBy') || searchParams.get('sort') || 'a-z';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const skip = (page - 1) * limit;
    
    // Build where clause
    const whereClause: Prisma.ArtistWhereInput = {
      ...(isPublished === 'true' && { isPublished: true }),
      ...(search && {
        OR: [
          { name: { contains: search } },
          { content_tr: { contains: search } }
        ]
      })
    };

    // Build orderBy clause
    let orderBy: Prisma.ArtistOrderByWithRelationInput = { name: 'asc' };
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
      case 'books-desc':
        orderBy = { books: { _count: 'desc' } };
        break;
      case 'a-z':
      case 'name-asc':
      default:
        orderBy = { name: 'asc' };
        break;
    }
    
    const [artists, total] = await Promise.all([
      prisma.artist.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy,
        include: { books: true }
      }),
      prisma.artist.count({
        where: whereClause
      })
    ]);
    
    const totalPages = Math.ceil(total / limit);
    
    return NextResponse.json({
      artists: artists || [],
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
    console.error('Artist listeleme hatası:', error);
    return NextResponse.json({ 
      artists: [],
      pagination: {
        total: 0,
        totalPages: 0,
        currentPage: 1,
        hasMore: false,
        page: 1,
        limit: 12
      },
      error: 'Artistler listelenirken bir hata oluştu' 
    }, { status: 500 });
  }
}
