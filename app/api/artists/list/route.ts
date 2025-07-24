import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Tüm sanatçıları getir (sadece ID ve isim)
export async function GET() {
  try {
    const artists = await prisma.artist.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
    
    return NextResponse.json(artists);
  } catch (error) {
    console.error('Sanatçılar alınırken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Sanatçılar alınırken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
