import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";

// Koleksiyona öğe ekle
export async function POST(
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
    const { type, itemId } = body;

    // Koleksiyonun sahibi veya işbirlikçisi olup olmadığını kontrol et
    const collection = await prisma.collection.findFirst({
      where: { 
        id: id,
        OR: [
          { userId: session.user.id },
          { collaborators: { some: { id: session.user.id } } }
        ]
      }
    });

    if (!collection) {
      return NextResponse.json({ error: "Koleksiyon bulunamadı veya yetkiniz yok" }, { status: 404 });
    }

    let updateData: any = {};

    switch (type) {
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
        return NextResponse.json({ error: "Geçersiz öğe tipi" }, { status: 400 });
    }

    await prisma.collection.update({
      where: { id },
      data: updateData
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Koleksiyona öğe ekleme hatası:", error);
    return NextResponse.json({ error: "Öğe eklenemedi" }, { status: 500 });
  }
}

// Koleksiyondan öğe çıkar
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Unauthorized" }, { status: status || 401 });
    }

    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const itemId = searchParams.get('itemId');

    if (!type || !itemId) {
      return NextResponse.json({ error: "Type ve itemId gereklidir" }, { status: 400 });
    }

    // Koleksiyonun sahibi veya işbirlikçisi olup olmadığını kontrol et
    const collection = await prisma.collection.findFirst({
      where: { 
        id: id,
        OR: [
          { userId: session.user.id },
          { collaborators: { some: { id: session.user.id } } }
        ]
      }
    });

    if (!collection) {
      return NextResponse.json({ error: "Koleksiyon bulunamadı veya yetkiniz yok" }, { status: 404 });
    }

    let updateData: any = {};

    switch (type) {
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
        return NextResponse.json({ error: "Geçersiz öğe tipi" }, { status: 400 });
    }

    await prisma.collection.update({
      where: { id },
      data: updateData
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Koleksiyondan öğe çıkarma hatası:", error);
    return NextResponse.json({ error: "Öğe çıkarılamadı" }, { status: 500 });
  }
}
