"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BarChart3, Crown, Target, TrendingUp, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

type RankItem = {
  userId: string;
  name: string;
  image: string | null;
  points: number;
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

function LeaderboardList({
  title,
  icon,
  items,
  compact = false,
}: {
  title: string;
  icon: React.ReactNode;
  items: RankItem[];
  compact?: boolean;
}) {
  return (
    <div className={`rounded-2xl border-2 dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 ${compact ? "p-4" : "p-6"}`}>
      <div className={`mb-3 flex items-center gap-2 ${compact ? "text-sm" : "text-base"} font-semibold`}>
        <span className="dark:text-neutral-300 text-neutral-700">{icon}</span>
        <span>{title}</span>
      </div>
      <div className="space-y-2">
        {items.length === 0 && (
          <p className={`dark:text-neutral-400 text-neutral-500 ${compact ? "text-xs" : "text-sm"}`}>Henüz puan hareketi yok.</p>
        )}
        {items.slice(0, compact ? 5 : 10).map((item, index) => (
          <Link
            key={`${title}-${item.userId}`}
            href={`/kullanicilar/${item.userId}`}
            className="flex items-center justify-between rounded-xl px-2 py-1.5 dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-4 font-bold dark:text-neutral-400 text-neutral-500 ${compact ? "text-xs" : "text-sm"}`}>#{index + 1}</span>
              <div className={`relative rounded-full overflow-hidden dark:bg-white/10 bg-black/10 ${compact ? "w-6 h-6" : "w-8 h-8"}`}>
                {item.image ? (
                  <Image src={item.image} alt={item.name} fill className="object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-bold">{item.name.slice(0, 1)}</div>
                )}
              </div>
              <span className={`truncate ${compact ? "text-xs" : "text-sm"}`}>{item.name}</span>
            </div>
            <span className={`font-semibold dark:text-blue-300 text-blue-700 ${compact ? "text-xs" : "text-sm"}`}>+{item.points}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function ScoreBoardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LeaderboardResponse["data"] | null>(null);

  useEffect(() => {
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
        setError("Liderlik tablosu yüklenemedi.");
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  const topThree = useMemo(() => data?.overall.slice(0, 3) ?? [], [data]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div>
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/kullanicilar">
              <Button variant="outline" size="icon" className="rounded-full">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-4xl font-bold flex items-center gap-3">
                <Trophy className="w-8 h-8 text-amber-500" />
                Puan Liderlik Tablosu
              </h1>
              <p className="text-neutral-500 mt-1">
                Genel puan sıralaması ve dönemsel yarışları görebilirsin.
              </p>
            </div>
          </div>
        </div>

        {loading && (
          <div className="py-32 text-center text-neutral-500">Yükleniyor...</div>
        )}

        {error && !loading && (
          <div className="py-20 text-center text-red-500">{error}</div>
        )}

        {!loading && !error && data && (
          <div className="space-y-8">
            {/* Top Section: 75-25 split */}
            <div className="grid gap-8 items-start" style={{gridTemplateColumns: '3fr 1fr'}}>
              {/* Main Leaderboard - 75% */}
              <div className="rounded-3xl border-2 dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 p-6">
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <BarChart3 className="w-6 h-6" />
                    Genel Sıralama
                  </h2>
                  <span className="text-xs dark:text-neutral-400 text-neutral-500">Toplam puan = score + başarım</span>
                </div>

                {/* Podium */}
                <div className="mb-8 grid grid-cols-3 gap-3">
                  {topThree.map((item, index) => (
                    <Link
                      key={`podium-${item.userId}`}
                      href={`/kullanicilar/${item.userId}`}
                      className="rounded-2xl p-4 text-center border-2 dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 transition-colors"
                    >
                      <div className="mx-auto mb-3 relative w-12 h-12 rounded-full overflow-hidden dark:bg-white/10 bg-black/10">
                        {item.image ? (
                          <Image src={item.image} alt={item.name} fill className="object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-sm font-bold">
                            {item.name.slice(0, 1)}
                          </div>
                        )}
                      </div>
                      <div className="text-base font-bold mb-2 flex items-center justify-center gap-1">
                        {index === 0 && <Crown className="w-4 h-4 text-amber-500" />}
                        #{index + 1}
                      </div>
                      <div className="text-sm font-medium truncate mb-1">{item.name}</div>
                      <div className="text-base font-bold text-blue-600 dark:text-blue-300">{item.points}</div>
                      <div className="text-xs dark:text-neutral-400 text-neutral-500">Seviye {item.level}</div>
                    </Link>
                  ))}
                </div>

                {/* Full List */}
                <div className="space-y-2">
                  {data.overall.map((item, index) => (
                    <Link
                      key={item.userId}
                      href={`/kullanicilar/${item.userId}`}
                      className="flex items-center justify-between rounded-xl px-4 py-3 dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 transition-colors"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="w-6 text-sm font-bold dark:text-neutral-400 text-neutral-500">#{index + 1}</span>
                        <div className="relative w-10 h-10 rounded-full overflow-hidden dark:bg-white/10 bg-black/10">
                          {item.image ? (
                            <Image src={item.image} alt={item.name} fill className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-bold">
                              {item.name.slice(0, 1)}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{item.name}</p>
                          <p className="text-xs dark:text-neutral-400 text-neutral-500">Seviye {item.level}</p>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-semibold dark:text-blue-300 text-blue-700">{item.points}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Period Rankings - 25% */}
              <div className="grid grid-cols-1 gap-4">
                <LeaderboardList
                  title="Günlük Sıralama"
                  icon={<TrendingUp className="w-4 h-4" />}
                  items={data.periods.daily}
                  compact
                />
                <LeaderboardList
                  title="Haftalık Sıralama"
                  icon={<TrendingUp className="w-4 h-4" />}
                  items={data.periods.weekly}
                  compact
                />
                <LeaderboardList
                  title="Aylık Sıralama"
                  icon={<TrendingUp className="w-4 h-4" />}
                  items={data.periods.monthly}
                  compact
                />
              </div>
            </div>

            {/* Bottom Section: Goal Card - 100% */}
            <div className="rounded-2xl border-2 dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 p-6">
              <div className="mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 dark:text-neutral-300 text-neutral-700" />
                <h4 className="text-lg font-semibold">Puan Hedefin</h4>
              </div>
              <p className="text-sm dark:text-neutral-400 text-neutral-500 mb-4">
                Sonraki hedef: <span className="font-bold dark:text-neutral-200 text-neutral-800">{data.myGoal.nextGoal} XP</span>
              </p>
              <Progress value={data.myGoal.progressPercent} className="h-3 mb-4" />
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xs dark:text-neutral-400 text-neutral-500 mb-1">Mevcut Puan</p>
                  <p className="text-2xl font-bold dark:text-neutral-200 text-neutral-800">{data.myGoal.current}</p>
                </div>
                <div>
                  <p className="text-xs dark:text-neutral-400 text-neutral-500 mb-1">Kalan</p>
                  <p className="text-2xl font-bold dark:text-neutral-200 text-neutral-800">{data.myGoal.remaining}</p>
                </div>
                <div>
                  <p className="text-xs dark:text-neutral-400 text-neutral-500 mb-1">İlerleme</p>
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-300">{data.myGoal.progressPercent}%</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
