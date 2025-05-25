import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Tek bir kitap getirme
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    
    const book = await prisma.book.findUnique({
      where: { id },
      include: { artist: true }
    });

    if (!book) {
      return NextResponse.json({ error: 'Kitap bulunamadı' }, { status: 404 });
    }

    return NextResponse.json(book);
  } catch (error) {
    console.error('Kitap getirme hatası:', error);
    return NextResponse.json({ error: 'Kitap getirilirken bir hata oluştu' }, { status: 500 });
  }
}