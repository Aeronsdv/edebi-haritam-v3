import { logActivity } from '@/lib/activity-logger';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/api-gateway/session';
import { invalidatePublicData } from '@/lib/public-data';

// Admin harita noktaları: listeleme, toplu güncelleme, ekleme (eski: POST /api/admin/markers/add)

// Admin için tüm markerları getir
export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    const user = await prisma.user.findUnique({
      where: { id: session?.user?.id },
      select: { isAdmin: true },
    });

    if (!session || !user?.isAdmin) {
      return NextResponse.json(
        { message: 'Bu işlem için admin yetkisine sahip olmanız gerekiyor.' },
        { status: 403 }
      );
    }

    const markers = await prisma.marker.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        artist: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            routes: true,
          },
        },
      },
    });

    return NextResponse.json(markers);
  } catch (error) {
    console.error('Markerlar alınırken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Markerlar alınırken bir hata oluştu.' },
      { status: 500 }
    );
  }
}

// Marker güncelle
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    const user = await prisma.user.findUnique({
      where: { id: session?.user?.id },
      select: { isAdmin: true },
    });

    if (!session || !user?.isAdmin) {
      return NextResponse.json(
        { message: 'Bu işlem için admin yetkisine sahip olmanız gerekiyor.' },
        { status: 403 }
      );
    }

    const { id, ...data } = await request.json();

    if (!id) {
      return NextResponse.json(
        { message: 'Marker ID gereklidir.' },
        { status: 400 }
      );
    }

    const updatedMarker = await prisma.marker.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description,
        lat: parseFloat(data.lat),
        lng: parseFloat(data.lng),
        category: data.category,
        image: data.image || null,
        artistId: data.artistId || null,
      },
    });

    invalidatePublicData('artists', 'books', 'markers');
    return NextResponse.json(updatedMarker);
  } catch (error) {
    console.error('Marker güncellenirken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Marker güncellenirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}

// Yeni işaretçi oluştur
export async function POST(request: NextRequest) {
  // Gateway de denetler; bu ikinci katman rotanın tek başına güvenli kalmasını sağlar.
  const authCheck = await requireAdminSession();
  if (authCheck.error) return authCheck.error;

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
    
    invalidatePublicData('artists', 'books', 'markers');
    return NextResponse.json(marker, { status: 201 });
  } catch (error) {
    console.error('İşaretçi oluşturulurken hata oluştu:', error);
    return NextResponse.json(
      { message: 'İşaretçi oluşturulurken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
