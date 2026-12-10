"use client"

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Map,
  Feather,
  BookOpen,
  Library,
  Sparkles,
  GitCompareArrows,
  Bot,
  MessagesSquare,
  Brain,
  Languages,
  AudioLines,
  Eye,
  Home as HomeIcon,
  PenLine,
  GraduationCap,
  ChevronRight,
  Plus,
  Route,
  Trophy,
} from "lucide-react";
import { SizinIcinSection } from "@/components/SizinIcinSection";
import { GlassBadge } from "@/components/liquid-glass/glass-badge";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { GlassSearch, type GlassSearchLayer } from "@/components/liquid-glass/glass-search";
import { Reveal, Stagger, StaggerItem, CountUp } from "@/components/ui/motion";
import { allNavItems } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const ClientMap = dynamic(() => import("@/app/(araştırmaya başla)/harita/ClientMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[480px] items-center justify-center rounded-[28px] bg-neutral-100 text-sm text-neutral-500 dark:bg-white/[0.04]">
      <Map className="mr-2 size-4 animate-pulse" /> Harita yükleniyor…
    </div>
  ),
});

const StaticPreviewMap = dynamic(() => import("@/components/maps/StaticPreviewMap"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-neutral-200 dark:bg-white/[0.04]" />,
});

const ease = [0.16, 1, 0.3, 1] as const;

const HERO_GRID_COLS = 15;
const HERO_GRID_ROWS = 9;

const heroGridFade = (col: number, row: number) => {
  const distance = Math.hypot(
    (col - (HERO_GRID_COLS - 1) / 2) / (HERO_GRID_COLS / 2),
    (row - (HERO_GRID_ROWS - 1) / 2) / (HERO_GRID_ROWS / 2),
  );
  return Math.min(1, Math.max(0, (1 - distance) / 0.45));
};

const stats = [
  { value: 250, suffix: "+", label: "Edebi lokasyon" },
  { value: 260, suffix: "+", label: "Eser" },
  { value: 45, suffix: "", label: "Sanatçı profili" },
  { value: 24, suffix: "", label: "Hazır rota" },
];

const artists = [
  {
    href: "/sanatci/ahmet_hamdi_tanpinar",
    name: "Ahmet Hamdi Tanpınar",
    role: "Şair, romancı, deneme yazarı",
    image: "https://habervakticom.teimg.com/crop/1280x720/habervakti-com/uploads/2022/01/ahmet-hamdi-tanpinar.jpg",
    books: 4,
    views: 630,
  },
  {
    href: "/sanatci/ahmet_umit",
    name: "Ahmet Ümit",
    role: "Romancı, şair",
    image: "https://alternatifgazetesicom.teimg.com/crop/1280x720/alternatifgazetesi-com/uploads/2023/09/ahmet-umit-kapak-758x429.jpg",
    books: 5,
    views: 952,
  },
  {
    href: "/sanatci/adil_erdem_bayazit",
    name: "Adil Erdem Bayazıt",
    role: "Şair, yazar",
    image: "https://diyanethabercomtr.teimg.com/crop/1280x720/diyanethaber-com-tr/uploads/2023/07/erdembayazityazisiz.jpg",
    books: 3,
    views: 322,
  },
];

const books = [
  { title: "Huzur", author: "Ahmet Hamdi Tanpınar", image: "https://m.media-amazon.com/images/I/41a7TndHDuL._UF894,1000_QL80_.jpg" },
  { title: "Sokağın Zulası", author: "Ahmet Ümit", image: "https://static.nadirkitap.com/fotograf/1326448/21/Kitap_2021020108543013264487.jpg" },
  { title: "Sebeb Ey", author: "Adil Erdem Bayazıt", image: "https://1k-cdn.com/resimler/kitaplar/302707_85e2e_1565366986.jpg" },
];

export default function Home() {
  return (
    <div className="pb-10">
      <Hero />
      <QuickStart />
      <FeaturedArtists />
      <div className="mt-28">
        <SizinIcinSection />
      </div>
      <FeaturedBooks />
      <AIFeatures />
      <MapSection />
      <CollectionsCTA />
    </div>
  );
}

