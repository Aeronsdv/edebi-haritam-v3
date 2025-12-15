import { Achievement, UserAchievement } from "@prisma/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Lock, CheckCircle2, Users, BookOpen, MapPin, Library, Calendar, Award, Palette } from "lucide-react";
import { cn } from "@/lib/utils";

interface AchievementsGridProps {
  achievements: Achievement[];
  userAchievements: UserAchievement[];
}

const iconMap: { [key: string]: any } = {
  Users,
  BookOpen,
  MapPin,
  Library,
  Calendar,
  Award,
  Palette
};

const rarityColors: { [key: string]: string } = {
  COMMON: "bg-slate-500",
  RARE: "bg-blue-500",
  EPIC: "bg-purple-500",
  LEGENDARY: "bg-yellow-500"
};

const rarityTextColors: { [key: string]: string } = {
  COMMON: "text-slate-500",
  RARE: "text-blue-500",
  EPIC: "text-purple-500",
  LEGENDARY: "text-yellow-500"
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
    <div className="space-y-8">
      {Object.entries(groupedAchievements).map(([category, categoryAchievements]) => (
        <div key={category} className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <span className="w-2 h-6 bg-blue-500 rounded-full"></span>
            {categoryNames[category] || category}
          </h3>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {categoryAchievements.map((achievement) => {
              const isUnlocked = unlockedIds.has(achievement.id);
              const Icon = iconMap[achievement.icon] || Award;
              const rarityColor = rarityColors[achievement.rarity] || "bg-slate-500";
              const rarityTextColor = rarityTextColors[achievement.rarity] || "text-slate-500";

              return (
                <Popover key={achievement.id}>
                  <PopoverTrigger asChild>
                    <div 
                      className={cn(
                        "relative aspect-square rounded-xl border-2 flex flex-col items-center justify-center p-4 cursor-pointer transition-all duration-300 hover:scale-105",
                        isUnlocked 
                          ? `bg-gradient-to-br from-white/10 to-transparent border-${rarityTextColor.split('-')[1]}-500/50 shadow-[0_0_15px_rgba(0,0,0,0.2)]` 
                          : "bg-black/20 border-white/5 opacity-70 grayscale hover:grayscale-0 hover:opacity-100"
                      )}
                    >
                      {isUnlocked && (
                        <div className={cn("absolute inset-0 rounded-xl opacity-20 blur-xl", rarityColor)}></div>
                      )}
                      
                      <div className={cn(
                        "p-3 rounded-full mb-2 relative z-10",
                        isUnlocked ? "bg-white/10" : "bg-white/5"
                      )}>
                        <Icon className={cn(
                          "w-8 h-8",
                          isUnlocked ? rarityTextColor : "text-muted-foreground"
                        )} />
                      </div>
                      
                      <span className="text-xs font-medium text-center line-clamp-2 relative z-10">
                        {achievement.name}
                      </span>

                      {!isUnlocked && (
                        <div className="absolute top-2 right-2">
                          <Lock className="w-3 h-3 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                  </PopoverTrigger>
                  <PopoverContent className="w-80 border-2 border-white/10 bg-black/90 backdrop-blur-xl">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn("p-2 rounded-lg bg-white/10", rarityTextColor)}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-sm">{achievement.name}</h4>
                            <Badge variant="outline" className={cn("text-[10px] px-1 py-0 h-5", rarityTextColor, "border-current")}>
                              {achievement.rarity}
                            </Badge>
                          </div>
                        </div>
                        {isUnlocked ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                        ) : (
                          <Lock className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>
                      
                      <p className="text-sm text-muted-foreground">
                        {achievement.description}
                      </p>
                      
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                        <span className="text-muted-foreground">Ödül:</span>
                        <span className="font-bold text-yellow-500 flex items-center gap-1">
                          +{achievement.points} XP
                        </span>
                      </div>
                      
                      {isUnlocked && (
                        <div className="text-xs text-green-400 text-right">
                          Kazanıldı
                        </div>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
