import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-logger";

async function getWork(workId: string) {
  return (prisma as any).communityLibraryWork.findUnique({
    where: { id: workId },
    select: { id: true, authorId: true, title: true },
  });
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ workId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { workId } = await params;

    const work = await getWork(workId);
    if (!work) {
      return NextResponse.json({ error: "Seri bulunamadı." }, { status: 404 });
    }


    await (prisma as any).communityLibraryFollow.upsert({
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
    console.error("Community library follow POST error:", error);
    return NextResponse.json({ error: "Seri takip edilirken bir hata oluştu." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ workId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { workId } = await params;

    const work = await getWork(workId);
    if (!work) {
      return NextResponse.json({ error: "Seri bulunamadı." }, { status: 404 });
    }

    await (prisma as any).communityLibraryFollow.deleteMany({
      where: { workId, userId: session.user.id },
    });

    return NextResponse.json({ success: true, isFollowing: false });
  } catch (error) {
    console.error("Community library follow DELETE error:", error);
    return NextResponse.json({ error: "Seri takibi bırakılırken bir hata oluştu." }, { status: 500 });
  }
}