/* ───────────────────────────── Hero ───────────────────────────── */

function Hero() {
  const router = useRouter();

  const searchLayers = React.useMemo<GlassSearchLayer[]>(
    () => [
      {
        value: "artists",
        label: "Sanatçılar",
        icon: <Feather />,
        search: async (query, signal) => {
          const q = query.trim();
          if (q.length < 2) return [];
          try {
            const res = await fetch(`/api/artists?isPublished=true&limit=5&search=${encodeURIComponent(q)}`, { signal });
            if (!res.ok) return [];
            const data = await res.json();
            return (Array.isArray(data?.artists) ? data.artists : []).slice(0, 5).map((a: { id: string; name: string }) => ({
              value: `/sanatci/${a.id}`,
              label: a.name,
              description: "Sanatçı",
            }));
          } catch {
            return [];
          }
        },
      },
      {
        value: "books",
        label: "Eserler",
        icon: <BookOpen />,
        search: async (query, signal) => {
          const q = query.trim();
          if (q.length < 2) return [];
          try {
            const res = await fetch(`/api/book?isPublished=true&limit=5&search=${encodeURIComponent(q)}`, { signal });
            if (!res.ok) return [];
            const data = await res.json();
            return (Array.isArray(data?.books) ? data.books : [])
              .slice(0, 5)
              .map((b: { id: string; name: string; artist?: { name?: string } }) => ({
                value: `/eser/${b.id}`,
                label: b.name,
                description: b.artist?.name ?? "Eser",
              }));
          } catch {
            return [];
          }
        },
      },
      {
        value: "pages",
        label: "Sayfalar",
        icon: <Map />,
        items: allNavItems.map((n) => ({
          value: n.href,
          label: n.title,
          description: n.description,
          keywords: n.keywords,
        })),
      },
    ],
    [],
  );

  return (
    <section className="relative isolate mx-auto flex max-w-[83rem] flex-col items-center overflow-x-clip px-5 pb-10 pt-10 text-center lg:px-6 lg:pt-16">
      {/* Saydam cam kontrollerin kıracağı düz-DOM kartografik ızgara */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-[54%] left-1/2 -z-10 grid -translate-x-1/2 -translate-y-1/2 grid-cols-[repeat(15,44px)]"
      >
        <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(closest-side,rgb(91_108_249/0.12),transparent)]" />
        {Array.from({ length: HERO_GRID_COLS * HERO_GRID_ROWS }, (_, i) => (
          <span
            key={i}
            className="relative size-[44px]"
            style={{ opacity: heroGridFade(i % HERO_GRID_COLS, Math.floor(i / HERO_GRID_COLS)) }}
          >
            <span className="absolute inset-x-0 top-0 h-px bg-black/[0.06] dark:bg-white/[0.07]" />
            <span className="absolute inset-y-0 left-0 w-px bg-black/[0.06] dark:bg-white/[0.07]" />
          </span>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: -8, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease }}
      >
        <Link
          href="/guncellemeler"
          className="press group relative mb-7 inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white/70 py-1 pl-1 pr-3 text-[13px] text-neutral-600 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/[0.05] dark:text-neutral-300"
        >
          <GlassBadge className="bg-blue-600 text-white" dotColor="#bfdbfe">
            Yeni
          </GlassBadge>
          Edebî Haritam V3 yayında
          <ChevronRight className="size-3.5 text-neutral-400 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 24, filter: "blur(10px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 1, delay: 0.08, ease }}
        className="max-w-4xl text-balance text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] text-neutral-900 dark:text-white sm:text-6xl lg:text-[84px]"
      >
        İstanbul&apos;un <span className="font-serif font-normal italic tracking-[-0.02em] text-gradient">edebi</span> haritası.
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.2, ease }}
        className="mt-6 max-w-2xl text-pretty text-[17px] leading-relaxed text-neutral-500 dark:text-neutral-400 sm:text-xl"
      >
        Şehrin sokaklarında şairlerin ve yazarların izini sürün. Sanatçıları, eserleri ve edebi rotaları tek bir yerde keşfedin.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.3, ease }}
        className="mt-9 flex flex-wrap items-center justify-center gap-3"
      >
        <GlassButton
          asChild
          material="tinted"
          size="lg"
          icon={<ArrowRight />}
          className="bg-blue-600 text-white"
        >
          <Link href="/harita">Haritayı keşfet</Link>
        </GlassButton>
        <GlassButton
          asChild
          size="lg"
          tint={0.35}
          icon={<Sparkles />}
          iconPosition="start"
        >
          <Link href="/edebi-asistan">Edebi Asistan</Link>
        </GlassButton>
      </motion.div>

      {/* Çok katmanlı cam arama çubuğu */}
      <div className="relative z-20 mt-10 flex w-full justify-center">
        <GlassSearch
          label="Edebî Haritam içinde ara"
          placeholder="Tanpınar, Huzur, Beyoğlu…"
          empty="Sonuç bulunamadı"
          layers={searchLayers}
          limit={6}
          className="w-full max-w-xl"
          onAction={(item) => router.push(item.value)}
        />
      </div>

      {/* İstatistikler */}
      <motion.dl
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.55 }}
        className="mt-16 grid w-full max-w-3xl grid-cols-2 gap-y-8 sm:grid-cols-4"
      >
        {stats.map((s, i) => (
          <div key={s.label} className={cn("flex flex-col items-center", i > 0 && "sm:border-l sm:border-black/[0.06] sm:dark:border-white/[0.08]")}>
            <dt className="order-2 mt-1 text-[13px] text-neutral-500">{s.label}</dt>
            <dd className="order-1 text-3xl font-semibold tracking-[-0.03em] text-neutral-900 tabular-nums dark:text-white">
              <CountUp to={s.value} suffix={s.suffix} />
            </dd>
          </div>
        ))}
      </motion.dl>
    </section>
  );
}

