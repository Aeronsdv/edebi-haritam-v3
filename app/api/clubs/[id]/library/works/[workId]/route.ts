import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deductClubLibraryUserPointsTx, getClubAccess, LIBRARY_WORK_DELETE_USER_POINTS } from "@/lib/club-library";
import { logActivity } from "@/lib/activity-logger";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; workId: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id, workId } = await params;
    const access = await getClubAccess(id, session.user.id);
    if (!access.ok) return access.response;

    const work = await (prisma as any).clubLibraryWork.findUnique({
      where: { id: workId },
      select: { id: true, clubId: true, authorId: true, title: true, category: true },
    });

    if (!work || work.clubId !== id) {
      return NextResponse.json({ error: "Eser bulunamadı." }, { status: 404 });
    }

    if (!access.isManager && work.authorId !== session.user.id) {
      return NextResponse.json({ error: "Bu eseri silme yetkiniz yok." }, { status: 403 });
    }

    await (prisma as any).$transaction(async (tx: any) => {
      await tx.clubLibraryWork.delete({
        where: { id: workId },
      });

      await deductClubLibraryUserPointsTx(tx, id, work.authorId, LIBRARY_WORK_DELETE_USER_POINTS);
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
      console.error("Daily task decrement error for club work delete:", taskErr);
    }

    return NextResponse.json({ success: true, pointsDeducted: LIBRARY_WORK_DELETE_USER_POINTS });
  } catch (error) {
    console.error("Club library work DELETE error:", error);
    return NextResponse.json({ error: "Eser silinirken bir hata oluştu." }, { status: 500 });
  }
}
