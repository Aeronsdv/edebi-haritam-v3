import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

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
