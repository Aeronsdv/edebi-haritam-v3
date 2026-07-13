import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    const collection = await prisma.collection.findUnique({
      where: {
        id: id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          }
        },
        collaborators: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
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
    console.error("Koleksiyon getirme hatası:", error);
    return NextResponse.json(
      { error: "Koleksiyon bilgileri getirilemedi" },
      { status: 500 }
    );
  }
}

// Koleksiyonu güncelle
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Unauthorized" }, { status: status || 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const { title, description, banner, bannerPosition } = body;

    if (!title) {
      return NextResponse.json({ error: "Başlık gereklidir" }, { status: 400 });
    }

    // Koleksiyonun sahibi veya işbirlikçisi olup olmadığını kontrol et
    const existingCollection = await prisma.collection.findFirst({
      where: { 
        id: id,
        OR: [
          { userId: session.user.id },
          { collaborators: { some: { id: session.user.id } } }
        ]
      }
    });

    if (!existingCollection) {
      return NextResponse.json({ error: "Koleksiyon bulunamadı veya düzenleme yetkiniz yok" }, { status: 404 });
    }

    const collection = await prisma.collection.update({
      where: { id },
      data: { 
        title, 
        description,
        banner: banner !== undefined ? (banner === '' ? null : banner) : undefined,
        bannerPosition: bannerPosition !== undefined ? (bannerPosition === '' ? null : String(bannerPosition)) : undefined
      },
    });

    // Log activity
    await logActivity({
      userId: session.user.id,
      action: "USER_COLLECTION_EDIT",
      entityType: "COLLECTION",
      entityId: id,
      entityName: title,
    });

    return NextResponse.json(collection);
  } catch (error) {
    console.error("Koleksiyon güncelleme hatası:", error);
    return NextResponse.json({ error: "Koleksiyon güncellenemedi" }, { status: 500 });
  }
}

// Koleksiyonu sil
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Yetkisiz erişim" }, { status: status || 401 });
    }

    const { id } = await context.params;

    // Koleksiyonun sahibi olup olmadığını kontrol et
    const collection = await prisma.collection.findUnique({
      where: { 
        id: id,
        userId: session.user.id 
      }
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
      action: "USER_COLLECTION_DELETE",
      entityType: "COLLECTION",
      entityId: id,
      entityName: collectionName,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Koleksiyon silme hatası:", error);
    return NextResponse.json({ error: "Koleksiyon silinemedi" }, { status: 500 });
  }
}
