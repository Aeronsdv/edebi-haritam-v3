import {NextResponse } from 'next/server';
import { getAllMarkers } from '@/lib/public-data';

// Tüm işaretçileri getir
export async function GET() {
  try {
    const markers = await getAllMarkers();
    
    return NextResponse.json(markers);
  } catch (error) {
    console.error('İşaretçiler alınırken hata oluştu:', error);
    return NextResponse.json(
      { message: 'İşaretçiler alınırken bir hata oluştu.' },
      { status: 500 }
    );
  }
}