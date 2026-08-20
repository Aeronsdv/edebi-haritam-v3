"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Crown,
  Flame,
  HelpCircle,
  Medal,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  X,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getLevelInfo } from "@/lib/level";

type RankItem = {
  userId: string;
  name: string;
  image: string | null;
  points: number;
  level?: number;
};

type OverallItem = RankItem & {
  level: number;
};

type LeaderboardResponse = {
  success: boolean;
  data: {
    overall: OverallItem[];
    periods: {
      daily: RankItem[];
      weekly: RankItem[];
      monthly: RankItem[];
    };
    myGoal: {
      current: number;
      nextGoal: number;
      remaining: number;
      progressPercent: number;
    };
  };
};

type PeriodType = "overall" | "daily" | "weekly" | "monthly";

export default function ScoreBoardPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LeaderboardResponse["data"] | null>(null);
  const [activeTab, setActiveTab] = useState<PeriodType>("overall");
  const [searchQuery, setSearchQuery] = useState("");
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  const fetchLeaderboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/leaderboard", { cache: "no-store" });
      const json: LeaderboardResponse = await res.json();

      if (!res.ok || !json?.success) {
        throw new Error("Liderlik verisi alınamadı");
      }

      setData(json.data);
    } catch {
      setError("Liderlik tablosu yüklenemedi. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  // Get active list based on period tab
  const rawActiveList = useMemo(() => {
    if (!data) return [];
    switch (activeTab) {
      case "daily":
        return data.periods.daily;
      case "weekly":
        return data.periods.weekly;
      case "monthly":
        return data.periods.monthly;
      case "overall":
      default:
        return data.overall;
    }
  }, [data, activeTab]);

  // Add calculated level to items if missing
  const activeList = useMemo(() => {
    return rawActiveList.map((item) => ({
      ...item,
      level: item.level ?? getLevelInfo(item.points).level,
    }));
  }, [rawActiveList]);

  // Filtered by search query
  const filteredList = useMemo(() => {
    if (!searchQuery.trim()) return activeList;
    const query = searchQuery.trim().toLowerCase();
    return activeList.filter((item) => item.name.toLowerCase().includes(query));
  }, [activeList, searchQuery]);

  // Top 3 for podium (only when not searching)
  const topThree = useMemo(() => {
    if (searchQuery.trim()) return [];
    return activeList.slice(0, 3);
  }, [activeList, searchQuery]);

  // Remaining list items (rank #4+ or all search results)
  const listItems = useMemo(() => {
    if (searchQuery.trim()) {
      return filteredList;
    }
    return activeList.slice(3);
  }, [activeList, filteredList, searchQuery]);

  // Tab configurations
  const tabs: { key: PeriodType; label: string; icon: React.ReactNode; badge: string }[] = [
    {
      key: "overall",
      label: "Genel",
      icon: <Trophy className="w-3.5 h-3.5" />,
      badge: "Tüm Zamanlar",
    },
    {
      key: "daily",
      label: "Bugün",
      icon: <Zap className="w-3.5 h-3.5" />,
      badge: "Son 24 Saat",
    },
    {
      key: "weekly",
      label: "Bu Hafta",
      icon: <Flame className="w-3.5 h-3.5" />,
      badge: "Son 7 Gün",
    },
    {
      key: "monthly",
      label: "Bu Ay",
      icon: <TrendingUp className="w-3.5 h-3.5" />,
      badge: "Son 30 Gün",
    },
  ];

  return (
    <div className="min-h-screen pb-16">

      <div className="relative max-w-4xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-8 space-y-5 sm:space-y-6">
        {/* Mobile-First Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/kullanicilar">
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 rounded-full border-2 dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 transition-transform active:scale-95"
                aria-label="Geri Dön"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-neutral-900 dark:text-white">
                  Liderlik Tablosu
                </h1>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                En aktif edebiyat kaşifleri ve puan yarışları
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={fetchLeaderboard}
            disabled={loading}
            className="rounded-full h-9 px-3 text-xs gap-1.5 border-2 dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-blue-500" : ""}`} />
            <span className="hidden sm:inline">Yenile</span>
          </Button>
        </div>

        {/* Loading State (High Fidelity Skeleton) */}
        {loading && (
          <div className="space-y-4 animate-pulse">
            {/* Goal Skeleton */}
            <div className="rounded-3xl border-2 dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 p-4 sm:p-5 h-36" />
            {/* Tabs Skeleton */}
            <div className="h-11 rounded-2xl dark:bg-white/5 bg-black/5" />
            {/* Podium Skeleton */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 items-end pt-8 h-64">
              <div className="h-44 rounded-2xl dark:bg-white/5 bg-black/5" />
              <div className="h-56 rounded-2xl dark:bg-white/10 bg-black/10" />
              <div className="h-36 rounded-2xl dark:bg-white/5 bg-black/5" />
            </div>
            {/* List Skeleton */}
            <div className="space-y-2 pt-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-16 rounded-2xl dark:bg-white/5 bg-black/5" />
              ))}
            </div>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="py-12 px-4 rounded-3xl border-2 border-red-500/20 bg-red-500/5 text-center space-y-3">
            <p className="text-sm font-medium text-red-500 dark:text-red-400">{error}</p>
            <Button
              onClick={fetchLeaderboard}
              variant="outline"
              size="sm"
              className="rounded-full border-red-500/30 text-red-500 hover:bg-red-500/10"
            >
              Tekrar Dene
            </Button>
          </div>
        )}

        {!loading && !error && data && (
          <>
            {/* 1. Mobile-Optimized Personal Goal & Level Progress Card */}
            <div className="relative overflow-hidden rounded-3xl border-2 dark:border-white/10 border-black/10 dark:bg-gradient-to-b dark:from-white/[0.08] dark:to-white/[0.02] bg-gradient-to-b from-black/[0.04] to-black/[0.01] p-4 sm:p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400">
                    <Target className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-neutral-900 dark:text-white">Puan Hedefin</h2>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Sonraki hedef: <span className="font-semibold dark:text-neutral-200 text-neutral-700">{data.myGoal.nextGoal.toLocaleString("tr-TR")} XP</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold">
                  %{data.myGoal.progressPercent}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="relative mb-3.5">
                <Progress
                  value={data.myGoal.progressPercent}
                  className="h-2.5 rounded-full dark:bg-white/10 bg-black/10"
                />
              </div>

              {/* 3 Metric Pills */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl border dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 py-2 px-1">
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider">Mevcut</span>
                  <span className="text-sm sm:text-base font-extrabold text-neutral-800 dark:text-neutral-100">
                    {data.myGoal.current.toLocaleString("tr-TR")}
                  </span>
                </div>
                <div className="rounded-2xl border dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 py-2 px-1">
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider">Kalan XP</span>
                  <span className="text-sm sm:text-base font-extrabold text-neutral-800 dark:text-neutral-100">
                    {data.myGoal.remaining.toLocaleString("tr-TR")}
                  </span>
                </div>
                <div className="rounded-2xl border dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 py-2 px-1">
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider">İlerleme</span>
                  <span className="text-sm sm:text-base font-extrabold text-blue-600 dark:text-blue-400">
                    %{data.myGoal.progressPercent}
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Timeframe Segmented Control (Pill Tabs) */}
            <div className="space-y-2">
              <div className="p-1 rounded-2xl border-2 dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 grid grid-cols-4 gap-1">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => {
                        setActiveTab(tab.key);
                        setSearchQuery("");
                      }}
                      className={`relative flex items-center justify-center gap-1.5 py-2 px-1 sm:px-3 rounded-xl font-bold text-xs sm:text-sm transition-all active:scale-95 ${
                        isActive
                          ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                          : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5"
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Tab Description / Participant Count */}
              <div className="flex items-center justify-between px-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  {activeTab === "overall" && "Tüm zamanların en yüksek XP'li üyeleri"}
                  {activeTab === "daily" && "Bugün toplanan XP sıralaması"}
                  {activeTab === "weekly" && "Bu hafta toplanan XP sıralaması"}
                  {activeTab === "monthly" && "Son 30 günde toplanan XP sıralaması"}
                </span>
                <span className="font-semibold">{activeList.length} yarışmacı</span>
              </div>
            </div>

            {/* 3. Interactive 3D Gamified Podium (Top 3 Users) */}
            {!searchQuery && topThree.length > 0 && (
              <div className="pt-4 pb-2">
                <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end max-w-lg mx-auto">
                  {/* #2 Rank - Silver (Left) */}
                  {topThree[1] ? (
                    <PodiumCard
                      item={topThree[1]}
                      rank={2}
                      type="silver"
                      currentUserId={session?.user?.id}
                    />
                  ) : (
                    <div className="h-36 sm:h-44 rounded-3xl border-2 border-dashed dark:border-white/10 border-black/10 flex items-center justify-center text-xs text-neutral-400">
                      -
                    </div>
                  )}

                  {/* #1 Rank - Gold (Center, Elevated) */}
                  {topThree[0] ? (
                    <PodiumCard
                      item={topThree[0]}
                      rank={1}
                      type="gold"
                      currentUserId={session?.user?.id}
                    />
                  ) : (
                    <div className="h-44 sm:h-56 rounded-3xl border-2 border-dashed dark:border-white/10 border-black/10 flex items-center justify-center text-xs text-neutral-400">
                      -
                    </div>
                  )}

                  {/* #3 Rank - Bronze (Right) */}
                  {topThree[2] ? (
                    <PodiumCard
                      item={topThree[2]}
                      rank={3}
                      type="bronze"
                      currentUserId={session?.user?.id}
                    />
                  ) : (
                    <div className="h-32 sm:h-40 rounded-3xl border-2 border-dashed dark:border-white/10 border-black/10 flex items-center justify-center text-xs text-neutral-400">
                      -
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Empty state for period if no one is in the list */}
            {activeList.length === 0 && (
              <div className="py-12 text-center rounded-3xl border-2 dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 p-6 space-y-2">
                <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mb-2">
                  <Flame className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-neutral-800 dark:text-neutral-200">
                  Bu dönemde henüz puan toplayan yok!
                </p>
                <p className="text-xs text-neutral-500 max-w-xs mx-auto">
                  Kitap ve yazar düzenlemesi yaparak veya quiz çözerek ilk sıraya sen yerleş!
                </p>
              </div>
            )}

            {/* 4. Search Filter & Full Leaderboard List */}
            {activeList.length > 0 && (
              <div className="space-y-3 pt-2">
                {/* Search Bar */}
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Sıralamada kullanıcı ara..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-9 py-2.5 rounded-2xl text-xs sm:text-sm border-2 dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-blue-500/50 transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* List Header */}
                <div className="flex items-center justify-between px-2 pt-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-blue-500" />
                    {searchQuery ? `Arama Sonuçları (${listItems.length})` : "Sıralama Listesi"}
                  </h3>
                  <span className="text-[11px] text-neutral-400">Puan (XP)</span>
                </div>

                {/* Rows */}
                {listItems.length === 0 ? (
                  <div className="py-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                    &quot;{searchQuery}&quot; ile eşleşen kullanıcı bulunamadı.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {listItems.map((item) => {
                      // Calculate original rank
                      const originalRank = activeList.findIndex((i) => i.userId === item.userId) + 1;
                      const isCurrentUser = session?.user?.id === item.userId;

                      return (
                        <Link
                          key={`${activeTab}-${item.userId}`}
                          href={`/kullanicilar/${item.userId}`}
                          className={`group flex items-center justify-between p-2.5 sm:p-3.5 rounded-2xl border-2 transition-all active:scale-[0.98] ${
                            isCurrentUser
                              ? "border-blue-500/40 bg-blue-500/10 dark:bg-blue-500/15 shadow-sm shadow-blue-500/10"
                              : "border-black/5 dark:border-white/5 bg-black/5 dark:bg-white/5 hover:border-black/15 hover:dark:border-white/15 hover:bg-black/10 hover:dark:bg-white/10"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            {/* Rank Badge */}
                            <div
                              className={`w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-xl flex items-center justify-center text-xs font-extrabold ${
                                originalRank <= 3
                                  ? originalRank === 1
                                    ? "bg-amber-400/20 text-amber-500 dark:text-amber-400 border border-amber-400/30"
                                    : originalRank === 2
                                    ? "bg-slate-400/20 text-slate-600 dark:text-slate-300 border border-slate-400/30"
                                    : "bg-amber-700/20 text-amber-700 dark:text-amber-400 border border-amber-700/30"
                                  : "bg-black/5 dark:bg-white/5 text-neutral-500 dark:text-neutral-400"
                              }`}
                            >
                              #{originalRank}
                            </div>

                            {/* Avatar */}
                            <div className="relative w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full overflow-hidden border border-black/10 dark:border-white/10 dark:bg-white/10 bg-black/10">
                              {item.image ? (
                                <Image
                                  src={item.image}
                                  alt={item.name}
                                  fill
                                  className="object-cover"
                                  sizes="40px"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs font-black dark:text-white text-neutral-800">
                                  {item.name.slice(0, 1).toUpperCase()}
                                </div>
                              )}
                            </div>

                            {/* Name & Level */}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate group-hover:text-blue-500 transition-colors">
                                  {item.name}
                                </p>
                                {isCurrentUser && (
                                  <span className="shrink-0 px-1.5 py-0.2 rounded-md bg-blue-500 text-[10px] font-extrabold text-white">
                                    Sen
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                                Seviye {item.level}
                              </p>
                            </div>
                          </div>

                          {/* XP Score Badge */}
                          <div className="shrink-0 text-right pl-2">
                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-500/10 dark:bg-blue-500/15 border border-blue-500/20 text-blue-600 dark:text-blue-300 font-extrabold text-xs sm:text-sm">
                              <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
                              <span>{item.points.toLocaleString("tr-TR")}</span>
                              <span className="text-[10px] font-semibold opacity-75">XP</span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 5. How to earn points (Collapsible Guide Card) */}
            <div className="rounded-3xl border-2 dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 p-4 sm:p-5 transition-all">
              <button
                onClick={() => setShowHowItWorks((prev) => !prev)}
                className="w-full flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400">
                    <HelpCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white">
                      Nasıl Puan (XP) Kazanılır?
                    </h4>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Sıralamada yükselmenin ve ödüller kazanmanın yolları
                    </p>
                  </div>
                </div>
                <div className="p-1 rounded-full text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200">
                  {showHowItWorks ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {showHowItWorks && (
                <div className="mt-4 pt-4 border-t dark:border-white/10 border-black/10 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
                      <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                      Kitap & Yazar Düzenleme
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Onaylanan her yazar veya kitap katkınız için <span className="font-bold text-blue-500">+5 XP</span> kazanırsınız.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
                      <Trophy className="w-3.5 h-3.5 text-amber-500" />
                      Başarım Kilitleri
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Keşif ve topluluk başarımlarını tamamlayarak büyük XP bonusları kazanın.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
                      <Zap className="w-3.5 h-3.5 text-yellow-500" />
                      Edebi Quizler
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Quiz sorularını doğru yanıtlayarak anlık puan kazanın ve seviye atlayın.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
                      <Flame className="w-3.5 h-3.5 text-rose-500" />
                      Kulüp ve Topluluk Etkinlikleri
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Kulüplerdeki tartışmalara ve edebiyat etkinliklerine katılarak puanlarınızı artırın.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// Podium Card Component (Gold, Silver, Bronze Gamified Pedestals)
// -------------------------------------------------------------
function PodiumCard({
  item,
  rank,
  type,
  currentUserId,
}: {
  item: RankItem;
  rank: 1 | 2 | 3;
  type: "gold" | "silver" | "bronze";
  currentUserId?: string;
}) {
  const isMe = currentUserId === item.userId;

  const config = {
    gold: {
      cardClass:
        "dark:bg-gradient-to-b dark:from-amber-500/25 dark:via-amber-500/10 dark:to-transparent bg-gradient-to-b from-amber-100/90 via-amber-50/40 to-transparent border-amber-400/50 dark:border-amber-400/40 shadow-lg shadow-amber-500/15",
      pedestalHeight: "h-48 sm:h-56",
      avatarRing: "ring-3 sm:ring-4 ring-amber-400 shadow-lg shadow-amber-500/30",
      rankBadge: "bg-amber-400 text-amber-950 font-black shadow-md shadow-amber-500/30",
      avatarSize: "w-13 h-13 sm:w-16 sm:h-16",
      icon: <Crown className="w-5 h-5 sm:w-6 sm:h-6 text-amber-500 animate-bounce" />,
      tagColor: "text-amber-600 dark:text-amber-300",
    },
    silver: {
      cardClass:
        "dark:bg-gradient-to-b dark:from-slate-400/20 dark:via-slate-400/5 dark:to-transparent bg-gradient-to-b from-slate-100/90 via-slate-50/40 to-transparent border-slate-300/60 dark:border-slate-400/30 shadow-md",
      pedestalHeight: "h-40 sm:h-48",
      avatarRing: "ring-2 sm:ring-3 ring-slate-300 dark:ring-slate-400",
      rankBadge: "bg-slate-300 dark:bg-slate-400 text-slate-900 font-black",
      avatarSize: "w-11 h-11 sm:w-13 sm:h-13",
      icon: <Medal className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />,
      tagColor: "text-slate-600 dark:text-slate-300",
    },
    bronze: {
      cardClass:
        "dark:bg-gradient-to-b dark:from-amber-800/20 dark:via-amber-800/5 dark:to-transparent bg-gradient-to-b from-amber-900/10 via-amber-900/5 to-transparent border-amber-700/40 dark:border-amber-700/30 shadow-md",
      pedestalHeight: "h-36 sm:h-42",
      avatarRing: "ring-2 ring-amber-700/50 dark:ring-amber-600/60",
      rankBadge: "bg-amber-700/80 text-amber-100 font-black",
      avatarSize: "w-10 h-10 sm:w-12 sm:h-12",
      icon: <Medal className="w-4 h-4 text-amber-700 dark:text-amber-500" />,
      tagColor: "text-amber-700 dark:text-amber-400",
    },
  }[type];

  return (
    <Link
      href={`/kullanicilar/${item.userId}`}
      className={`group relative flex flex-col items-center justify-end rounded-3xl border-2 p-2.5 sm:p-3.5 text-center transition-all duration-300 hover:scale-[1.03] active:scale-[0.98] ${config.cardClass} ${config.pedestalHeight}`}
    >
      {/* Crown / Icon above avatar */}
      <div className="mb-1 flex items-center justify-center">
        {config.icon}
      </div>

      {/* Avatar Container */}
      <div className="relative mb-2">
        <div
          className={`relative rounded-full overflow-hidden dark:bg-white/10 bg-black/10 ${config.avatarSize} ${config.avatarRing}`}
        >
          {item.image ? (
            <Image
              src={item.image}
              alt={item.name}
              fill
              className="object-cover"
              sizes="80px"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sm font-black dark:text-white text-neutral-800">
              {item.name.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>

        {/* Rank Number Badge on Avatar */}
        <div
          className={`absolute -bottom-1 left-1/2 -translate-x-1/2 text-[10px] sm:text-xs rounded-full w-5 h-5 flex items-center justify-center ${config.rankBadge}`}
        >
          #{rank}
        </div>
      </div>

      {/* User Name */}
      <div className="w-full min-w-0 mt-1">
        <p className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate group-hover:text-blue-500 transition-colors">
          {item.name}
        </p>
        {isMe && (
          <span className="inline-block px-1.5 py-0.2 rounded-md bg-blue-500 text-[9px] font-black text-white mt-0.5">
            Sen
          </span>
        )}
      </div>

      {/* Points (XP) */}
      <div className="mt-1 flex items-center gap-0.5">
        <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
        <span className="text-xs sm:text-sm font-extrabold text-neutral-800 dark:text-neutral-100">
          {item.points.toLocaleString("tr-TR")}
        </span>
        <span className="text-[9px] font-semibold text-neutral-400">XP</span>
      </div>

      {/* Level Tag */}
      <div className="text-[10px] text-neutral-500 dark:text-neutral-400 font-medium">
        Seviye {item.level}
      </div>
    </Link>
  );
}
