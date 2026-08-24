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
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const skip = (page - 1) * limit;
    
    const where: Prisma.BookWhereInput = {};
    
    if (isPublished === 'true') {
      where.isPublished = true;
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
        include: { artist: true }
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