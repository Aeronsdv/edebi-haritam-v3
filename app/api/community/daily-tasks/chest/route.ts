import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { claimDailyChestReward } from "@/lib/daily-tasks";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const result = await claimDailyChestReward(session.user.id);

    return NextResponse.json({
      success: true,
      message: `🎉 Tebrikler! Günün Bonus Sandığını açarak +${result.pointsAwarded} XP kazandınız!`,
      pointsAwarded: result.pointsAwarded,
      communityScore: result.communityScore,
      score: result.score,
    });
  } catch (error: any) {
    console.error("Daily chest claim error:", error);
    return NextResponse.json(
      { error: error?.message || "Sandık ödülü alınırken bir hata oluştu." },
      { status: 400 }
    );
  }
}
