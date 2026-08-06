"use client";

import * as React from "react";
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
} from "lucide-react";

interface DailyTask {
  id: string;
  taskType: string;
  title: string;
  progress: number; // percentage (0-100)
  points: number;
  progressLabel: string; // "1/2", "0/1" etc.
  completed: boolean;
}

export function CommunityDailyTasks() {
  const { status } = useSession();
  const [tasks, setTasks] = React.useState<DailyTask[]>([]);
  const [overallPercentage, setOverallPercentage] = React.useState<number>(0);
  const [loading, setLoading] = React.useState<boolean>(true);

  const fetchDailyTasks = React.useCallback(async () => {
    if (status !== "authenticated") return;
    try {
      const res = await fetch("/api/community/daily-tasks");
      const payload = await res.json();
      if (res.ok && payload.success) {
        setTasks(payload.tasks || []);
        setOverallPercentage(payload.overallPercentage || 0);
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

  if (status !== "authenticated") return null;

  return (
    <div className="rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <h2 className="text-xl font-bold">Günlük Görevler</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Görevlerini asla aksatma!</p>
          </div>
          <div className="flex shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 px-3 py-1 font-bold text-sm">
            %{overallPercentage}
          </div>
        </div>

        {/* Genel İlerleme Çubuğu */}
        <div className="w-full h-2 rounded-full bg-neutral-200/70 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-blue-500 transition-all duration-500 ease-out"
            style={{ width: `${overallPercentage}%` }}
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
          </div>
        ) : (
          <ul className="flex flex-col gap-3 mt-2">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 hover:scale-105 active:scale-95 active:rounded-3xl transition-all border border-transparent dark:hover:border-white/5 hover:border-black/5"
              >
                <div className="relative w-full flex flex-col gap-3">
                  <div className="absolute top-0 right-0 flex items-center gap-2 dark:bg-blue-500/15 dark:text-blue-400 bg-neutral-900 text-white rounded-xl px-2.5 py-1 text-xs font-semibold">
                    {task.completed ? (
                      <span className="flex items-center gap-1 text-green-500 dark:text-green-400 font-bold">
                        <CheckCircle2 size={12} /> Tamamlandı
                      </span>
                    ) : (
                      `+${task.points} Puan`
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 dark:text-neutral-400">
                        {task.taskType === "LOGIN" && "Giriş Görevi"}
                        {task.taskType === "QUIZ" && "Quiz Puanı"}
                        {task.taskType === "EXPLORE" && "Keşif Görevi"}
                        {task.taskType === "EVENT" && "Katılım Görevi"}
                      </span>
                      <h2 className="text-sm font-semibold mt-0.5">{task.title}</h2>
                    </div>
                    <div className="flex items-center gap-3 w-full">
                      <div className="w-full h-1.5 rounded-full bg-neutral-200/50 dark:bg-white/5 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-neutral-900 dark:bg-blue-400 transition-all duration-500 ease-out"
                          style={{ width: `${task.progress}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold shrink-0 text-neutral-600 dark:text-neutral-300">
                        {task.progressLabel}
                      </span>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

const formatCount = (count: number): string => {
  const val = count || 0;
  if (val >= 1000000) {
    return (val / 1000000).toFixed(1).replace(/\.0$/, "") + "M"
  }
  if (val >= 1000) {
    return (val / 1000).toFixed(1).replace(/\.0$/, "") + "K"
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
      <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold">Topluluk Merkezi</h1>
          <p className="text-sm dark:text-neutral-400 text-neutral-500">Edebiyat meraklılarının buluşma noktası.</p>
        </div>

        <div>
          <ul className="flex flex-col gap-2">
            {navItems.map((item) => {
              const active = isPathActive(item.href);
              const Icon = item.icon;
              return (
                <li
                  key={item.href}
                  className={`rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl ${
                    active
                      ? "dark:bg-blue-500/15 dark:text-white bg-blue-100 text-blue-700"
                      : "dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10"
                  }`}
                >
                  <Link className="flex items-center gap-4 w-full" href={item.href}>
                    <Icon size={20} />
                    <div className="flex flex-col">
                      <h3 className="text-base font-medium">{item.label}</h3>
                      <p
                        className={`text-xs ${
                          active ? "dark:text-neutral-300 text-blue-600/80" : "dark:text-neutral-400 text-neutral-500"
                        }`}
                      >
                        {item.label === "Topluluk Akışı" && "Paylaşımları keşfet"}
                        {item.label === "Kütüphane" && "Sende bir kitap yaz!"}
                        {item.label === "Kulüpler" && "Kulüpleri keşfet"}
                        {item.label === "Etkinlikler" && "Etkinlikleri keşfet"}
                        {item.label === "Edebi Quiz" && "Quiz çöz, XP & puan kazan"}
                        {item.label === "Edebi Harita" && "Sanal haritayı keşfet"}
                      </p>
                    </div>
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
            <p className="text-base font-medium dark:text-neutral-400 text-neutral-500">{formatCount(totalUsers)}</p>
          </div>
          <div className="h-2 w-px bg-neutral-300 dark:bg-neutral-600"></div>
          <div className="flex items-center gap-2" title="Toplam Kitap Sayısı">
            <Book size={16} className="text-neutral-500" />
            <p className="text-base font-medium dark:text-neutral-400 text-neutral-500">{formatCount(totalBooks)}</p>
          </div>
          <div className="h-2 w-px bg-neutral-300 dark:bg-neutral-600"></div>
          <div className="flex items-center gap-2" title="Toplam Görüntülenme Sayısı">
            <Eye size={16} className="text-neutral-500" />
            <p className="text-base font-medium dark:text-neutral-400 text-neutral-500">{formatCount(totalViews)}</p>
          </div>
        </div>

        {/* Topluluk Puanı */}
        {status === "authenticated" && (
          <div className="dark:bg-blue-500/15 dark:text-white bg-blue-100 text-blue-700 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="font-semibold shrink-0 text-blue-500 dark:text-blue-400 animate-pulse" size={16} />
              <p className="font-semibold text-sm">
                Topluluk Puanın: {communityScore.toLocaleString("tr-TR")}
              </p>
            </div>
            <p className="text-xs opacity-75">Hedefine ulaşabilmen için görevleri tamamla!</p>
          </div>
        )}
      </div>

      {/* Günlük Görevler */}
      {showTasks && <CommunityDailyTasks />}
    </>
  );
}
