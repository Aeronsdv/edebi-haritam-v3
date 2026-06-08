"use client";

import * as React from "react";
import {
  Compass,
  Handshake,
  Calendar,
  Map,
  Users,
  Book,
  Eye,
  Sparkles,
  LibraryBig,
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import StickyBox from "react-sticky-box";
import { useToast } from "@/components/ui/use-toast";
import {
  CommunityLibraryPanel,
  CommunityLibrarySidebar,
  type CommunityLibraryWork,
} from "@/components/community/CommunityLibraryPanel";
import { LoginRequired } from "@/components/community/LoginRequired";

const tasks = [
  { title: "Yeni rota ekle", progress: 71, points: 60, progressLabel: "5/7" },
  { title: "Yeni bir başlık ekle", progress: 20, points: 140, progressLabel: "3/15" },
  { title: "Bir kitap ekle", progress: 34, points: 25, progressLabel: "1/3" },
];

export default function CommunityLibraryPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { toast } = useToast();

  const [works, setWorks] = React.useState<CommunityLibraryWork[]>([]);
  const [communityScore, setCommunityScore] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const fetchWorks = React.useCallback(async () => {
    if (status !== "authenticated") return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/community/library");
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Kütüphane yüklenemedi.");
      }

      setWorks(payload.works || []);
      setCommunityScore(payload.meta?.communityScore ?? 0);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Kütüphane yüklenemedi.";
      setError(message);
      toast({
        title: "Kütüphane yüklenemedi",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [status, toast]);

  React.useEffect(() => {
    if (status === "authenticated") {
      fetchWorks();
    }
  }, [status, fetchWorks]);

  const currentUserId = session?.user?.id;
  const isAdmin = session?.user?.isAdmin || false;

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <LoginRequired
        title="Kütüphaneye Erişmek İçin Giriş Yapmalısın"
        description="Topluluk kütüphanesindeki eserleri okumak, kendi şiir defterini veya hikayelerini yazmak ve topluluk akışına katılmak için bir hesaba ihtiyacın var."
      />
    );
  }

  const LeftSidebarContent = () => (
    <>
      <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold">Topluluk Merkezi</h1>
          <p className="text-sm dark:text-neutral-400 text-neutral-500">Edebiyat meraklılarının buluşma noktası.</p>
        </div>

        <div>
          <ul className="flex flex-col gap-2">
            <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
              <Link className="flex items-center gap-4 w-full" href="/topluluk">
                <Compass size={20} />
                <div className="flex flex-col">
                  <h3 className="text-base font-medium">Topluluk Akışı</h3>
                  <p className="text-base dark:text-neutral-400 text-neutral-500">Paylaşımları keşfet</p>
                </div>
              </Link>
            </li>
            <li className="dark:bg-blue-500/15 dark:text-white bg-blue-100 text-blue-700 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
              <Link className="flex items-center gap-4 w-full" href="/topluluk/kutuphane">
                <LibraryBig size={20} />
                <div className="flex flex-col">
                  <h3 className="text-base font-medium">Kütüphane</h3>
                  <p className="text-base dark:text-neutral-400/80 text-blue-600/80">Sende bir kitap yaz!</p>
                </div>
              </Link>
            </li>
            <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
              <Link className="flex items-center gap-4 w-full" href="/topluluk/kulupler">
                <Handshake size={20} />
                <div className="flex flex-col">
                  <h3 className="text-base font-medium">Kulüpler</h3>
                  <p className="text-base dark:text-neutral-400 text-neutral-500">Kulüpleri keşfet</p>
                </div>
              </Link>
            </li>
            <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
              <Link className="flex items-center gap-4 w-full" href="#">
                <Calendar size={20} />
                <div className="flex flex-col">
                  <h3 className="text-base font-medium">Etkinlikler</h3>
                  <p className="text-base dark:text-neutral-400 text-neutral-500">Etkinlikleri keşfet</p>
                </div>
              </Link>
            </li>
            <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
              <Link className="flex items-center gap-4 w-full" href="/harita">
                <Map size={20} />
                <div className="flex flex-col">
                  <h3 className="text-base font-medium">Edebi Harita</h3>
                  <p className="text-base dark:text-neutral-400 text-neutral-500">Sanal haritayı keşfet</p>
                </div>
              </Link>
            </li>
          </ul>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Users size={16} />
            <p className="text-base dark:text-neutral-400 text-neutral-500">4.6k</p>
          </div>
          <div className="h-2 w-px bg-neutral-300 dark:bg-neutral-600"></div>
          <div className="flex items-center gap-2">
            <Book size={16} />
            <p className="text-base dark:text-neutral-400 text-neutral-500">263</p>
          </div>
          <div className="h-2 w-px bg-neutral-300 dark:bg-neutral-600"></div>
          <div className="flex items-center gap-2">
            <Eye size={16} />
            <p className="text-base dark:text-neutral-400 text-neutral-500">1.4k</p>
          </div>
        </div>

        <div className="dark:bg-blue-500/15 dark:text-white bg-blue-100 text-blue-700 rounded-xl p-3">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="font-semibold shrink-0" size={16} />
            <p className="font-semibold text-sm">Topluluk Puanın: {communityScore !== null ? communityScore.toLocaleString("tr-TR") : "..."}</p>
          </div>
          <p className="text-xs opacity-75">Hedefine ulaşabilmen için görevleri tamamla!</p>
        </div>
      </div>

      <div className="rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
        <div className="flex flex-col mb-6">
          <h1 className="text-2xl font-bold">Görevler</h1>
          <p className="text-sm dark:text-neutral-400 text-neutral-500">Görevlerini asla aksatma!</p>
        </div>

        <div className="flex flex-col">
          <ul className="flex flex-col gap-2">
            {tasks.map((task, index) => (
              <li key={task.title} className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                <Link href="#" className="w-full">
                  <div className="relative w-full flex flex-col gap-3">
                    <div className="absolute top-0 right-0 flex items-center gap-2 dark:bg-blue-500/15 dark:text-blue-400 bg-neutral-900 text-white rounded-xl px-3 py-1 text-sm font-semibold">
                      +{task.points} puan
                    </div>
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col">
                        <span className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Görev {String(index + 1).padStart(2, "0")}</span>
                        <h2 className="text-base font-medium">{task.title}</h2>
                      </div>
                      <div className="flex items-center gap-3 w-full">
                        <div className="w-full h-1.5 rounded-full bg-neutral-200/70 dark:bg-white/10 overflow-hidden">
                          <div className="h-full rounded-full bg-neutral-900 dark:bg-blue-400 transition-[width] duration-500 ease-out" style={{ width: `${task.progress}%` }}></div>
                        </div>
                        <span className="text-sm font-medium text-neutral-600 dark:text-neutral-300">{task.progressLabel}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );

  return (
    <div className="pb-24">
      <section className="flex mx-auto items-start justify-between max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
        <div className="flex flex-col lg:flex-row relative gap-6 w-full">
          {/* Sol Sidebar (Desktop) */}
          <div className="hidden lg:block lg:w-1/4">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
              <LeftSidebarContent />
            </StickyBox>
          </div>

          {/* Mobil Menü Dropdown */}
          <div className="lg:hidden w-full col-span-full">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex w-full items-center justify-between rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm font-bold dark:border-white/5 dark:bg-white/5"
            >
              <span className="flex items-center gap-2">
                <LibraryBig size={18} className="text-blue-500" />
                Topluluk Kütüphanesi
              </span>
              <ChevronDown size={16} className={`transition-transform duration-200 ${mobileMenuOpen ? "rotate-180" : ""}`} />
            </button>
            {mobileMenuOpen && (
              <div className="mt-3 flex flex-col gap-4">
                <LeftSidebarContent />
                <CommunityLibrarySidebar works={works} loading={loading} />
              </div>
            )}
          </div>

          {/* Orta Kütüphane Paneli */}
          <div className="w-full lg:flex-1 flex flex-col gap-6 mt-6 lg:mt-0">
            <CommunityLibraryPanel
              works={works}
              loading={loading}
              error={error}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
              onRefresh={fetchWorks}
            />
          </div>

          {/* Sağ Sidebar (Desktop) */}
          <div className="hidden lg:block lg:w-1/4">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
              <CommunityLibrarySidebar works={works} loading={loading} />
            </StickyBox>
          </div>
        </div>
      </section>
    </div>
  );
}
