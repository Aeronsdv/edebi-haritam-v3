import { NextRequest, NextResponse } from 'next/server';
import { logAdminAction } from "@/lib/admin-log";
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AchievementManager } from '@/lib/achievements/manager';

// POST - Çoklu kullanıcıya çoklu başarım ata (Toplu Airdrop)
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

    const { userIds, achievementIds, customMessage } = await request.json();

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json(
        { error: 'En az bir kullanıcı seçilmelidir' },
        { status: 400 }
      );
    }

    if (!achievementIds || !Array.isArray(achievementIds) || achievementIds.length === 0) {
      return NextResponse.json(
        { error: 'En az bir başarım seçilmelidir' },
        { status: 400 }
      );
    }

    const result = await AchievementManager.bulkGrantAchievements(
      userIds,
      achievementIds,
      customMessage
    );

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    await logAdminAction(request, { action: 'ADMIN_ACHIEVEMENT_GRANT', entityType: 'ACHIEVEMENT', entityName: `${(achievementIds ?? []).length} başarım → ${(userIds ?? []).length} kullanıcı`, metadata: { userIds, achievementIds } });
    return NextResponse.json({
      success: true,
      message: result.message,
      totalAssigned: result.totalAssigned,
      skippedCount: result.skippedCount,
      usersCount: result.usersCount,
      achievementsCount: result.achievementsCount,
    });
  } catch (error) {
    console.error('Bulk grant achievement error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
