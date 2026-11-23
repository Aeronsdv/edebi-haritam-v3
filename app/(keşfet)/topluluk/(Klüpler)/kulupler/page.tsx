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
import { motion } from "framer-motion";
import { widthPct } from "@/lib/tw";
import { ClubsShell, ClubsHeader, NewClubButton, ClubScoreInfo, ClubLogo, MiniAvatar, CLUB_CARD } from "@/components/clubs/ClubsShell";
import { useSession, signIn } from "next-auth/react";
import { useToast } from "@/components/ui/use-toast";
import { useAchievementToast } from "@/lib/hooks/useAchievementToast";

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

const RANK_STYLE: Record<number, string> = {
  0: "bg-amber-400/15 text-amber-600 dark:text-amber-300",
  1: "bg-neutral-400/15 text-neutral-500 dark:text-neutral-300",
  2: "bg-orange-400/15 text-orange-700 dark:text-orange-300",
};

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
      tone: "text-neutral-500",
    };
  }

  if (isInvite) {
    return {
      label: "Davetli",
      icon: Lock,
      action: "Özel davet bağlantısı gerekir",
      tone: "text-neutral-500",
    };
  }

  if (isApplication) {
    return {
      label: "Başvurulu",
      icon: FileSignature,
      action: "Başvuru formu ile katıl",
      tone: "text-blue-600 dark:text-blue-400",
    };
  }

  return {
    label: "Açık",
    icon: Globe2,
    action: "Hemen katılabilirsin",
    tone: "text-[#248a3d] dark:text-[#30d158]",
  };
}

