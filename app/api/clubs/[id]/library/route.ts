import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canSeeEntry, getClubAccess } from "@/lib/club-library";

function serializeWork(work: any, userId: string, isManager: boolean) {
  const entries = (work.entries || [])
    .filter((entry: any) => canSeeEntry(entry, userId, isManager))
    .map((entry: any) => ({
      ...entry,
      isOwn: entry.authorId === userId,
      canEdit: isManager || entry.authorId === userId,
    }));

  return {
    ...work,
    entries,
    entryCount: entries.length,
    isOwn: work.authorId === userId,
    canEdit: isManager || work.authorId === userId,
    isFollowing: work.authorId !== userId && Array.isArray(work.followers) ? work.followers.some((follow: any) => follow.userId === userId) : false,
    followerCount: work._count?.followers ?? 0,
    followers: undefined,
    _count: undefined,
  };
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const { id } = await params;
    const access = await getClubAccess(id, userId);
    if (!access.ok) return access.response;

    const works = await (prisma as any).clubLibraryWork.findMany({
      where: { clubId: id },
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
      .map((work: any) => serializeWork(work, userId, access.isManager))
      .filter((work: any) => work.entryCount > 0 || work.authorId === userId || access.isManager);

    return NextResponse.json({
      works: visibleWorks,
      meta: {
        canCreate: true,
        isManager: access.isManager,
      },
    });
  } catch (error) {
    console.error("Club library GET error:", error);
    return NextResponse.json({ error: "Kütüphane yüklenirken bir hata oluştu." }, { status: 500 });
  }
}
