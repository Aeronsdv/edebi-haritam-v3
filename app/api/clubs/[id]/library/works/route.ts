import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClubAccess, isLibraryCategory } from "@/lib/club-library";
import { logActivity } from "@/lib/activity-logger";

const categoryLabels: Record<string, string> = {
  POETRY: "Şiir Defteri",
  STORY: "Hikaye",
  NOVEL: "Roman",
  ESSAY: "Deneme",
  REVIEW: "İnceleme",
};

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id } = await params;
    const access = await getClubAccess(id, session.user.id);
    if (!access.ok) return access.response;

    const body = await req.json();
    const category = body.category;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const reviewedSubject = typeof body.reviewedSubject === "string" ? body.reviewedSubject.trim() : "";

    if (!isLibraryCategory(category)) {
      return NextResponse.json({ error: "Geçerli bir kategori seçmelisiniz." }, { status: 400 });
    }

    if (category === "POETRY") {
      const existing = await (prisma as any).clubLibraryWork.findFirst({
        where: { clubId: id, authorId: session.user.id, category },
      });

      if (existing) {
        return NextResponse.json({ success: true, work: existing });
      }
    }

    const resolvedTitle = title || (category === "POETRY" ? `${session.user.name || "Şair"} - Şiir Defteri` : categoryLabels[category]);
    if (resolvedTitle.length < 3 || resolvedTitle.length > 120) {
      return NextResponse.json({ error: "Başlık 3-120 karakter arasında olmalı." }, { status: 400 });
    }

    if (description.length > 280) {
      return NextResponse.json({ error: "Açıklama en fazla 280 karakter olabilir." }, { status: 400 });
    }

    const work = await (prisma as any).clubLibraryWork.create({
      data: {
        clubId: id,
        authorId: session.user.id,
        category,
        title: resolvedTitle,
        description: description || null,
        reviewedSubject: category === "REVIEW" ? reviewedSubject || null : null,
      },
    });

    // Log the activity
    await logActivity({
      userId: session.user.id,
      action: "USER_LIBRARY_WORK_CREATE",
      entityType: "LIBRARY_WORK",
      entityId: work.id,
      entityName: work.title,
    });

    // Daily task progress
    try {
      const { progressDailyTask } = await import("@/lib/daily-tasks");
      await progressDailyTask(session.user.id, "POST");
      if (category === "POETRY" || category === "ESSAY") {
        await progressDailyTask(session.user.id, "POST_POEM");
      } else if (category === "REVIEW") {
        await progressDailyTask(session.user.id, "POST_REVIEW");
      }
    } catch (taskErr) {
      console.error("Daily task error for club library work create:", taskErr);
    }

    // Achievement tracking
    try {
      const { AchievementManager } = await import("@/lib/achievements/manager");
      await AchievementManager.trackEvent(session.user.id, 'PUBLISH_LIBRARY_WORK');
    } catch (achErr) {
      console.error("Achievement track error for PUBLISH_LIBRARY_WORK:", achErr);
    }

    return NextResponse.json({ success: true, work }, { status: 201 });
  } catch (error) {
    console.error("Club library work POST error:", error);
    return NextResponse.json({ error: "Eser oluşturulurken bir hata oluştu." }, { status: 500 });
  }
}
