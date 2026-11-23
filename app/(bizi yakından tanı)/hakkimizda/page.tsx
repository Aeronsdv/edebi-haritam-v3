import Image, { type StaticImageData } from "next/image";
import { CalendarDays, Code2, Crown, Database, Play, Users } from "lucide-react";
import instagram from "@/public/social/instagram.png";
import youtube from "@/public/social/youtube.png";
import tiktok from "@/public/social/tiktok.png";
import facebook from "@/public/social/facebook.png";
import naime from "@/public/crew/naime.jpg";
import ahmet from "@/public/crew/ahmet.jpg";
import talha from "@/public/crew/talha.jpg";
import berat from "@/public/crew/berat.jpg";
import { INFO_CARD, InfoNext, InfoShell, Prose, SectionTitle } from "@/components/site/InfoPage";

const TEAM: { name: string; role: string; note: string; photo: StaticImageData; icon: typeof Crown }[] = [
  { name: "Naime Polat", role: "Proje Sahibi", note: "Projenin kurucusu ve vizyoneri 🎩", photo: naime, icon: Crown },
  { name: "Ahmet Emin Gündoğdu", role: "Geliştirici & Tasarımcı", note: "Platformun mimarı 😎", photo: ahmet, icon: Code2 },
  { name: "Berat Yasin Kalafat", role: "Veri Yöneticisi", note: "Veritabanı ve içerik yöneticisi ✨", photo: berat, icon: Database },
  { name: "Talha Mert", role: "Ekip Yöneticisi", note: "Kısacası yardımcı patron 💪", photo: talha, icon: Users },
];

const VIDEOS = [
  { n: 4, title: "Yeni Edebi Haritam V3", id: "3KugKFqroOo" },
  { n: 3, title: "Yeni Edebi Haritam V2", id: "gIQN2XB9AiI" },
  { n: 2, title: "Tanıtım Filmi", id: "ymWWfknJPeU" },
  { n: 1, title: "İlk Lansman", id: "_1IMGEO1-nY" },
];

const SOCIAL = [
  { name: "Instagram", handle: "@edebiharitam", href: "https://instagram.com/edebiharitam/", icon: instagram },
  { name: "TikTok", handle: "@edebiharitam", href: "https://www.tiktok.com/@edebiharitam", icon: tiktok },
  { name: "YouTube", handle: "@edebiharitam", href: "https://www.youtube.com/@edebiharitam", icon: youtube },
  { name: "Facebook", handle: "Edebi Haritam", href: "https://www.facebook.com/profile.php?id=61555017608780", icon: facebook },
];

const PHOTOS = [
  "https://images.unsplash.com/photo-1485217988980-11786ced9454?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&h=528&q=80",
  "https://images.unsplash.com/photo-1557804506-669a67965ba0?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&h=528&q=80",
  "https://images.unsplash.com/photo-1559136555-9303baea8ebd?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&crop=focalpoint&fp-x=.4&w=396&h=528&q=80",
];

