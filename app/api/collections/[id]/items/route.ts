import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// Koleksiyona öğe ekle (rota, sanatçı veya eser)
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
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
        id: params.id,
        userId: session.user.id
      }
    });

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    let updateData: any = {};
    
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
        id: params.id
      },
      data: updateData,
      include: {
        routes: true,
        artists: true,
        books: true
      }
    });

    return NextResponse.json(updatedCollection);
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Koleksiyondan öğe kaldır
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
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
        id: params.id,
        userId: session.user.id
      }
    });

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    let updateData: any = {};
    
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
        id: params.id
      },
      data: updateData,
      include: {
        routes: true,
        artists: true,
        books: true
      }
    });

    return NextResponse.json(updatedCollection);
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
