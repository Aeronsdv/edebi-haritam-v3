import { NextRequest, NextResponse } from 'next/server';
import { getArtistDetail } from '@/lib/public-data';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const artist = await getArtistDetail(id);

    if (!artist) {
      return NextResponse.json({ error: 'Artist bulunamadı' }, { status: 404 });
    }

    return NextResponse.json(artist);
  } catch (error) {
    console.error('Artist getirme hatası:', error);
    return NextResponse.json({ error: 'Artist getirilirken bir hata oluştu' }, { status: 500 });
  }
}
