"use client"

import * as React from "react"
import { 
  Users, Crown, Shield, Settings, Trophy, ArrowRight, 
  MessagesSquare, Calendar, Star, LogOut, Compass,
  FileSignature, Award, ChevronRight, Loader2
} from "lucide-react";
import Link from "next/link";
import StickyBox from "react-sticky-box";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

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
  joinedAt?: string;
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
  const rank = getRankLabel(club.points);
  const gradient = isManaged
    ? "from-amber-500 to-orange-600"
    : "from-indigo-500 to-purple-600";

  return (
    <article className="group rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 flex flex-col gap-4 hover:border-blue-500/30 transition-all shadow-lg shadow-black/5">
      <div className="flex items-start justify-between">
        <div className="flex gap-4">
          {club.logo ? (
            <img src={club.logo} alt={club.name} className="w-14 h-14 rounded-2xl object-cover shadow-inner" />
          ) : (
            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white shadow-inner`}>
              <Users size={24} />
            </div>
          )}
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-bold group-hover:text-blue-500 transition-colors">{club.name}</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-lg ${roleColors[club.userRole]}`}>
                {roleIcons[club.userRole]}
                {roleLabels[club.userRole]}
              </span>
              {club.category && (
                <span className="text-xs px-2 py-0.5 bg-black/10 dark:bg-white/10 rounded-lg text-neutral-600 dark:text-neutral-300 font-medium">
                  #{club.category}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-1.5 bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-400 px-3 py-1 rounded-xl font-bold text-sm">
            <Trophy size={14} />
            {club.points.toLocaleString()}
          </div>
          <span className={`text-xs font-medium flex items-center gap-1 ${rank.color}`}>
            <Crown size={12} />
            {rank.label}
          </span>
        </div>
      </div>

      <p className="text-sm text-neutral-600 dark:text-neutral-400 line-clamp-2">{club.description}</p>

      <hr className="border-black/5 dark:border-white/5" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-5 text-sm text-neutral-600 dark:text-neutral-400">
          <div className="flex items-center gap-1.5">
            <Users size={16} className="text-neutral-400" />
            <span className="font-semibold text-neutral-900 dark:text-white">{club._count.members}</span>
            <span>Üye</span>
          </div>
          {club.userPoints !== undefined && (
            <div className="flex items-center gap-1.5">
              <Star size={16} className="text-neutral-400" />
              <span className="font-semibold text-neutral-900 dark:text-white">{club.userPoints}</span>
              <span>Puanın</span>
            </div>
          )}
          {club.joinedAt && (
            <div className="flex items-center gap-1.5">
              <Calendar size={16} className="text-neutral-400" />
              <span>{new Date(club.joinedAt).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" })}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isManaged && (
            <Link
              href={`/topluluk/kuluplerim/yonet/${club.id}`}
              className="flex items-center gap-1.5 text-sm font-medium bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-4 py-2 rounded-xl hover:scale-105 active:scale-95 transition-all"
            >
              <Settings size={16} />
              Yönet
            </Link>
          )}
          <Link
            href={`/topluluk/kuluplerim/${club.id}`}
            className="flex items-center gap-1.5 text-sm font-medium bg-blue-600 text-white px-4 py-2 rounded-xl hover:scale-105 active:scale-95 transition-all"
          >
            Kulübe Git
            <ChevronRight size={16} />
          </Link>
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

export default function KuluplerimPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [managed, setManaged] = React.useState<ClubData[]>([]);
  const [joined, setJoined] = React.useState<ClubData[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<"all" | "managed" | "joined">("all");

  React.useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/");
      return;
    }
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
  }, [status, router]);

  const filteredManaged = activeTab === "joined" ? [] : managed;
  const filteredJoined = activeTab === "managed" ? [] : joined;
  const totalCount = managed.length + joined.length;

  return (
    <div className="pb-24">
      <section className="flex mx-auto items-start justify-between max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
        <div className="flex relative gap-6 w-full">

          {/* Sol Sidebar */}
          <div className="w-1/4">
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
          <div className="flex-1 flex flex-col gap-6">
            {/* Header */}
            <div className="flex flex-col gap-4">
              <div className="w-full flex items-start justify-between">
                <div>
                  <h1 className="text-4xl font-bold">Kulüplerim</h1>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500 max-w-xl mt-1">
                    Yönettiğin ve üye olduğun kulüpleri buradan takip edebilir, kulüp sayfalarına erişebilirsin.
                  </p>
                </div>
                <Link
                  href="/topluluk/kulupler/olustur"
                  className="flex items-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-5 py-2.5 rounded-xl font-semibold hover:scale-105 active:scale-95 transition-all"
                >
                  <Crown size={18} />
                  Kulüp Kur
                </Link>
              </div>

              {/* Filtre Tabları */}
              <div className="flex items-center gap-2">
                {[
                  { key: "all" as const, label: "Tümü", count: totalCount },
                  { key: "managed" as const, label: "Yönettiğim", count: managed.length },
                  { key: "joined" as const, label: "Üye Olduğum", count: joined.length },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all hover:scale-105 active:scale-95 ${
                      activeTab === tab.key
                        ? "bg-neutral-900 dark:bg-white text-white dark:text-neutral-900"
                        : "bg-black/5 dark:bg-white/5 text-neutral-600 dark:text-neutral-400 hover:bg-black/10 dark:hover:bg-white/10"
                    }`}
                  >
                    {tab.label}
                    <span className={`text-xs px-1.5 py-0.5 rounded-lg ${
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
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white">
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
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white">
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
          <div className="w-1/4">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">

              {/* Hızlı İstatistikler */}
              <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <div className="flex flex-col">
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <Trophy className="text-yellow-500" /> Özet
                  </h2>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500 mt-1">Kulüp istatistiklerin</p>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white">
                      <Crown size={18} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-2xl font-bold">{managed.length}</span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">Yönetilen Kulüp</span>
                    </div>
                  </div>

                  <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white">
                      <Users size={18} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-2xl font-bold">{joined.length}</span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">Üye Olunan Kulüp</span>
                    </div>
                  </div>

                  <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white">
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

              {/* Hızlı Eylemler */}
              <div className="flex flex-col gap-4 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <h2 className="text-xl font-bold">Hızlı Eylemler</h2>
                <div className="flex flex-col gap-2">
                  <Link href="/topluluk/kulupler/olustur" className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center gap-3 transition-all hover:scale-105 active:scale-95">
                    <Crown size={18} className="text-amber-500" />
                    <span className="text-sm font-medium">Yeni Kulüp Kur</span>
                  </Link>
                  <Link href="/topluluk/kulupler" className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center gap-3 transition-all hover:scale-105 active:scale-95">
                    <Compass size={18} className="text-blue-500" />
                    <span className="text-sm font-medium">Kulüp Keşfet</span>
                  </Link>
                  <Link href="/topluluk" className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center gap-3 transition-all hover:scale-105 active:scale-95">
                    <MessagesSquare size={18} className="text-green-500" />
                    <span className="text-sm font-medium">Topluluk Akışı</span>
                  </Link>
                </div>
              </div>

              {/* Bilgi Notu */}
              <div className="bg-blue-100 text-blue-800 dark:bg-blue-500/10 dark:text-blue-400 rounded-3xl p-5 text-sm flex flex-col gap-2 border border-blue-200 dark:border-blue-900/50">
                <div className="flex items-center gap-2 font-bold">
                  <Award size={18} />
                  Kulüp Puanı Nasıl Kazanılır?
                </div>
                <p>Kulüp etkinliklerine katılarak, sohbet odalarında aktif olarak ve görevleri tamamlayarak puan kazanabilirsin.</p>
              </div>

            </StickyBox>
          </div>

        </div>
      </section>
    </div>
  );
}
