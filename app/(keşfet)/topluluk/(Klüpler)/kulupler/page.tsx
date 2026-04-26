"use client"

import * as React from "react"
import { 
  Users, Search, ShieldAlert, Award, 
  Calendar, Trophy, Crown, ArrowRight, UserPlus, FileSignature, 
  TrendingUp, Compass, Loader2, CheckCircle2, Settings
} from "lucide-react";
import Link from "next/link";
import StickyBox from "react-sticky-box";
import { useSession } from "next-auth/react";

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
  points: number;
  isActive: boolean;
  owner: { id: string; name: string | null; image: string | null };
  vicePresident?: { id: string; name: string | null; image: string | null } | null;
  _count: { members: number };
  userStatus?: string | null;
}

function getRankLabel(points: number) {
  if (points >= 15000) return { label: "Elmas", color: "text-cyan-500" };
  if (points >= 10000) return { label: "Altın", color: "text-yellow-500" };
  if (points >= 5000) return { label: "Gümüş", color: "text-neutral-400" };
  if (points >= 2000) return { label: "Bronz", color: "text-orange-500" };
  return { label: "Başlangıç", color: "text-neutral-500" };
}

function getRankGradient(index: number) {
  if (index === 0) return "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400";
  if (index === 1) return "bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300";
  if (index === 2) return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
  return "bg-black/5 dark:bg-white/5";
}

