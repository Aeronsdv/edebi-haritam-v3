import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AchievementManager } from '@/lib/achievements/manager';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false });
    }

    const { type } = await req.json();

    if (type === '404') {
      const unlocked = await AchievementManager.trackEvent(session.user.id, 'SPECIAL', { trigger: 'LOST_PAGE_404' });
      return NextResponse.json({ success: true, unlocked });
    }

    if (type === 'theme_dark') {
      const unlocked = await AchievementManager.trackEvent(session.user.id, 'SPECIAL', { trigger: 'THEME_DARK' });
      return NextResponse.json({ success: true, unlocked });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Easter egg API error:', error);
    return NextResponse.json({ success: false });
  }
}
