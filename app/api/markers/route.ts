import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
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

// Yeni işaretçi oluştur
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { message: 'Yetkilendirme hatası' },
        { status: 401 }
      );
    }
    
    const data = await request.json();
    
    // Gerekli alanların kontrolü
    if (!data.title || !data.description || !data.lat || !data.lng || !data.category) {
      return NextResponse.json(
        { message: 'Tüm zorunlu alanları doldurun.' },
        { status: 400 }
      );
    }
    
    const marker = await prisma.marker.create({
      data: {
        title: data.title,
        description: data.description,
        lat: parseFloat(data.lat),
        lng: parseFloat(data.lng),
        category: data.category,
        image: data.image || null,
      },
    });
    
    return NextResponse.json(marker, { status: 201 });
  } catch (error) {
    console.error('İşaretçi oluşturulurken hata oluştu:', error);
    return NextResponse.json(
      { message: 'İşaretçi oluşturulurken bir hata oluştu.' },
      { status: 500 }
    );
  }
}