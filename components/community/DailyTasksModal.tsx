"use client";

import * as React from "react";
import { widthPct } from "@/lib/tw";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  GraduationCap,
  MessageSquare,
  MessageCircle,
  Heart,
  Compass,
  BookOpen,
  MapPin,
  Calendar,
  Gift,
  Flame,
  Clock,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Trophy,
  Zap,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { MarqueeText } from "@/components/ui/MarqueeText";

export interface FormattedDailyTask {
  id: string;
  taskType: string;
  title: string;
  description: string;
  category: string;
  actionUrl: string;
  actionLabel: string;
  icon: string;
  progress: number; // 0-100
  rawProgress: number;
  target: number;
  progressLabel: string;
  points: number;
  completed: boolean;
  claimed: boolean;
  isPinned: boolean;
}

interface DailyTasksModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: FormattedDailyTask[];
  pinnedTasks: FormattedDailyTask[];
  otherTasks: FormattedDailyTask[];
  streak: number;
  isChestClaimed: boolean;
  canClaimChest: boolean;
  allCompleted: boolean;
  chestPoints: number;
  completedCount: number;
  totalCount: number;
  secondsUntilMidnight: number;
  onRefresh: () => void;
}

const iconMap: Record<string, React.ComponentType<{ className?: string; size?: number }>> = {
  Sparkles,
  GraduationCap,
  MessageSquare,
  MessageCircle,
  Heart,
  Compass,
  BookOpen,
  MapPin,
  Calendar,
  Trophy,
  Zap,
};

function TaskIcon({ name, className, size = 16 }: { name: string; className?: string; size?: number }) {
  const IconComponent = iconMap[name] || Sparkles;
  return <IconComponent className={className} size={size} />;
}

