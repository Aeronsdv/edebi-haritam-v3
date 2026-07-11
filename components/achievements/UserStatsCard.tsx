"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getLevelInfo } from "@/lib/level";
import { PenTool, Star, Target, Zap } from "lucide-react";

function hexToRgba(hex: string, alpha: number) {
  if (!hex) return '';
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface UserStatsCardProps {
  stats: {
    score: number;
    achievementScore: number;
    viewedArtists: number;
    viewedBooks: number;
    viewedRoutes: number;
    viewedCollections: number;
    createdRoutes?: number;
    createdCollections?: number;
    loginStreak: number;
  };
  themeColor?: string | null;
}

export function UserStatsCard({ stats, themeColor }: UserStatsCardProps) {
  const totalXp = (stats.score || 0) + (stats.achievementScore || 0);
  const { level, nextLevelTotalXp, progressPercent } = getLevelInfo(totalXp);

  const [eggClicks, setEggClicks] = useState(0);
  const [eggBubble, setEggBubble] = useState<string | null>(null);
  const [eggBubbleVisible, setEggBubbleVisible] = useState(false);
  const [shake, setShake] = useState(false);

  const levelPenalty = Math.max(0, eggClicks - 10);
  const displayLevel = level - levelPenalty;

  const handleEggClick = () => {
    const nextClicks = eggClicks + 1;
    setEggClicks(nextClicks);

    let message: string | null = null;
    if (nextClicks === 1) message = "?";
    else if (nextClicks === 5) message = "Bu da ne?";
    else if (nextClicks === 10) message = "Bunu hala yapıyor musun?";
    else if (nextClicks >= 11) message = "Bunu sen istedin!";
    setEggBubble(message);
    if (message) setEggBubbleVisible(true);

    if (nextClicks >= 11) {
      setShake(true);
      setTimeout(() => setShake(false), 600);
      setTimeout(() => setEggBubbleVisible(false), 750);
    }
  };

  useEffect(() => {
    if (!eggBubble) return;
    const timer = setTimeout(() => setEggBubbleVisible(false), 1800);
    return () => clearTimeout(timer);
  }, [eggBubble]);

  return (
    <>
      <Card 
        className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 overflow-visible"
        style={themeColor ? {
          backgroundColor: hexToRgba(themeColor, 0.1),
          borderColor: hexToRgba(themeColor, 0.2),
        } : undefined}
      >
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between text-base font-semibold">
            <span>İstatistikler</span>
            <div className="flex items-center gap-2">
              <div className="relative">
                <button
                    type="button"
                    onClick={handleEggClick}
                    className="flex items-center justify-center rounded-full  text-sm font-bold text-white transition  focus:outline-none focus:ring-none focus:ring-offset-none focus:ring-offset-background"
                    style={{ animation: shake ? "egg-shake 0.45s ease-in-out" : undefined }}
                    aria-label="Sürpriz buton"
                  >
                    <span className="inline-flex items-center gap-2 rounded-full dark:bg-white/5 bg-black/5 pr-2 pl-1 py-1 text-xs font-medium dark:text-neutral-400 text-neutral-500">
                      <Target className="h-4 w-4" />
                      Seviye {displayLevel}
                    </span>
                </button>

                  {eggBubbleVisible && eggBubble && (
                    <div className="absolute -top-9 left-1/2 flex -translate-x-1/2 flex-col items-center z-50">
                      <div className="whitespace-nowrap rounded-lg bg-blue-500 px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
                        {eggBubble}
                      </div>
                      <div className="-mt-1 h-2 w-2 rotate-45 bg-blue-500" />
                    </div>
                  )}
              </div>
              
            </div>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Progress */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm dark:text-neutral-400 text-neutral-500">
              <span>Toplam XP</span>
              <span className="font-medium text-foreground">
                {totalXp} / {nextLevelTotalXp}
              </span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>

          {/* Compact stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <StatItem
              icon={<Star className="h-4 w-4" />}
              label="Başarım"
              value={formatDisplayValue(stats.achievementScore)}
            />
            <StatItem icon={<Zap className="h-4 w-4" />} label="Giriş serisi" value={`${stats.loginStreak} gün`} />
            <DetailStat
              className="sm:col-span-2"
              icon={<Target className="h-4 w-4" />}
              label="İncelemeler"
              items={[
                { label: "Sanatçı", value: formatDisplayValue(stats.viewedArtists) },
                { label: "Eser", value: formatDisplayValue(stats.viewedBooks) },
              ]}
            />
            <DetailStat
              className="sm:col-span-2"
              icon={<Target className="h-4 w-4" />}
              label="Keşifler"
              items={[
                { label: "Rota", value: formatDisplayValue(stats.viewedRoutes) },
                { label: "Koleksiyon", value: formatDisplayValue(stats.viewedCollections) },
              ]}
            />
            <DetailStat
              className="sm:col-span-2"
              icon={<PenTool className="h-4 w-4" />}
              label="Oluşturulanlar"
              items={[
                { label: "Rota", value: formatDisplayValue(stats.createdRoutes || 0) },
                { label: "Koleksiyon", value: formatDisplayValue(stats.createdCollections || 0) },
              ]}
            />
          </div>
        </CardContent>
      </Card>
      <style jsx>{`
        @keyframes egg-shake {
          0%, 100% { transform: translateX(0); }
          15% { transform: translateX(-3px); }
          30% { transform: translateX(3px); }
          45% { transform: translateX(-3px); }
          60% { transform: translateX(3px); }
          75% { transform: translateX(-3px); }
          90% { transform: translateX(2px); }
        }
      `}</style>
    </>
  );
}

type StatItemProps = {
  icon: ReactNode;
  label: string;
  value: string | number;
  className?: string;
};

type DetailStatProps = {
  icon: ReactNode;
  label: string;
  items: { label: string; value: string | number }[];
  className?: string;
};

const formatCompactNumber = (value: number) => {
  if (value >= 1_000_000) {
    const v = value / 1_000_000;
    const formatted = Number.isInteger(v) ? v.toFixed(0) : v.toFixed(1);
    return `${formatted}m`;
  }
  if (value >= 1_000) {
    const v = value / 1_000;
    const formatted = Number.isInteger(v) ? v.toFixed(0) : v.toFixed(1);
    return `${formatted}k`;
  }
  return value.toString();
};

const formatDisplayValue = (value: string | number) =>
  typeof value === "number" ? formatCompactNumber(value) : value;

function StatItem({ icon, label, value, className }: StatItemProps) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl dark:bg-white/5 bg-black/5 px-3 py-2 shadow-xs ${
        className || ""
      }`}
    >
      <span className="mt-0.5 dark:text-neutral-400 text-neutral-500">{icon}</span>
      <div className="flex flex-col leading-tight">
        <span className="text-xs font-medium dark:text-neutral-400 text-neutral-500">{label}</span>
        <span className="text-sm font-semibold text-foreground">{formatDisplayValue(value)}</span>
      </div>
    </div>
  );
}

function DetailStat({ icon, label, items, className }: DetailStatProps) {
  return (
    <div
      className={`rounded-xl dark:bg-white/5 bg-black/5 px-3 py-2 shadow-xs ${className || ""}`}
    >
      <div className="flex items-start gap-2 dark:text-neutral-400 text-neutral-500">
        <span className="mt-0.5">{icon}</span>
        <span className="text-xs font-medium">{label}</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex flex-col  px-2 py-1"
          >
            <span className="dark:text-neutral-400 text-neutral-500">{item.label}</span>
                <span className="text-sm font-semibold text-foreground">{formatDisplayValue(item.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
