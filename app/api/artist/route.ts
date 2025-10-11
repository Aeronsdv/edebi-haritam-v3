import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Tüm artistleri getirme
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const isPublished = searchParams.get('isPublished');
    const search = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '6');
    const skip = (page - 1) * limit;
    
    // Build where clause
    const whereClause = {
      ...(isPublished === 'true' && { isPublished: true }),
      ...(search && {
        OR: [
          { name: { contains: search } },
          { content_tr: { contains: search } }
        ]
      })
    };
    
    const [artists, total] = await Promise.all([
      prisma.artist.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: {
          name: 'asc'
        },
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
        limit: 6
      },
      error: 'Artistler listelenirken bir hata oluştu' 
    }, { status: 500 });
  }
}
