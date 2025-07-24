import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// Admin için tüm koleksiyonları getir
export async function GET(request: NextRequest) {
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

    // Search query'i al
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search") || "";

    const collections = await prisma.collection.findMany({
      where: {
        OR: [
          { title: { contains: search } },
          { description: { contains: search } },
          { user: { name: { contains: search } } }
        ]
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        _count: {
          select: {
            routes: true,
            artists: true,
            books: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json(collections);
  } catch (error) {
    console.error("Koleksiyonları getirme hatası:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
