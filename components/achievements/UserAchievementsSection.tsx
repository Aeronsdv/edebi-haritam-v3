import { Achievement, UserAchievement, UserStat } from "@prisma/client";

import { AchievementsGrid } from "./AchievementsGrid";
import { UserStatsCard } from "./UserStatsCard";
import { LeaderboardDialogButton } from "@/components/leaderboard/LeaderboardDialogButton";
import { widthPct } from "@/lib/tw";

interface UserAchievementsSectionProps {
  achievements: Achievement[];
  userAchievements: UserAchievement[];
  userStats: UserStat;
  themeColor?: string | null;
  buttonColor?: string | null;
}

export function UserAchievementsSection({ achievements, userAchievements, userStats, themeColor, buttonColor }: UserAchievementsSectionProps) {
  const total = achievements.length;
  const done = userAchievements.length;
  const completion = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)]">
      {/* Sol: seviye ve istatistikler */}
      <aside className="space-y-3 lg:sticky lg:top-40 lg:self-start">
        <UserStatsCard stats={userStats} themeColor={themeColor} />
        <LeaderboardDialogButton buttonColor={buttonColor} />
      </aside>

      {/* Sağ: başarımlar */}
      <div className="min-w-0">
        <div className="mb-8 rounded-[22px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03]">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Başarımlar</h2>
            <p className="text-[14px] text-neutral-500">
              <span className="font-semibold tabular-nums text-neutral-900 dark:text-white">{done}</span> / {total} · %{completion}
            </p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
            <div className={`h-full rounded-full bg-blue-600 dark:bg-blue-400 ${widthPct(completion)}`} />
          </div>
        </div>
        <AchievementsGrid achievements={achievements} userAchievements={userAchievements} />
      </div>
    </div>
  );
}