/* ─────────────────────────── Hızlı başlangıç ─────────────────────────── */

const tiles = [
  { href: "/sanatcilar", title: "Sanatçılar", text: "Şair ve yazarların hayatları, eserleri ve izleri.", icon: Feather },
  { href: "/eserler", title: "Eserler", text: "Roman, şiir, deneme — dönem ve türe göre.", icon: BookOpen },
  { href: "/koleksiyonlar", title: "Koleksiyonlar", text: "Tematik listeler oluşturun, paylaşın.", icon: Library },
  { href: "/quiz", title: "Edebi Quiz", text: "Yapay zekâ üretimli sorularla kendinizi sınayın.", icon: Sparkles },
  { href: "/karsilastir", title: "Karşılaştır", text: "İki eseri tema ve akım açısından kıyaslayın.", icon: GitCompareArrows },
  { href: "/topluluk", title: "Topluluk", text: "Okurlarla tartışın, kulüplere katılın.", icon: MessagesSquare },
  { href: "/harita/rotalar", title: "Rotalar", text: "Hazır edebi yürüyüş rotalarını takip edin.", icon: Route },
  { href: "/kullanicilar/skor-tablosu", title: "Skor Tablosu", text: "En aktif okurlar arasında yerinizi alın.", icon: Trophy },
];

