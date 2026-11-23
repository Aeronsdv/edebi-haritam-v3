"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowLeft, Award, BookOpen, ChevronDown, ChevronUp, Crown, Flame, HelpCircle, Medal, RefreshCw, RotateCw, Search, Sparkles, Target, TrendingUp, Trophy, Users, X, Zap } from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import { widthPct } from "@/lib/tw";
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

  const myId = session?.user?.id;
  const myRank = activeList.findIndex((u) => u.userId === myId);

  return (
    <div className="mx-auto max-w-3xl px-5 pb-24">
      <header className="pb-8 pt-6 text-center lg:pt-10">
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">Topluluk</p>
        <h1 className="mt-1 text-4xl font-semibold tracking-[-0.04em] sm:text-[48px]">Skor tablosu</h1>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-neutral-500 dark:text-neutral-400">Katkı, quiz ve başarımlarla kazanılan XP sıralaması.</p>
      </header>

      {loading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-28 rounded-[24px] bg-black/[0.04] dark:bg-white/[0.04]" />
          <div className="mx-auto h-11 w-80 rounded-full bg-black/[0.04] dark:bg-white/[0.04]" />
          <div className="h-56 rounded-[24px] bg-black/[0.04] dark:bg-white/[0.04]" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center rounded-[24px] bg-red-500/[0.06] px-6 py-14 text-center">
          <p className="text-[15px] font-medium text-red-600 dark:text-red-400">{error}</p>
          <button onClick={fetchLeaderboard} className="press mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-black/[0.05] px-5 text-[14px] font-medium dark:bg-white/[0.08]">
            <RotateCw className="size-4" /> Tekrar dene
          </button>
        </div>
      ) : data ? (
        <>
          {/* Kişisel hedef */}
          {myId && (
            <section className="mb-8 rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03]">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[15px] font-semibold">Senin durumun</p>
                <p className="text-[13px] text-neutral-500">{myRank >= 0 ? `${myRank + 1}. sıradasın` : 'Henüz listede değilsin'}</p>
              </div>
              <p className="mt-2 text-[28px] font-semibold tabular-nums tracking-[-0.03em]">
                {data.myGoal.current.toLocaleString('tr-TR')} <span className="text-[15px] font-medium text-neutral-500">XP</span>
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                <div className={`h-full rounded-full bg-blue-600 dark:bg-blue-400 ${widthPct(data.myGoal.progressPercent)}`} />
              </div>
              <p className="mt-2 text-[13px] text-neutral-500">
                Sonraki hedef {data.myGoal.nextGoal.toLocaleString('tr-TR')} XP · {data.myGoal.remaining.toLocaleString('tr-TR')} XP kaldı
              </p>
            </section>
          )}

          {/* Dönem */}
          <div className="mb-8 flex flex-col items-center gap-2">
            <div className="inline-flex rounded-[14px] bg-black/[0.04] p-1 dark:bg-white/[0.06]">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`relative h-9 rounded-[10px] px-4 text-[13.5px] font-medium transition-colors ${activeTab === t.key ? 'text-neutral-900 dark:text-white' : 'text-neutral-500'}`}
                >
                  {activeTab === t.key && <motion.span layoutId="score-tab" transition={{ type: 'spring', stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-[10px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-white/[0.14]" />}
                  <span className="relative">{t.label}</span>
                </button>
              ))}
            </div>
            <p className="text-[12.5px] text-neutral-500">
              {tabs.find((t) => t.key === activeTab)?.badge} · {activeList.length} okur
            </p>
          </div>

          {activeList.length === 0 ? (
            <div className="flex flex-col items-center rounded-[28px] border border-dashed border-black/[0.08] px-6 py-16 text-center dark:border-white/[0.08]">
              <Trophy className="size-8 text-neutral-400" strokeWidth={1.5} />
              <p className="mt-3 text-[17px] font-semibold">Bu dönemde henüz puan yok</p>
              <p className="mt-1 text-[14px] text-neutral-500">İlk puanı kazanan sen ol.</p>
            </div>
          ) : (
            <>
              {/* Kürsü */}
              {topThree.length > 0 && (
                <AnimatePresence mode="wait">
                  <motion.div key={activeTab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="mb-8 grid grid-cols-3 items-end gap-3">
                    {[topThree[1], topThree[0], topThree[2]].map((u, i) =>
                      u ? <PodiumCard key={u.userId} user={u} rank={i === 1 ? 1 : i === 0 ? 2 : 3} isMe={u.userId === myId} /> : <div key={i} />
                    )}
                  </motion.div>
                </AnimatePresence>
              )}

              {/* Arama ve liste */}
              <label className="mb-3 flex h-11 items-center rounded-[16px] bg-black/[0.04] px-3.5 dark:bg-white/[0.06]">
                <Search className="size-[17px] text-neutral-400" />
                <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Okur ara" className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[15px] outline-none placeholder:text-neutral-400" />
              </label>
              {listItems.length > 0 ? (
                <ol className="divide-y divide-black/[0.05] overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:divide-white/[0.06] dark:border-white/[0.07] dark:bg-white/[0.03]">
                  {listItems.map((u) => {
                    const rank = activeList.findIndex((x) => x.userId === u.userId) + 1;
                    const me = u.userId === myId;
                    return (
                      <li key={u.userId}>
                        <Link href={`/kullanicilar/${u.userId}`} className={`flex items-center gap-3 px-4 py-3 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03] ${me ? 'bg-blue-600/[0.06] dark:bg-blue-400/10' : ''}`}>
                          <span className="w-7 shrink-0 text-center text-[14px] font-semibold tabular-nums text-neutral-400">{rank}</span>
                          <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/[0.07]">
                            {u.image ? <Image src={u.image} alt="" fill sizes="40px" className="object-cover" /> : <span className="flex size-full items-center justify-center text-[14px] font-semibold text-neutral-500">{u.name.charAt(0)}</span>}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-medium">
                              {u.name} {me && <span className="text-[12px] font-normal text-blue-600 dark:text-blue-400">· sen</span>}
                            </span>
                            <span className="block text-[12.5px] text-neutral-500">Seviye {u.level}</span>
                          </span>
                          <span className="shrink-0 text-[15px] font-semibold tabular-nums">
                            {u.points.toLocaleString('tr-TR')} <span className="text-[12px] font-medium text-neutral-500">XP</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              ) : searchQuery ? (
                <p className="py-10 text-center text-[14px] text-neutral-500">Aramayla eşleşen okur yok.</p>
              ) : null}
            </>
          )}

          {/* Rehber */}
          <section className="mt-12">
            <button onClick={() => setShowHowItWorks((v) => !v)} className="flex w-full items-center justify-between gap-3 rounded-[22px] border border-black/[0.06] bg-white px-5 py-4 text-left dark:border-white/[0.07] dark:bg-white/[0.03]">
              <span>
                <span className="block text-[15.5px] font-semibold">XP nasıl kazanılır?</span>
                <span className="block text-[13px] text-neutral-500">Sıralamada yükselmenin yolları</span>
              </span>
              <ChevronDown className={`size-5 text-neutral-400 transition-transform ${showHowItWorks ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence initial={false}>
              {showHowItWorks && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="grid gap-3 pt-3 sm:grid-cols-2">
                    {[
                      { icon: BookOpen, t: 'İçerik düzenleme', d: 'Sanatçı ve eser sayfalarına onaylanan katkılar puan kazandırır.', href: '/sanatcilar' },
                      { icon: Award, t: 'Başarımlar', d: 'Keşif ve topluluk başarımlarını açarak XP bonusu kazanın.', href: myId ? `/kullanicilar/${myId}?tab=achievements` : '/kullanicilar' },
                      { icon: Zap, t: 'Günlük quiz', d: 'Her doğru cevap +10 XP; günde bir kez çözülebilir.', href: '/quiz' },
                      { icon: Users, t: 'Kulüp ve etkinlikler', d: 'Tartışmalara ve etkinliklere katılarak puan toplayın.', href: '/topluluk/kulupler' },
                    ].map((g) => (
                      <Link key={g.t} href={g.href} className="group flex gap-3 rounded-[20px] border border-black/[0.06] bg-white p-4 transition-colors hover:border-black/[0.12] dark:border-white/[0.07] dark:bg-white/[0.03]">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 dark:bg-white/[0.08]">
                          <g.icon className="size-[18px]" />
                        </span>
                        <span>
                          <span className="block text-[14.5px] font-semibold group-hover:underline">{g.t}</span>
                          <span className="block text-[13px] leading-snug text-neutral-500">{g.d}</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </>
      ) : null}
    </div>
  );
}

function PodiumCard({ user, rank, isMe }: { user: RankItem & { level: number }; rank: 1 | 2 | 3; isMe: boolean }) {
  const size = rank === 1 ? 'size-24' : 'size-20';
  const step = rank === 1 ? 'h-24' : rank === 2 ? 'h-16' : 'h-12';
  const ring = rank === 1 ? 'ring-[#ffcc00]' : rank === 2 ? 'ring-neutral-300 dark:ring-neutral-500' : 'ring-[#c8875a]';
  return (
    <Link href={`/kullanicilar/${user.userId}`} className="group flex flex-col items-center text-center">
      <span className={`relative ${size} overflow-hidden rounded-full bg-black/[0.05] ring-4 ${ring} dark:bg-white/[0.07]`}>
        {user.image ? <Image src={user.image} alt="" fill sizes="96px" className="object-cover" /> : <span className="flex size-full items-center justify-center text-[26px] font-semibold text-neutral-500">{user.name.charAt(0)}</span>}
      </span>
      <p className="mt-3 line-clamp-1 max-w-full text-[14.5px] font-semibold group-hover:underline">
        {user.name}
        {isMe && <span className="font-normal text-blue-600 dark:text-blue-400"> · sen</span>}
      </p>
      <p className="text-[13px] tabular-nums text-neutral-500">{user.points.toLocaleString('tr-TR')} XP</p>
      <div className={`mt-3 flex w-full items-start justify-center rounded-t-2xl border border-b-0 border-black/[0.06] bg-white pt-2 dark:border-white/[0.07] dark:bg-white/[0.04] ${step}`}>
        <span className="text-[22px] font-semibold tabular-nums text-neutral-400">{rank}</span>
      </div>
    </Link>
  );
}
