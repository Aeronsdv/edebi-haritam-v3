import { Achievement, UserAchievement } from "@prisma/client";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
import { widthPct } from "@/lib/tw";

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


const categoryNames: { [key: string]: string } = {
  EXPLORATION: "Keşif",
  CREATION: "Yaratıcılık",
  SOCIAL: "Sosyal",
  LOYALTY: "Sadakat",
  SPECIAL: "Özel"
};

const RARITY: Record<string, { label: string; ring: string }> = {
  COMMON: { label: "Yaygın", ring: "ring-black/[0.06] dark:ring-white/[0.08]" },
  RARE: { label: "Nadir", ring: "ring-blue-600/40 dark:ring-blue-400/40" },
  EPIC: { label: "Destansı", ring: "ring-neutral-900/50 dark:ring-white/50" },
  LEGENDARY: { label: "Efsanevi", ring: "ring-[#ff9f0a]/60" },
};

export function AchievementsGrid({ achievements, userAchievements }: AchievementsGridProps) {
  const unlocked = new globalThis.Map<string, UserAchievement>(userAchievements.map((ua) => [ua.achievementId, ua]));

  const grouped = achievements.reduce((acc, a) => {
    (acc[a.category] ??= []).push(a);
    return acc;
  }, {} as Record<string, Achievement[]>);

  return (
    <div className="space-y-12">
      {Object.entries(grouped).map(([category, list]) => {
        const done = list.filter((a) => unlocked.has(a.id)).length;
        return (
          <section key={category}>
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <h3 className="text-[22px] font-semibold tracking-[-0.02em]">{categoryNames[category] || category}</h3>
                <p className="text-[13px] text-neutral-500">
                  {done} / {list.length} açıldı
                </p>
              </div>
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                <div className={cn("h-full rounded-full bg-blue-600 dark:bg-blue-400", widthPct((done / Math.max(1, list.length)) * 100))} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {list.map((a) => {
                const ua = unlocked.get(a.id);
                const isUnlocked = !!ua;
                const isMystery = a.isHidden && !isUnlocked;
                const Icon = isMystery ? Lock : iconMap[a.icon] || Award;
                const r = RARITY[a.rarity] || RARITY.COMMON;
                const name = isMystery ? "Gizli başarım" : a.name;
                const desc = isMystery ? "Gizemli bir edebiyat eylemiyle açılır." : a.description;

                return (
                  <Popover key={a.id}>
                    <PopoverTrigger asChild>
                      <button
                        className={cn(
                          "press flex h-full flex-col items-center rounded-[22px] border p-4 text-center transition-colors",
                          isUnlocked
                            ? "border-black/[0.06] bg-white hover:border-black/[0.12] dark:border-white/[0.07] dark:bg-white/[0.04]"
                            : "border-dashed border-black/[0.1] bg-transparent dark:border-white/[0.1]"
                        )}
                      >
                        <span
                          className={cn(
                            "relative flex size-16 items-center justify-center rounded-full ring-4",
                            r.ring,
                            isUnlocked ? "bg-gradient-to-b from-neutral-800 to-neutral-950 text-white dark:from-white dark:to-neutral-300 dark:text-neutral-900" : "bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]"
                          )}
                        >
                          <Icon className="size-7" strokeWidth={1.6} />
                          {isUnlocked && (
                            <span className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full border-2 border-white bg-[#30d158] text-white dark:border-neutral-950">
                              <CheckCircle2 className="size-3.5" />
                            </span>
                          )}
                        </span>
                        <p className={cn("mt-3 text-[14.5px] font-semibold leading-snug", !isUnlocked && "text-neutral-500")}>{name}</p>
                        <p className="mt-1 text-[12.5px] leading-snug text-neutral-500">{desc}</p>
                        <p className="mt-auto flex items-center gap-1.5 pt-3 text-[12px] text-neutral-500">
                          <span className="font-semibold tabular-nums text-neutral-800 dark:text-neutral-200">+{a.points} XP</span>
                          <span>·</span>
                          <span>{r.label}</span>
                        </p>
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72 rounded-2xl p-4">
                      <p className="text-[15px] font-semibold">{name}</p>
                      <p className="mt-1 text-[13.5px] text-neutral-500">{desc}</p>
                      <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] pt-3 text-[13px] dark:border-white/[0.08]">
                        <span className="text-neutral-500">{isUnlocked ? `${new Date(ua!.unlockedAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })} tarihinde açıldı` : "Henüz açılmadı"}</span>
                        <span className="font-semibold">+{a.points} XP</span>
                      </div>
                    </PopoverContent>
                  </Popover>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
