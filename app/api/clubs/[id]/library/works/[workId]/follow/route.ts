import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClubAccess } from "@/lib/club-library";
import { logActivity } from "@/lib/activity-logger";

async function getWorkForClub(workId: string, clubId: string) {
  return (prisma as any).clubLibraryWork.findUnique({
    where: { id: workId },
    select: { id: true, clubId: true, authorId: true, title: true },
  });
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string; workId: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id, workId } = await params;
    const access = await getClubAccess(id, session.user.id);
    if (!access.ok) return access.response;

    const work = await getWorkForClub(workId, id);
    if (!work || work.clubId !== id) {
      return NextResponse.json({ error: "Seri bulunamadı." }, { status: 404 });
    }


    await (prisma as any).clubLibraryFollow.upsert({
      where: { workId_userId: { workId, userId: session.user.id } },
      update: {},
      create: { workId, userId: session.user.id },
    });

    // Log the activity
    await logActivity({
      userId: session.user.id,
      action: "USER_LIBRARY_FOLLOW",
      entityType: "LIBRARY_WORK",
      entityId: workId,
      entityName: work.title,
    });

    return NextResponse.json({ success: true, isFollowing: true });
  } catch (error) {
    console.error("Club library follow POST error:", error);
    return NextResponse.json({ error: "Seri takip edilirken bir hata oluştu." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; workId: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id, workId } = await params;
    const access = await getClubAccess(id, session.user.id);
    if (!access.ok) return access.response;

    const work = await getWorkForClub(workId, id);
    if (!work || work.clubId !== id) {
      return NextResponse.json({ error: "Seri bulunamadı." }, { status: 404 });
    }

    await (prisma as any).clubLibraryFollow.deleteMany({
      where: { workId, userId: session.user.id },
    });

    return NextResponse.json({ success: true, isFollowing: false });
  } catch (error) {
    console.error("Club library follow DELETE error:", error);
    return NextResponse.json({ error: "Seri takibi bırakılırken bir hata oluştu." }, { status: 500 });
  }
}
