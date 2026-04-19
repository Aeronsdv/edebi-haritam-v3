"use client"

import * as React from "react"
import { 
  Users, Search, ShieldAlert, Award, MessagesSquare, 
  Calendar, Trophy, Crown, ArrowRight, UserPlus, FileSignature, 
  Flame, TrendingUp, Compass
} from "lucide-react";
import Link from "next/link";
import StickyBox from "react-sticky-box";

export default function KuluplerPage() {
  
  // Mock Data
  const topClubs = [
    { id: 1, name: "Yeditepe Şiir", score: 14500, rank: "Elmas", members: 124, president: "Ahmet H.", isTrending: true },
    { id: 2, name: "Klasikler", score: 12200, rank: "Altın", members: 340, president: "Elif B.", isTrending: false },
    { id: 3, name: "Modern Öykü", score: 9800, rank: "Gümüş", members: 85, president: "Mert Y.", isTrending: true },
  ];

  const clubsToDiscover = [
    {
      id: "c1",
      name: "Divan Edebiyatı Sevenler",
      description: "Aruz ölçüsüyle yazılan şiirler, gazeller, kasideler ve daha fazlası. Yeni üyelerimizi bekliyoruz.",
      tags: ["Divan", "Şiir", "Tarih"],
      score: 5400,
      badges: ["📜 Kadim Kalem", "🤝 En Aktif Kulüp"],
      stats: { members: 156, events: 3, discussions: 24 },
      managers: { president: "Cemil Meriç", vice: "Necip F." },
      status: "Başvuruya Açık"
    },
    {
      id: "c2",
      name: "Sait Faik Kahvehanesi",
      description: "İstanbul öykücüleri, deniz tutkunları ve insan sevgisiyle dolu kalemlerin buluşma noktası.",
      tags: ["Öykü", "İstanbul", "Modernizm"],
      score: 8200,
      badges: ["☕ Kahve Tiryakisi", "📝 Seçki Yayıncısı"],
      stats: { members: 210, events: 1, discussions: 45 },
      managers: { president: "Sait F.", vice: null },
      status: "Davetiye ile"
    },
    {
      id: "c3",
      name: "Bilimkurgu & Distopya",
      description: "Geleceğin dünyaları, alternatif gerçeklikler ve distopik kurgular üzerine yazanlar ve okuyanlar.",
      tags: ["Bilimkurgu", "Roman", "Distopya"],
      score: 3100,
      badges: ["🚀 Yeni Yükselen"],
      stats: { members: 89, events: 2, discussions: 12 },
      managers: { president: "İhsan O.", vice: "Aslı T." },
      status: "Başvuruya Açık"
    }
  ];

  const activeEvents = [
    {
      id: 1,
      title: "Şiir Seçkisi - Kitap Formatı",
      club: "Yeditepe Şiir",
      type: "Kütüphane Yayını",
      deadline: "2 Gün Kaldı"
    },
    {
      id: 2,
      title: "Karakter Analizi Atölyesi",
      club: "Klasikler",
      type: "Sohbet Odası",
      deadline: "Bu Akşam 21:00"
    }
  ];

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
                    <Link className="flex items-center gap-4 w-full" href="#">
                      <Compass size={20} className="text-blue-600 dark:text-blue-400" />
                      <div className="flex flex-col">
                        <h3 className="text-base font-medium text-blue-900 dark:text-blue-100">Kulüp Keşfet</h3>
                        <p className="text-xs text-blue-600 dark:text-blue-400">Yeni kulüpler bul</p>
                      </div>
                    </Link>
                  </li>
                  <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                    <Link className="flex items-center gap-4 w-full" href="#">
                      <Users size={20} />
                      <div className="flex flex-col">
                        <h3 className="text-base font-medium">Kulüplerim</h3>
                        <p className="text-xs dark:text-neutral-400 text-neutral-500">Üye olduğun kulüpler</p>
                      </div>
                    </Link>
                  </li>
                  <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                    <Link className="flex items-center gap-4 w-full" href="#">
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
                    <p className="font-semibold text-blue-900 dark:text-blue-100">Rozetlerin: 3 Açıldı</p>
                  </div>
                  <p className="text-sm">Kulüp içi etkinliklere katılarak yeni rozetler kazan!</p>
                </div>
              </div>
            </StickyBox>
          </div>

          {/* Orta Taraf - Kulüp Listesi ve Akış */}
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
                <button className="flex items-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-5 py-2.5 rounded-xl font-semibold hover:scale-105 active:scale-95 transition-all">
                  <ShieldAlert size={18} />
                  Yeni Kulüp Kur
                </button>
              </div>

              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" size={20} />
                <input 
                  type="text" 
                  placeholder="Kulüp adı, etiket veya yönetici ara..." 
                  className="w-full bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 rounded-2xl py-3 pl-12 pr-4 outline-none text-neutral-900 dark:text-white placeholder:text-neutral-500 focus:border-blue-500/50 transition-colors"
                />
              </div>
            </div>

            {/* Kulüp Kartları */}
            <div className="flex flex-col gap-6 mt-2">
              {clubsToDiscover.map((club) => (
                <article key={club.id} className="group rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 flex flex-col gap-5 hover:border-blue-500/30 transition-all shadow-lg shadow-black/5">
                  <div className="flex items-start justify-between">
                    <div className="flex gap-4">
                      {/* Avatar / Icon */}
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-inner">
                        <Users size={28} />
                      </div>
                      
                      {/* Başlık ve Etiketler */}
                      <div className="flex flex-col gap-1.5">
                        <h2 className="text-2xl font-bold group-hover:text-blue-500 transition-colors">{club.name}</h2>
                        <div className="flex gap-2 flex-wrap text-xs">
                          {club.tags.map(tag => (
                            <span key={tag} className="px-2 py-1 bg-black/10 dark:bg-white/10 rounded-lg text-neutral-600 dark:text-neutral-300 font-medium">#{tag}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                    
                    {/* Score / Rank */}
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-1.5 bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-400 px-3 py-1 rounded-xl font-bold">
                        <Trophy size={16} />
                        {club.score.toLocaleString()} Puan
                      </div>
                      <span className="text-xs text-neutral-500 font-medium flex items-center gap-1">
                        <Crown size={12} className="text-yellow-500" />
                        Gümüş Seviye
                      </span>
                    </div>
                  </div>

                  <p className="text-base text-neutral-700 dark:text-neutral-300">
                    {club.description}
                  </p>

                  {/* Badges Sergisi */}
                  {club.badges.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <span className="text-xs uppercase tracking-wide text-neutral-500">Kulüp Rozetleri</span>
                      <div className="flex gap-2">
                        {club.badges.map((badge, idx) => (
                          <span key={idx} className="text-sm bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 px-3 py-1.5 rounded-xl font-medium border border-blue-200 dark:border-blue-800">
                            {badge}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <hr className="border-black/5 dark:border-white/5" />

                  {/* İstatistikler ve Yöneticiler */}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-6">
                      <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
                        <Users size={18} className="text-neutral-400" />
                        <span className="font-semibold text-neutral-900 dark:text-white">{club.stats.members}</span> Üye
                      </div>
                      <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
                        <MessagesSquare size={18} className="text-neutral-400" />
                        <span className="font-semibold text-neutral-900 dark:text-white">{club.stats.discussions}</span> Sohbet Aktif
                      </div>
                      <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
                        <Calendar size={18} className="text-neutral-400" />
                        <span className="font-semibold text-neutral-900 dark:text-white">{club.stats.events}</span> Etkinlik
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {/* Yönetici Bilgileri */}
                      <div className="flex flex-col items-end">
                        <div className="text-xs text-neutral-500">Yöneticiler</div>
                        <div className="text-sm font-medium text-neutral-900 dark:text-neutral-200">
                          {club.managers.president} <span className="text-xs text-blue-500">(Başkan)</span>
                          {club.managers.vice && <span>, {club.managers.vice} <span className="text-xs text-neutral-500">(Yrd)</span></span>}
                        </div>
                      </div>

                      {/* Başvuru Butonu */}
                      {club.status === "Başvuruya Açık" ? (
                        <button className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
                          <UserPlus size={18} />
                          Başvuru Yap
                        </button>
                      ) : (
                        <button className="bg-black/10 dark:bg-white/10 text-neutral-700 dark:text-neutral-300 font-medium px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-not-allowed" disabled>
                          <Award size={18} />
                          Davetiye Gerekli
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
            
          </div>

          {/* Sağ Taraf - Sıralama ve Etkinlikler */}
          <div className="w-1/4">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
              
              {/* Liderlik Tablosu (Sıralamalar) */}
              <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <div className="flex flex-col">
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <Trophy className="text-yellow-500" /> Sıralama
                  </h2>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500 mt-1">
                    En yüksek puana sahip, iletişimi güçlü kulüpler.
                  </p>
                </div>

                <ul className="flex flex-col gap-3">
                  {topClubs.map((club, index) => (
                    <li key={club.id} className="relative group dark:bg-white/5 bg-black/5 rounded-2xl p-4 flex items-center gap-4 hover:scale-105 transition-all">
                      {/* Sıra numarası */}
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${index === 0 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400' : index === 1 ? 'bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300' : index === 2 ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' : 'bg-black/5 dark:bg-white/5'}`}>
                        {index + 1}
                      </div>

                      <div className="flex flex-col flex-1">
                        <Link href={`#`} className="text-base font-bold group-hover:text-blue-500 transition-colors">
                          {club.name}
                        </Link>
                        <div className="text-xs text-neutral-500 flex items-center gap-2">
                          <span>{club.members} üye</span>
                          <span>•</span>
                          <span className="flex items-center gap-1 font-semibold text-neutral-700 dark:text-neutral-300">
                            {club.score} Puan
                          </span>
                        </div>
                      </div>

                      {club.isTrending && <TrendingUp size={16} className="text-green-500 absolute right-4 top-4" />}
                    </li>
                  ))}
                </ul>
                <Link href="#" className="text-sm text-center text-blue-600 dark:text-blue-400 font-medium hover:underline">Tüm Sıralamayı Gör</Link>
              </div>

              {/* Kulüp Etkinlikleri */}
              <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <div className="flex flex-col">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Flame className="text-orange-500" /> Yaklaşan Etkinlikler
                  </h2>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500 mt-1">
                    Başkanların oluşturduğu özel etkinlikler ve yayınlar.
                  </p>
                </div>

                <ul className="flex flex-col gap-3">
                  {activeEvents.map((event) => (
                    <li key={event.id} className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 flex flex-col gap-2 hover:scale-105 transition-all cursor-pointer border border-transparent hover:border-black/10 dark:hover:border-white/10">
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                          {event.type}
                        </span>
                        <span className="text-xs text-red-500 font-medium">{event.deadline}</span>
                      </div>
                      <h3 className="text-base font-bold text-neutral-900 dark:text-white leading-tight mt-1">{event.title}</h3>
                      <p className="text-sm text-neutral-500">📍 {event.club}</p>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Yönetim Uyarısı Showcase (Sadece Demo amaçlı bilgi) */}
              <div className="bg-rose-100 text-rose-800 dark:bg-rose-500/10 dark:text-rose-400 rounded-3xl p-5 text-sm flex flex-col gap-2 border border-rose-200 dark:border-rose-900/50">
                <div className="flex items-center gap-2 font-bold">
                  <ShieldAlert size={18} />
                  Yönetim Bilgisi
                </div>
                <p>Başkanlık yaptığınız kulüp puanı düşüşte. 1 hafta içinde etkinlik açmazsanız, başkanlık el değiştirebilir.</p>
              </div>

            </StickyBox>
          </div>

        </div>
      </section>
    </div>
  );
}
