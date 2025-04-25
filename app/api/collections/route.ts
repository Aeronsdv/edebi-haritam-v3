import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// Koleksiyonları getir
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Search query'i al
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search") || "";

    const collections = await prisma.collection.findMany({
      where: {
        userId: session.user.id,
        OR: [
          { title: { contains: search } },
          { description: { contains: search } }
        ]
      },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        },
        routes: {
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        },
        artists: {
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        },
        books: {
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        }
      }
    });

    return NextResponse.json(collections);
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Yeni koleksiyon oluştur
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { title, description } = body;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const collection = await prisma.collection.create({
      data: {
        title,
        description,
        userId: session.user.id
      }
    });

    return NextResponse.json(collection);
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
