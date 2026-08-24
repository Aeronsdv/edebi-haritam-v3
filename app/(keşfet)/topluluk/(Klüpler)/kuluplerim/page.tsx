"use client"

import * as React from "react"
import { 
  Users, Crown, Shield, Settings, Trophy, ArrowRight, 
  MessagesSquare, Calendar, Star, LogOut, Compass,
  FileSignature, Award, ChevronDown, ChevronRight, Loader2,
  Info,
  BookOpen,
  X,
  PlusCircle,
  MinusCircle,
  Gauge,
  ShieldAlert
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

interface ClubData {
  id: string;
  name: string;
  slug: string;
  description: string;
  logo?: string | null;
  category?: string | null;
  points: number;
  privacy: string;
  capacity: number;
  userRole: string;
  userPoints?: number;
  createdAt?: string;
  owner: { id: string; name: string | null; image: string | null };
  vicePresident?: { id: string; name: string | null; image: string | null } | null;
  _count: { members: number };
}

const roleLabels: Record<string, string> = {
  PRESIDENT: "Başkan",
  VICE_PRESIDENT: "Başkan Yardımcısı",
  MODERATOR: "Moderatör",
  MEMBER: "Üye",
};

const roleColors: Record<string, string> = {
  PRESIDENT: "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-400",
  VICE_PRESIDENT: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-400",
  MODERATOR: "bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-400",
  MEMBER: "bg-neutral-100 text-neutral-700 dark:bg-white/10 dark:text-neutral-300",
};

const roleIcons: Record<string, React.ReactNode> = {
  PRESIDENT: <Crown size={14} />, 
  VICE_PRESIDENT: <Shield size={14} />,
  MODERATOR: <Star size={14} />,
  MEMBER: <Users size={14} />,
};

function getRankLabel(points: number) {
  if (points >= 15000) return { label: "Elmas", color: "text-cyan-500" };
  if (points >= 10000) return { label: "Altın", color: "text-yellow-500" };
  if (points >= 5000) return { label: "Gümüş", color: "text-neutral-400" };
  if (points >= 2000) return { label: "Bronz", color: "text-orange-500" };
  return { label: "Başlangıç", color: "text-neutral-500" };
}

function ClubCard({ club, isManaged }: { club: ClubData; isManaged: boolean }) {
  return (
    <article className="group overflow-hidden rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 transition-all hover:border-blue-500/30">
      <div className="p-5 sm:p-6 flex flex-col gap-4 sm:gap-5">
        <div className="flex items-start justify-between gap-4 max-md:flex-col">
          <div className="flex gap-3 sm:gap-4 min-w-0 max-sm:w-full">
            {club.logo ? (
              <img src={club.logo} alt={club.name} className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover shrink-0" />
            ) : (
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl dark:bg-white/5 bg-black/5 flex items-center justify-center dark:text-white text-xl font-bold shrink-0">
                <Users size={26} />
              </div>
            )}
            <div className="flex flex-col gap-1.5 min-w-0">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-1">
                    {club.name}
                  </h2>
                  {club.category && (
                    <span className="shrink-0 px-2.5 py-0.5 bg-black/5 dark:bg-white/5 rounded-lg text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                      #{club.category}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 inline-flex w-fit items-center gap-1.5 rounded-lg bg-yellow-50 px-2.5 py-0.5 text-xs font-semibold text-yellow-700 dark:bg-yellow-500/10 dark:text-yellow-300">
                  <Trophy size={13} />
                  {club.points.toLocaleString("tr-TR")} kulüp puanı
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 max-sm:w-full max-sm:items-stretch">
            <div className="flex gap-2 max-sm:w-full max-sm:flex-col">
              {isManaged && (
                <Link
                  href={`/topluluk/kuluplerim/yonet/${club.id}`}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 text-xs sm:text-sm font-bold bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-4 py-2 rounded-xl hover:scale-105 active:scale-95 shadow-xs transition-all max-sm:w-full"
                >
                  <Settings size={16} />
                  Yönet
                </Link>
              )}
              <Link
                href={`/topluluk/kuluplerim/${club.id}`}
                className="flex min-h-[42px] items-center justify-center gap-1.5 text-xs sm:text-sm font-bold bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 hover:scale-105 active:scale-95 shadow-xs transition-all max-sm:w-full"
              >
                Kulübe Git
                <ChevronRight size={16} />
              </Link>
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed line-clamp-2">
          {club.description}
        </p>

        <div className="grid grid-cols-3 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
          <div className="rounded-2xl bg-black/5 dark:bg-white/5 p-3.5 sm:p-4 flex flex-col items-center">
            <div className="flex items-center gap-2">
              <Users size={16} className="dark:text-violet-400 text-violet-500" />
              <span className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">{club._count.members}</span>
            </div>
            <span className="text-[11px] dark:text-neutral-400 text-neutral-500 mt-1">Üye</span>
          </div>
          <div className="rounded-2xl bg-black/5 dark:bg-white/5 p-3.5 sm:p-4 flex flex-col items-center">
            <div className="flex items-center gap-2">
              <Star size={16} className="dark:text-blue-400 text-blue-500" />
              <span className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">{club.userPoints ?? 0}</span>
            </div>
            <span className="text-[11px] dark:text-neutral-400 text-neutral-500 mt-1">Senin Puanın</span>
          </div>
          <div className="rounded-2xl bg-black/5 dark:bg-white/5 p-3.5 sm:p-4 flex flex-col items-center">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="dark:text-orange-400 text-orange-500" />
              <span className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                {club.createdAt
                  ? new Date(club.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" })
                  : "-"}
              </span>
            </div>
            <span className="text-[11px] dark:text-neutral-400 text-neutral-500 mt-1">Oluşturulma Tarihi</span>
          </div>
        </div>
      </div>
    </article>
  );
}

function EmptyState({ title, description, icon: Icon }: { title: string; description: string; icon: React.ElementType }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 rounded-3xl border-2 border-dashed border-black/10 dark:border-white/10">
      <div className="w-16 h-16 rounded-2xl bg-black/5 dark:bg-white/5 flex items-center justify-center">
        <Icon size={28} className="text-neutral-400" />
      </div>
      <div className="text-center">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm">{description}</p>
      </div>
      <Link
        href="/topluluk/kulupler"
        className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:scale-105 active:scale-95 transition-all mt-2"
      >
        <Compass size={18} />
        Kulüpleri Keşfet
      </Link>
    </div>
  );
}

function MobileClubMenu({
  totalCount,
  managedCount,
  joinedCount,
}: {
  totalCount: number;
  managedCount: number;
  joinedCount: number;
}) {
  return (
    <div className="lg:hidden">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="group flex w-full items-center justify-between gap-3 rounded-3xl border-2 border-neutral-200 bg-black/5 p-4 text-left transition-all dark:border-white/5 dark:bg-white/5 dark:hover:bg-white/10 active:scale-[0.98] text-neutral-800 dark:text-white"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                <Users size={18} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-neutral-900 dark:text-white">Kulüplerim</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{totalCount} kulüp</p>
              </div>
            </div>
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
            <Link className="flex w-full items-center gap-3" href="/topluluk/kulupler">
              <Compass size={18} className="text-neutral-500 dark:text-neutral-400" />
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-neutral-800 dark:text-neutral-200">Kulüp Keşfet</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Yeni kulüpler bul</p>
              </div>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem
            asChild
            className="cursor-pointer rounded-xl bg-blue-50 px-3 py-3 text-blue-900 focus:bg-blue-100 focus:text-blue-900 dark:bg-blue-500/15 dark:text-blue-100 dark:focus:bg-blue-500/20 dark:focus:text-blue-100 focus:outline-none transition-colors"
          >
            <Link className="flex w-full items-center gap-3" href="/topluluk/kuluplerim">
              <Users size={18} className="text-blue-600 dark:text-blue-400" />
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-blue-900 dark:text-blue-100">Kulüplerim</h3>
                <p className="text-xs text-blue-600 dark:text-blue-400">Üye olduğun kulüpler</p>
              </div>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem
            asChild
            className="cursor-pointer rounded-xl px-3 py-3 text-neutral-700 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white focus:outline-none transition-colors focus:bg-neutral-100 focus:text-neutral-950 dark:focus:bg-white/5 dark:focus:text-white"
          >
            <Link className="flex w-full items-center gap-3" href="/topluluk/basvurularim">
              <FileSignature size={18} className="text-neutral-500 dark:text-neutral-400" />
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-neutral-800 dark:text-neutral-200">Başvurularım</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Bekleyen başvurular</p>
              </div>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem
            asChild
            className="cursor-pointer rounded-xl px-3 py-3 text-neutral-700 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white focus:outline-none transition-colors focus:bg-neutral-100 focus:text-neutral-950 dark:focus:bg-white/5 dark:focus:text-white"
          >
            <Link className="flex w-full items-center gap-3" href="/topluluk">
              <ArrowRight size={18} className="text-neutral-500 dark:text-neutral-400" />
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-neutral-800 dark:text-neutral-200">Topluluğa Dön</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Ana akışa dön</p>
              </div>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuSeparator className="mx-1 my-2 bg-neutral-200 dark:bg-neutral-800" />

          <div className="mx-1 mt-2 rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
            <div className="mb-1 flex items-center gap-2 text-sm font-bold text-blue-900 dark:text-blue-100">
              <Award size={16} className="text-blue-600 dark:text-blue-400" />
              {totalCount} Kulüp
            </div>
            <p className="text-xs leading-relaxed opacity-95">
              {managedCount > 0
                ? `${managedCount} kulübü yönetiyorsun, ${joinedCount} kulübe üyesin.`
                : "Kulüplere katılarak puan kazanmaya başla!"}
            </p>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default function KuluplerimPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [managed, setManaged] = React.useState<ClubData[]>([]);
  const [joined, setJoined] = React.useState<ClubData[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<"all" | "managed" | "joined">("all");
  const [scoreModalOpen, setScoreModalOpen] = React.useState(false);

  React.useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/clubs/my-clubs")
        .then((res) => res.json())
        .then((data) => {
          if (!data.error) {
            setManaged(data.managed || []);
            setJoined(data.joined || []);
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
        title="Kulüplerine Erişmek İçin Giriş Yapmalısın"
        description="Üye olduğun veya yönettiğin edebiyat kulüplerini görmek, etkinliklere katılmak ve tartışmalara dahil olmak için bir hesaba ihtiyacın var."
      />
    );
  }

  const filteredManaged = activeTab === "joined" ? [] : managed;
  const filteredJoined = activeTab === "managed" ? [] : joined;
  const totalCount = managed.length + joined.length;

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
                  <li className="dark:bg-blue-500/15 bg-blue-100 dark:hover:bg-blue-500/25 hover:bg-blue-200 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                    <Link className="flex items-center gap-4 w-full" href="/topluluk/kuluplerim">
                      <Users size={20} className="text-blue-600 dark:text-blue-400" />
                      <div className="flex flex-col">
                        <h3 className="text-base font-medium text-blue-900 dark:text-blue-100">Kulüplerim</h3>
                        <p className="text-xs text-blue-600 dark:text-blue-400">Üye olduğun kulüpler</p>
                      </div>
                    </Link>
                  </li>
                  <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                    <Link className="flex items-center gap-4 w-full" href="/topluluk/basvurularim">
                      <FileSignature size={20} />
                      <div className="flex flex-col">
                        <h3 className="text-base font-medium">Başvurularım</h3>
                        <p className="text-xs dark:text-neutral-400 text-neutral-500">Bekleyen başvurular</p>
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

                {/* Kulüp Özeti */}
                <div className="dark:bg-blue-500/15 dark:text-white bg-blue-100 text-blue-700 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Award className="font-semibold text-blue-600 dark:text-blue-400" size={18} />
                    <p className="font-semibold text-blue-900 dark:text-blue-100">
                      {totalCount} Kulüp
                    </p>
                  </div>
                  <p className="text-sm">
                    {managed.length > 0
                      ? `${managed.length} kulübü yönetiyorsun, ${joined.length} kulübe üyesin.`
                      : "Kulüplere katılarak puan kazanmaya başla!"}
                  </p>
                </div>
              </div>
            </StickyBox>
          </div>

          {/* Ana İçerik */}
          <div className="flex-1 flex min-w-0 flex-col gap-6">
            <MobileClubMenu totalCount={totalCount} managedCount={managed.length} joinedCount={joined.length} />

            {/* Header */}
            <div className="flex flex-col gap-4">
              <div className="w-full flex items-start justify-between gap-4 max-sm:flex-col">
                <div className="min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
                    Kulüplerim
                  </h1>
                  <p className="text-xs sm:text-sm dark:text-neutral-400 text-neutral-500 max-w-xl mt-1">
                    Yönettiğin ve üye olduğun kulüpleri buradan takip edebilir, kulüp sayfalarına erişebilirsin.
                  </p>
                </div>
                <Link
                  href="/topluluk/kulupler/olustur"
                  className="flex shrink-0 min-h-[44px] whitespace-nowrap items-center justify-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-5 py-2.5 rounded-2xl text-sm font-bold hover:scale-105 active:scale-95 shadow-sm transition-all max-sm:w-full"
                >
                  Kulüp Kur
                </Link>
              </div>

              {/* Filtre Tabları */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { key: "all" as const, label: "Tümü", count: totalCount },
                  { key: "managed" as const, label: "Yönettiğim", count: managed.length },
                  { key: "joined" as const, label: "Üye Olduğum", count: joined.length },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex min-h-[40px] items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all hover:scale-105 active:scale-95 ${
                      activeTab === tab.key
                        ? "bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 shadow-xs"
                        : "bg-black/5 dark:bg-white/5 text-neutral-600 dark:text-neutral-400 hover:bg-black/10 dark:hover:bg-white/10"
                    }`}
                  >
                    {tab.label}
                    <span className={`text-[11px] px-1.5 py-0.2 rounded-md ${
                      activeTab === tab.key
                        ? "bg-white/20 dark:bg-black/20"
                        : "bg-black/10 dark:bg-white/10"
                    }`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Loading */}
            {loading && (
              <div className="flex flex-col items-center justify-center py-20 gap-4">
                <Loader2 size={32} className="animate-spin text-blue-500" />
                <p className="text-sm text-neutral-500">Kulüplerin yükleniyor...</p>
              </div>
            )}

            {/* İçerik */}
            {!loading && (
              <div className="flex flex-col gap-8">
                {/* Yönettiğim Kulüpler */}
                {filteredManaged.length > 0 && (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-violet-500 flex items-center justify-center text-white">
                        <Crown size={16} />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold">Yönettiğim Kulüpler</h2>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Başkan veya yardımcı olduğun kulüpler</p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-4">
                      {filteredManaged.map((club) => (
                        <ClubCard key={club.id} club={club} isManaged={true} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Üye Olduğum Kulüpler */}
                {filteredJoined.length > 0 && (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-orange-500 flex items-center justify-center text-white">
                        <Users size={16} />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold">Üye Olduğum Kulüpler</h2>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Katıldığın kulüpler</p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-4">
                      {filteredJoined.map((club) => (
                        <ClubCard key={club.id} club={club} isManaged={false} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Boş Durum */}
                {filteredManaged.length === 0 && filteredJoined.length === 0 && (
                  <EmptyState
                    title={activeTab === "managed" ? "Henüz yönettiğin bir kulüp yok" : activeTab === "joined" ? "Henüz bir kulübe üye değilsin" : "Henüz bir kulübün yok"}
                    description="Edebiyat kulüplerine katılarak tartışmalara dahil ol, etkinliklere katıl ve puan kazan!"
                    icon={Users}
                  />
                )}
              </div>
            )}
          </div>

          {/* Sağ Sidebar */}
          <div className="hidden w-1/4 lg:block">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">

              {/* Hızlı İstatistikler */}
              <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <div className="flex flex-col">
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                   Özet
                  </h2>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500">Kulüp istatistiklerin</p>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl dark:bg-violet-500/20 bg-violet-200 flex items-center justify-center dark:text-violet-400 text-violet-700">
                      <Crown size={18} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-2xl font-bold">{managed.length}</span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">Yönetilen Kulüp</span>
                    </div>
                  </div>

                  <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl dark:bg-orange-500/20 bg-orange-200 flex items-center justify-center dark:text-orange-400 text-orange-700">
                      <Users size={18} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-2xl font-bold">{joined.length}</span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">Üye Olunan Kulüp</span>
                    </div>
                  </div>

                  <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl dark:bg-blue-500/20 bg-blue-200 flex items-center justify-center dark:text-blue-400 text-blue-700">
                      <Star size={18} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-2xl font-bold">
                        {[...managed, ...joined].reduce((sum, c) => sum + (c.userPoints || 0), 0).toLocaleString()}
                      </span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">Toplam Puanın</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bilgi Kutusu */}
              <div className="rounded-3xl border-2 border-blue-200 bg-blue-100 p-5 text-blue-900 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-200">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
                    <Info size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold dark:text-white text-blue-900">Puan Sistemi</div>
                    <p className="text-sm text-blue-800/80 dark:text-blue-200/80">
                      Kulüp puanlarının nasıl kazanılıp kaybedildiğini incele.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScoreModalOpen(true)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-blue-700 hover:scale-105 active:scale-95 active:rounded-3xl"
                >
                  <BookOpen size={16} />
                  Daha fazla bilgi al
                </button>
              </div>

            </StickyBox>
          </div>

        </div>
      </section>

      {scoreModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8"
          onClick={() => setScoreModalOpen(false)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-black/10 bg-white dark:border-white/10 dark:bg-neutral-950"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setScoreModalOpen(false)}
              aria-label="Modalı kapat"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 transition-colors hover:bg-black/10 hover:text-neutral-900 dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-white/15 dark:hover:text-white"
            >
              <X size={18} />
            </button>

            <div className="border-b border-black/5 p-6 pb-5 pr-14 text-left dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300">
                <Trophy size={22} />
              </div>
              <div>
                <h2 className="text-2xl font-black text-neutral-900 dark:text-white">Kulüp puan sistemi</h2>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                  Bu puanlar şu anda etkinlik katılımı ve kulüp kütüphanesi akışlarından hesaplanır.
                </p>
              </div>
            </div>
            </div>

          <div className="flex flex-col gap-5 p-6">
            <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
              <div className="rounded-2xl bg-emerald-100 p-4 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
                <PlusCircle className="mb-3" size={22} />
                <p className="font-black">Etkinlik katılımı</p>
                <p className="mt-1 text-sm opacity-80">Katılan üyeye +5, kulübe +2.5 puan eklenir.</p>
              </div>
              <div className="rounded-2xl bg-blue-100 p-4 text-blue-900 dark:bg-blue-500/10 dark:text-blue-200">
                <BookOpen className="mb-3" size={22} />
                <p className="font-black">Kütüphane üretimi</p>
                <p className="mt-1 text-sm opacity-80">Yeni içerik üyeye puan, kulübe de bunun yarısını kazandırır.</p>
              </div>
              <div className="rounded-2xl bg-rose-100 p-4 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200">
                <MinusCircle className="mb-3" size={22} />
                <p className="font-black">Geri alınan puan</p>
                <p className="mt-1 text-sm opacity-80">Ayrılma, iptal ve silme akışlarında daha önce verilen puanlar geri alınabilir.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
              <div className="rounded-2xl border border-black/5 bg-black/[0.03] p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <h3 className="flex items-center gap-2 text-lg font-black text-neutral-900 dark:text-white">
                  <PlusCircle size={19} className="text-emerald-500" />
                  Puan kazandıran durumlar
                </h3>
                <ul className="mt-4 flex flex-col gap-3 text-sm text-neutral-700 dark:text-neutral-300">
                  <li>Yaklaşan bir kulüp etkinliğine katılmak üyeye +5 puan kazandırır.</li>
                  <li>Aynı etkinlik katılımı kulüp toplamına +2.5 puan ekler.</li>
                  <li>Kulüp kütüphanesine yeni içerik eklemek kullanıcıya puan kazandırır.</li>
                  <li>İçerik üretim puanı son 24 saatteki üretim sayısına göre kademelidir: 10, 7.5, 5, 2.5 ve sonrası 1 puan.</li>
                  <li>Kütüphane içeriği oluşturulduğunda kulübe, kullanıcı puanının yarısı kadar puan eklenir.</li>
                  <li>Bir kütüphane içeriği okunduğunda yazara +2 okuma puanı işlenir.</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-black/5 bg-black/[0.03] p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <h3 className="flex items-center gap-2 text-lg font-black text-neutral-900 dark:text-white">
                  <MinusCircle size={19} className="text-rose-500" />
                  Puan kaybettiren durumlar
                </h3>
                <ul className="mt-4 flex flex-col gap-3 text-sm text-neutral-700 dark:text-neutral-300">
                  <li>Etkinlik başlamadan önce katılımdan ayrılınca verilen +5 üye puanı ve +2.5 kulüp puanı geri alınır.</li>
                  <li>Yönetici yaklaşan bir etkinliği iptal ederse katılımcılara ve kulübe verilen etkinlik puanları geri düşer.</li>
                  <li>Kütüphane eseri tamamen silinirse eser sahibinden 10 puan düşülür.</li>
                  <li>Bir eserin son sayfası/bölümü/içeriği silinirse eser de silinir ve eser sahibinden 10 puan düşülür.</li>
                  <li>Tekil kütüphane içeriği silinip eser kalmaya devam ederse mevcut akışta puan düşmez.</li>
                  <li>Kütüphane silme cezaları kullanıcı puanını düşürür; kulüp puanı bu silme işleminde geri alınmaz.</li>
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
              <div className="rounded-2xl bg-yellow-100 p-5 text-yellow-900 dark:bg-yellow-500/10 dark:text-yellow-100">
                <h3 className="flex items-center gap-2 text-lg font-black">
                  <Gauge size={19} />
                  Sıralamada görünen puan
                </h3>
                <p className="mt-2 text-sm leading-6">
                  Keşif ve sıralama kartlarında görünen kulüp puanı, kulübün kendi puanı ile üyelerin kulüp içi puanlarının toplamından oluşur.
                </p>
              </div>

              <div className="rounded-2xl bg-neutral-100 p-5 text-neutral-800 dark:bg-white/10 dark:text-neutral-200">
                <h3 className="flex items-center gap-2 text-lg font-black">
                  <ShieldAlert size={19} />
                  Henüz puan vermeyen alanlar
                </h3>
                <p className="mt-2 text-sm leading-6">
                  Sohbet mesajları, başvuru yönetimi ve genel moderasyon işlemleri şu an doğrudan puan kazandıran veya kaybettiren akışlar olarak görünmüyor.
                </p>
              </div>
            </div>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
