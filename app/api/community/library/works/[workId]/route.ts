import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deductCommunityLibraryUserPointsTx, LIBRARY_WORK_DELETE_USER_POINTS } from "@/lib/community-library";
import { logActivity } from "@/lib/activity-logger";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ workId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { workId } = await params;
    const isAdmin = session.user.isAdmin || false;

    const work = await (prisma as any).communityLibraryWork.findUnique({
      where: { id: workId },
      select: { id: true, authorId: true, title: true, category: true },
    });

    if (!work) {
      return NextResponse.json({ error: "Eser bulunamadı." }, { status: 404 });
    }

    if (!isAdmin && work.authorId !== session.user.id) {
      return NextResponse.json({ error: "Bu eseri silme yetkiniz yok." }, { status: 403 });
    }

    await (prisma as any).$transaction(async (tx: any) => {
      await tx.communityLibraryWork.delete({
        where: { id: workId },
      });

      await deductCommunityLibraryUserPointsTx(tx, work.authorId, LIBRARY_WORK_DELETE_USER_POINTS);
    });

    // Log the activity
    await logActivity({
      userId: session.user.id,
      action: "USER_LIBRARY_WORK_DELETE",
      entityType: "LIBRARY_WORK",
      entityId: workId,
      entityName: work.title,
    });

    // Daily task rollback
    try {
      const { decrementDailyTask } = await import("@/lib/daily-tasks");
      await decrementDailyTask(work.authorId, "POST");
      if (work.category === "POETRY" || work.category === "ESSAY") {
        await decrementDailyTask(work.authorId, "POST_POEM");
      } else if (work.category === "REVIEW") {
        await decrementDailyTask(work.authorId, "POST_REVIEW");
      }
    } catch (taskErr) {
      console.error("Daily task decrement error for library work delete:", taskErr);
    }

    return NextResponse.json({ success: true, pointsDeducted: LIBRARY_WORK_DELETE_USER_POINTS });
  } catch (error) {
    console.error("Community library work DELETE error:", error);
    return NextResponse.json({ error: "Eser silinirken bir hata oluştu." }, { status: 500 });
  }
}
