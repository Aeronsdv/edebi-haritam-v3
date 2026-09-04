"use client"

import * as React from "react"
import {
  Users, Search, ShieldAlert, Award,
  Calendar, Trophy, Crown, ArrowRight, UserPlus, FileSignature,
  Compass, Loader2, CheckCircle2, Settings,
  Globe2, Lock, Gauge, Info, PlusCircle, MinusCircle, BookOpen, X,
  ChevronDown, ChevronRight
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import StickyBox from "react-sticky-box";
import { useSession, signIn } from "next-auth/react";
import { useToast } from "@/components/ui/use-toast";
import { useAchievementToast } from "@/lib/hooks/useAchievementToast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ClubData {
  id: string;
  name: string;
  slug: string;
  description: string;
  logo?: string | null;
  category?: string | null;
  rules?: string | null;
  capacity: number;
  privacy: string;
  admissionMode?: string;
  points: number;
  isActive: boolean;
  owner: { id: string; name: string | null; image: string | null };
  vicePresident?: { id: string; name: string | null; image: string | null } | null;
  _count: { members: number };
  userStatus?: string | null;
}

function getRankGradient(index: number) {
  if (index === 0) return "dark:bg-yellow-500/20 bg-yellow-200 dark:text-yellow-400 text-yellow-700";
  if (index === 1) return "dark:bg-neutral-500/20 bg-neutral-300 dark:text-neutral-400 text-neutral-700";
  if (index === 2) return "dark:bg-orange-500/20 bg-orange-200 dark:text-orange-400 text-orange-700";
  return "bg-black/5 dark:bg-white/5";
}

function getPrivacyMeta(clubOrPrivacy: { privacy?: string; admissionMode?: string } | string) {
  const privacy = typeof clubOrPrivacy === "string" ? clubOrPrivacy : clubOrPrivacy.privacy || "acik";
  const admissionMode = typeof clubOrPrivacy === "string" ? undefined : clubOrPrivacy.admissionMode;

  const isClosed = admissionMode === "CLOSED" || privacy === "kapali";
  const isInvite = admissionMode === "INVITATION_ONLY" || privacy === "davetli";
  const isApplication = admissionMode === "APPLICATION" || privacy === "onayli";

  if (isClosed) {
    return {
      label: "Kapalı",
      icon: Lock,
      action: "Şu an katılım almıyor",
      className: "bg-neutral-200 text-neutral-700 dark:bg-white/10 dark:text-neutral-300",
    };
  }

  if (isInvite) {
    return {
      label: "Davetli",
      icon: Lock,
      action: "Özel davet bağlantısı gerekir",
      className: "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-400",
    };
  }

  if (isApplication) {
    return {
      label: "Başvurulu",
      icon: FileSignature,
      action: "Başvuru formu ile katıl",
      className: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
    };
  }

  return {
    label: "Açık",
    icon: Globe2,
    action: "Hemen katılabilirsin",
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
  };
}

function getFillRate(club: ClubData) {
  if (!club.capacity) return 0;
  const memberCount = club._count?.members ?? (club as any).memberCount ?? 0;
  return Math.min(100, Math.round((memberCount / club.capacity) * 100));
}

const clubNavigationItems = [
  {
    href: "/topluluk/kulupler",
    label: "Kulüp Keşfet",
    description: "Yeni kulüpler bul",
    icon: Compass,
    active: true,
  },
  {
    href: "/topluluk/kuluplerim",
    label: "Kulüplerim",
    description: "Üye olduğun kulüpler",
    icon: Users,
    active: false,
  },
  {
    href: "/topluluk/basvurularim",
    label: "Başvurularım",
    description: "Bekleyen başvurular",
    icon: FileSignature,
    active: false,
  },
  {
    href: "/topluluk",
    label: "Topluluğa Dön",
    description: "Ana akışa dön",
    icon: ArrowRight,
    active: false,
  },
] as const;

