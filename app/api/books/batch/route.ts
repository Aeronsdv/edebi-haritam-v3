import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const idsParam = searchParams.get('ids');
    
    if (!idsParam) {
      return NextResponse.json(
        { error: 'No book IDs provided' },
        { status: 400 }
      );
    }
    
    const ids = idsParam.split(',');
    
    const books = await prisma.book.findMany({
      where: {
        id: {
          in: ids,
        },
        isPublished: true,
      },
      select: {
        id: true,
        name: true,
        image: true,
        content_summary: true,
        artist: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
    
    return NextResponse.json(books);
  } catch (error) {
    console.error('Error fetching books:', error);
    return NextResponse.json(
      { error: 'Failed to fetch books' },
      { status: 500 }
    );
  }
} 