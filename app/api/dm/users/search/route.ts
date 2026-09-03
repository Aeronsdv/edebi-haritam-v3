import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const q = req.nextUrl.searchParams.get("q")?.trim() || "";

    let users: any[] = [];

    if (q.length > 0) {
      // Search by name
      users = await prisma.user.findMany({
        where: {
          id: { not: userId },
          isBanned: false,
          name: {
            contains: q,
          },
        },
        take: 20,
        select: {
          id: true,
          name: true,
          image: true,
          verified: true,
          bio: true,
        },
      });
    } else {
      // Default: show users that the current user is following or followers
      const followingRelations = await prisma.follow.findMany({
        where: { followerId: userId },
        take: 15,
        orderBy: { createdAt: "desc" },
        include: {
          following: {
            select: {
              id: true,
              name: true,
              image: true,
              verified: true,
              bio: true,
            },
          },
        },
      });

      users = followingRelations.map((f) => f.following);

      // If following list is short, supplement with other active users
      if (users.length < 8) {
        const existingIds = [userId, ...users.map((u) => u.id)];
        const moreUsers = await prisma.user.findMany({
          where: {
            id: { notIn: existingIds },
            isBanned: false,
          },
          take: 10 - users.length,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            name: true,
            image: true,
            verified: true,
            bio: true,
          },
        });
        users = [...users, ...moreUsers];
      }
    }

    // Check follow relationships for all found users
    const userIds = users.map((u) => u.id);
    const [followingList, followerList] = await Promise.all([
      prisma.follow.findMany({
        where: {
          followerId: userId,
          followingId: { in: userIds },
        },
        select: { followingId: true },
      }),
      prisma.follow.findMany({
        where: {
          followerId: { in: userIds },
          followingId: userId,
        },
        select: { followerId: true },
      }),
    ]);

    const followingSet = new Set(followingList.map((f) => f.followingId));
    const followerSet = new Set(followerList.map((f) => f.followerId));

    const mappedUsers = users.map((u) => ({
      id: u.id,
      name: u.name || "İsimsiz kullanıcı",
      image: u.image,
      verified: Boolean(u.verified),
      bio: u.bio,
      isFollowing: followingSet.has(u.id),
      isFollower: followerSet.has(u.id),
    }));

    return NextResponse.json({ users: mappedUsers });
  } catch (error) {
    console.error("DM users search GET error:", error);
    return NextResponse.json({ error: "Kullanıcılar aranırken bir hata oluştu." }, { status: 500 });
  }
}
