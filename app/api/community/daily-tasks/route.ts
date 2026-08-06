import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDailyTasks, progressDailyTask } from "@/lib/daily-tasks";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;

    // Trigger the LOGIN task! Simply fetching daily tasks counts as logging in/visiting community today
    await progressDailyTask(userId, "LOGIN");

    // Fetch daily tasks
    const tasks = await getDailyTasks(userId);

    // Fetch community score and general stats
    const [userStat, totalUsers, totalBooks, bookViews, artistViews, postViews] = await Promise.all([
      prisma.userStat.findUnique({
        where: { id: userId },
        select: { communityScore: true },
      }),
      prisma.user.count(),
      prisma.book.count(),
      prisma.book.aggregate({ _sum: { views: true } }),
      prisma.artist.aggregate({ _sum: { views: true } }),
      prisma.communityPost.aggregate({ _sum: { views: true } }),
    ]);

    const communityScore = userStat?.communityScore ?? 0;
    const totalViews = (bookViews._sum.views ?? 0) + (artistViews._sum.views ?? 0) + (postViews._sum.views ?? 0);

    // Map tasks to UI representation
    const formattedTasks = tasks.map((task: any) => {
      let title = "";
      if (task.taskType === "LOGIN") title = "Günlük Giriş Yap";
      else if (task.taskType === "QUIZ") title = "Günlük Edebi Quiz'i Tamamla";
      else if (task.taskType === "EXPLORE") title = "Eser veya Yazar Keşfet";
      else if (task.taskType === "EVENT") title = "Topluluk Etkinliğine Katıl";

      return {
        id: task.id,
        taskType: task.taskType,
        title,
        progress: Math.round((task.progress / task.target) * 100),
        points: task.points,
        progressLabel: `${task.progress}/${task.target}`,
        completed: task.completed,
      };
    });

    const completedCount = tasks.filter((t: any) => t.completed).length;
    const overallPercentage = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

    return NextResponse.json({
      success: true,
      tasks: formattedTasks,
      communityScore,
      overallPercentage,
      stats: {
        totalUsers,
        totalBooks,
        totalViews,
      }
    });
  } catch (error) {
    console.error("Daily tasks GET error:", error);
    return NextResponse.json({ error: "Günlük görevler yüklenirken hata oluştu." }, { status: 500 });
  }
}