function QuickStart() {
  return (
    <section className="mx-auto mt-20 max-w-[83rem] px-5 lg:px-6">
      <SectionHeader eyebrow="Başlarken" title="Nereden başlamak istersiniz?" />
      <Stagger className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Büyük harita kartı */}
        <StaggerItem className="md:col-span-2 lg:row-span-2">
          <Link
            href="/harita"
            className="group relative isolate flex h-full min-h-[320px] flex-col justify-between overflow-hidden rounded-[28px] bg-neutral-900 p-7 text-white dark:bg-white/[0.05] dark:ring-1 dark:ring-white/[0.08]"
          >
            {/* Sunucudaki gerçek işaretçilerle etkileşimsiz harita */}
            <div className="pointer-events-none absolute inset-0 isolate z-0 transition-transform duration-[1.5s] ease-out group-hover:scale-[1.03]">
              <StaticPreviewMap />
            </div>
            <div aria-hidden className="pointer-events-none absolute inset-0 z-[400] bg-gradient-to-t from-black/85 via-black/35 to-black/0" />
            <div className="relative z-[401]">
              <span className="flex size-12 items-center justify-center rounded-[14px] bg-black/30 ring-1 ring-white/20 backdrop-blur-md">
                <Map className="size-6" strokeWidth={1.7} />
              </span>
            </div>
            <div className="relative z-[401]">
              <h3 className="text-3xl font-semibold tracking-[-0.03em]">İnteraktif Harita</h3>
              <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-white/75">
                Sanatçıların yaşadığı evler, yazdıkları kafeler ve okudukları okullar — hepsi haritada.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-medium text-blue-300">
                Haritayı aç <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        </StaggerItem>

        {tiles.map((t) => (
          <StaggerItem key={t.href}>
            <Link
              href={t.href}
              className="group surface flex h-full flex-col rounded-[24px] p-5 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-[var(--shadow-lifted)]"
            >
              <span className="flex size-11 items-center justify-center rounded-[13px] bg-blue-600/[0.08] text-blue-600 transition-transform duration-500 group-hover:scale-110 dark:bg-blue-400/[0.12] dark:text-blue-300">
                <t.icon className="size-[22px]" strokeWidth={1.8} />
              </span>
              <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.02em]">{t.title}</h3>
              <p className="mt-1 text-[14px] leading-relaxed text-neutral-500 dark:text-neutral-400">{t.text}</p>
              <ArrowRight className="mt-auto size-4 translate-y-0 pt-0 text-neutral-300 opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:text-blue-600 group-hover:opacity-100 dark:text-neutral-600 dark:group-hover:text-blue-400" />
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/* ─────────────────────────── Öne çıkan sanatçılar ─────────────────────────── */

function FeaturedArtists() {
  return (
    <section className="mx-auto mt-28 max-w-[83rem] px-5 lg:px-6">
      <SectionHeader eyebrow="Sanatçılar" title="Şehrin kalemleri." href="/sanatcilar" linkLabel="Tümünü gör" />
      <Stagger className="grid gap-5 md:grid-cols-3">
        {artists.map((a) => (
          <StaggerItem key={a.href}>
            <Link href={a.href} className="group block">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-neutral-200 dark:bg-white/[0.05]">
                <Image
                  src={a.image}
                  alt={a.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-white">
                  <div>
                    <h3 className="text-xl font-semibold tracking-[-0.02em]">{a.name}</h3>
                    <p className="text-[13px] text-white/75">{a.role}</p>
                  </div>
                  <span className="glass flex size-9 items-center justify-center rounded-full !bg-white/20 opacity-0 transition-all duration-500 group-hover:opacity-100">
                    <ArrowRight className="size-4" />
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-4 px-1 text-[13px] text-neutral-500">
                <span className="flex items-center gap-1.5"><BookOpen className="size-3.5" /> {a.books} eser</span>
                <span className="flex items-center gap-1.5"><Eye className="size-3.5" /> {a.views.toLocaleString("tr-TR")} görüntülenme</span>
              </div>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/* ─────────────────────────── Öne çıkan eserler ─────────────────────────── */

function FeaturedBooks() {
  return (
    <section className="mx-auto mt-28 max-w-[83rem] px-5 lg:px-6">
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.3fr]">
        <Reveal>
          <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">Eserler</p>
          <h2 className="text-balance text-4xl font-semibold tracking-[-0.035em] sm:text-5xl">
            260&apos;tan fazla eser, <span className="text-neutral-400 dark:text-neutral-500">tek bir rafta.</span>
          </h2>
          <p className="mt-5 max-w-md text-pretty text-[16px] leading-relaxed text-neutral-500 dark:text-neutral-400">
            Farklı dönem ve türlerden eserler akademik araştırmalara geniş bir perspektif sunar. Temalar etrafında
            derinlemesine incelemeler yapın, notlar alın, koleksiyonlara ekleyin.
          </p>
          <div className="mt-8">
            <GlassButton
              asChild
              material="tinted"
              size="lg"
              icon={<ArrowRight />}
              className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
            >
              <Link href="/eserler">Eserleri incele</Link>
            </GlassButton>
          </div>
        </Reveal>

        <Stagger className="grid grid-cols-3 gap-4 sm:gap-6" gap={0.1}>
          {books.map((b, i) => (
            <StaggerItem key={b.title} className={cn(i === 1 && "mt-8")}>
              <div className="group">
                <div className="relative aspect-[2/3] overflow-hidden rounded-[14px] bg-neutral-200 shadow-[0_20px_40px_-18px_rgb(0_0_0/0.45)] ring-1 ring-black/5 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-2 group-hover:rotate-[-1.5deg] dark:bg-white/[0.05] dark:ring-white/10">
                  <Image src={b.image} alt={b.title} fill sizes="(max-width: 768px) 33vw, 20vw" className="object-cover" />
                  <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 to-transparent" />
                </div>
                <h3 className="mt-3 truncate text-[14px] font-semibold tracking-[-0.01em] sm:text-[15px]">{b.title}</h3>
                <p className="truncate text-[12.5px] text-neutral-500">{b.author}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ─────────────────────────── Yapay zekâ ─────────────────────────── */

const aiFeatures = [
  {
    icon: Brain,
    title: "Yapay zekâ desteği",
    text: "Kişiselleştirilmiş öneriler, metin özetleme ve anahtar noktaları çıkarma ile bilgiye hızla ulaşın.",
    href: "/edebi-asistan",
  },
  {
    icon: Languages,
    title: "Üç dil desteği",
    text: "İçerikler üç dilde; Türk edebiyatının imgeleri dünyadaki okurlara da ulaşıyor.",
    href: "/sanatcilar",
  },
  {
    icon: AudioLines,
    title: "Sesli okuma",
    text: "Kulaklığınızı takın, dinleyerek araştırın. Yolda, yürürken ya da not alırken.",
    href: "/eserler",
  },
];

function AIFeatures() {
  return (
    <section className="mx-auto mt-28 max-w-[83rem] px-5 lg:px-6">
      <Reveal className="relative overflow-hidden rounded-[32px] border border-black/[0.06] bg-gradient-to-b from-white to-neutral-50 p-8 dark:border-white/[0.08] dark:from-white/[0.05] dark:to-white/[0.015] sm:p-12">
        <div aria-hidden className="absolute -right-24 -top-24 size-72 rounded-full bg-blue-500/15 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="mb-5 flex size-12 items-center justify-center rounded-[14px] bg-gradient-to-b from-blue-500 to-blue-700 text-white shadow-[0_10px_24px_-8px_rgb(69_82_230/0.7)]">
              <Bot className="size-6" strokeWidth={1.8} />
            </span>
            <h2 className="max-w-xl text-balance text-4xl font-semibold tracking-[-0.035em]">
              Okumanın yeni yolu: <span className="text-gradient">akıllı</span> ve sizin için.
            </h2>
          </div>
          <GlassButton
            asChild
            material="tinted"
            size="lg"
            icon={<ArrowRight />}
            className="shrink-0 self-start bg-blue-600 text-white md:self-auto"
          >
            <Link href="/edebi-asistan">Asistanı dene</Link>
          </GlassButton>
        </div>

        <Stagger className="relative mt-10 grid gap-4 md:grid-cols-3">
          {aiFeatures.map((f) => (
            <StaggerItem key={f.title}>
              <Link
                href={f.href}
                className="group flex h-full flex-col rounded-[22px] bg-white p-5 ring-1 ring-black/[0.05] transition-shadow duration-500 hover:shadow-[var(--shadow-lifted)] dark:bg-white/[0.04] dark:ring-white/[0.07]"
              >
                <f.icon className="size-6 text-blue-600 dark:text-blue-400" strokeWidth={1.8} />
                <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.02em]">{f.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-neutral-500 dark:text-neutral-400">{f.text}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-[13.5px] font-medium text-blue-600 dark:text-blue-400">
                  Hemen dene <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </Reveal>
    </section>
  );
}

/* ─────────────────────────── Harita ─────────────────────────── */

const mapLegend = [
  { icon: HomeIcon, title: "Yaşam alanları", text: "Ev ve semtler" },
  { icon: PenLine, title: "Çalışma alanları", text: "Kütüphane, kafe, ofis" },
  { icon: GraduationCap, title: "Eğitim merkezleri", text: "Okul ve üniversiteler" },
];

function MapSection() {
  return (
    <section className="mx-auto mt-28 max-w-[83rem] px-5 lg:px-6">
      <SectionHeader
        eyebrow="Harita"
        title="Edebiyatı sokak sokak gezin."
        description="Sanatçıların yaşadığı, çalıştığı ve iz bıraktığı yerleri kategorilere göre filtreleyin; hazır rotaları inceleyin ya da kendi rotanızı oluşturun."
        href="/harita/rotalar"
        linkLabel="Rotaları gör"
      />
      <Reveal>
        <div>
          <ClientMap />
        </div>
      </Reveal>
      <Stagger className="mt-4 grid gap-3 sm:grid-cols-3">
        {mapLegend.map((l) => (
          <StaggerItem key={l.title}>
            <div className="surface flex items-center gap-3 rounded-2xl p-4 shadow-none">
              <span className="flex size-10 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700 dark:bg-white/[0.06] dark:text-neutral-200">
                <l.icon className="size-[18px]" strokeWidth={1.8} />
              </span>
              <div>
                <p className="text-[14px] font-medium">{l.title}</p>
                <p className="text-[12.5px] text-neutral-500">{l.text}</p>
              </div>
            </div>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/* ─────────────────────────── Koleksiyon çağrısı ─────────────────────────── */

function CollectionsCTA() {
  return (
    <section className="mx-auto mt-28 max-w-[83rem] px-5 lg:px-6">
      <Reveal className="relative overflow-hidden rounded-[32px] bg-neutral-900 px-8 py-14 text-center text-white dark:bg-white/[0.05] dark:ring-1 dark:ring-white/[0.08] sm:px-16 sm:py-20">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-28 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(59_130_246/0.45),transparent)]"
        />
        <span className="relative mx-auto mb-6 flex size-14 items-center justify-center rounded-[16px] bg-white/10 ring-1 ring-white/15">
          <Library className="size-7" strokeWidth={1.6} />
        </span>
        <h2 className="relative mx-auto max-w-2xl text-balance text-4xl font-semibold tracking-[-0.035em] sm:text-5xl">
          Kendi edebiyat arşivinizi oluşturun.
        </h2>
        <p className="relative mx-auto mt-5 max-w-xl text-pretty text-[16px] leading-relaxed text-white/65">
          Sanatçıları, eserleri ve rotaları tematik koleksiyonlarda bir araya getirin; toplulukla paylaşın, başkalarının
          koleksiyonlarından ilham alın.
        </p>
        <div className="relative mt-9 flex flex-wrap justify-center gap-3">
          <GlassButton
            asChild
            material="tinted"
            size="lg"
            icon={<Plus />}
            iconPosition="start"
            className="bg-white text-neutral-900"
          >
            <Link href="/koleksiyonlar/yeni">Koleksiyon oluştur</Link>
          </GlassButton>
          <GlassButton asChild size="lg" tint={0.22}>
            <Link href="/koleksiyonlar/kesfet">Koleksiyonları keşfet</Link>
          </GlassButton>
        </div>
      </Reveal>
    </section>
  );
}

/* ─────────────────────────── Ortak ─────────────────────────── */

function SectionHeader({
  eyebrow,
  title,
  description,
  href,
  linkLabel,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <Reveal className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">{eyebrow}</p>
        <h2 className="text-balance text-3xl font-semibold tracking-[-0.035em] sm:text-[40px] sm:leading-[1.1]">{title}</h2>
        {description && (
          <p className="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-neutral-500 dark:text-neutral-400">{description}</p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-1 text-[14px] font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
        >
          {linkLabel} <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </Reveal>
  );
}
