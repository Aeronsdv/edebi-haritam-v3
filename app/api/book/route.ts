import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Tüm kitapları getirme
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const isPublished = searchParams.get('isPublished');
    const artistId = searchParams.get('artistId');
    
    const where: any = {};
    
    if (isPublished === 'true') {
      where.isPublished = true;
    }
    
    if (artistId) {
      where.artistId = artistId;
    }
    
    const books = await prisma.book.findMany({
      where,
      include: { artist: true }
    });
    
    return NextResponse.json(books);
  } catch (error) {
    console.error('Kitap listeleme hatası:', error);
    return NextResponse.json({ error: 'Kitaplar listelenirken bir hata oluştu' }, { status: 500 });
  }
}