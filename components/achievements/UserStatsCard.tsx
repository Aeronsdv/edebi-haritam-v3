"use client";

import { useEffect, useState } from "react";

import { motion, AnimatePresence } from "framer-motion";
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
    <div
      className="rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03]"
      // Kullanıcının profilinde seçtiği kart rengi (serbest renk)
      style={themeColor ? { backgroundColor: hexToRgba(themeColor, 0.1), borderColor: hexToRgba(themeColor, 0.2) } : undefined}
    >
      {/* Seviye halkası */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <motion.button
            type="button"
            onClick={handleEggClick}
            animate={shake ? { x: [0, -3, 3, -3, 3, -2, 0] } : { x: 0 }}
            transition={{ duration: 0.45 }}
            aria-label="Seviye"
            className="relative size-20 shrink-0"
          >
            <svg viewBox="0 0 80 80" className="size-full -rotate-90">
              <circle cx="40" cy="40" r="34" fill="none" strokeWidth="7" className="stroke-black/[0.07] dark:stroke-white/[0.1]" />
              <motion.circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                strokeWidth="7"
                strokeLinecap="round"
                className="stroke-blue-600 dark:stroke-blue-400"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: progressPercent / 100 }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
            <span className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[24px] font-semibold leading-none tabular-nums">{displayLevel}</span>
              <span className="text-[10.5px] text-neutral-500">seviye</span>
            </span>
          </motion.button>
          <AnimatePresence>
            {eggBubbleVisible && eggBubble && (
              <motion.span
                initial={{ opacity: 0, y: 4, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                className="absolute -top-9 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-neutral-900 px-3 py-1 text-[12px] font-medium text-white dark:bg-white dark:text-neutral-900"
              >
                {eggBubble}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="min-w-0">
          <p className="text-[22px] font-semibold tabular-nums tracking-[-0.02em]">
            {totalXp.toLocaleString('tr-TR')} <span className="text-[14px] font-medium text-neutral-500">XP</span>
          </p>
          <p className="text-[13px] text-neutral-500">Sonraki seviyeye {Math.max(0, nextLevelTotalXp - totalXp).toLocaleString('tr-TR')} XP</p>
        </div>
      </div>

      {/* İstatistikler */}
      <dl className="mt-5 divide-y divide-black/[0.05] text-[14px] dark:divide-white/[0.06]">
        {[
          { icon: Star, label: 'Başarım puanı', value: formatDisplayValue(stats.achievementScore) },
          { icon: Zap, label: 'Giriş serisi', value: `${stats.loginStreak} gün` },
          { icon: Target, label: 'İncelenen sanatçı · eser', value: `${formatDisplayValue(stats.viewedArtists)} · ${formatDisplayValue(stats.viewedBooks)}` },
          { icon: Target, label: 'Keşfedilen rota · koleksiyon', value: `${formatDisplayValue(stats.viewedRoutes)} · ${formatDisplayValue(stats.viewedCollections)}` },
          { icon: PenTool, label: 'Oluşturulan rota · koleksiyon', value: `${formatDisplayValue(stats.createdRoutes || 0)} · ${formatDisplayValue(stats.createdCollections || 0)}` },
        ].map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-3 py-2.5">
            <dt className="flex items-center gap-2 text-neutral-500">
              <r.icon className="size-4" /> {r.label}
            </dt>
            <dd className="font-semibold tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const formatCompactNumber = (value: number) => {
  if (value >= 1_000_000) {
    const v = value / 1_000_000;
    return `${Number.isInteger(v) ? v.toFixed(0) : v.toFixed(1)}m`;
  }
  if (value >= 1_000) {
    const v = value / 1_000;
    return `${Number.isInteger(v) ? v.toFixed(0) : v.toFixed(1)}k`;
  }
  return value.toString();
};

const formatDisplayValue = (value: string | number) => (typeof value === 'number' ? formatCompactNumber(value) : value);
