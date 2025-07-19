import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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
