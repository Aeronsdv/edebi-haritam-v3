"use client"

import * as React from "react"
import { 
  Users, Crown, FileSignature, ArrowRight, Compass, 
  Loader2, Clock, CheckCircle2, XCircle, ChevronRight,
  UserPlus, Award, Building2, CalendarDays, MessageSquare, ChevronDown
} from "lucide-react";
import Link from "next/link";
import StickyBox from "react-sticky-box";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { LoginRequired } from "@/components/community/LoginRequired";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface CreationRequest {
  id: string;
  name: string;
  category?: string | null;
  description: string;
  capacity?: string | null;
  privacy: string;
  logo?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNotes?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  club?: { id: string; name: string; slug: string; logo?: string | null; _count: { members: number } } | null;
}

interface JoinRequest {
  id: string;
  clubId: string;
  message?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNotes?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  club: { id: string; name: string; slug: string; logo?: string | null; category?: string | null; privacy: string; _count: { members: number } };
}

const statusConfig = {
  PENDING: { label: "Beklemede", icon: Clock, color: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400", dot: "bg-amber-500" },
  APPROVED: { label: "Onaylandı", icon: CheckCircle2, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400", dot: "bg-emerald-500" },
  REJECTED: { label: "Reddedildi", icon: XCircle, color: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400", dot: "bg-red-500" },
};

function CreationCard({ req }: { req: CreationRequest }) {
  const s = statusConfig[req.status];
  const Icon = s.icon;
  return (
    <article className="group rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 flex flex-col gap-4 hover:border-amber-500/30 transition-all shadow-lg shadow-black/5">
      <div className="flex items-start justify-between">
        <div className="flex gap-4">
          {req.logo ? (
            <img src={req.logo} alt={req.name} className="w-14 h-14 rounded-2xl object-cover shadow-inner" />
          ) : (
            <div className="w-14 h-14 rounded-2xl dark:bg-white/5 bg-black/5 flex items-center justify-center dark:text-white shadow-inner">
              <Building2 size={24} />
            </div>
          )}
          <div className="flex flex-col gap-1">
            <div className="flex min-w-0 items-center gap-2 flex-wrap">
              <h2 className="min-w-0 max-w-full truncate text-2xl font-bold text-neutral-900 dark:text-white group-hover:text-neutral-700 dark:group-hover:text-neutral-200 transition-colors max-sm:text-xl">{req.name}</h2>
              {req.category && (
                <span className="max-w-full truncate px-2.5 py-1 bg-black/5 dark:bg-white/5 rounded-lg text-xs text-neutral-500 dark:text-neutral-400 font-medium">#{req.category}</span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg ${s.color}`}>
                <Icon size={13} />
                {s.label}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 text-xs text-neutral-500">
          <div className="flex items-center gap-1">
            <CalendarDays size={12} />
            {new Date(req.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" })}
          </div>
        </div>
      </div>

      <p className="text-sm text-neutral-500 dark:text-neutral-400 line-clamp-2">{req.description}</p>

      {req.reviewNotes && (
        <div className={`rounded-xl p-3 text-sm flex items-start gap-2 ${req.status === "REJECTED" ? "bg-red-200 text-red-700 dark:bg-red-500/20 dark:text-red-400" : "bg-emerald-200 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"}`}>
          <MessageSquare size={16} className="mt-0.5 flex-shrink-0" />
          <div>
            <span className="font-semibold">Yönetici Notu: </span>
            {req.reviewNotes}
          </div>
        </div>
      )}

      <hr className="border-black/5 dark:border-white/5" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm text-neutral-500">
          <span className="flex items-center gap-1">
            <Users size={14} /> Kapasite: {req.capacity || "50"}
          </span>
          <span className="capitalize">{req.privacy === "acik" ? "Açık" : req.privacy === "kapali" ? "Kapalı" : "Davetli"}</span>
        </div>
        {req.status === "APPROVED" && req.club && (
          <Link href={`/topluluk/kuluplerim/${req.club.id}`} className="flex items-center gap-1.5 text-sm font-medium bg-blue-500 text-white px-4 py-2 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
            Kulübe Git <ChevronRight size={16} />
          </Link>
        )}
      </div>
    </article>
  );
}

function JoinCard({ req }: { req: JoinRequest }) {
  const s = statusConfig[req.status];
  const Icon = s.icon;
  return (
    <article className="group rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 flex flex-col gap-4 hover:border-indigo-500/30 transition-all shadow-lg shadow-black/5">
      <div className="flex items-start justify-between">
        <div className="flex gap-4">
          {req.club.logo ? (
            <img src={req.club.logo} alt={req.club.name} className="w-14 h-14 rounded-2xl object-cover shadow-inner" />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-orange-500 flex items-center justify-center dark:text-white shadow-inner">
              <Users size={24} />
            </div>
          )}
          <div className="flex flex-col gap-1">
            <div className="flex min-w-0 items-center gap-2 flex-wrap">
              <h2 className="min-w-0 max-w-full truncate text-2xl font-bold text-neutral-900 dark:text-white group-hover:text-neutral-700 dark:group-hover:text-neutral-200 transition-colors max-sm:text-xl">{req.club.name}</h2>
              {req.club.category && (
                <span className="max-w-full truncate px-2.5 py-1 bg-black/5 dark:bg-white/5 rounded-lg text-xs text-neutral-500 dark:text-neutral-400 font-medium">#{req.club.category}</span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg ${s.color}`}>
                <Icon size={13} />
                {s.label}
              </span>
              <span className="text-xs px-2 py-0.5 bg-black/5 dark:bg-white/5 rounded-lg text-neutral-500 font-medium flex items-center gap-1">
                <Users size={11} /> {req.club._count.members} Üye
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 text-xs text-neutral-500">
          <div className="flex items-center gap-1">
            <CalendarDays size={12} />
            {new Date(req.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" })}
          </div>
        </div>
      </div>

      {req.message && (
        <div className="bg-black/5 dark:bg-white/5 rounded-xl p-3 text-sm text-neutral-600 dark:text-neutral-400">
          <span className="font-semibold text-neutral-700 dark:text-neutral-300">Mesajın: </span>
          {req.message}
        </div>
      )}

      {req.reviewNotes && (
        <div className={`rounded-xl p-3 text-sm flex items-start gap-2 ${req.status === "REJECTED" ? "bg-red-200 text-red-700 dark:bg-red-500/20 dark:text-red-400" : "bg-emerald-200 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"}`}>
          <MessageSquare size={16} className="mt-0.5 flex-shrink-0" />
          <div>
            <span className="font-semibold">Yönetici Notu: </span>
            {req.reviewNotes}
          </div>
        </div>
      )}

      <hr className="border-black/5 dark:border-white/5" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div className={`w-2 h-2 rounded-full animate-pulse ${s.dot}`} />
          <span className="text-sm text-neutral-500">{req.status === "PENDING" ? "Başvurun değerlendiriliyor" : req.status === "APPROVED" ? "Kulübe kabul edildin" : "Başvurun reddedildi"}</span>
        </div>
        {req.status === "APPROVED" && (
          <Link href={`/topluluk/kuluplerim/${req.club.id}`} className="flex items-center gap-1.5 text-sm font-medium bg-blue-500 text-white px-4 py-2 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
            Kulübe Git <ChevronRight size={16} />
          </Link>
        )}
      </div>
    </article>
  );
}

function EmptyState({ title, description, icon: IconComp }: { title: string; description: string; icon: React.ElementType }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 rounded-3xl border-2 border-dashed border-black/10 dark:border-white/10">
      <div className="w-16 h-16 rounded-2xl bg-black/5 dark:bg-white/5 flex items-center justify-center">
        <IconComp size={28} className="text-neutral-400" />
      </div>
      <div className="text-center">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm">{description}</p>
      </div>
      <Link href="/topluluk/kulupler" className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:scale-105 active:scale-95 transition-all mt-2">
        <Compass size={18} /> Kulüpleri Keşfet
      </Link>
    </div>
  );
}

export default function BasvurularimPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [creationReqs, setCreationReqs] = React.useState<CreationRequest[]>([]);
  const [joinReqs, setJoinReqs] = React.useState<JoinRequest[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<"all" | "creation" | "join">("all");

  React.useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/clubs/my-applications")
        .then((res) => res.json())
        .then((data) => {
          if (!data.error) {
            setCreationReqs(data.creationRequests || []);
            setJoinReqs(data.joinRequests || []);
          }
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [status]);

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
        title="Başvurularına Erişmek İçin Giriş Yapmalısın"
        description="Kulüp oluşturma ve kulüplere katılma başvurularını takip etmek için bir hesaba ihtiyacın var."
      />
    );
  }

  const filteredCreation = activeTab === "join" ? [] : creationReqs;
  const filteredJoin = activeTab === "creation" ? [] : joinReqs;
  const totalCount = creationReqs.length + joinReqs.length;
  const pendingCount = [...creationReqs, ...joinReqs].filter(r => r.status === "PENDING").length;

  return (
    <div className="pb-24">
      <section className="flex mx-auto items-start justify-between max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 mt-20 lg:mt-0 max-sm:pl-5 max-sm:pr-5">
        <div className="relative flex w-full gap-6">

          {/* Sol Sidebar */}
          <div className="hidden w-1/4 lg:block">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
              <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <div className="flex flex-col">
                  <h1 className="text-2xl font-bold">Kulüpler</h1>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500">Topluluğa katıl, puan topla.</p>
                </div>

                <ul className="flex flex-col gap-2">
                  <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                    <Link className="flex items-center gap-4 w-full" href="/topluluk/kulupler">
                      <Compass size={20} />
                      <div className="flex flex-col">
                        <h3 className="text-base font-medium">Kulüp Keşfet</h3>
                        <p className="text-xs dark:text-neutral-400 text-neutral-500">Yeni kulüpler bul</p>
                      </div>
                    </Link>
                  </li>
                  <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                    <Link className="flex items-center gap-4 w-full" href="/topluluk/kuluplerim">
                      <Users size={20} />
                      <div className="flex flex-col">
                        <h3 className="text-base font-medium">Kulüplerim</h3>
                        <p className="text-xs dark:text-neutral-400 text-neutral-500">Üye olduğun kulüpler</p>
                      </div>
                    </Link>
                  </li>
                  <li className="dark:bg-blue-500/15 bg-blue-100 dark:hover:bg-blue-500/25 hover:bg-blue-200 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                    <Link className="flex items-center gap-4 w-full" href="/topluluk/basvurularim">
                      <FileSignature size={20} className="text-blue-600 dark:text-blue-400" />
                      <div className="flex flex-col">
                        <h3 className="text-base font-medium text-blue-900 dark:text-blue-100">Başvurularım</h3>
                        <p className="text-xs text-blue-600 dark:text-blue-400">Bekleyen başvurular</p>
                      </div>
                    </Link>
                  </li>
                  <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                    <Link className="flex items-center gap-4 w-full" href="/topluluk">
                      <ArrowRight size={20} />
                      <div className="flex flex-col">
                        <h3 className="text-base font-medium">Topluluğa Dön</h3>
                        <p className="text-xs dark:text-neutral-400 text-neutral-500">Ana akışa dön</p>
                      </div>
                    </Link>
                  </li>
                </ul>

                <div className="dark:bg-blue-500/15 dark:text-white bg-blue-100 text-blue-700 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Award className="font-semibold text-blue-600 dark:text-blue-400" size={18} />
                    <p className="font-semibold text-blue-900 dark:text-blue-100">
                      {totalCount} Başvuru
                    </p>
                  </div>
                  <p className="text-sm">
                    {pendingCount > 0
                      ? `${pendingCount} başvurun değerlendirme bekliyor.`
                      : "Şu an bekleyen başvurun bulunmuyor."}
                  </p>
                </div>
              </div>
            </StickyBox>
          </div>

          {/* Ana İçerik */}
          <div className="min-w-0 flex-1 flex flex-col gap-6">
            <div className="lg:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="group flex w-full items-center justify-between gap-3 rounded-3xl border-2 border-neutral-200 bg-white p-4 text-left transition-all hover:bg-neutral-50 shadow-sm dark:border-white/5 dark:bg-white/5 dark:hover:bg-white/10 active:scale-[0.98] text-neutral-800 dark:text-white"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                        <FileSignature size={19} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-base font-bold text-neutral-900 dark:text-white">Başvurularım</span>
                        <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">{totalCount} başvuru</span>
                      </span>
                    </span>
                    <ChevronDown size={18} className="shrink-0 text-neutral-500 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  style={{ width: "var(--radix-dropdown-menu-trigger-width)" }}
                  className="rounded-3xl border-2 border-neutral-200 bg-white/95 p-3 shadow-2xl dark:border-neutral-800 dark:bg-neutral-950/95 backdrop-blur-xl mt-2"
                >
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer rounded-xl px-3 py-3 text-neutral-700 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white focus:outline-none transition-colors focus:bg-neutral-100 focus:text-neutral-950 dark:focus:bg-white/5 dark:focus:text-white"
                  >
                    <Link href="/topluluk/kulupler" className="flex w-full items-center gap-3">
                      <Compass size={18} className="text-neutral-500 dark:text-neutral-400" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-neutral-800 dark:text-neutral-200">Kulüp Keşfet</span>
                        <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">Yeni kulüpler bul</span>
                      </span>
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer rounded-xl px-3 py-3 text-neutral-700 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white focus:outline-none transition-colors focus:bg-neutral-100 focus:text-neutral-950 dark:focus:bg-white/5 dark:focus:text-white"
                  >
                    <Link href="/topluluk/kuluplerim" className="flex w-full items-center gap-3">
                      <Users size={18} className="text-neutral-500 dark:text-neutral-400" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-neutral-800 dark:text-neutral-200">Kulüplerim</span>
                        <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">Üye olduğun kulüpler</span>
                      </span>
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer rounded-xl bg-blue-50 px-3 py-3 text-blue-900 focus:bg-blue-100 focus:text-blue-900 dark:bg-blue-500/15 dark:text-blue-100 dark:focus:bg-blue-500/20 dark:focus:text-blue-100 focus:outline-none transition-colors"
                  >
                    <Link href="/topluluk/basvurularim" className="flex w-full items-center gap-3">
                      <FileSignature size={18} className="text-blue-600 dark:text-blue-300" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-blue-900 dark:text-blue-100">Başvurularım</span>
                        <span className="block truncate text-xs text-blue-600 dark:text-blue-400">Bekleyen başvurular</span>
                      </span>
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer rounded-xl px-3 py-3 text-neutral-700 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white focus:outline-none transition-colors focus:bg-neutral-100 focus:text-neutral-950 dark:focus:bg-white/5 dark:focus:text-white"
                  >
                    <Link href="/topluluk" className="flex w-full items-center gap-3">
                      <ArrowRight size={18} className="text-neutral-500 dark:text-neutral-400" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-neutral-800 dark:text-neutral-200">Topluluğa Dön</span>
                        <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">Ana akışa dön</span>
                      </span>
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className="mx-1 my-2 bg-neutral-200 dark:bg-neutral-800" />

                  <div className="mx-1 mt-2 rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                    <div className="flex items-center gap-2 text-sm font-bold text-blue-900 dark:text-blue-100">
                      <Award size={16} className="text-blue-600 dark:text-blue-400" />
                      {totalCount} Başvuru
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed opacity-95">
                      {pendingCount > 0
                        ? `${pendingCount} başvurun değerlendirme bekliyor.`
                        : "Şu an bekleyen başvurun bulunmuyor."}
                    </p>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex flex-col gap-4">
              <div className="w-full flex items-start justify-between gap-4 max-md:flex-col max-md:items-stretch">
                <div className="min-w-0">
                  <h1 className="text-4xl font-bold">Başvurularım</h1>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500 max-w-xl mt-1">
                    Kulüp oluşturma ve kulübe katılma başvurularının durumunu buradan takip edebilirsin.
                  </p>
                </div>
                <Link href="/topluluk/kulupler/olustur" className="flex shrink-0 whitespace-nowrap items-center justify-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-5 py-2.5 rounded-xl font-semibold hover:scale-105 active:scale-95 active:rounded-3xl transition-all max-md:w-full">
                 Kulüp Kur
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { key: "all" as const, label: "Tümü", count: totalCount },
                  { key: "creation" as const, label: "Kulüp Oluşturma", count: creationReqs.length },
                  { key: "join" as const, label: "Katılma", count: joinReqs.length },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all hover:scale-105 active:scale-95 active:rounded-3xl ${
                      activeTab === tab.key
                        ? "bg-neutral-900 dark:bg-white text-white dark:text-neutral-900"
                        : "bg-black/5 dark:bg-white/5 text-neutral-600 dark:text-neutral-400 hover:bg-black/10 dark:hover:bg-white/10"
                    }`}
                  >
                    {tab.label}
                    <span className={`text-xs px-1.5 py-0.5 rounded-lg ${activeTab === tab.key ? "bg-white/15 dark:bg-black/15" : "bg-black/10 dark:bg-white/10"}`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {loading && (
              <div className="flex flex-col items-center justify-center py-20 gap-4">
                <Loader2 size={32} className="animate-spin text-blue-500" />
                <p className="text-sm text-neutral-500">Başvuruların yükleniyor...</p>
              </div>
            )}

            {!loading && (
              <div className="flex flex-col gap-8">
                {filteredCreation.length > 0 && (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white">
                        <Building2 size={16} />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold">Kulüp Oluşturma Başvuruları</h2>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Kendi kulübünü kurmak için gönderdiğin talepler</p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-4">
                      {filteredCreation.map((req) => <CreationCard key={req.id} req={req} />)}
                    </div>
                  </div>
                )}

                {filteredJoin.length > 0 && (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white">
                        <UserPlus size={16} />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold">Kulübe Katılma Başvuruları</h2>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Mevcut kulüplere katılmak için gönderdiğin talepler</p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-4">
                      {filteredJoin.map((req) => <JoinCard key={req.id} req={req} />)}
                    </div>
                  </div>
                )}

                {filteredCreation.length === 0 && filteredJoin.length === 0 && (
                  <EmptyState
                    title={activeTab === "creation" ? "Kulüp oluşturma başvurun yok" : activeTab === "join" ? "Katılma başvurun yok" : "Henüz başvurun yok"}
                    description="Kulüp oluşturarak veya mevcut kulüplere katılma başvurusu yaparak başlayabilirsin."
                    icon={FileSignature}
                  />
                )}
              </div>
            )}
          </div>

          {/* Sağ Sidebar */}
          <div className="hidden w-1/4 lg:block">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
              <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <div className="flex flex-col">
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                     Durum
                  </h2>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500">Başvuru istatistiklerin</p>
                </div>

                <div className="flex flex-col gap-3">
                  {[
                    { label: "Beklemede", count: [...creationReqs, ...joinReqs].filter(r => r.status === "PENDING").length, gradient: "dark:bg-blue-500/20 bg-blue-200 dark:text-blue-400 text-blue-700", icon: <Clock size={18} /> },
                    { label: "Onaylanan", count: [...creationReqs, ...joinReqs].filter(r => r.status === "APPROVED").length, gradient: "dark:bg-emerald-500/20 bg-emerald-200 dark:text-emerald-400 text-emerald-700", icon: <CheckCircle2 size={18} /> },
                    { label: "Reddedilen", count: [...creationReqs, ...joinReqs].filter(r => r.status === "REJECTED").length, gradient: "dark:bg-red-500/20 bg-red-200 dark:text-red-400 text-red-700", icon: <XCircle size={18} /> },
                  ].map((item) => (
                    <div key={item.label} className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center`}>
                        {item.icon}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-2xl font-bold">{item.count}</span>
                        <span className="text-xs text-neutral-500 dark:text-neutral-400">{item.label}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-amber-200 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 rounded-3xl p-5 text-sm flex flex-col gap-2 ">
                <div className="flex items-center gap-2 font-bold">
                  <Clock size={18} /> Başvuru Süreci
                </div>
                <p>Kulüp oluşturma başvuruları yönetici onayına tabidir. Katılma başvuruları ise kulüp yöneticileri tarafından değerlendirilir.</p>
              </div>
            </StickyBox>
          </div>

        </div>
      </section>
    </div>
  );
}
