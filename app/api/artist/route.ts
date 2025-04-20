import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Tüm artistleri getirme
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const isPublished = searchParams.get('isPublished');
    
    const where = isPublished === 'true' ? { isPublished: true } : {};
    
    const posts = await prisma.artist.findMany({
      where,
      include: { books: true }
    });
    
    return NextResponse.json(posts);
  } catch (error) {
    console.error('Artist listeleme hatası:', error);
    return NextResponse.json({ error: 'Artistler listelenirken bir hata oluştu' }, { status: 500 });
  }
}