export function DailyTasksModal({
  isOpen,
  onClose,
  tasks,
  pinnedTasks,
  otherTasks,
  streak,
  isChestClaimed,
  canClaimChest,
  allCompleted,
  chestPoints,
  completedCount,
  totalCount,
  secondsUntilMidnight,
  onRefresh,
}: DailyTasksModalProps) {
  const [claimingTaskId, setClaimingTaskId] = React.useState<string | null>(null);
  const [claimingChest, setClaimingChest] = React.useState<boolean>(false);
  const [timeLeft, setTimeLeft] = React.useState<number>(secondsUntilMidnight || 0);

  // Sync and tick countdown timer
  React.useEffect(() => {
    setTimeLeft(secondsUntilMidnight);
  }, [secondsUntilMidnight]);

  React.useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatCountdown = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  // Claim a single task reward
  const handleClaimTask = async (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setClaimingTaskId(taskId);
      const res = await fetch("/api/community/daily-tasks/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast({
          title: "🎉 Ödül Alındı!",
          description: `+${data.pointsAwarded} XP hesabınıza eklendi.`,
          className: "bg-emerald-600 text-white font-medium",
        });
        onRefresh();
      } else {
        toast({
          title: "Hata",
          description: data.error || "Ödül alınamadı.",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Claim error:", err);
      toast({
        title: "Bağlantı Hatası",
        description: "Ödül alınırken bir sorun oluştu.",
        variant: "destructive",
      });
    } finally {
      setClaimingTaskId(null);
    }
  };

  // Claim chest bonus
  const handleClaimChest = async () => {
    try {
      setClaimingChest(true);
      const res = await fetch("/api/community/daily-tasks/chest", {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast({
          title: "🎁 Sandık Açıldı!",
          description: `Tebrikler! +${data.pointsAwarded} XP Günün Sandığı ödülü kazandınız!`,
          className: "bg-amber-500 text-white font-semibold",
        });
        onRefresh();
      } else {
        toast({
          title: "Hata",
          description: data.error || "Sandık açılamadı.",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Chest error:", err);
      toast({
        title: "Bağlantı Hatası",
        description: "Sandık açılırken bir sorun oluştu.",
        variant: "destructive",
      });
    } finally {
      setClaimingChest(false);
    }
  };

  const renderTaskCard = (task: FormattedDailyTask) => {
    const isReadyToClaim = task.completed && !task.claimed;
    const isClaimed = task.claimed;
    const isClaiming = claimingTaskId === task.id;

    return (
      <div
        key={task.id}
        className={`rounded-2xl p-2.5 sm:p-3.5 transition-all border w-full max-w-full overflow-hidden ${
          isClaimed
            ? "bg-emerald-500/5 dark:bg-emerald-950/15 border-emerald-500/20"
            : isReadyToClaim
            ? "bg-amber-500/10 dark:bg-amber-950/25 border-amber-500/30"
            : "bg-black/5 dark:bg-white/5 border-black/5 dark:border-white/5 hover:border-black/10 dark:hover:border-white/10"
        }`}
      >
        <div className="flex items-center justify-between gap-2 sm:gap-3 w-full min-w-0 max-w-full">
          {/* Icon */}
          <div
            className={`p-1.5 sm:p-2 rounded-xl shrink-0 ${
              isClaimed
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                : isReadyToClaim
                ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
            }`}
          >
            <TaskIcon name={task.icon} size={16} />
          </div>

          {/* Text & Progress */}
          <div className="flex flex-col gap-0.5 min-w-0 flex-1 overflow-hidden">
            <div className="flex items-center justify-between gap-1.5 min-w-0 w-full">
              <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate min-w-0 flex-1">
                {task.title}
              </h4>
              <span className="text-[10px] sm:text-[11px] font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                +{task.points} XP
              </span>
            </div>

            {/* Sliding Marquee Description */}
            <div className="w-full min-w-0 max-w-full overflow-hidden">
              <MarqueeText as="p" className="text-[10.5px] sm:text-[11px] text-neutral-500 dark:text-neutral-400">
                {task.description}
              </MarqueeText>
            </div>

            {/* Progress bar */}
            <div className="flex items-center gap-2 mt-0.5 min-w-0 w-full">
              <div className="w-full h-1.5 rounded-full bg-neutral-200 dark:bg-white/10 overflow-hidden flex-1 min-w-0">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isClaimed
                      ? "bg-emerald-500"
                      : isReadyToClaim
                      ? "bg-amber-500"
                      : "bg-blue-600 dark:bg-blue-500"
                  } ${widthPct(task.progress)}`}
                />
              </div>
              <span className="text-[10px] font-semibold shrink-0 text-neutral-500">
                {task.progressLabel}
              </span>
            </div>
          </div>

          {/* Action / Claim Button */}
          <div className="shrink-0 pl-0.5">
            {isClaimed ? (
              <span className="flex items-center gap-0.5 text-[10px] sm:text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg">
                <CheckCircle2 size={12} />
                <span>Alındı</span>
              </span>
            ) : isReadyToClaim ? (
              <Button
                size="sm"
                onClick={(e) => handleClaimTask(task.id, e)}
                disabled={isClaiming}
                className="bg-amber-500 hover:bg-amber-600 text-white font-semibold text-[10px] sm:text-xs h-6 sm:h-7 px-2.5 rounded-xl shadow-sm animate-pulse"
              >
                {isClaiming ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  "Ödülü Al"
                )}
              </Button>
            ) : (
              <Link href={task.actionUrl} onClick={onClose}>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[10px] sm:text-xs h-6 sm:h-7 px-2 rounded-xl dark:bg-white/5 bg-black/5 hover:bg-blue-500 hover:text-white dark:hover:bg-blue-600 font-medium"
                >
                  <span>{task.actionLabel || "Git"}</span>
                  <ArrowRight size={10} className="ml-0.5" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[calc(100vw-24px)] sm:w-full max-w-lg max-h-[88vh] overflow-y-auto overflow-x-hidden p-4 sm:p-6 rounded-[24px] border dark:border-white/10 border-black/10 box-border">
        <DialogHeader className="gap-2 pb-1 pr-7 text-left">
          <div className="flex flex-col gap-1.5 w-full">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <DialogTitle className="text-base sm:text-lg font-semibold">
                Günlük Görevler & Ödül Merkezi
              </DialogTitle>
            </div>
            
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <DialogDescription className="text-xs text-neutral-500 dark:text-neutral-400">
                Görevlerini tamamla, puan kazan ve serini koru.
              </DialogDescription>

              {/* Streak & Timer Badges */}
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/[0.04] text-neutral-500 dark:text-neutral-500 font-semibold text-[11px]">
                  <Flame size={12} className="fill-current" />
                  <span>{streak} Gün</span>
                </div>
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/5 dark:bg-white/5 text-neutral-600 dark:text-neutral-300 font-mono text-[11px]">
                  <Clock size={11} />
                  <span>{formatCountdown(timeLeft)}</span>
                </div>
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Günün Bonus Sandığı */}
        <div
          className={`rounded-2xl p-3 sm:p-4 border transition-all w-full max-w-full overflow-hidden ${
            isChestClaimed
              ? "bg-emerald-500/5 border-emerald-500/20"
              : canClaimChest
              ? "bg-amber-500/10 border-amber-500/30"
              : "bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10"
          }`}
        >
          <div className="flex items-center justify-between gap-2 sm:gap-3 w-full min-w-0 max-w-full">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 overflow-hidden">
              <div
                className={`p-2 sm:p-2.5 rounded-xl shrink-0 ${
                  isChestClaimed
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : canClaimChest
                    ? "bg-amber-500 text-white"
                    : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                }`}
              >
                <Gift size={18} />
              </div>
              <div className="flex flex-col min-w-0 flex-1 overflow-hidden">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                    Günün Bonus Sandığı
                  </h3>
                  <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-md shrink-0">
                    +{chestPoints} XP
                  </span>
                </div>
                <div className="w-full min-w-0 max-w-full overflow-hidden mt-0.5">
                  <MarqueeText as="p" className="text-[10.5px] sm:text-[11px] text-neutral-500 dark:text-neutral-400">
                    {isChestClaimed
                      ? "Tebrikler! Bugünün sandık ödülü toplandı."
                      : canClaimChest
                      ? "Tüm görevler tamamlandı, sandığı açabilirsiniz!"
                      : `Tüm görevleri tamamlayarak sandığı açın (${completedCount}/${totalCount})`}
                  </MarqueeText>
                </div>
              </div>
            </div>

            <div className="shrink-0 pl-1">
              {isChestClaimed ? (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-xl flex items-center gap-1">
                  <CheckCircle2 size={12} /> Açıldı
                </span>
              ) : canClaimChest ? (
                <Button
                  size="sm"
                  onClick={handleClaimChest}
                  disabled={claimingChest}
                  className="bg-amber-500 hover:bg-amber-600 text-white font-semibold text-[11px] h-7 px-2.5 rounded-xl shadow-sm animate-pulse"
                >
                  {claimingChest ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    "Sandığı Aç"
                  )}
                </Button>
              ) : (
                <span className="text-[11px] font-semibold text-neutral-500 bg-black/5 dark:bg-white/5 px-2 py-0.5 rounded-lg">
                  {completedCount}/{totalCount}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Görev Listeleri */}
        <div className="flex flex-col gap-3.5 mt-0.5 w-full max-w-full overflow-hidden">
          {/* Sabit Ana Görevler */}
          {pinnedTasks.length > 0 && (
            <div className="flex flex-col gap-2 w-full max-w-full">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
                  Ana Görevler
                </span>
                <span className="text-[10px] text-neutral-400 font-medium">
                  {pinnedTasks.filter((t) => t.completed).length}/{pinnedTasks.length}
                </span>
              </div>
              <div className="flex flex-col gap-2 w-full max-w-full">
                {pinnedTasks.map(renderTaskCard)}
              </div>
            </div>
          )}

          {/* Günün Özel Havuz Görevleri */}
          {otherTasks.length > 0 && (
            <div className="flex flex-col gap-2 w-full max-w-full">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
                  Günün Havuz Görevleri
                </span>
                <span className="text-[10px] text-neutral-400 font-medium">
                  {otherTasks.filter((t) => t.completed).length}/{otherTasks.length}
                </span>
              </div>
              <div className="flex flex-col gap-2 w-full max-w-full">
                {otherTasks.map(renderTaskCard)}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
