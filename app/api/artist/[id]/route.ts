import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const artist = await prisma.artist.findUnique({
      where: { id },
      include: { 
        books: true,
        markers: true
      }
    });

    if (!artist) {
      return NextResponse.json({ error: 'Artist bulunamadı' }, { status: 404 });
    }

    return NextResponse.json(artist);
  } catch (error) {
    console.error('Artist getirme hatası:', error);
    return NextResponse.json({ error: 'Artist getirilirken bir hata oluştu' }, { status: 500 });
  }
}