export default function About() {
  return (
    <InfoShell
      active="/hakkimizda"
      wide
      eyebrow="Hakkımızda"
      title={
        <>
          Karmaşadan uzak,
          <br />
          <span className="text-neutral-400 dark:text-neutral-500">potansiyele yakın.</span>
        </>
      }
      lead="Sizi dikkat dağıtıcı içeriklerden arındırarak araştırma potansiyelinizi en üst seviyeye taşımak için platformumuzu geliştirmeye devam ediyoruz."
    >
      {/* Görsel kolaj + rakamlar */}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid grid-cols-3 gap-3">
          {PHOTOS.map((src, i) => (
            <div key={src} className={`relative overflow-hidden rounded-[22px] bg-black/[0.04] dark:bg-white/[0.05] ${i === 1 ? "translate-y-6" : ""}`}>
              <Image src={src} alt="" width={396} height={528} className="aspect-[3/4] size-full object-cover" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 self-end max-lg:mt-6">
          {[
            { v: "4", l: "kişilik ekip", icon: Users },
            { v: "2022", l: "yılından beri", icon: CalendarDays },
            { v: `${VIDEOS.length}`, l: "tanıtım videosu", icon: Play },
            { v: `${SOCIAL.length}`, l: "sosyal medya kanalı", icon: Crown },
          ].map((s) => (
            <div key={s.l} className={`rounded-[22px] p-5 ${INFO_CARD}`}>
              <s.icon className="size-5 text-neutral-400" strokeWidth={1.75} />
              <p className="mt-4 text-[32px] font-semibold tabular-nums leading-none tracking-[-0.04em]">{s.v}</p>
              <p className="mt-1 text-[14px] text-neutral-500">{s.l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Ekip */}
      <section className="mt-24">
        <SectionTitle title="Bizimle tanışın" sub="Edebi Haritam'ı hayata geçiren ekip." />
        <div className="grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {TEAM.map((m) => (
            <article key={m.name} className={`group rounded-[24px] p-6 text-center transition-shadow hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] ${INFO_CARD}`}>
              <div className="relative mx-auto w-fit">
                <Image src={m.photo} alt={m.name} width={112} height={112} className="block size-28 rounded-full object-cover" />
                <span className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full border-[3px] border-white bg-neutral-900 text-white dark:border-neutral-950 dark:bg-white dark:text-neutral-900">
                  <m.icon className="size-3.5" />
                </span>
              </div>
              <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.01em]">{m.name}</h3>
              <p className="text-[14px] text-neutral-500">{m.role}</p>
              <p className="mt-3 text-[13px] text-neutral-400">{m.note}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Görevimiz */}
      <section className="mx-auto mt-24 max-w-3xl">
        <SectionTitle title="Görevimiz" sub="İstanbul'un edebi mirasını koruyup geleceğe taşıyoruz." />
        <Prose>
          <p>
            İstanbul Edebiyatçılar Haritası olarak, amacımız İstanbul&apos;un kültürel zenginliğini ve tarihini edebiyatla harmanlayarak okurlarımıza sunmaktır. İstanbul&apos;un dört bir yanında yetişen yerel yazarları bir araya getirerek, bu eşsiz şehrin sokaklarını, meydanlarını ve gizemli köşelerini edebiyatın gözüyle aydınlatmayı hedefliyoruz. Yazarlarımızın duyarlı kalemlerinden çıkan hikayeler aracılığıyla, okurlarımızı İstanbul&apos;un farklı renklerini ve dokularını keşfetmeye davet ediyoruz.
          </p>
          <p>
            Edebiyatın birleştirici gücüne inanarak, farklı kültürlerden gelen yazarları ortak bir dilde buluşturmayı amaçlıyoruz. Genç ve yeni sesleri destekleyerek, onlara yaratıcı bir platform sağlıyoruz. Bu sayede, İstanbul&apos;un edebiyat sahnesine katkıda bulunarak, şehrin geçmişini ve geleceğini edebiyatın derinlikli perspektifiyle keşfetmeyi hedefliyoruz. Yaratıcılığı teşvik eden bir ortam yaratarak, sanatçılara ilham verip yeni edebiyat dünyasına katkıda bulunmayı amaçlıyoruz.
          </p>
          <p>
            İstanbul&apos;un edebi zenginliklerini keşfetmeye hevesli olan edebiyatseverleri sitemizde bir araya getiriyoruz. Okurlarımızla sürekli etkileşimde bulunarak, onların geri bildirimlerini değerlendiriyor ve bu büyülü şehrin edebi hazinelerini birlikte keşfetmeyi önemsiyoruz. İstanbul&apos;u sadece fiziksel bir mekan olarak değil, aynı zamanda zengin kültürel bağlamı ve hikayeleriyle bir bütün olarak sunmayı görev ediniyoruz. Bu misyonla, İstanbul&apos;un edebiyat yolculuğuna katılmaya hazır olan herkesi kelimelerle örülü bu serüvene davet ediyoruz.
          </p>
        </Prose>
      </section>

      {/* Videolar */}
      <section className="mt-24">
        <SectionTitle title="Videolar" sub="Edebi Haritam'ın gelişim süreci ve tanıtımları." />
        <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
          {VIDEOS.map((v) => (
            <figure key={v.id}>
              <div className="overflow-hidden rounded-[22px] bg-black">
                <iframe
                  className="aspect-video w-full"
                  src={`https://www.youtube-nocookie.com/embed/${v.id}`}
                  title={v.title}
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <figcaption className="mt-3 flex items-center justify-between gap-3 px-1">
                <span className="text-[16px] font-semibold tracking-[-0.01em]">{v.title}</span>
                <span className="text-[13px] tabular-nums text-neutral-400">Bölüm {v.n}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Sosyal medya */}
      <section className="mt-24">
        <SectionTitle title="Bizi takip edin" />
        <div className="grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {SOCIAL.map((s) => (
            <a
              key={s.name}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`press flex items-center gap-3 rounded-[20px] p-3 pr-4 transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.05] ${INFO_CARD}`}
            >
              <Image src={s.icon} width={44} height={44} className="size-11 rounded-[12px]" alt="" />
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold">{s.name}</span>
                <span className="block truncate text-[13px] text-neutral-500">{s.handle}</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      <div className="mx-auto max-w-3xl">
        <InfoNext href="/misyonumuz" label="Sıradaki" title="Misyonumuz" />
      </div>
    </InfoShell>
  );
}
