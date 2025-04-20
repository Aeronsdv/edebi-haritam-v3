import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Tüm işaretçileri getir
export async function GET() {
  try {
    const markers = await prisma.marker.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
    
    return NextResponse.json(markers);
  } catch (error) {
    console.error('İşaretçiler alınırken hata oluştu:', error);
    return NextResponse.json(
      { message: 'İşaretçiler alınırken bir hata oluştu.' },
      { status: 500 }
    );
  }
}