import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canSeeEntry } from "@/lib/community-library";

function serializeWork(work: any, userId: string, isAdmin: boolean) {
  const entries = (work.entries || [])
    .filter((entry: any) => canSeeEntry(entry, userId, isAdmin))
    .map((entry: any) => ({
      ...entry,
      isOwn: entry.authorId === userId,
      canEdit: isAdmin || entry.authorId === userId,
    }));

  return {
    ...work,
    entries,
    entryCount: entries.length,
    isOwn: work.authorId === userId,
    canEdit: isAdmin || work.authorId === userId,
    isFollowing: Array.isArray(work.followers) ? work.followers.some((follow: any) => follow.userId === userId) : false,
    followerCount: work._count?.followers ?? 0,
    followers: undefined,
    _count: undefined,
  };
}

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const isAdmin = session.user.isAdmin || false;

    const works = await (prisma as any).communityLibraryWork.findMany({
      include: {
        author: { select: { id: true, name: true, image: true } },
        entries: {
          include: {
            author: { select: { id: true, name: true, image: true } },
          },
          orderBy: [{ season: "asc" }, { episode: "asc" }, { pageNumber: "asc" }, { createdAt: "desc" }],
        },
        followers: {
          where: { userId },
          select: { userId: true },
        },
        _count: { select: { followers: true } },
      },
      orderBy: [{ updatedAt: "desc" }],
    });

    const visibleWorks = works
      .map((work: any) => serializeWork(work, userId, isAdmin))
      .filter((work: any) => work.entryCount > 0 || work.authorId === userId || isAdmin);

    const userStat = await prisma.userStat.findUnique({
      where: { id: userId },
      select: { communityScore: true },
    });

    return NextResponse.json({
      works: visibleWorks,
      meta: {
        canCreate: true,
        isManager: isAdmin,
        communityScore: userStat?.communityScore ?? 0,
      },
    });
  } catch (error) {
    console.error("Community library GET error:", error);
    return NextResponse.json({ error: "Kütüphane yüklenirken bir hata oluştu." }, { status: 500 });
  }
}
