import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AchievementManager } from '@/lib/achievements/manager';

// POST - Bir kullanıcıya özel başarım ata (Airdrop)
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

    const { userId, achievementId, customMessage } = await request.json();

    if (!userId || !achievementId) {
      return NextResponse.json(
        { error: 'Kullanıcı ve başarım seçilmesi zorunludur' },
        { status: 400 }
      );
    }

    const result = await AchievementManager.grantAchievement(userId, achievementId, customMessage);

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      achievement: result.achievement,
    });
  } catch (error) {
    console.error('Grant achievement error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
