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
import { motion } from "framer-motion";
import { ClubsShell, ClubsHeader, NewClubButton, ClubScoreInfo, ClubLogo, CLUB_CARD } from "@/components/clubs/ClubsShell";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { LoginRequired } from "@/components/community/LoginRequired";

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
  PRESIDENT: <Crown size={13} className="text-amber-500" />,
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
  const role = club.userRole;
  return (
    <article className={`rounded-[24px] p-5 transition-shadow hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] sm:p-6 ${CLUB_CARD}`}>
      <div className="flex items-start gap-4 max-sm:flex-col">
        <Link href={`/topluluk/kuluplerim/${club.id}`} className="flex min-w-0 flex-1 items-start gap-4">
          <ClubLogo src={club.logo} name={club.name} className="size-14 rounded-[16px] sm:size-16" />
          <div className="min-w-0">
            <h2 className="truncate text-[20px] font-semibold tracking-[-0.02em]">{club.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-neutral-500">
              {role && roleLabels[role] && (
                <span className="inline-flex items-center gap-1 font-medium text-neutral-700 dark:text-neutral-300">
                  {roleIcons[role]} {roleLabels[role]}
                </span>
              )}
              {club.category && <><span className="text-neutral-300 dark:text-neutral-700">·</span><span>{club.category}</span></>}
              <span className="text-neutral-300 dark:text-neutral-700">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums"><Trophy className="size-3.5 text-amber-500" /> {club.points.toLocaleString("tr-TR")} puan</span>
            </div>
          </div>
        </Link>
        <div className="flex shrink-0 gap-2 max-sm:w-full">
          {isManaged && (
            <Link href={`/topluluk/kuluplerim/yonet/${club.id}`} className="press inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-black/[0.05] px-4 text-[14px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08] max-sm:flex-1">
              <Settings className="size-4" /> Yönet
            </Link>
          )}
          <Link href={`/topluluk/kuluplerim/${club.id}`} className="press inline-flex h-10 items-center justify-center gap-1 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 max-sm:flex-1">
            Kulübe git <ChevronRight className="size-4" />
          </Link>
        </div>
      </div>

      <p className="mt-4 line-clamp-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">{club.description}</p>

      <div className="mt-4 grid grid-cols-3 divide-x divide-black/[0.06] rounded-2xl bg-black/[0.03] py-3 dark:divide-white/[0.07] dark:bg-white/[0.04]">
        <div className="px-4">
          <p className="text-[12px] text-neutral-500">Üye</p>
          <p className="text-[20px] font-semibold tabular-nums tracking-[-0.02em]">{club._count.members}</p>
        </div>
        <div className="px-4">
          <p className="text-[12px] text-neutral-500">Senin puanın</p>
          <p className="text-[20px] font-semibold tabular-nums tracking-[-0.02em]">{(club.userPoints ?? 0).toLocaleString("tr-TR")}</p>
        </div>
        <div className="px-4">
          <p className="text-[12px] text-neutral-500">Kuruluş</p>
          <p className="truncate text-[15px] font-semibold leading-[30px]">
            {club.createdAt ? new Date(club.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" }) : "—"}
          </p>
        </div>
      </div>
    </article>
  );
}

function EmptyState({ title, description, icon: Icon }: { title: string; description: string; icon: React.ElementType }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 rounded-[24px] px-6 py-16 text-center ${CLUB_CARD}`}>
      <span className="flex size-14 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
        <Icon className="size-6" />
      </span>
      <div>
        <h3 className="text-[17px] font-semibold">{title}</h3>
        <p className="mt-1 max-w-sm text-[14px] text-neutral-500">{description}</p>
      </div>
      <Link href="/topluluk/kulupler" className="press mt-1 inline-flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white dark:bg-white dark:text-neutral-900">
        <Compass className="size-4" /> Kulüpleri keşfet
      </Link>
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
        <div className="size-7 animate-spin rounded-full border-[3px] border-neutral-300 border-t-neutral-900 dark:border-neutral-700 dark:border-t-white"></div>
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

  const totalPoints = [...managed, ...joined].reduce((sum, c) => sum + (c.userPoints || 0), 0);
  const Section = ({ title, items, isManaged }: { title: string; items: ClubData[]; isManaged: boolean }) => (
    <section className="flex flex-col gap-3">
      <h2 className="px-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
        {title} <span className="tabular-nums text-neutral-400">· {items.length}</span>
      </h2>
      {items.map((club) => <ClubCard key={club.id} club={club} isManaged={isManaged} />)}
    </section>
  );

  return (
    <ClubsShell
      summary={
        <>
          <p className="text-[22px] font-semibold tabular-nums tracking-[-0.02em]">{totalCount}</p>
          <p className="text-[13px] text-neutral-500">
            {managed.length > 0 ? `${managed.length} kulübü yönetiyorsun, ${joined.length} kulübe üyesin.` : "Kulüplere katılarak puan kazanmaya başla."}
          </p>
        </>
      }
      aside={
        <>
          <div className={`rounded-[24px] p-5 ${CLUB_CARD}`}>
            <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Özet</h2>
            <p className="text-[13px] text-neutral-500">Kulüp istatistiklerin</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { v: managed.length, l: "Yönetilen", icon: Crown },
                { v: joined.length, l: "Üyelik", icon: Users },
                { v: totalPoints.toLocaleString("tr-TR"), l: "Puan", icon: Star },
              ].map((x) => (
                <div key={x.l} className="rounded-2xl bg-black/[0.03] p-3 dark:bg-white/[0.05]">
                  <x.icon className="mb-2 size-4 text-neutral-400" />
                  <p className="text-[20px] font-semibold tabular-nums tracking-[-0.02em]">{x.v}</p>
                  <p className="text-[12px] text-neutral-500">{x.l}</p>
                </div>
              ))}
            </div>
          </div>
          <ClubScoreInfo />
        </>
      }
    >
      <ClubsHeader title="Kulüplerim" description="Yönettiğin ve üye olduğun kulüpler." action={<NewClubButton />} />

      <div className="no-scrollbar -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
        <div className="inline-flex rounded-[14px] bg-black/[0.04] p-1 dark:bg-white/[0.06]">
          {[
            { key: "all" as const, label: "Tümü", count: totalCount },
            { key: "managed" as const, label: "Yönettiğim", count: managed.length },
            { key: "joined" as const, label: "Üye olduğum", count: joined.length },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`relative flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-4 text-[13.5px] font-medium transition-colors ${activeTab === tab.key ? "text-neutral-900 dark:text-white" : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"}`}
            >
              {activeTab === tab.key && <motion.span layoutId="myClubsTab" transition={{ type: "spring", stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-[10px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-white/[0.14]" />}
              <span className="relative">{tab.label}</span>
              <span className="relative text-[12px] tabular-nums text-neutral-400">{tab.count}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          {[0, 1].map((i) => <div key={i} className="h-56 animate-pulse rounded-[24px] bg-black/[0.04] dark:bg-white/[0.05]" />)}
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {filteredManaged.length > 0 && <Section title="Yönettiğim" items={filteredManaged} isManaged />}
          {filteredJoined.length > 0 && <Section title="Üye olduğum" items={filteredJoined} isManaged={false} />}
          {filteredManaged.length === 0 && filteredJoined.length === 0 && (
            <EmptyState
              title={activeTab === "managed" ? "Yönettiğin kulüp yok" : activeTab === "joined" ? "Henüz bir kulübe üye değilsin" : "Henüz bir kulübün yok"}
              description="Kulüplere katılarak tartışmalara dahil ol, etkinliklere katıl ve puan kazan."
              icon={Users}
            />
          )}
        </div>
      )}
    </ClubsShell>
  );
}
