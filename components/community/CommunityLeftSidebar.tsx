"use client";

import * as React from "react";
import { widthPct } from "@/lib/tw";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Compass,
  LibraryBig,
  Handshake,
  Calendar,
  Map,
  Users,
  Book,
  Eye,
  Sparkles,
  Loader2,
  CheckCircle2,
  GraduationCap,
  MessageSquare,
  MessageCircle,
  Heart,
  BookOpen,
  MapPin,
  Gift,
  ArrowRight,
  ChevronRight,
  Zap,
} from "lucide-react";
import { DailyTasksModal, FormattedDailyTask } from "./DailyTasksModal";
import { MarqueeText } from "@/components/ui/MarqueeText";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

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
  Zap,
};

function TaskIcon({ name, className, size = 15 }: { name: string; className?: string; size?: number }) {
  const IconComponent = iconMap[name] || Sparkles;
  return <IconComponent className={className} size={size} />;
}

export function CommunityDailyTasks() {
  const { status } = useSession();
  const [tasks, setTasks] = React.useState<FormattedDailyTask[]>([]);
  const [pinnedTasks, setPinnedTasks] = React.useState<FormattedDailyTask[]>([]);
  const [otherTasks, setOtherTasks] = React.useState<FormattedDailyTask[]>([]);
  const [overallPercentage, setOverallPercentage] = React.useState<number>(0);
  const [streak, setStreak] = React.useState<number>(1);
  const [isChestClaimed, setIsChestClaimed] = React.useState<boolean>(false);
  const [canClaimChest, setCanClaimChest] = React.useState<boolean>(false);
  const [allCompleted, setAllCompleted] = React.useState<boolean>(false);
  const [chestPoints, setChestPoints] = React.useState<number>(50);
  const [completedCount, setCompletedCount] = React.useState<number>(0);
  const [totalCount, setTotalCount] = React.useState<number>(0);
  const [secondsUntilMidnight, setSecondsUntilMidnight] = React.useState<number>(0);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = React.useState<boolean>(false);
  const [claimingTaskId, setClaimingTaskId] = React.useState<string | null>(null);

  const fetchDailyTasks = React.useCallback(async () => {
    if (status !== "authenticated") return;
    try {
      const res = await fetch("/api/community/daily-tasks");
      const payload = await res.json();
      if (res.ok && payload.success) {
        setTasks(payload.tasks || []);
        setPinnedTasks(payload.pinnedTasks || []);
        setOtherTasks(payload.otherTasks || []);
        setOverallPercentage(payload.overallPercentage || 0);
        setStreak(payload.streak || 1);
        setIsChestClaimed(payload.isChestClaimed || false);
        setCanClaimChest(payload.canClaimChest || false);
        setAllCompleted(payload.allCompleted || false);
        setChestPoints(payload.chestPoints || 50);
        setCompletedCount(payload.completedCount || 0);
        setTotalCount(payload.totalCount || 0);
        setSecondsUntilMidnight(payload.secondsUntilMidnight || 0);
      }
    } catch (err) {
      console.error("Error fetching daily tasks:", err);
    } finally {
      setLoading(false);
    }
  }, [status]);

  React.useEffect(() => {
    if (status === "authenticated") {
      fetchDailyTasks();
    } else if (status === "unauthenticated") {
      setLoading(false);
    }
  }, [status, fetchDailyTasks]);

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
        fetchDailyTasks();
      } else {
        toast({
          title: "Hata",
          description: data.error || "Ödül alınamadı.",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Claim error:", err);
    } finally {
      setClaimingTaskId(null);
    }
  };

  if (status !== "authenticated") return null;

  // We display all pinned tasks in the left sidebar (or first 3 tasks if none pinned)
  const displayTasks = pinnedTasks.length > 0 ? pinnedTasks : tasks.slice(0, 3);
  const extraCount = Math.max(0, totalCount - displayTasks.length);

  return (
    <>
      <div className="rounded-[24px] p-5 bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07]">
        <div className="flex flex-col gap-3.5">
          {/* Header without streak clutter */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <h2 className="text-lg font-semibold">Günlük Görevler</h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Görevlerini asla aksatma!</p>
            </div>
            <div className="flex shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 px-2.5 py-1 font-semibold text-xs">
              %{overallPercentage}
            </div>
          </div>

          {/* Genel İlerleme Çubuğu */}
          <div className="w-full h-1.5 rounded-full bg-neutral-200/70 dark:bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full bg-blue-600 transition-all duration-500 ease-out ${widthPct(overallPercentage)}`}
            />
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-5">
              <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
            </div>
          ) : (
            <div className="flex flex-col gap-2 mt-0.5">
              <ul className="flex flex-col gap-2">
                {displayTasks.map((task) => {
                  const isReadyToClaim = task.completed && !task.claimed;
                  const isClaimed = task.claimed;
                  const isClaiming = claimingTaskId === task.id;

                  return (
                    <li
                      key={task.id}
                      className={`relative rounded-2xl p-2.5 transition-all border ${
                        isClaimed
                          ? "bg-emerald-500/5 dark:bg-emerald-950/15 border-emerald-500/20"
                          : isReadyToClaim
                          ? "bg-amber-500/10 dark:bg-amber-950/25 border-amber-500/30"
                          : "border-transparent bg-black/[0.03] hover:border-black/[0.06] dark:bg-white/[0.04] dark:hover:border-white/[0.07]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div
                            className={`p-1.5 rounded-xl shrink-0 ${
                              isClaimed
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                : isReadyToClaim
                                ? "bg-amber-500/20 text-amber-600 dark:text-amber-400 animate-pulse"
                                : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                            }`}
                          >
                            <TaskIcon name={task.icon} size={15} />
                          </div>

                          <div className="flex flex-col min-w-0 flex-1 overflow-hidden">
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex-1 min-w-0 overflow-hidden">
                                <MarqueeText as="h3" className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                                  {task.title}
                                </MarqueeText>
                              </div>
                              <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                                +{task.points} XP
                              </span>
                            </div>

                            {/* Progress bar + label */}
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-full h-1 rounded-full bg-neutral-200/60 dark:bg-white/5 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ease-out ${
                                    isClaimed
                                      ? "bg-emerald-500"
                                      : isReadyToClaim
                                      ? "bg-amber-500"
                                      : "bg-blue-500"
                                  } ${widthPct(task.progress)}`}
                                />
                              </div>
                              <span className="text-[10px] font-semibold shrink-0 text-neutral-500">
                                {task.progressLabel}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Action or Claim Button */}
                        <div className="shrink-0 pl-1">
                          {isClaimed ? (
                            <span className="flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
                              <CheckCircle2 size={11} /> Alındı
                            </span>
                          ) : isReadyToClaim ? (
                            <Button
                              size="sm"
                              onClick={(e) => handleClaimTask(task.id, e)}
                              disabled={isClaiming}
                              className="bg-amber-500 hover:bg-amber-600 text-white font-semibold text-[10px] h-6 px-2 rounded-lg shadow-sm animate-pulse"
                            >
                              {isClaiming ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                "Ödülü Al"
                              )}
                            </Button>
                          ) : (
                            <Link href={task.actionUrl}>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-[10px] h-6 px-1.5 rounded-lg text-neutral-600 dark:text-neutral-400 hover:text-blue-500 hover:bg-blue-500/10 font-medium"
                              >
                                <span>{task.actionLabel || "Git"}</span>
                                <ArrowRight size={10} className="ml-0.5" />
                              </Button>
                            </Link>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Daha Fazla Görev / Ödül Sandığı Butonu */}
              <Button
                variant="outline"
                onClick={() => setIsModalOpen(true)}
                className="w-full mt-1.5 rounded-2xl h-9 border-dashed border dark:border-white/10 border-black/10 dark:hover:border-blue-500 hover:border-blue-500 text-xs font-semibold flex items-center justify-between px-3 transition-all"
              >
                <div className="flex items-center gap-1.5">
                  <Gift size={14} className="text-amber-500" />
                  <span>
                    {extraCount > 0 ? `Daha Fazla Görev (+${extraCount})` : "Tüm Görevler & Sandık"}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 text-blue-600 dark:text-blue-400 text-xs font-semibold">
                  <span>Detay</span>
                  <ChevronRight size={13} />
                </div>
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Detaylı Görevler & Ödül Merkezi Modalı */}
      <DailyTasksModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        tasks={tasks}
        pinnedTasks={pinnedTasks}
        otherTasks={otherTasks}
        streak={streak}
        isChestClaimed={isChestClaimed}
        canClaimChest={canClaimChest}
        allCompleted={allCompleted}
        chestPoints={chestPoints}
        completedCount={completedCount}
        totalCount={totalCount}
        secondsUntilMidnight={secondsUntilMidnight}
        onRefresh={fetchDailyTasks}
      />
    </>
  );
}

const formatCount = (count: number): string => {
  const val = count || 0;
  if (val >= 1000000) {
    return (val / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  }
  if (val >= 1000) {
    return (val / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  }
  return val.toString();
};

export function CommunityLeftSidebar({ showTasks = true }: { showTasks?: boolean }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  const [communityScore, setCommunityScore] = React.useState<number>(0);
  const [totalUsers, setTotalUsers] = React.useState<number>(0);
  const [totalBooks, setTotalBooks] = React.useState<number>(0);
  const [totalViews, setTotalViews] = React.useState<number>(0);

  React.useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/community/daily-tasks")
        .then((res) => res.json())
        .then((payload) => {
          if (payload.success) {
            setCommunityScore(payload.communityScore || 0);
            if (payload.stats) {
              setTotalUsers(payload.stats.totalUsers || 0);
              setTotalBooks(payload.stats.totalBooks || 0);
              setTotalViews(payload.stats.totalViews || 0);
            }
          }
        })
        .catch((err) => console.error("Error fetching community stats:", err));
    }
  }, [status]);

  // Determine active item
  const isPathActive = (href: string) => {
    if (href === "/topluluk") {
      return pathname === "/topluluk";
    }
    if (href === "/topluluk/kulupler") {
      return pathname.startsWith("/topluluk/kulupler") || pathname.startsWith("/topluluk/kuluplerim");
    }
    return pathname.startsWith(href);
  };

  const navItems = [
    { label: "Topluluk Akışı", href: "/topluluk", icon: Compass },
    { label: "Kütüphane", href: "/topluluk/kutuphane", icon: LibraryBig },
    { label: "Kulüpler", href: "/topluluk/kulupler", icon: Handshake },
    { label: "Etkinlikler", href: "/topluluk/etkinlikler", icon: Calendar },
    { label: "Edebi Quiz", href: "/quiz", icon: GraduationCap },
    { label: "Edebi Harita", href: "/harita", icon: Map },
  ];

  return (
    <>
      {/* Topluluk Merkezi Menüsü */}
      <div className="flex flex-col gap-5 rounded-[24px] p-5 bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07]">
        <div className="flex flex-col">
          <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Topluluk</h2>
          <p className="text-[13px] text-neutral-500">Edebiyat meraklılarının buluşma noktası.</p>
        </div>

        <div>
          <ul className="-mx-2 flex flex-col">
            {navItems.map((item) => {
              const active = isPathActive(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors ${
                      active ? "bg-black/[0.05] text-neutral-900 dark:bg-white/[0.08] dark:text-white" : "text-neutral-600 hover:bg-black/[0.03] hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/[0.04] dark:hover:text-white"
                    }`}
                  >
                    <Icon className={`size-5 ${active ? "text-blue-600 dark:text-blue-400" : ""}`} strokeWidth={active ? 2 : 1.75} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Topluluk İstatistikleri */}
        <div className="flex justify-between items-center px-2">
          <div className="flex items-center gap-2" title="Toplam Üye Sayısı">
            <Users size={16} className="text-neutral-500" />
            <p className="text-[14px] font-medium tabular-nums text-neutral-500">{formatCount(totalUsers)}</p>
          </div>
          <div className="h-2 w-px bg-neutral-300 dark:bg-neutral-600"></div>
          <div className="flex items-center gap-2" title="Toplam Kitap Sayısı">
            <Book size={16} className="text-neutral-500" />
            <p className="text-[14px] font-medium tabular-nums text-neutral-500">{formatCount(totalBooks)}</p>
          </div>
          <div className="h-2 w-px bg-neutral-300 dark:bg-neutral-600"></div>
          <div className="flex items-center gap-2" title="Toplam Görüntülenme Sayısı">
            <Eye size={16} className="text-neutral-500" />
            <p className="text-[14px] font-medium tabular-nums text-neutral-500">{formatCount(totalViews)}</p>
          </div>
        </div>

        {/* Topluluk Puanı */}
        {status === "authenticated" && (
          <div className="rounded-2xl bg-black/[0.03] p-4 dark:bg-white/[0.05]">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="shrink-0 text-blue-600 dark:text-blue-400" size={16} />
              <p className="font-semibold text-sm">
                Topluluk Puanın: {communityScore.toLocaleString("tr-TR")}
              </p>
            </div>
            <p className="text-[12.5px] text-neutral-500">Günlük görevleri tamamlayarak puan kazan.</p>
          </div>
        )}
      </div>

      {/* Günlük Görevler */}
      {showTasks && <CommunityDailyTasks />}
    </>
  );
}
