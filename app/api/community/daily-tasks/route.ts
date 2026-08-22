import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getDailyTasks,
  progressDailyTask,
  updateLoginStreak,
  TASK_TITLE_FALLBACKS,
} from "@/lib/daily-tasks";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;

    // 1. Update streak & trigger LOGIN task
    await updateLoginStreak(userId);
    await progressDailyTask(userId, "LOGIN", 1);

    // Passive check for PROFILE_COMPLETE achievement
    try {
      const { AchievementManager } = await import("@/lib/achievements/manager");
      await AchievementManager.trackEvent(userId, "PROFILE_COMPLETE");
    } catch {
      // ignore
    }

    // 2. Fetch full daily tasks payload
    const dailyData = await getDailyTasks(userId);

    // 3. Fetch community statistics in parallel
    const [totalUsers, totalBooks, bookViews, artistViews, postViews] = await Promise.all([
      prisma.user.count(),
      prisma.book.count(),
      prisma.book.aggregate({ _sum: { views: true } }),
      prisma.artist.aggregate({ _sum: { views: true } }),
      prisma.communityPost.aggregate({ _sum: { views: true } }),
    ]);

    const totalViews =
      (bookViews._sum.views ?? 0) + (artistViews._sum.views ?? 0) + (postViews._sum.views ?? 0);

    const formatTask = (t: any) => {
      const fallback = TASK_TITLE_FALLBACKS[t.taskType] || {};
      const title = t.title || t.template?.title || fallback.title || t.taskType;
      const description = t.description || t.template?.description || fallback.description || "";
      const actionUrl = t.actionUrl || t.template?.actionUrl || fallback.actionUrl || "/topluluk";
      const actionLabel = t.actionLabel || t.template?.actionLabel || fallback.actionLabel || "Göreve Git";
      const icon = t.icon || t.template?.icon || fallback.icon || "Sparkles";
      const category = t.category || t.template?.category || fallback.category || "COMMUNITY";
      const points = t.points || t.template?.points || fallback.points || 10;
      const target = t.target || t.template?.target || fallback.target || 1;
      const isPinned =
        t.isPinned ??
        t.template?.isPinned ??
        fallback.isPinned ??
        (t.taskType === "LOGIN" || t.taskType === "QUIZ" || t.taskType === "POST");

      return {
        id: t.id,
        taskType: t.taskType,
        title,
        description,
        category,
        actionUrl,
        actionLabel,
        icon,
        progress: Math.round((t.progress / target) * 100),
        rawProgress: t.progress,
        target,
        progressLabel: `${t.progress}/${target}`,
        points,
        completed: t.completed,
        claimed: t.claimed,
        isPinned,
      };
    };

    return NextResponse.json({
      success: true,
      tasks: dailyData.tasks.map(formatTask),
      pinnedTasks: dailyData.pinnedTasks.map(formatTask),
      otherTasks: dailyData.otherTasks.map(formatTask),
      completedCount: dailyData.completedCount,
      totalCount: dailyData.totalCount,
      overallPercentage: dailyData.overallPercentage,
      streak: dailyData.streak,
      isChestClaimed: dailyData.isChestClaimed,
      canClaimChest: dailyData.canClaimChest,
      allCompleted: dailyData.allCompleted,
      chestPoints: dailyData.chestPoints,
      communityScore: dailyData.communityScore,
      userScore: dailyData.userScore,
      secondsUntilMidnight: dailyData.secondsUntilMidnight,
      stats: {
        totalUsers,
        totalBooks,
        totalViews,
      },
    });
  } catch (error) {
    console.error("Daily tasks GET error:", error);
    return NextResponse.json({ error: "Günlük görevler yüklenirken hata oluştu." }, { status: 500 });
  }
}
