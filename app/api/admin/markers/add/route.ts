import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logActivity } from '@/lib/activity-logger';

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
        artistId: data.artistId || null, // Artist ID eklendi
      },
    });

    // Get user id for logging
    const user = await prisma.user.findUnique({
      where: { email: session.user.email || '' },
      select: { id: true }
    });

    if (user) {
      await logActivity({
        userId: user.id,
        action: "ADMIN_MARKER_ADD",
        entityType: "MARKER",
        entityId: marker.id,
        entityName: marker.title,
        isAdmin: true,
      });
    }
    
    return NextResponse.json(marker, { status: 201 });
  } catch (error) {
    console.error('İşaretçi oluşturulurken hata oluştu:', error);
    return NextResponse.json(
      { message: 'İşaretçi oluşturulurken bir hata oluştu.' },
      { status: 500 }
    );
  }
}