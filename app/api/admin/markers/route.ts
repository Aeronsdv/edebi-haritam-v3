import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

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

    return NextResponse.json(updatedMarker);
  } catch (error) {
    console.error('Marker güncellenirken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Marker güncellenirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
