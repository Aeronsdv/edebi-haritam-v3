import { Achievement, UserAchievement, UserStat } from "@prisma/client";

import { AchievementsGrid } from "./AchievementsGrid";
import { UserStatsCard } from "./UserStatsCard";
import { LeaderboardDialogButton } from "@/components/leaderboard/LeaderboardDialogButton";

interface UserAchievementsSectionProps {
  achievements: Achievement[];
  userAchievements: UserAchievement[];
  userStats: UserStat;
  themeColor?: string | null;
  buttonColor?: string | null;
}

export function UserAchievementsSection({ achievements, userAchievements, userStats, themeColor, buttonColor }: UserAchievementsSectionProps) {
  const totalCount = achievements.length;
  const completedCount = userAchievements.length;
  const completion = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-3 w-full flex flex-col gap-3 px-2 sm:px-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold">Başarımlar</h2>
            <p className="text-sm text-muted-foreground">İlerleyişini, tamamlanan rozetlerini ve genel oranını buradan takip et.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-sm">
            <StatChip label="Tamamlanan" value={`${completedCount} / ${totalCount || 0}`} />
            <StatChip label="Tamamlama" value={`${completion}%`} highlight />
          </div>
        </div>
      </div>

      {/* Left Column: Stats */}
      <div className="lg:col-span-1">
        <div className="sticky top-10">
          <UserStatsCard stats={userStats} themeColor={themeColor} />
          <div className="mt-3">
            <LeaderboardDialogButton buttonColor={buttonColor} />
          </div>
        </div>
      </div>

      {/* Right Column: Achievements Grid */}
      <div className="lg:col-span-2">
        <AchievementsGrid 
          achievements={achievements} 
          userAchievements={userAchievements} 
        />
      </div>
    </div>
  );
}

function StatChip({ label, value, highlight }: { label: string; value: string | number; highlight?: boolean }) {
  const base = "inline-flex  min-w-[120px] flex-row items-center gap-3 rounded-xl px-3 py-2 shadow-xs border-2 ";
  const styles = highlight
    ? `${base} dark:border-white border-black`
    : `${base} dark:border-white/5 border-black/15`;

  return (
    <div className={styles}>
      <span className="text-[14px] font-medium tracking-wide dark:text-neutral-400 text-neutral-500">{label}</span>
      <span className="text-sm font-semibold text-foreground">{value}</span>
    </div>
  );
}
