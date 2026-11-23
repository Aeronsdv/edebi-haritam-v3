import { logActivity } from '@/lib/activity-logger';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';

// Admin koleksiyon: görüntüleme, düzenleme, silme (update/delete alt rotaları birleştirildi)

// Admin için koleksiyon detayını getir
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Admin kontrolü
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isAdmin: true }
    });

    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;

    const collection = await prisma.collection.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        routes: {
          include: {
            user: {
              select: {
                name: true,
              }
            },
            _count: {
              select: {
                markers: true,
              },
            },
          },
        },
        artists: {
          include: {
            _count: {
              select: {
                books: true,
              },
            },
          },
        },
        books: {
          include: {
            artist: {
              select: {
                name: true,
              }
            },
          },
        },
        _count: {
          select: {
            routes: true,
            artists: true,
            books: true,
          },
        },
      },
    });

    if (!collection) {
      return NextResponse.json(
        { error: "Koleksiyon bulunamadı" },
        { status: 404 }
      );
    }

    return NextResponse.json(collection);
  } catch (error) {
    console.error("Koleksiyon detay getirme hatası:", error);
    return NextResponse.json(
      { error: "Koleksiyon detayları getirilemedi" },
      { status: 500 }
    );
  }
}

// Admin için koleksiyonu güncelle
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Admin kontrolü
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isAdmin: true }
    });

    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const { title, description } = body;

    if (!title) {
      return NextResponse.json({ error: "Başlık gereklidir" }, { status: 400 });
    }

    // Koleksiyonun var olup olmadığını kontrol et
    const existingCollection = await prisma.collection.findUnique({
      where: { id }
    });

    if (!existingCollection) {
      return NextResponse.json({ error: "Koleksiyon bulunamadı" }, { status: 404 });
    }

    const collection = await prisma.collection.update({
      where: { id },
      data: { title, description },
    });

    // Log activity
    await logActivity({
      userId: session.user.id,
      action: "ADMIN_COLLECTION_EDIT",
      entityType: "COLLECTION",
      entityId: id,
      entityName: title,
      isAdmin: true,
    });

    return NextResponse.json(collection);
  } catch (error) {
    console.error("Koleksiyon güncelleme hatası:", error);
    return NextResponse.json({ error: "Koleksiyon güncellenemedi" }, { status: 500 });
  }
}

// Admin için koleksiyonu sil
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    // Admin kontrolü
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isAdmin: true }
    });

    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;

    // Koleksiyonun var olup olmadığını kontrol et
    const collection = await prisma.collection.findUnique({
      where: { id }
    });

    if (!collection) {
      return NextResponse.json({ error: "Koleksiyon bulunamadı" }, { status: 404 });
    }

    const collectionName = collection.title;

    await prisma.collection.delete({
      where: { id }
    });

    // Log activity
    await logActivity({
      userId: session.user.id,
      action: "ADMIN_COLLECTION_DELETE",
      entityType: "COLLECTION",
      entityId: id,
      entityName: collectionName,
      isAdmin: true,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Koleksiyon silme hatası:", error);
    return NextResponse.json({ error: "Koleksiyon silinemedi" }, { status: 500 });
  }
}
