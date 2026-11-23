import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logActivity } from '@/lib/activity-logger';
import { invalidatePublicData } from '@/lib/public-data';

// Tek marker getir
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    const marker = await prisma.marker.findUnique({
      where: { id },
      include: {
        artist: {
          select: { id: true, name: true },
        },
      },
    });

    if (!marker) {
      return NextResponse.json(
        { message: 'Marker bulunamadı.' },
        { status: 404 }
      );
    }

    return NextResponse.json(marker);
  } catch (error) {
    console.error('Marker alınırken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Marker alınırken bir hata oluştu.' },
      { status: 500 }
    );
  }
}

// Marker sil
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    const markerId = id;

    if (!markerId) {
      return NextResponse.json(
        { message: 'Marker ID gereklidir.' },
        { status: 400 }
      );
    }

    // Get marker info before delete
    const marker = await prisma.marker.findUnique({
      where: { id: markerId },
      select: { title: true }
    });

    // Marker'ı sil
    await prisma.marker.delete({
      where: { id: markerId },
    });

    // Log activity
    if (session?.user?.id && marker) {
      await logActivity({
        userId: session.user.id,
        action: "ADMIN_MARKER_DELETE",
        entityType: "MARKER",
        entityId: markerId,
        entityName: marker.title,
        isAdmin: true,
      });
    }

    invalidatePublicData('artists', 'books', 'markers');
    return NextResponse.json({
      success: true,
      message: 'Marker başarıyla silindi.'
    });
  } catch (error) {
    console.error('Marker silinirken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Marker silinirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}

// Marker güncelle
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    const body = await request.json();
    const { title, description, category, lat, lng, image } = body;

    const updatedMarker = await prisma.marker.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(category !== undefined && { category }),
        ...(lat !== undefined && { lat: parseFloat(lat) }),
        ...(lng !== undefined && { lng: parseFloat(lng) }),
        ...(image !== undefined && { image }),
      },
    });

    if (session?.user?.id) {
      await logActivity({
        userId: session.user.id,
        action: "ADMIN_MARKER_EDIT",
        entityType: "MARKER",
        entityId: id,
        entityName: updatedMarker.title,
        isAdmin: true,
      });
    }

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

