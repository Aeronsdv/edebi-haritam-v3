import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { AchievementManager } from "@/lib/achievements/manager";
import { logActivity } from "@/lib/activity-logger";
import { notifyFollowersAboutPublish } from "@/lib/notifications";

// Koleksiyonları getir
export async function GET(request: NextRequest) {  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Search query'i ve pagination parametrelerini al
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "6");
    const skip = (page - 1) * limit;

    const whereClause = {
      AND: [
        {
          OR: [
            { userId: session.user.id },
            { collaborators: { some: { id: session.user.id } } }
          ]
        },
        ...(search ? [{
          OR: [
            { title: { contains: search } },
            { description: { contains: search } }
          ]
        }] : [])
      ]
    };

    // Toplam sayıyı al
    const totalCount = await prisma.collection.count({
      where: whereClause
    });

    const collections = await prisma.collection.findMany({
      where: whereClause,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        user: {
          select: {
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
      }
    });

    const hasMore = skip + collections.length < totalCount;

    return NextResponse.json({
      collections,
      pagination: {
        page,
        limit,
        totalCount,
        hasMore,
        totalPages: Math.ceil(totalCount / limit)
      }
    });
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Yeni koleksiyon oluştur
export async function POST(request: NextRequest) {  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Unauthorized" }, { status: status || 401 });
    }

    const body = await request.json();
    const { title, description, banner, bannerPosition, bookIds, artistIds } = body;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const collection = await prisma.collection.create({
      data: {
        title,
        description,
        banner: banner || null,
        bannerPosition: bannerPosition || null,
        userId: session.user.id,
        ...(Array.isArray(bookIds) && bookIds.length > 0
          ? { books: { connect: bookIds.map((id: string) => ({ id })) } }
          : {}),
        ...(Array.isArray(artistIds) && artistIds.length > 0
          ? { artists: { connect: artistIds.map((id: string) => ({ id })) } }
          : {}),
      }
    });

    // Track achievement
    await AchievementManager.trackEvent(session.user.id, 'CREATE_COLLECTION');

    // Log activity
    await logActivity({
      userId: session.user.id,
      action: "USER_COLLECTION_ADD",
      entityType: "COLLECTION",
      entityId: collection.id,
      entityName: title,
    });

    // Notify followers
    try {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { name: true }
      });
      await notifyFollowersAboutPublish({
        creatorId: session.user.id,
        creatorName: user?.name || session.user.name || "Bir kullanıcı",
        entityType: "collection",
        entityTitle: title,
        url: `/koleksiyonlar/${collection.id}`
      });
    } catch (notifErr) {
      console.error("Failed to notify followers about collection:", notifErr);
    }

    return NextResponse.json(collection);
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
