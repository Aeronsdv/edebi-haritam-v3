import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const idsParam = searchParams.get('ids');
    
    if (!idsParam) {
      return NextResponse.json(
        { error: 'No artist IDs provided' },
        { status: 400 }
      );
    }
    
    const ids = idsParam.split(',');
    
    const artists = await prisma.artist.findMany({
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
        content_tr: true,
      },
    });
    
    return NextResponse.json(artists);
  } catch (error) {
    console.error('Error fetching artists:', error);
    return NextResponse.json(
      { error: 'Failed to fetch artists' },
      { status: 500 }
    );
  }
} 