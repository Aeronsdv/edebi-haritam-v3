import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { claimDailyTaskReward } from "@/lib/daily-tasks";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const body = await req.json();
    const { taskId } = body;

    if (!taskId) {
      return NextResponse.json({ error: "Görev ID'si gereklidir." }, { status: 400 });
    }

    const result = await claimDailyTaskReward(session.user.id, taskId);

    return NextResponse.json({
      success: true,
      message: `Tebrikler! +${result.pointsAwarded} XP kazandınız.`,
      pointsAwarded: result.pointsAwarded,
      communityScore: result.communityScore,
      score: result.score,
      task: result.task,
    });
  } catch (error: any) {
    console.error("Daily task claim error:", error);
    return NextResponse.json(
      { error: error?.message || "Ödül alınırken bir hata oluştu." },
      { status: 400 }
    );
  }
}