export default function KuluplerPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const { showAchievementToast } = useAchievementToast();
  const [clubs, setClubs] = React.useState<ClubData[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [joiningClubId, setJoiningClubId] = React.useState<string | null>(null);
  const [joinedClubs, setJoinedClubs] = React.useState<Map<string, boolean>>(new Map()); // clubId -> joined (true) or applied (false)
  const [scoreModalOpen, setScoreModalOpen] = React.useState(false);
 
  const handleJoinRequest = async (clubId: string) => {
    if (!session?.user) {
      signIn("google");
      return;
    }
    setJoiningClubId(clubId);
    try {
      const res = await fetch("/api/clubs/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clubId }),
      });
      const data = await res.json();
      if (data.requiresApplication && data.redirectUrl) {
        router.push(data.redirectUrl);
        return;
      }
      if (data.success) {
        setJoinedClubs((prev) => new Map(prev).set(clubId, !!data.joined));
        if (data.unlockedAchievements && Array.isArray(data.unlockedAchievements)) {
          data.unlockedAchievements.forEach((ach: any) => showAchievementToast(ach));
        }
        toast({
          title: data.joined ? "Başarılı" : "Başvuru Yapıldı",
          description: data.message || (data.joined ? "Kulübe başarıyla katıldınız." : "Katılma başvurunuz başarıyla iletildi."),
        });
      } else {
        toast({
          title: "İşlem Başarısız",
          description: data.error || "Bir hata oluştu.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Bağlantı Hatası",
        description: "Sunucuyla bağlantı kurulamadı.",
        variant: "destructive",
      });
    } finally {
      setJoiningClubId(null);
    }
  };

  const [period, setPeriod] = React.useState<"all" | "monthly">("all");
  const [userSummary, setUserSummary] = React.useState<any | null>(null);

  React.useEffect(() => {
    if (status !== "loading") {
      setLoading(true);
      fetch(`/api/clubs/leaderboard?period=${period}`)
        .then((res) => res.json())
        .then((data) => {
          if (!data.error) {
            setClubs(data.clubs || []);
            setUserSummary(data.userSummary || null);
          }
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [status, period]);

  const topClubs = React.useMemo(() => [...clubs].sort((a, b) => b.points - a.points).slice(0, 5), [clubs]);

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const filteredClubs = clubs.filter((club) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      club.name.toLowerCase().includes(q) ||
      club.category?.toLowerCase().includes(q) ||
      club.owner.name?.toLowerCase().includes(q) ||
      club.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="pb-24">
      <section className="flex mx-auto items-start justify-between max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 mt-20 lg:mt-0 max-sm:pl-5 max-sm:pr-5">
        <div className="relative flex w-full gap-6">

          {/* Sol Taraf - Kulüp Menüsü */}
          <div className="hidden w-1/4 lg:block">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">

              <div className="flex flex-col gap-5 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <div className="flex flex-col">
                  <h1 className="text-2xl font-bold">Kulüpler</h1>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500">Topluluğa katıl, puan topla.</p>
                </div>

                <ul className="flex flex-col gap-2">
                  {clubNavigationItems.map((item) => {
                    const Icon = item.icon;

                    return (
                      <li
                        key={item.href}
                        className={`rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl ${
                          item.active
                            ? "dark:bg-blue-500/15 bg-blue-100 dark:hover:bg-blue-500/25 hover:bg-blue-200"
                            : "dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10"
                        }`}
                      >
                        <Link className="flex items-center gap-4 w-full min-w-0" href={item.href}>
                          <Icon size={20} className={item.active ? "text-blue-600 dark:text-blue-400" : undefined} />
                          <div className="flex min-w-0 flex-col">
                            <h3 className={`truncate text-base font-medium ${item.active ? "text-blue-900 dark:text-blue-100" : ""}`}>
                              {item.label}
                            </h3>
                            <p className={`truncate text-xs ${item.active ? "text-blue-600 dark:text-blue-400" : "dark:text-neutral-400 text-neutral-500"}`}>
                              {item.description}
                            </p>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                {/* Kullanıcı Kulüp Özeti */}
                <div className="dark:bg-blue-500/15 dark:text-white bg-blue-100 text-blue-700 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Award className="font-semibold text-blue-600 dark:text-blue-400" size={18} />
                    <p className="font-semibold text-blue-900 dark:text-blue-100">{clubs.length} Aktif Kulüp</p>
                  </div>
                  <p className="text-sm">Kulüplere katılarak puan kazan ve rozetleri aç!</p>
                </div>
              </div>
            </StickyBox>
          </div>

          {/* Orta Taraf - Kulüp Listesi */}
          <div className="flex-1 flex min-w-0 flex-col gap-6">

            {/* Mobil Kulüp Menüsü */}
            <div className="lg:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="group flex w-full items-center justify-between gap-3 rounded-3xl border-2 border-neutral-200 bg-black/5 p-4 text-left transition-all hover:bg-neutral-50 dark:border-white/5 dark:bg-white/5 dark:hover:bg-white/10 active:scale-[0.98] text-neutral-800 dark:text-white"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                        <Compass size={19} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-base font-bold text-neutral-900 dark:text-white">Kulüpler</span>
                        <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">{clubs.length} aktif kulüp</span>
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
                  {clubNavigationItems.map((item) => {
                    const Icon = item.icon;

                    return (
                      <DropdownMenuItem
                        key={item.href}
                        asChild
                        className={`cursor-pointer rounded-xl px-3 py-3 text-neutral-700 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white focus:outline-none transition-colors ${
                          item.active
                            ? "bg-blue-50 text-blue-900 focus:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-100 dark:focus:bg-blue-500/20"
                            : "focus:bg-neutral-100 focus:text-neutral-950 dark:focus:bg-white/5 dark:focus:text-white"
                        }`}
                      >
                        <Link href={item.href} className="flex w-full items-center gap-3">
                          <Icon size={18} className={item.active ? "text-blue-600 dark:text-blue-300" : "text-neutral-500 dark:text-neutral-400"} />
                          <span className="min-w-0">
                            <span className={`block truncate text-sm font-semibold ${item.active ? "text-blue-900 dark:text-blue-100" : "text-neutral-800 dark:text-neutral-200"}`}>{item.label}</span>
                            <span className={`block truncate text-xs ${item.active ? "text-blue-600 dark:text-blue-300" : "text-neutral-500 dark:text-neutral-400"}`}>
                              {item.description}
                            </span>
                          </span>
                        </Link>
                      </DropdownMenuItem>
                    );
                  })}

                  <DropdownMenuSeparator className="mx-1 my-2 bg-neutral-200 dark:bg-neutral-800" />

                  <DropdownMenuItem
                    onSelect={() => setScoreModalOpen(true)}
                    className="cursor-pointer rounded-xl px-3 py-3 text-blue-800 hover:text-blue-900 focus:bg-blue-50 focus:text-blue-900 dark:text-blue-200 dark:hover:text-blue-100 dark:focus:bg-blue-500/15 dark:focus:text-blue-100 focus:outline-none"
                  >
                    <BookOpen size={18} className="text-blue-600 dark:text-blue-400" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-blue-900 dark:text-blue-100">Puan Sistemi</span>
                      <span className="block truncate text-xs text-blue-600 dark:text-blue-400">Kulüp puanları nasıl hesaplanır?</span>
                    </span>
                  </DropdownMenuItem>

                  <div className="mx-1 mt-2 rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                    <div className="flex items-center gap-2 text-sm font-bold text-blue-900 dark:text-blue-100">
                      <Award size={16} className="text-blue-600 dark:text-blue-400" />
                      {clubs.length} Aktif Kulüp
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed opacity-95">Kulüplere katılarak puan kazan ve rozetleri aç.</p>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Header & Search */}
            <div className="flex flex-col gap-4">
              <div className="w-full flex items-start justify-between gap-4 max-md:flex-col max-md:items-stretch">
                <div className="min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
                    Kulüpleri Keşfet
                  </h1>
                  <p className="text-xs sm:text-sm dark:text-neutral-400 text-neutral-500 max-w-xl mt-1">
                    İlgi alanlarına uygun kulüplere katıl, sohbet odalarında tartışmalara dahil ol, rozet kazan ve kulübünü liderliğe taşı!
                  </p>
                </div>
                <Link
                  href="/topluluk/kulupler/olustur"
                  className="flex shrink-0 min-h-[44px] whitespace-nowrap items-center justify-center gap-2 rounded-2xl bg-neutral-900 px-5 py-2.5 text-sm font-bold text-white transition-all hover:scale-105 active:scale-95 dark:bg-white dark:text-neutral-900 max-md:w-full shadow-sm"
                >
                  Kulüp Kur
                </Link>
              </div>

              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
                <input
                  type="text"
                  placeholder="Kulüp adı, kategori veya yönetici ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[44px] bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 rounded-2xl py-2.5 pl-11 pr-4 outline-none text-xs sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:border-blue-500/50 transition-colors"
                />
              </div>
            </div>

            {/* Loading */}
            {loading && (
              <div className="flex flex-col items-center justify-center py-20 gap-4">
                <Loader2 size={32} className="animate-spin text-blue-500" />
                <p className="text-sm text-neutral-500">Kulüpler yükleniyor...</p>
              </div>
            )}

            {/* Kulüp Kartları */}
            {!loading && filteredClubs.length > 0 && (
              <div className="flex flex-col gap-6 mt-2">
                {filteredClubs.map((club) => {
                  const privacy = getPrivacyMeta(club);
                  const fillRate = getFillRate(club);
                  const isClosed = club.admissionMode === "CLOSED" || club.privacy === "kapali";
                  const isInvite = club.admissionMode === "INVITATION_ONLY" || club.privacy === "davetli";
                  const isApplication = club.admissionMode === "APPLICATION" || club.privacy === "onayli";
                  const isOpen = !isClosed && !isInvite && !isApplication;

                  const targetUrl =
                    club.userStatus === "OWNER" || club.userStatus === "VICE_PRESIDENT"
                      ? `/topluluk/kuluplerim/yonet/${club.id}`
                      : club.userStatus === "MEMBER"
                      ? `/topluluk/kuluplerim/${club.id}`
                      : `/topluluk/kulupler/${club.slug || club.id}/basvuru`;

                  return (
                    <article key={club.id} className="group overflow-hidden rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 transition-all hover:border-blue-500/30">

                      <div className="p-5 sm:p-6 flex flex-col gap-4 sm:gap-5">
                        <div className="flex items-start justify-between gap-4 max-sm:flex-col">
                          <div className="flex min-w-0 gap-3 sm:gap-4 max-sm:w-full">
                            <Link href={targetUrl} className="shrink-0 transition-transform hover:scale-105 active:scale-95">
                              {club.logo ? (
                                <img src={club.logo} alt={club.name} className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover shrink-0" />
                              ) : (
                                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl dark:bg-white/5 bg-black/5 flex items-center justify-center dark:text-white shrink-0">
                                  <Users size={26} />
                                </div>
                              )}
                            </Link>
                            <div className="flex flex-col gap-1.5 min-w-0">
                              <div>
                                <div className="flex min-w-0 items-center gap-2 flex-wrap">
                                  <Link href={targetUrl}>
                                    <h2 className="min-w-0 max-w-full truncate text-lg sm:text-xl font-bold text-neutral-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                                      {club.name}
                                    </h2>
                                  </Link>
                                  {club.category && (
                                    <span className="max-w-full truncate px-2.5 py-0.5 bg-black/5 dark:bg-white/5 rounded-lg text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                                      #{club.category}
                                    </span>
                                  )}
                                  <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${privacy.className}`}>
                                    <privacy.icon size={12} />
                                    {privacy.label}
                                  </span>
                                </div>
                                <div className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-yellow-50 px-2.5 py-0.5 text-xs font-semibold text-yellow-700 dark:bg-yellow-500/10 dark:text-yellow-300">
                                  <Trophy size={13} className="shrink-0" />
                                  <span className="truncate">{club.points.toLocaleString("tr-TR")} kulüp puanı</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1.5 max-sm:w-full max-sm:items-stretch">
                            {club.userStatus === "OWNER" || club.userStatus === "VICE_PRESIDENT" ? (
                              <Link href={`/topluluk/kuluplerim/yonet/${club.id}`} className="min-h-[42px] bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2 shadow-xs">
                                <Settings size={16} />
                                Yönet
                              </Link>
                            ) : club.userStatus === "MEMBER" ? (
                              <Link href={`/topluluk/kuluplerim/${club.id}`} className="min-h-[42px] bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-1 shadow-xs">
                                Kulübe git
                                <ChevronRight size={16} />
                              </Link>
                            ) : joinedClubs.has(club.id) ? (
                              <span className="min-h-[42px] bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl flex items-center justify-center gap-2">
                                <CheckCircle2 size={16} />
                                {joinedClubs.get(club.id) ? "Katıldın" : "Başvuruldu"}
                              </span>
                            ) : isApplication ? (
                              <Link
                                href={`/topluluk/kulupler/${club.slug || club.id}/basvuru`}
                                className="min-h-[42px] bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2 shadow-xs"
                              >
                                <FileSignature size={16} />
                                Başvuru Yap
                              </Link>
                            ) : isOpen ? (
                              <button
                                onClick={() => handleJoinRequest(club.id)}
                                disabled={joiningClubId === club.id}
                                className="min-h-[42px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-wait shadow-xs"
                              >
                                {joiningClubId === club.id ? (
                                  <><Loader2 size={16} className="animate-spin" /> Katılıyor...</>
                                ) : (
                                  <><UserPlus size={16} /> Katıl</>
                                )}
                              </button>
                            ) : isInvite ? (
                              <button className="min-h-[42px] bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-not-allowed" disabled>
                                <Lock size={16} />
                                Davet Gerekli
                              </button>
                            ) : (
                              <button className="min-h-[42px] bg-black/10 dark:bg-white/10 text-neutral-700 dark:text-neutral-300 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-not-allowed" disabled>
                                <Lock size={16} />
                                Kapalı
                              </button>
                            )}
                            <span className="text-[11px] text-neutral-500 max-sm:text-center">{privacy.action}</span>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed line-clamp-2">
                          {club.description}
                        </p>

                        <div className="grid grid-cols-3 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
                          <div className="rounded-2xl bg-black/5 dark:bg-white/5 p-3.5 sm:p-4">
                            <div className="flex items-center justify-between gap-3">
                              <div className="text-xs font-semibold dark:text-neutral-400 text-neutral-500">Üye</div>
                              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-violet-500/20 backdrop-blur flex items-center justify-center">
                                <Users className="dark:text-violet-200 text-violet-700" size={15} />
                              </span>
                            </div>
                            <p className="mt-2 sm:mt-3 text-xl sm:text-2xl font-black tracking-tight">{club._count?.members ?? (club as any).memberCount ?? 0}</p>
                            <p className="text-[11px] dark:text-neutral-400 text-neutral-500">Toplulukta aktif kişi</p>
                          </div>

                          <div className="rounded-2xl bg-black/5 dark:bg-white/5 p-3.5 sm:p-4">
                            <div className="flex items-center justify-between gap-3">
                              <div className="text-xs font-semibold dark:text-neutral-400 text-neutral-500">Kapasite</div>
                              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-blue-500/20 backdrop-blur flex items-center justify-center">
                                <Calendar className="dark:text-blue-200 text-blue-700" size={15} />
                              </span>
                            </div>
                            <p className="mt-2 sm:mt-3 text-xl sm:text-2xl font-black tracking-tight">{club.capacity}</p>
                            <p className="text-[11px] dark:text-neutral-400 text-neutral-500">{Math.max(club.capacity - (club._count?.members ?? (club as any).memberCount ?? 0), 0)} boş yer</p>
                          </div>

                          <div className="rounded-2xl bg-black/5 dark:bg-white/5 p-3.5 sm:p-4">
                            <div className="flex items-center justify-between gap-3">
                              <div className="text-xs font-semibold dark:text-neutral-400 text-neutral-500">Doluluk</div>
                              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-orange-500/20 backdrop-blur flex items-center justify-center">
                                <Gauge className="dark:text-orange-200 text-orange-700" size={15} />
                              </span>
                            </div>
                            <p className="mt-2 sm:mt-3 text-xl sm:text-2xl font-black tracking-tight">{fillRate}%</p>
                            <div className="mt-2 flex flex-row gap-1 w-full">
                              <div
                                className="h-1.5 sm:h-2 rounded-full bg-blue-500 transition-all"
                                style={{ width: `${fillRate}%` }}
                              />
                              <div
                                className="h-1.5 sm:h-2 rounded-full bg-black/10 dark:bg-white/10 transition-all"
                                style={{ width: `${100 - fillRate}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="border-t border-black/5 dark:border-white/5 pt-4">
                          <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-black/5 text-neutral-500 dark:bg-white/10 dark:text-neutral-300 overflow-hidden flex items-center justify-center shrink-0">
                                {club.owner.image ? (
                                  <img src={club.owner.image} alt={club.owner.name || "Kulüp başkanı"} className="w-full h-full object-cover" />
                                ) : (
                                  <Crown size={15} className="text-yellow-500" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-neutral-500">Başkan</div>
                                <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate">
                                  {club.owner.name || "Bilinmiyor"}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-black/5 text-neutral-500 dark:bg-white/10 dark:text-neutral-300 overflow-hidden flex items-center justify-center shrink-0">
                                {club.vicePresident?.image ? (
                                  <img src={club.vicePresident.image} alt={club.vicePresident.name || "Başkan yardımcısı"} className="w-full h-full object-cover" />
                                ) : (
                                  <Users size={15} />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-neutral-500">Yardımcı</div>
                                <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate">
                                  {club.vicePresident?.name || "Atanmadı"}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Boş durum */}
            {!loading && filteredClubs.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 gap-4 rounded-3xl border-2 border-dashed border-black/10 dark:border-white/10">
                <div className="w-16 h-16 rounded-2xl bg-black/5 dark:bg-white/5 flex items-center justify-center">
                  <Users size={28} className="text-neutral-400" />
                </div>
                <div className="text-center">
                  <h3 className="text-lg font-semibold">
                    {searchQuery ? "Aradığın kulüp bulunamadı" : "Henüz kulüp yok"}
                  </h3>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm">
                    {searchQuery ? "Farklı anahtar kelimelerle tekrar dene." : "İlk kulübü kurarak topluluğa öncülük edebilirsin!"}
                  </p>
                </div>
                {!searchQuery && (
                  <Link href="/topluluk/kulupler/olustur" className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:scale-105 active:scale-95 transition-all mt-2">
                    <Crown size={18} /> İlk Kulübü Kur
                  </Link>
                )}
              </div>
            )}

          </div>

          {/* Sağ Taraf - Sıralama */}
          <div className="hidden w-1/4 lg:block">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">

              {/* Liderlik Tablosu */}
              <div className="flex flex-col gap-4 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                      Sıralama
                    </h2>
                    <p className="text-xs dark:text-neutral-400 text-neutral-500">
                      {period === "all" ? "Tüm zamanların en yüksek puanlı kulüpleri." : "Son 30 günün en aktif kulüpleri."}
                    </p>
                  </div>
                </div>

                {/* Dönem Seçici */}
                <div className="flex items-center gap-1 rounded-2xl bg-black/5 p-1 dark:bg-white/5">
                  <button
                    type="button"
                    onClick={() => setPeriod("all")}
                    className={`flex-1 rounded-xl py-1.5 text-xs font-black transition-all ${
                      period === "all"
                        ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-white"
                        : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400"
                    }`}
                  >
                    Genel
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeriod("monthly")}
                    className={`flex-1 rounded-xl py-1.5 text-xs font-black transition-all ${
                      period === "monthly"
                        ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-white"
                        : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400"
                    }`}
                  >
                    Son 30 Gün
                  </button>
                </div>

                {/* Kullanıcı Kulüp Başarıları Özeti */}
                {userSummary?.clubs && userSummary.clubs.length > 0 && (
                  <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 space-y-2.5 dark:border-blue-500/20 dark:bg-blue-500/5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        Kulüplerindeki Durumun
                      </span>
                      {userSummary.bestClubRank && (
                        <span className="text-[10px] font-bold text-neutral-500">
                          En İyi Sıra: #{userSummary.bestClubRank}
                        </span>
                      )}
                    </div>
                    <div className="space-y-2">
                      {userSummary.clubs.slice(0, 2).map((uc: any) => (
                        <div key={uc.clubId} className="flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0 truncate">
                            <span className="font-bold text-neutral-900 dark:text-white block truncate">{uc.clubName}</span>
                            <span className="text-[10px] text-neutral-400">Sıra: #{uc.clubLeaderboardRank}</span>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="inline-block rounded-lg px-2 py-0.5 text-[10px] font-black bg-amber-500/10 text-amber-600 dark:text-amber-400">
                              {uc.personalRank?.name || "Başlangıç"}
                            </span>
                            <div className="text-[10px] font-bold text-neutral-500">{uc.memberPoints} Puan</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {loading ? (
                  <div className="flex justify-center py-6">
                    <Loader2 size={24} className="animate-spin text-neutral-400" />
                  </div>
                ) : topClubs.length > 0 ? (
                  <ul className="flex flex-col gap-2">
                    {topClubs.map((club: any, index) => (
                      <li key={club.id} className="relative group flex items-center gap-3 rounded-2xl p-3 transition-all dark:bg-white/5 bg-black/5">
                        <div className={`h-9 w-9 shrink-0 rounded-xl flex items-center justify-center font-black text-sm ${getRankGradient(index)}`}>
                          {index + 1}
                        </div>

                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="text-sm font-bold text-neutral-900 transition-colors group-hover:text-neutral-700 dark:text-white dark:group-hover:text-neutral-200 truncate">{club.name}</span>
                          <div className="text-xs text-neutral-500 flex items-center gap-2">
                            <span>{club._count?.members || club.memberCount || 0} üye</span>
                            <span>•</span>
                            <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                              {club.points.toLocaleString("tr-TR")} puan
                            </span>
                          </div>
                        </div>

                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-neutral-500 text-center py-4">Henüz kulüp yok</p>
                )}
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
