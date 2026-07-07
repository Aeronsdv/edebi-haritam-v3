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
import { CommunityLeftSidebar } from "@/components/community/CommunityLeftSidebar";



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



  return (
    <div className="pb-24">
      <section className="flex mx-auto items-start justify-between max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
        <div className="flex flex-col lg:flex-row relative gap-6 w-full">
          {/* Sol Sidebar (Desktop) */}
          <div className="hidden lg:block lg:w-80 lg:shrink-0">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
              <CommunityLeftSidebar />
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
                <CommunityLeftSidebar />
                <CommunityLibrarySidebar works={works} loading={loading} />
              </div>
            )}
          </div>

          {/* Orta Kütüphane Paneli */}
          <div className="w-full lg:flex-1 lg:min-w-0 flex flex-col gap-6 mt-6 lg:mt-0">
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
          <div className="hidden lg:block lg:w-80 lg:shrink-0">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
              <CommunityLibrarySidebar works={works} loading={loading} />
            </StickyBox>
          </div>
        </div>
      </section>
    </div>
  );
}
