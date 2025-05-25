import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

type CollectionUpdateData = {
  routes?: {
    connect?: { id: string };
    disconnect?: { id: string };
  };
  artists?: {
    connect?: { id: string };
    disconnect?: { id: string };
  };
  books?: {
    connect?: { id: string };
    disconnect?: { id: string };
  };
};

// Koleksiyona öğe ekle (rota, sanatçı veya eser)
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { itemType, itemId } = body;

    if (!itemType || !itemId) {
      return NextResponse.json({ error: "Item type and ID are required" }, { status: 400 });
    }

    // Koleksiyonun kullanıcıya ait olduğunu kontrol et
    const collection = await prisma.collection.findUnique({
      where: {
        id,
        userId: session.user.id
      }
    });

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    let updateData: CollectionUpdateData = {};
    
    switch (itemType) {
      case 'route':
        updateData = {
          routes: {
            connect: { id: itemId }
          }
        };
        break;
      case 'artist':
        updateData = {
          artists: {
            connect: { id: itemId }
          }
        };
        break;
      case 'book':
        updateData = {
          books: {
            connect: { id: itemId }
          }
        };
        break;
      default:
        return NextResponse.json({ error: "Invalid item type" }, { status: 400 });
    }

    const updatedCollection = await prisma.collection.update({
      where: {
        id
      },
      data: updateData,
      include: {
        routes: true,
        artists: true,
        books: true
      }
    });

    return NextResponse.json(updatedCollection);
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Koleksiyondan öğe kaldır
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { itemType, itemId } = body;

    if (!itemType || !itemId) {
      return NextResponse.json({ error: "Item type and ID are required" }, { status: 400 });
    }

    // Koleksiyonun kullanıcıya ait olduğunu kontrol et
    const collection = await prisma.collection.findUnique({
      where: {
        id,
        userId: session.user.id
      }
    });

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    let updateData: CollectionUpdateData = {};
    
    switch (itemType) {
      case 'route':
        updateData = {
          routes: {
            disconnect: { id: itemId }
          }
        };
        break;
      case 'artist':
        updateData = {
          artists: {
            disconnect: { id: itemId }
          }
        };
        break;
      case 'book':
        updateData = {
          books: {
            disconnect: { id: itemId }
          }
        };
        break;
      default:
        return NextResponse.json({ error: "Invalid item type" }, { status: 400 });
    }

    const updatedCollection = await prisma.collection.update({
      where: {
        id
      },
      data: updateData,
      include: {
        routes: true,
        artists: true,
        books: true
      }
    });

    return NextResponse.json(updatedCollection);
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