export default function KuluplerPage() {
  const { data: session } = useSession();
  const [clubs, setClubs] = React.useState<ClubData[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [joiningClubId, setJoiningClubId] = React.useState<string | null>(null);
  const [joinedClubs, setJoinedClubs] = React.useState<Map<string, boolean>>(new Map()); // clubId -> joined (true) or applied (false)
  const [joinError, setJoinError] = React.useState<string | null>(null);

  const handleJoinRequest = async (clubId: string) => {
    if (!session?.user) {
      window.location.href = "/";
      return;
    }
    setJoiningClubId(clubId);
    setJoinError(null);
    try {
      const res = await fetch("/api/clubs/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clubId }),
      });
      const data = await res.json();
      if (data.success) {
        setJoinedClubs((prev) => new Map(prev).set(clubId, !!data.joined));
      } else {
        setJoinError(data.error || "Bir hata olu\u015ftu.");
        setTimeout(() => setJoinError(null), 3000);
      }
    } catch {
      setJoinError("Ba\u011flant\u0131 hatas\u0131.");
      setTimeout(() => setJoinError(null), 3000);
    } finally {
      setJoiningClubId(null);
    }
  };

  React.useEffect(() => {
    fetch("/api/clubs/list")
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) {
          setClubs(data.clubs || []);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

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

  // Sıralama için top 5 kulüp (zaten puana göre sıralı)
  const topClubs = clubs.slice(0, 5);

  return (
    <div className="pb-24">
      <section className="flex mx-auto items-start justify-between max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
        <div className="flex relative gap-6 w-full">
          
          {/* Sol Taraf - Kulüp Menüsü */}
          <div className="w-1/4">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
              
              <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <div className="flex flex-col">
                  <h1 className="text-2xl font-bold">Kulüpler</h1>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500">Topluluğa katıl, puan topla.</p>
                </div>

                <ul className="flex flex-col gap-2">
                  <li className="dark:bg-blue-500/15 bg-blue-100 dark:hover:bg-blue-500/25 hover:bg-blue-200 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                    <Link className="flex items-center gap-4 w-full" href="/topluluk/kulupler">
                      <Compass size={20} className="text-blue-600 dark:text-blue-400" />
                      <div className="flex flex-col">
                        <h3 className="text-base font-medium text-blue-900 dark:text-blue-100">Kulüp Keşfet</h3>
                        <p className="text-xs text-blue-600 dark:text-blue-400">Yeni kulüpler bul</p>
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
          <div className="flex-1 flex flex-col gap-6">
            
            {/* Header & Search */}
            <div className="flex flex-col gap-4">
              <div className="w-full flex items-start justify-between">
                <div>
                  <h1 className="text-4xl font-bold">Kulüpleri Keşfet</h1>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500 max-w-xl mt-1">
                    İlgi alanlarına uygun kulüplere katıl, sohbet odalarında tartışmalara dahil ol, rozet kazan ve kulübünü liderliğe taşı!
                  </p>
                </div>
                <Link href="/topluluk/kulupler/olustur" className="flex items-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-5 py-2.5 rounded-xl font-semibold hover:scale-105 active:scale-95 transition-all">
                  <ShieldAlert size={18} />
                  Kulüp Kur
                </Link>
              </div>

              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" size={20} />
                <input 
                  type="text" 
                  placeholder="Kulüp adı, kategori veya yönetici ara..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 rounded-2xl py-3 pl-12 pr-4 outline-none text-neutral-900 dark:text-white placeholder:text-neutral-500 focus:border-blue-500/50 transition-colors"
                />
              </div>
            </div>

            {/* Hata mesajı */}
            {joinError && (
              <div className="bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400 rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 animate-pulse">
                <ShieldAlert size={16} />
                {joinError}
              </div>
            )}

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
                  const rank = getRankLabel(club.points);
                  return (
                    <article key={club.id} className="group rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 flex flex-col gap-5 hover:border-blue-500/30 transition-all shadow-lg shadow-black/5">
                      <div className="flex items-start justify-between">
                        <div className="flex gap-4">
                          {club.logo ? (
                            <img src={club.logo} alt={club.name} className="w-16 h-16 rounded-2xl object-cover shadow-inner" />
                          ) : (
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-inner">
                              <Users size={28} />
                            </div>
                          )}
                          <div className="flex flex-col gap-1.5">
                            <h2 className="text-2xl font-bold group-hover:text-blue-500 transition-colors">{club.name}</h2>
                            <div className="flex gap-2 flex-wrap text-xs">
                              {club.category && (
                                <span className="px-2 py-1 bg-black/10 dark:bg-white/10 rounded-lg text-neutral-600 dark:text-neutral-300 font-medium">#{club.category}</span>
                              )}
                              <span className="px-2 py-1 bg-black/5 dark:bg-white/5 rounded-lg text-neutral-500 font-medium capitalize">
                                {club.privacy === "acik" ? "Açık" : club.privacy === "kapali" ? "Kapalı" : "Davetli"}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex flex-col items-end gap-1">
                          <div className="flex items-center gap-1.5 bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-400 px-3 py-1 rounded-xl font-bold">
                            <Trophy size={16} />
                            {club.points.toLocaleString()} Puan
                          </div>
                          <span className={`text-xs font-medium flex items-center gap-1 ${rank.color}`}>
                            <Crown size={12} />
                            {rank.label} Seviye
                          </span>
                        </div>
                      </div>

                      <p className="text-base text-neutral-700 dark:text-neutral-300 line-clamp-2">
                        {club.description}
                      </p>

                      <hr className="border-black/5 dark:border-white/5" />

                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-6">
                          <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
                            <Users size={18} className="text-neutral-400" />
                            <span className="font-semibold text-neutral-900 dark:text-white">{club._count.members}</span> Üye
                          </div>
                          <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
                            <Calendar size={18} className="text-neutral-400" />
                            Kapasite: <span className="font-semibold text-neutral-900 dark:text-white">{club.capacity}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="flex flex-col items-end">
                            <div className="text-xs text-neutral-500">Yöneticiler</div>
                            <div className="text-sm font-medium text-neutral-900 dark:text-neutral-200">
                              {club.owner.name || "Bilinmiyor"} <span className="text-xs text-blue-500">(Başkan)</span>
                              {club.vicePresident && <span>, {club.vicePresident.name} <span className="text-xs text-neutral-500">(Yrd)</span></span>}
                            </div>
                          </div>

                          {/* Yönetici veya üyeyse buton gösterme */}
                          {club.userStatus === "OWNER" || club.userStatus === "VICE_PRESIDENT" ? (
                            <Link href={`/topluluk/kuluplerim/yonet/${club.id}`} className="bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-medium px-4 py-2 rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
                              <Settings size={18} />
                              Yönet
                            </Link>
                          ) : club.userStatus === "MEMBER" ? (
                            <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400 font-medium px-4 py-2 rounded-xl flex items-center gap-2">
                              <CheckCircle2 size={18} />
                              Üyesin
                            </span>
                          ) : joinedClubs.has(club.id) ? (
                            <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400 font-medium px-4 py-2 rounded-xl flex items-center gap-2">
                              <CheckCircle2 size={18} />
                              {joinedClubs.get(club.id) ? "Katıldın" : "Başvuruldu"}
                            </span>
                          ) : club.privacy === "acik" ? (
                            <button
                              onClick={() => handleJoinRequest(club.id)}
                              disabled={joiningClubId === club.id}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-4 py-2 rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center gap-2 disabled:opacity-60 disabled:cursor-wait"
                            >
                              {joiningClubId === club.id ? (
                                <><Loader2 size={18} className="animate-spin" /> Katılıyor...</>
                              ) : (
                                <><UserPlus size={18} /> Katıl</>
                              )}
                            </button>
                          ) : club.privacy !== "kapali" ? (
                            <button
                              onClick={() => handleJoinRequest(club.id)}
                              disabled={joiningClubId === club.id}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center gap-2 disabled:opacity-60 disabled:cursor-wait"
                            >
                              {joiningClubId === club.id ? (
                                <><Loader2 size={18} className="animate-spin" /> Gönderiliyor...</>
                              ) : (
                                <><UserPlus size={18} /> Başvuru Yap</>
                              )}
                            </button>
                          ) : (
                            <button className="bg-black/10 dark:bg-white/10 text-neutral-700 dark:text-neutral-300 font-medium px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-not-allowed" disabled>
                              <Award size={18} />
                              Kapalı
                            </button>
                          )}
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
          <div className="w-1/4">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
              
              {/* Liderlik Tablosu */}
              <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <div className="flex flex-col">
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <Trophy className="text-yellow-500" /> Sıralama
                  </h2>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500 mt-1">
                    En yüksek puana sahip kulüpler.
                  </p>
                </div>

                {loading ? (
                  <div className="flex justify-center py-6">
                    <Loader2 size={24} className="animate-spin text-neutral-400" />
                  </div>
                ) : topClubs.length > 0 ? (
                  <ul className="flex flex-col gap-3">
                    {topClubs.map((club, index) => (
                      <li key={club.id} className="relative group dark:bg-white/5 bg-black/5 rounded-2xl p-4 flex items-center gap-4 hover:scale-105 transition-all">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${getRankGradient(index)}`}>
                          {index + 1}
                        </div>

                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="text-base font-bold group-hover:text-blue-500 transition-colors truncate">{club.name}</span>
                          <div className="text-xs text-neutral-500 flex items-center gap-2">
                            <span>{club._count.members} üye</span>
                            <span>•</span>
                            <span className="flex items-center gap-1 font-semibold text-neutral-700 dark:text-neutral-300">
                              {club.points.toLocaleString()} Puan
                            </span>
                          </div>
                        </div>

                        {index < 3 && <TrendingUp size={16} className="text-green-500 absolute right-4 top-4" />}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-neutral-500 text-center py-4">Henüz kulüp yok</p>
                )}
              </div>

              {/* Bilgi Kutusu */}
              <div className="bg-rose-100 text-rose-800 dark:bg-rose-500/10 dark:text-rose-400 rounded-3xl p-5 text-sm flex flex-col gap-2 border border-rose-200 dark:border-rose-900/50">
                <div className="flex items-center gap-2 font-bold">
                  <ShieldAlert size={18} />
                  Puan Sistemi
                </div>
                <p>Kulüp etkinliklerine katılarak, sohbet odalarında aktif olarak ve görevleri tamamlayarak kulüp puanını yükselt!</p>
              </div>

            </StickyBox>
          </div>

        </div>
      </section>
    </div>
  );
}