function getFillRate(club: ClubData) {
  if (!club.capacity) return 0;
  const memberCount = club._count?.members ?? (club as any).memberCount ?? 0;
  return Math.min(100, Math.round((memberCount / club.capacity) * 100));
}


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
        <Loader2 className="size-7 animate-spin text-neutral-400" />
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

  const actionBtn = "press inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-5 text-[14px] font-medium transition-colors";

  return (
    <ClubsShell
      summary={
        <>
          <p className="text-[22px] font-semibold tabular-nums tracking-[-0.02em]">{clubs.length}</p>
          <p className="text-[13px] text-neutral-500">aktif kulüp. Katıl, puan kazan, rozetleri aç.</p>
        </>
      }
      aside={
        <>
          <div className={`flex flex-col gap-4 rounded-[24px] p-5 ${CLUB_CARD}`}>
            <div>
              <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Sıralama</h2>
              <p className="text-[13px] text-neutral-500">{period === "all" ? "Tüm zamanların en yüksek puanlıları" : "Son 30 günün en aktifleri"}</p>
            </div>
            <div className="flex rounded-[12px] bg-black/[0.04] p-1 dark:bg-white/[0.06]">
              {([
                { key: "all", label: "Genel" },
                { key: "monthly", label: "Son 30 gün" },
              ] as const).map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPeriod(p.key)}
                  className={`relative h-8 flex-1 rounded-[9px] text-[13px] font-medium transition-colors ${period === p.key ? "text-neutral-900 dark:text-white" : "text-neutral-500"}`}
                >
                  {period === p.key && <motion.span layoutId="clubPeriod" transition={{ type: "spring", stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-[9px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-white/[0.14]" />}
                  <span className="relative">{p.label}</span>
                </button>
              ))}
            </div>

            {userSummary?.clubs && userSummary.clubs.length > 0 && (
              <div className="rounded-2xl bg-black/[0.03] p-3.5 dark:bg-white/[0.05]">
                <div className="mb-2 flex items-center justify-between text-[12px]">
                  <span className="font-medium text-neutral-500">Kulüplerindeki durumun</span>
                  {userSummary.bestClubRank && <span className="tabular-nums text-neutral-400">En iyi #{userSummary.bestClubRank}</span>}
                </div>
                <div className="flex flex-col gap-2">
                  {userSummary.clubs.slice(0, 2).map((uc: any) => (
                    <div key={uc.clubId} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium">{uc.clubName}</p>
                        <p className="text-[12px] tabular-nums text-neutral-400">Sıra #{uc.clubLeaderboardRank}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[12px] font-medium text-amber-600 dark:text-amber-400">{uc.personalRank?.name || "Başlangıç"}</p>
                        <p className="text-[12px] tabular-nums text-neutral-400">{uc.memberPoints} puan</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex flex-col gap-2">
                {[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-black/[0.04] dark:bg-white/[0.05]" />)}
              </div>
            ) : topClubs.length > 0 ? (
              <ol className="-mx-1 flex flex-col">
                {topClubs.map((club: any, index) => (
                  <li key={club.id} className="flex items-center gap-3 rounded-xl px-1 py-2">
                    <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold tabular-nums ${RANK_STYLE[index] ?? "text-neutral-400"}`}>
                      {index + 1}
                    </span>
                    <ClubLogo src={club.logo} name={club.name} className="size-9 rounded-[10px] text-[14px]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14.5px] font-medium">{club.name}</p>
                      <p className="text-[12px] tabular-nums text-neutral-500">{club._count?.members || club.memberCount || 0} üye</p>
                    </div>
                    <span className="shrink-0 text-[13px] font-semibold tabular-nums">{club.points.toLocaleString("tr-TR")}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="py-4 text-center text-[14px] text-neutral-500">Henüz kulüp yok</p>
            )}
          </div>
          <ClubScoreInfo />
        </>
      }
    >
      <ClubsHeader title="Keşfet" description="İlgi alanına uygun kulüplere katıl, tartışmalara dahil ol, kulübünü zirveye taşı." action={<NewClubButton />} />

      <label className="flex h-11 items-center rounded-[16px] bg-black/[0.04] px-3.5 dark:bg-white/[0.06]">
        <Search className="size-[17px] shrink-0 text-neutral-400" />
        <input
          type="text"
          placeholder="Kulüp, kategori veya başkan ara"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[15px] outline-none placeholder:text-neutral-400"
        />
        {searchQuery && (
          <button type="button" onClick={() => setSearchQuery("")} className="flex size-6 items-center justify-center rounded-full bg-black/[0.08] text-neutral-500 dark:bg-white/[0.12]" aria-label="Temizle">
            <X className="size-3.5" />
          </button>
        )}
      </label>

      {loading && (
        <div className="flex flex-col gap-4">
          {[0, 1].map((i) => <div key={i} className="h-60 animate-pulse rounded-[24px] bg-black/[0.04] dark:bg-white/[0.05]" />)}
        </div>
      )}

      {!loading && filteredClubs.length > 0 && (
        <div className="flex flex-col gap-4">
          {filteredClubs.map((club, i) => {
            const privacy = getPrivacyMeta(club);
            const fillRate = getFillRate(club);
            const members = club._count?.members ?? (club as any).memberCount ?? 0;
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
              <motion.article
                key={club.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 6) * 0.04 }}
                className={`rounded-[24px] p-5 transition-shadow hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] sm:p-6 ${CLUB_CARD}`}
              >
                <div className="flex items-start gap-4 max-sm:flex-col">
                  <Link href={targetUrl} className="flex min-w-0 flex-1 items-start gap-4">
                    <ClubLogo src={club.logo} name={club.name} className="size-14 rounded-[16px] sm:size-16" />
                    <div className="min-w-0">
                      <h2 className="truncate text-[20px] font-semibold tracking-[-0.02em]">{club.name}</h2>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-neutral-500">
                        {club.category && <span>{club.category}</span>}
                        {club.category && <span className="text-neutral-300 dark:text-neutral-700">·</span>}
                        <span className={`inline-flex items-center gap-1 ${privacy.tone}`}>
                          <privacy.icon className="size-3.5" /> {privacy.label}
                        </span>
                        <span className="text-neutral-300 dark:text-neutral-700">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Trophy className="size-3.5 text-amber-500" /> {club.points.toLocaleString("tr-TR")} puan
                        </span>
                      </div>
                    </div>
                  </Link>

                  <div className="flex shrink-0 flex-col items-end gap-1 max-sm:w-full max-sm:items-stretch">
                    {club.userStatus === "OWNER" || club.userStatus === "VICE_PRESIDENT" ? (
                      <Link href={`/topluluk/kuluplerim/yonet/${club.id}`} className={`${actionBtn} bg-black/[0.05] text-neutral-900 hover:bg-black/[0.08] dark:bg-white/[0.08] dark:text-white`}>
                        <Settings className="size-4" /> Yönet
                      </Link>
                    ) : club.userStatus === "MEMBER" ? (
                      <Link href={`/topluluk/kuluplerim/${club.id}`} className={`${actionBtn} bg-neutral-900 text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900`}>
                        Kulübe git <ChevronRight className="size-4" />
                      </Link>
                    ) : joinedClubs.has(club.id) ? (
                      <span className={`${actionBtn} bg-[#30d158]/12 text-[#248a3d] dark:text-[#30d158]`}>
                        <CheckCircle2 className="size-4" /> {joinedClubs.get(club.id) ? "Katıldın" : "Başvuruldu"}
                      </span>
                    ) : isApplication ? (
                      <Link href={`/topluluk/kulupler/${club.slug || club.id}/basvuru`} className={`${actionBtn} bg-blue-600 text-white hover:bg-blue-500`}>
                        <FileSignature className="size-4" /> Başvur
                      </Link>
                    ) : isOpen ? (
                      <button type="button" onClick={() => handleJoinRequest(club.id)} disabled={joiningClubId === club.id} className={`${actionBtn} bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60`}>
                        {joiningClubId === club.id ? <><Loader2 className="size-4 animate-spin" /> Katılıyor</> : <><UserPlus className="size-4" /> Katıl</>}
                      </button>
                    ) : (
                      <span className={`${actionBtn} cursor-not-allowed bg-black/[0.04] text-neutral-500 dark:bg-white/[0.06]`}>
                        <Lock className="size-4" /> {isInvite ? "Davetle" : "Kapalı"}
                      </span>
                    )}
                    <span className="text-[12px] text-neutral-400 max-sm:text-center">{privacy.action}</span>
                  </div>
                </div>

                <p className="mt-4 line-clamp-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">{club.description}</p>

                <div className="mt-4 grid grid-cols-3 divide-x divide-black/[0.06] rounded-2xl bg-black/[0.03] py-3 dark:divide-white/[0.07] dark:bg-white/[0.04]">
                  <div className="px-4">
                    <p className="text-[12px] text-neutral-500">Üye</p>
                    <p className="text-[20px] font-semibold tabular-nums tracking-[-0.02em]">{members}</p>
                  </div>
                  <div className="px-4">
                    <p className="text-[12px] text-neutral-500">Boş yer</p>
                    <p className="text-[20px] font-semibold tabular-nums tracking-[-0.02em]">
                      {Math.max(club.capacity - members, 0)}
                      <span className="text-[13px] font-normal text-neutral-400"> / {club.capacity}</span>
                    </p>
                  </div>
                  <div className="px-4">
                    <p className="text-[12px] text-neutral-500">Doluluk</p>
                    <p className="text-[20px] font-semibold tabular-nums tracking-[-0.02em]">%{fillRate}</p>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.1]">
                      <div className={`h-full rounded-full ${fillRate >= 90 ? "bg-red-500" : "bg-blue-600"} ${widthPct(fillRate)}`} />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {[
                    { role: "Başkan", person: club.owner, fallback: "Bilinmiyor" },
                    { role: "Yardımcı", person: club.vicePresident, fallback: "Atanmadı" },
                  ].map((x) => (
                    <div key={x.role} className="flex min-w-0 items-center gap-2.5">
                      <MiniAvatar src={x.person?.image} name={x.person?.name || x.fallback} />
                      <div className="min-w-0">
                        <p className="text-[11.5px] text-neutral-400">{x.role}</p>
                        <p className="truncate text-[14px] font-medium">{x.person?.name || x.fallback}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {!loading && filteredClubs.length === 0 && (
        <div className={`flex flex-col items-center justify-center gap-3 rounded-[24px] px-6 py-16 text-center ${CLUB_CARD}`}>
          <span className="flex size-14 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
            <Users className="size-6" />
          </span>
          <div>
            <h3 className="text-[17px] font-semibold">{searchQuery ? "Kulüp bulunamadı" : "Henüz kulüp yok"}</h3>
            <p className="mt-1 max-w-sm text-[14px] text-neutral-500">{searchQuery ? "Farklı bir arama dene." : "İlk kulübü kurarak topluluğa öncülük edebilirsin."}</p>
          </div>
          {!searchQuery && (
            <Link href="/topluluk/kulupler/olustur" className="press mt-1 inline-flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white dark:bg-white dark:text-neutral-900">
              <Crown className="size-4" /> İlk kulübü kur
            </Link>
          )}
        </div>
      )}
    </ClubsShell>
  );
}
