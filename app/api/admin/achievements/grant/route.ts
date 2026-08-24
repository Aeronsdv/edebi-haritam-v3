import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AchievementManager } from '@/lib/achievements/manager';

// POST - Kullanıcı(lar)a özel başarım(lar) ata (Tekil veya Toplu Airdrop)
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, isAdmin: true },
    });

    if (!currentUser?.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { userId, achievementId, userIds, achievementIds, customMessage } = body;

    // Normalizing user IDs and achievement IDs
    const finalUserIds: string[] = userIds && Array.isArray(userIds)
      ? userIds
      : userId
      ? [userId]
      : [];

    const finalAchievementIds: string[] = achievementIds && Array.isArray(achievementIds)
      ? achievementIds
      : achievementId
      ? [achievementId]
      : [];

    if (finalUserIds.length === 0 || finalAchievementIds.length === 0) {
      return NextResponse.json(
        { error: 'En az bir kullanıcı ve en az bir başarım seçilmesi zorunludur' },
        { status: 400 }
      );
    }

    // If single user and single achievement, use single grant method for backward-compatibility
    if (finalUserIds.length === 1 && finalAchievementIds.length === 1) {
      const result = await AchievementManager.grantAchievement(
        finalUserIds[0],
        finalAchievementIds[0],
        customMessage
      );

      if (!result.success) {
        return NextResponse.json({ error: result.message }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: result.message,
        achievement: result.achievement,
      });
    }

    // Bulk grant
    const bulkResult = await AchievementManager.bulkGrantAchievements(
      finalUserIds,
      finalAchievementIds,
      customMessage
    );

    if (!bulkResult.success) {
      return NextResponse.json({ error: bulkResult.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: bulkResult.message,
      totalAssigned: bulkResult.totalAssigned,
      skippedCount: bulkResult.skippedCount,
      usersCount: bulkResult.usersCount,
      achievementsCount: bulkResult.achievementsCount,
    });
  } catch (error) {
    console.error('Grant achievement error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

