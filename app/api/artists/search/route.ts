import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q');
    
    if (!query || query.trim().length < 2) {
      return NextResponse.json(
        { error: 'Search query must be at least 2 characters' },
        { status: 400 }
      );
    }
    
    const artists = await prisma.artist.findMany({
      where: {
        name: {
          contains: query,
        },
        isPublished: true,
      },
      select: {
        id: true,
        name: true,
        image: true,
        content_tr: true,
      },
      orderBy: {
        name: 'asc',
      },
      take: 10,
    });
    
    return NextResponse.json(artists);
  } catch (error) {
    console.error('Error searching artists:', error);
    return NextResponse.json(
      { error: 'Failed to search artists' },
      { status: 500 }
    );
  }
} 