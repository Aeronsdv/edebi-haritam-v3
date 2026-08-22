import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  awardCommunityLibraryUserPointsTx,
  calculateLibraryEntryCreatePoints,
  getPublishData,
  getRecentCommunityLibraryEntryCount,
  saveCommunityLibraryFile,
} from "@/lib/community-library";
import { createNotificationsForUsers, notifyFollowersAboutPublish } from "@/lib/notifications";
import { logActivity } from "@/lib/activity-logger";

function toPositiveInt(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 999) return null;
  return parsed;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ workId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const { workId } = await params;

    const work = await (prisma as any).communityLibraryWork.findUnique({
      where: { id: workId },
      select: { id: true, authorId: true, category: true, title: true },
    });

    if (!work) {
      return NextResponse.json({ error: "Eser bulunamadı." }, { status: 404 });
    }

    if (work.authorId !== userId) {
      return NextResponse.json({ error: "Bu esere sadece sahibi bölüm veya sayfa ekleyebilir." }, { status: 403 });
    }

    const formData = await req.formData();
    const title = typeof formData.get("title") === "string" ? String(formData.get("title")).trim() : "";
    const description = typeof formData.get("description") === "string" ? String(formData.get("description")).trim() : "";
    const content = typeof formData.get("content") === "string" ? String(formData.get("content")).trim() : "";
    const season = toPositiveInt(formData.get("season"));
    const episode = toPositiveInt(formData.get("episode"));
    const publishData = getPublishData(formData.get("status"), formData.get("publishedAt"));

    if ("error" in publishData) {
      return NextResponse.json({ error: publishData.error }, { status: 400 });
    }

    if (title.length < 3 || title.length > 120) {
      return NextResponse.json({ error: "Başlık 3-120 karakter arasında olmalı." }, { status: 400 });
    }

    if (description.length > 280) {
      return NextResponse.json({ error: "Açıklama en fazla 280 karakter olabilir." }, { status: 400 });
    }

    if (content.length < 20 || content.length > 12000) {
      return NextResponse.json({ error: "İçerik 20-12000 karakter arasında olmalı." }, { status: 400 });
    }

    if ((work.category === "STORY" || work.category === "NOVEL") && (!season || !episode)) {
      return NextResponse.json({ error: "Hikaye ve roman için sezon ve bölüm numarası gerekli." }, { status: 400 });
    }

    if (work.category === "STORY" || work.category === "NOVEL") {
      const existingEpisode = await (prisma as any).communityLibraryEntry.findFirst({
        where: { workId, season, episode },
        select: { id: true },
      });

      if (existingEpisode) {
        return NextResponse.json({ error: "Bu sezon ve bölüm zaten var. Düzenlemek için bölüm listesinden seçmelisiniz." }, { status: 409 });
      }
    }

    const file = formData.get("file");
    const fileMeta = await saveCommunityLibraryFile(file instanceof File ? file : null);

    const pageNumber =
      work.category === "POETRY"
        ? ((await (prisma as any).communityLibraryEntry.aggregate({
            where: { workId },
            _max: { pageNumber: true },
          }))._max.pageNumber || 0) + 1
        : null;

    let awardedUserPoints = 0;

    const entry = await (prisma as any).$transaction(async (tx: any) => {
      const recentEntryCount = await getRecentCommunityLibraryEntryCount(tx, userId);
      const userPoints = calculateLibraryEntryCreatePoints(recentEntryCount);
      awardedUserPoints = userPoints;

      const createdEntry = await tx.communityLibraryEntry.create({
        data: {
          workId,
          authorId: userId,
          title,
          description: description || null,
          content,
          season: work.category === "STORY" || work.category === "NOVEL" ? season : null,
          episode: work.category === "STORY" || work.category === "NOVEL" ? episode : null,
          pageNumber,
          status: publishData.status,
          publishedAt: publishData.publishedAt,
          ...(fileMeta || {}),
        },
        include: {
          author: { select: { id: true, name: true, image: true } },
        },
      });

      await tx.communityLibraryWork.update({
        where: { id: workId },
        data: { updatedAt: new Date() },
      });

      await awardCommunityLibraryUserPointsTx(tx, userId, userPoints);

      return createdEntry;
    });

    const isPublishedNow =
      entry.status === "PUBLISHED" &&
      (!entry.publishedAt || new Date(entry.publishedAt).getTime() <= Date.now());

    if (isPublishedNow) {
      const followers = await (prisma as any).communityLibraryFollow.findMany({
        where: { workId, userId: { not: userId } },
        select: { userId: true },
      });

      await createNotificationsForUsers({
        userIds: followers.map((follower: any) => follower.userId),
        title: `${work.title} için yeni içerik`,
        message: `${entry.title} yayınlandı.`,
        url: `/topluluk/kutuphane`
      });

      // Notify followed user's followers
      try {
        const creatorName = entry.author?.name || session.user.name || "Bir kullanıcı";
        await notifyFollowersAboutPublish({
          creatorId: userId,
          creatorName,
          entityType: "library_entry",
          entityTitle: entry.title,
          url: `/topluluk/kutuphane`
        });
      } catch (notifErr) {
        console.error("Failed to notify followers about library entry:", notifErr);
      }
    }

    // Log the activity
    await logActivity({
      userId,
      action: "USER_LIBRARY_ENTRY_CREATE",
      entityType: "LIBRARY_ENTRY",
      entityId: entry.id,
      entityName: entry.title,
    });

    // Daily task progress
    try {
      const { progressDailyTask } = await import("@/lib/daily-tasks");
      await progressDailyTask(userId, "POST");
      if (work.category === "POETRY" || work.category === "ESSAY") {
        await progressDailyTask(userId, "POST_POEM");
      } else if (work.category === "REVIEW") {
        await progressDailyTask(userId, "POST_REVIEW");
      }
    } catch (taskErr) {
      console.error("Daily task error for library entry:", taskErr);
    }

    // Achievement tracking
    try {
      const { AchievementManager } = await import("@/lib/achievements/manager");
      await AchievementManager.trackEvent(userId, 'PUBLISH_LIBRARY_ENTRY');
    } catch (achErr) {
      console.error("Achievement track error for PUBLISH_LIBRARY_ENTRY:", achErr);
    }

    return NextResponse.json({ success: true, entry, pointsAwarded: awardedUserPoints }, { status: 201 });
  } catch (error) {
    console.error("Community library entry POST error:", error);
    const message = error instanceof Error ? error.message : "İçerik eklenirken bir hata oluştu.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
