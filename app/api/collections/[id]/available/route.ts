import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// Koleksiyona eklenebilecek öğeleri getir
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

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

    let availableItems: any[] = [];

    switch (type) {
      case 'routes':
        availableItems = await prisma.route.findMany({
          where: {
            NOT: {
              collections: {
                some: {
                  id: id
                }
              }
            }
          },
          select: {
            id: true,
            title: true,
            description: true
          }
        });
        break;
      case 'artists':
        availableItems = await prisma.artist.findMany({
          where: {
            NOT: {
              collections: {
                some: {
                  id: id
                }
              }
            }
          },
          select: {
            id: true,
            name: true,
            image: true,
          }
        });
        break;
      case 'books':
        availableItems = await prisma.book.findMany({
          where: {
            NOT: {
              collections: {
                some: {
                  id: id
                }
              }
            }
          },
          select: {
            id: true,
            name: true,
            image: true,
            book_type: true,
            artist: {
              select: {
                name: true
              }
            }
          }
        });
        break;
      default:
        return NextResponse.json({ error: "Geçersiz tip" }, { status: 400 });
    }

    return NextResponse.json(availableItems);
  } catch (error) {
    console.error("Mevcut öğeleri getirme hatası:", error);
    return NextResponse.json({ error: "Öğeler getirilemedi" }, { status: 500 });
  }
}
