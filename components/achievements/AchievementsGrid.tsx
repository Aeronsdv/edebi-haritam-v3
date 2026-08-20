import { Achievement, UserAchievement } from "@prisma/client";

import { Card, CardContent } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import {
  Lock,
  CheckCircle2,
  Users,
  BookOpen,
  MapPin,
  Library,
  Calendar,
  Award,
  Palette,
  Trophy,
  Star,
  Compass,
  Heart,
  Sparkles,
  Crown,
  Gem,
  Flame,
  Zap,
  Shield,
  Target,
  Medal,
  Map,
  MessageCircle,
  Eye,
  EyeOff,
  Hash,
  Search,
  LucideIcon
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AchievementsGridProps {
  achievements: Achievement[];
  userAchievements: UserAchievement[];
}

const iconMap: Record<string, LucideIcon> = {
  Users,
  BookOpen,
  MapPin,
  Library,
  Calendar,
  Award,
  Palette,
  Trophy,
  Star,
  Compass,
  Heart,
  Sparkles,
  Crown,
  Gem,
  Flame,
  Zap,
  Shield,
  Target,
  Medal,
  Map,
  MessageCircle,
  Eye,
  EyeOff,
  Hash,
  Search,
};

const rarityStyles: Record<string, { badge: string; icon: string; tint: string }> = {
  COMMON: {
    badge: "dark:text-neutral-400 text-neutral-700 dark:bg-neutral-500/20 bg-neutral-200",
    icon: "dark:text-neutral-400 text-neutral-700",
    tint: "dark:bg-neutral-500/20 bg-neutral-200"
  },
  RARE: {
    badge: "dark:text-blue-400 text-blue-700 dark:bg-blue-500/20 bg-blue-200",
    icon: "dark:text-blue-400 text-blue-700",
    tint: "dark:bg-blue-500/20 bg-blue-200"
  },
  EPIC: {
    badge: "dark:text-purple-400 text-purple-700 dark:bg-purple-500/20 bg-purple-200",
    icon: "dark:text-purple-400 text-purple-700",
    tint: "dark:bg-purple-500/20 bg-purple-200"
  },
  LEGENDARY: {
    badge: "dark:text-amber-400 text-amber-700 dark:bg-amber-500/20 bg-amber-200",
    icon: "dark:text-amber-400 text-amber-700",
    tint: "dark:bg-amber-500/20 bg-amber-200"
  }
};

const categoryNames: { [key: string]: string } = {
  EXPLORATION: "Keşif",
  CREATION: "Yaratıcılık",
  SOCIAL: "Sosyal",
  LOYALTY: "Sadakat",
  SPECIAL: "Özel"
};

export function AchievementsGrid({ achievements, userAchievements }: AchievementsGridProps) {
  const unlockedIds = new Set(userAchievements.map(ua => ua.achievementId));

  // Group by category
  const groupedAchievements = achievements.reduce((acc, achievement) => {
    const category = achievement.category;
    if (!acc[category]) acc[category] = [];
    acc[category].push(achievement);
    return acc;
  }, {} as { [key: string]: Achievement[] });

  return (
    <div className="space-y-10">
      {Object.entries(groupedAchievements).map(([category, categoryAchievements]) => {
        const unlockedCount = categoryAchievements.filter(item => unlockedIds.has(item.id)).length;

        return (
          <div key={category} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="h-7 w-[3px] rounded-full bg-gradient-to-b from-blue-500 to-blue-500" />
                <div className="flex flex-col leading-tight">
                  <span className="text-base font-semibold tracking-tight">
                    {categoryNames[category] || category}
                  </span>
                  <span className="text-xs dark:text-neutral-400 text-neutral-500">
                    {unlockedCount} / {categoryAchievements.length} açık
                  </span>
                </div>
              </div>
              <Badge variant="default" className="h-7 bg-transparent px-2 text-[11px] dark:text-neutral-400 text-neutral-500">
                {categoryAchievements.length} rozet
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
              {categoryAchievements.map((achievement) => {
                const isUnlocked = unlockedIds.has(achievement.id);
                const isMystery = achievement.isHidden && !isUnlocked;
                const Icon = isMystery ? Lock : (iconMap[achievement.icon] || Award);
                const rarityStyle = rarityStyles[achievement.rarity] || rarityStyles.COMMON;
                const displayName = isMystery ? "Gizli Başarım" : achievement.name;
                const displayDesc = isMystery ? "Bu başarımın kilidini açmak için gizemli bir edebiyat eylemi gerçekleştirmelisin." : achievement.description;

                return (
                  <Popover key={achievement.id}>
                    <PopoverTrigger asChild>
                      <Card
                        className={cn(
                          "relative h-full overflow-hidden border-2 bg-black/5 dark:bg-white/5 transition-all duration-200 hover:scale-105 active:scale-95",
                          isUnlocked
                            ? "border-none shadow-[0_0_0_1px_rgba(255,255,255,0.06)]"
                            : "border-dashed dark:border-white/10 border-black/10 opacity-90"
                        )}
                      >
                        {isUnlocked && <span className={cn("absolute inset-0 opacity-20", rarityStyle.tint)} />}

                        <CardContent className="relative flex h-full flex-col gap-3 p-3 justify-between">
                          <div className="flex items-start gap-2">
                            <span className={cn(
                              "flex h-10 w-10 items-center justify-center rounded-xl dark:bg-white/5 bg-black/5",
                              isUnlocked ? rarityStyle.tint : ""
                            )}>
                              <Icon className={cn("h-5 w-5", isUnlocked ? rarityStyle.icon : "dark:text-neutral-400 text-neutral-500")}/>
                            </span>

                            <div className="flex-1 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex flex-col">
                                  <span className="text-sm font-semibold leading-tight text-foreground">
                                    {displayName}
                                  </span>
                                  <span className="text-xs dark:text-neutral-400 text-neutral-500 line-clamp-2">
                                    {displayDesc}
                                  </span>
                                </div>
                                <Badge
                                  variant="default"
                                  className={cn("text-[10px] px-2 py-0 h-6 font-semibold !rounded-xl", rarityStyle.badge)}
                                >
                                  {achievement.rarity}
                                </Badge>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1 dark:text-neutral-400 text-neutral-500">
                              {isUnlocked ? (
                                <CheckCircle2 className="h-4 w-4 dark:text-green-500 text-green-700" />
                              ) : (
                                <Lock className="h-4 w-4 dark:text-neutral-400 text-neutral-500" />
                              )}
                              {isUnlocked ? "Kazanıldı" : "Kilitli"}
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold dark:text-amber-400 text-amber-500">
                              +{achievement.points} XP
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </PopoverTrigger>

                    <PopoverContent className="w-80 backdrop-blur-3xl dark:border-white/10 border-black/10 border-2 p-5 rounded-xl shadow-2xl">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <div className="space-y-1">
                              <h4 className="text-sm font-semibold leading-tight">{displayName}</h4>
                              <Badge
                                variant="default"
                                className={cn("text-[10px] px-2 py-1 !rounded-xl", rarityStyle.badge)}
                              >
                                {achievement.rarity}
                              </Badge>
                            </div>
                          </div>
                          {isUnlocked ? (
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          ) : (
                            <Lock className="h-5 w-5 dark:text-neutral-400 text-neutral-500" />
                          )}
                        </div>

                        <p className="text-sm dark:text-neutral-400 text-neutral-500">{displayDesc}</p>

                        <div className="flex items-center justify-between border-t-2 border-black/10 pt-2 text-xs dark:text-neutral-400 text-neutral-500 dark:border-white/5">
                          <span>Ödül</span>
                          <span className="flex items-center gap-1 font-semibold text-amber-500">+{achievement.points} XP</span>
                        </div>

                      </div>
                    </PopoverContent>
                  </Popover>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
