import { Achievement, UserAchievement, UserStat } from "@prisma/client";
import { AchievementsGrid } from "./AchievementsGrid";
import { UserStatsCard } from "./UserStatsCard";

interface UserAchievementsSectionProps {
  achievements: Achievement[];
  userAchievements: UserAchievement[];
  userStats: UserStat;
}

export function UserAchievementsSection({ achievements, userAchievements, userStats }: UserAchievementsSectionProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left Column: Stats */}
      <div className="lg:col-span-1">
        <div className="sticky top-24">
          <UserStatsCard stats={userStats} />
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
