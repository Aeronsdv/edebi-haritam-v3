import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    const body = await request.json();
    const { reason } = body as { reason?: string };

    const penaltyPoints = 10;

    if (userId) {
      // Deduct 10 points from user stats for cheating/excessive page blurs
      const currentStat = await prisma.userStat.findUnique({
        where: { id: userId },
      });

      const currentScore = currentStat?.score || 0;
      const currentCommScore = currentStat?.communityScore || 0;

      const newScore = Math.max(0, currentScore - penaltyPoints);
      const newCommScore = Math.max(0, currentCommScore - penaltyPoints);

      await prisma.userStat.upsert({
        where: { id: userId },
        update: {
          score: newScore,
          communityScore: newCommScore,
        },
        create: {
          id: userId,
          score: 0,
          communityScore: 0,
        },
      });

      return NextResponse.json({
        success: true,
        penaltyApplied: true,
        deductedPoints: penaltyPoints,
        newScore,
        reason: reason || 'Anti-cheat focus violation',
      });
    }

    return NextResponse.json({
      success: true,
      penaltyApplied: false,
      deductedPoints: 0,
      reason: 'User not logged in',
    });
  } catch (error) {
    console.error('Quiz penalty error:', error);
    return NextResponse.json(
      { error: 'Ceza puanı işlenirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
