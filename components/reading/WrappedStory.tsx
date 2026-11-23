"use client";

import * as React from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Clock, Feather, Flame, Heart, MessageCircle, Pause, Play, Sparkles, Users, X } from "lucide-react";
import { WEEKDAYS_TR, type ReadingYear } from "@/lib/reading-shared";
import type { SiteYear } from "@/lib/wrapped-stats";
import { cn } from "@/lib/utils";
import ShareWrappedButton from "./ShareWrappedButton";

interface Slide {
  id: string;
  bg: string;
  body: React.ReactNode;
}

const nf = new Intl.NumberFormat("tr-TR");

export function formatDuration(minutes: number) {
  if (minutes < 60) return { big: nf.format(minutes), unit: "dakika" };
  const h = Math.floor(minutes / 60);
  return { big: nf.format(h), unit: "saat", extra: minutes % 60 ? `${minutes % 60} dakika` : undefined };
}

function Avatar({ src, name, className }: { src: string | null; name: string; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-white/15", className)}>
      {src ? (
        <Image src={src} alt={name} fill sizes="320px" className="object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center text-[40%] font-semibold">{name.charAt(0)}</div>
      )}
    </div>
  );
}

const enter = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] as const },
});

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <motion.p {...enter(0.05)} className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white/70">
      {children}
    </motion.p>
  );
}

function buildSlides(year: number, name: string | null, reading: ReadingYear, site: SiteYear): Slide[] {
  const slides: Slide[] = [];
  const first = name?.split(" ")[0];

  slides.push({
    id: "intro",
    bg: "bg-gradient-to-br from-fuchsia-600 via-violet-600 to-blue-600",
    body: (
      <div className="flex h-full flex-col justify-center">
        <motion.div {...enter(0)}>
          <Sparkles className="size-12" />
        </motion.div>
        <motion.h2 {...enter(0.15)} className="mt-6 text-[44px] font-semibold leading-[1.02] tracking-[-0.045em]">
          {first ? `${first},` : "Merhaba,"}
          <br />
          {year} edebî yılına birlikte bakalım.
        </motion.h2>
        <motion.p {...enter(0.35)} className="mt-5 text-[17px] text-white/80">
          Gezdiğin sanatçılar, açtığın eserler, okuduğun kitaplar ve toplulukta bıraktığın iz.
        </motion.p>
      </div>
    ),
  });

  if (site.minutes > 0 || site.activeDays > 0) {
    const d = formatDuration(site.minutes);
    slides.push({
      id: "time",
      bg: "bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700",
      body: (
        <div className="flex h-full flex-col justify-center">
          <Eyebrow>Bu yıl Edebî Haritam&apos;da</Eyebrow>
          {site.minutes > 0 ? (
            <>
              <motion.p {...enter(0.15)} className="mt-3 text-[104px] font-semibold leading-none tracking-[-0.06em] tabular-nums">{d.big}</motion.p>
              <motion.p {...enter(0.25)} className="text-[28px] font-semibold tracking-[-0.03em]">
                {d.unit} geçirdin{d.extra ? ` (+${d.extra})` : ""}
              </motion.p>
            </>
          ) : (
            <motion.p {...enter(0.15)} className="mt-3 text-[40px] font-semibold leading-tight tracking-[-0.04em]">Sık sık uğradın.</motion.p>
          )}
          <motion.p {...enter(0.45)} className="mt-6 text-[18px] text-white/85">
            {nf.format(site.activeDays)} farklı gün sitedeydin.
          </motion.p>
          {site.topPercent !== null && site.topPercent <= 50 && (
            <motion.p {...enter(0.65)} className="mt-6 inline-flex self-start rounded-full bg-white px-4 py-2 text-[15px] font-semibold text-violet-700">
              En sadık okurların ilk %{site.topPercent} dilimindesin
            </motion.p>
          )}
        </div>
      ),
    });
  }

  if (site.artists[0]) {
    const top = site.artists[0];
    slides.push({
      id: "top-artist",
      bg: "bg-gradient-to-br from-amber-500 via-orange-600 to-rose-600",
      body: (
        <div className="flex h-full flex-col justify-center">
          <Eyebrow>Bu yılın sanatçısı</Eyebrow>
          <motion.div {...enter(0.15)} className="mt-6">
            <Avatar src={top.image} name={top.name} className="size-44 rounded-[32px] shadow-2xl" />
          </motion.div>
          <motion.h2 {...enter(0.3)} className="mt-6 text-[42px] font-semibold leading-[1.02] tracking-[-0.045em]">{top.name}</motion.h2>
          <motion.p {...enter(0.45)} className="mt-3 text-[18px] text-white/85">
            Profilini {nf.format(top.count)} kez açtın. Toplam {nf.format(site.artistCount)} farklı sanatçının izini sürdün.
          </motion.p>
        </div>
      ),
    });
  }

  if (site.artists.length >= 2) {
    slides.push({
      id: "artists",
      bg: "bg-gradient-to-br from-rose-600 via-pink-600 to-fuchsia-700",
      body: (
        <div className="flex h-full flex-col justify-center">
          <Eyebrow>En çok gezdiğin sanatçılar</Eyebrow>
          <ol className="mt-6 space-y-3">
            {site.artists.map((a, i) => (
              <motion.li key={a.id} {...enter(0.12 + i * 0.1)} className="flex items-center gap-4">
                <span className="w-7 text-[28px] font-semibold tabular-nums text-white/60">{i + 1}</span>
                <Avatar src={a.image} name={a.name} className="size-14 shrink-0 rounded-2xl" />
                <span className="min-w-0">
                  <span className="block truncate text-[19px] font-semibold tracking-[-0.02em]">{a.name}</span>
                  <span className="text-[13px] text-white/70">{nf.format(a.count)} ziyaret</span>
                </span>
              </motion.li>
            ))}
          </ol>
        </div>
      ),
    });
  }

  if (site.books.length) {
    slides.push({
      id: "books",
      bg: "bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700",
      body: (
        <div className="flex h-full flex-col justify-center">
          <Eyebrow>En çok açtığın eserler</Eyebrow>
          <ol className="mt-6 space-y-3">
            {site.books.map((b, i) => (
              <motion.li key={b.id} {...enter(0.12 + i * 0.1)} className="flex items-center gap-4">
                <span className="w-7 text-[28px] font-semibold tabular-nums text-white/60">{i + 1}</span>
                <Avatar src={b.image} name={b.name} className="h-16 w-11 shrink-0 rounded-lg" />
                <span className="min-w-0">
                  <span className="block truncate text-[19px] font-semibold tracking-[-0.02em]">{b.name}</span>
                  <span className="text-[13px] text-white/70">{nf.format(b.count)} kez açtın</span>
                </span>
              </motion.li>
            ))}
          </ol>
          <motion.p {...enter(0.7)} className="mt-6 text-[16px] text-white/80">
            Toplam {nf.format(site.bookCount)} farklı esere göz attın.
          </motion.p>
        </div>
      ),
    });
  }

  if (reading.stats.count > 0) {
    const fav = reading.stats.favorite;
    slides.push({
      id: "reading",
      bg: "bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700",
      body: (
        <div className="flex h-full flex-col justify-center">
          <Eyebrow>Okuma listen</Eyebrow>
          <motion.p {...enter(0.15)} className="mt-3 text-[104px] font-semibold leading-none tracking-[-0.06em] tabular-nums">{reading.stats.count}</motion.p>
          <motion.p {...enter(0.25)} className="text-[28px] font-semibold tracking-[-0.03em]">kitap bitirdin</motion.p>
          {reading.target && (
            <motion.p {...enter(0.4)} className="mt-4 text-[18px] text-white/85">
              {reading.stats.count >= reading.target ? `${reading.target} kitaplık hedefini aştın! 🎉` : `${reading.target} kitaplık hedefinde %${reading.stats.percent} tamamlandı.`}
            </motion.p>
          )}
          {reading.stats.pages > 0 && (
            <motion.p {...enter(0.5)} className="mt-2 text-[18px] text-white/85">{nf.format(reading.stats.pages)} sayfa çevirdin.</motion.p>
          )}
          {fav && (
            <motion.div {...enter(0.65)} className="mt-6 flex items-center gap-3 rounded-2xl bg-white/15 p-3">
              <Avatar src={fav.image} name={fav.title} className="h-14 w-10 shrink-0 rounded-md" />
              <span className="min-w-0">
                <span className="block text-[12px] uppercase tracking-[0.1em] text-white/70">En sevdiğin</span>
                <span className="block truncate text-[16px] font-semibold">{fav.title}</span>
              </span>
            </motion.div>
          )}
        </div>
      ),
    });
  }

  if (site.topHour !== null) {
    const h = site.topHour;
    const night = h >= 22 || h < 5;
    slides.push({
      id: "habits",
      bg: night ? "bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-900" : "bg-gradient-to-br from-yellow-500 via-amber-500 to-orange-600",
      body: (
        <div className="flex h-full flex-col justify-center">
          <Eyebrow>Okuma saatin</Eyebrow>
          <motion.p {...enter(0.15)} className="mt-3 text-[96px] font-semibold leading-none tracking-[-0.06em] tabular-nums">
            {String(h).padStart(2, "0")}:00
          </motion.p>
          <motion.p {...enter(0.3)} className="mt-3 text-[22px] font-semibold leading-snug tracking-[-0.02em]">
            {night ? "Herkes uyurken sen sayfaları çeviriyordun. 🌙" : "En çok bu saatlerde buradaydın."}
          </motion.p>
          {site.topWeekday !== null && (
            <motion.p {...enter(0.45)} className="mt-4 text-[18px] text-white/85">En sevdiğin gün: {WEEKDAYS_TR[site.topWeekday]}.</motion.p>
          )}
          {site.longestStreak > 1 && (
            <motion.p {...enter(0.6)} className="mt-6 inline-flex items-center gap-2 self-start rounded-full bg-white/20 px-4 py-2 text-[15px] font-semibold">
              <Flame className="size-4" /> En uzun serin: {site.longestStreak} gün üst üste
            </motion.p>
          )}
        </div>
      ),
    });
  }

  const c = site.community;
  if (c.posts + c.comments + c.likesReceived + site.clubsJoined + c.followersGained > 0) {
    const items = [
      { icon: Feather, value: c.posts, label: "paylaşım" },
      { icon: MessageCircle, value: c.comments, label: "yorum" },
      { icon: Heart, value: c.likesReceived, label: "beğeni aldın" },
      { icon: Users, value: c.followersGained, label: "yeni takipçi" },
      { icon: BookOpen, value: site.clubsJoined, label: "kulübe katıldın" },
    ].filter((x) => x.value > 0);
    slides.push({
      id: "community",
      bg: "bg-gradient-to-br from-violet-600 via-purple-600 to-pink-600",
      body: (
        <div className="flex h-full flex-col justify-center">
          <Eyebrow>Toplulukta bıraktığın iz</Eyebrow>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {items.map((x, i) => (
              <motion.div key={x.label} {...enter(0.12 + i * 0.1)} className="rounded-2xl bg-white/15 p-4">
                <x.icon className="size-5 text-white/80" />
                <p className="mt-2 text-[34px] font-semibold leading-none tracking-[-0.04em] tabular-nums">{nf.format(x.value)}</p>
                <p className="mt-1 text-[13px] text-white/75">{x.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      ),
    });
  }

  slides.push({
    id: "persona",
    bg: "bg-gradient-to-br from-fuchsia-600 via-rose-500 to-amber-500",
    body: (
      <div className="flex h-full flex-col justify-center">
        <Eyebrow>Senin edebî kişiliğin</Eyebrow>
        <motion.h2 {...enter(0.2)} className="mt-4 text-[52px] font-semibold leading-[0.98] tracking-[-0.05em]">{site.persona.name}</motion.h2>
        <motion.p {...enter(0.4)} className="mt-5 text-[19px] leading-snug text-white/90">{site.persona.text}</motion.p>
        {site.badges.length + site.achievements.length > 0 && (
          <motion.div {...enter(0.6)} className="mt-7 flex flex-wrap gap-2">
            {[...site.badges, ...site.achievements].slice(0, 6).map((b) => (
              <span key={b} className="rounded-full bg-white/20 px-3 py-1 text-[13px] font-medium">{b}</span>
            ))}
          </motion.div>
        )}
      </div>
    ),
  });

  const summary = [
    site.minutes > 0 && { label: "sitede", value: `${formatDuration(site.minutes).big} ${formatDuration(site.minutes).unit}` },
    { label: "kitap bitirdin", value: nf.format(reading.stats.count) },
    site.artistCount > 0 && { label: "sanatçı gezdin", value: nf.format(site.artistCount) },
    site.bookCount > 0 && { label: "esere göz attın", value: nf.format(site.bookCount) },
    site.activeDays > 0 && { label: "aktif gün", value: nf.format(site.activeDays) },
    site.artists[0] && { label: "yılın sanatçısı", value: site.artists[0].name },
  ].filter(Boolean) as Array<{ label: string; value: string }>;

  slides.push({
    id: "summary",
    bg: "bg-gradient-to-br from-neutral-900 via-violet-950 to-fuchsia-900",
    body: (
      <div className="flex h-full flex-col justify-center">
        <motion.p {...enter(0.05)} className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white/60">Edebî Haritam · {year}</motion.p>
        <motion.h2 {...enter(0.15)} className="mt-2 text-[34px] font-semibold leading-tight tracking-[-0.04em]">{site.persona.name}</motion.h2>
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5">
          {summary.map((s, i) => (
            <motion.div key={s.label} {...enter(0.25 + i * 0.08)}>
              <p className="truncate text-[26px] font-semibold leading-tight tracking-[-0.03em]">{s.value}</p>
              <p className="text-[13px] text-white/65">{s.label}</p>
            </motion.div>
          ))}
        </div>
        <motion.p {...enter(0.8)} className="mt-8 text-[15px] text-white/70">
          Gelecek yıl görüşmek üzere. 📚
        </motion.p>
      </div>
    ),
  });

  return slides;
}

export interface WrappedStoryData {
  year: number;
  name: string | null;
  reading: ReadingYear;
  site: SiteYear;
}

/**
 * Tam ekran hikâye katmanı. Her sayfadan açılabilir (ör. ada duyurusundan).
 * Son kart bittiğinde veya son karta dokunulduğunda onFinish, X/Esc ile kapatınca onClose çağrılır.
 */
export function WrappedStoryOverlay({
  data,
  open,
  onClose,
  onFinish,
}: {
  data: WrappedStoryData;
  open: boolean;
  onClose: () => void;
  onFinish: () => void;
}) {
  const { year, name, reading, site } = data;
  const slides = React.useMemo(() => buildSlides(year, name, reading, site), [year, name, reading, site]);
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  // Basılı tutup bırakmak kartı durdurur; bu durumda bırakınca ilerlemez
  const pressedAt = React.useRef(0);
  const press = () => {
    pressedAt.current = Date.now();
    setPaused(true);
  };
  const release = () => setPaused(false);
  const tapped = () => Date.now() - pressedAt.current < 250;

  // Her açılışta baştan başla
  React.useEffect(() => {
    if (open) {
      setIndex(0);
      setPaused(false);
    }
  }, [open]);

  const isLast = index === slides.length - 1;
  const next = React.useCallback(() => {
    if (index >= slides.length - 1) onFinish();
    else setIndex(index + 1);
  }, [index, slides.length, onFinish]);
  const prev = React.useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    const hadOverflow = document.body.classList.contains("overflow-hidden");
    document.body.classList.add("overflow-hidden");
    return () => {
      window.removeEventListener("keydown", onKey);
      if (!hadOverflow) document.body.classList.remove("overflow-hidden");
    };
  }, [open, onClose, next, prev]);

  const slide = slides[index];

  return (
    <AnimatePresence>
      {open && slide && (
        <motion.div
          key="wrapped-story"
          role="dialog"
          aria-modal="true"
          aria-label={`${year} yıllık özet hikâyesi`}
          className="fixed inset-0 z-[100050] flex items-center justify-center bg-black/90 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className={cn("relative h-full w-full overflow-hidden text-white sm:h-[min(820px,94vh)] sm:max-w-[440px] sm:rounded-[32px] sm:shadow-2xl", slide.bg)}>
            {/* İlerleme çubukları */}
            <div className="absolute inset-x-4 top-4 z-20 flex gap-1">
              {slides.map((s, i) => (
                <div key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                  <div
                    key={`${s.id}-${i === index ? index : "x"}`}
                    onAnimationEnd={() => i === index && next()}
                    className={cn(
                      "h-full origin-left rounded-full bg-white",
                      i < index && "scale-x-100",
                      i > index && "scale-x-0",
                      i === index && "animate-story-progress",
                      i === index && paused && "[animation-play-state:paused]"
                    )}
                  />
                </div>
              ))}
            </div>

            <div className="absolute right-3 top-8 z-30 flex gap-1">
              <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Devam et" : "Duraklat"} className="rounded-full p-2 text-white/85 hover:bg-white/15">
                {paused ? <Play className="size-5" /> : <Pause className="size-5" />}
              </button>
              <button type="button" onClick={onClose} aria-label="Kapat" className="rounded-full p-2 text-white/85 hover:bg-white/15">
                <X className="size-5" />
              </button>
            </div>

            {/* Gezinme alanları: sol üçte bir geri, gerisi ileri; basılı tutunca durur */}
            <div className="absolute inset-0 z-10 flex">
              <button
                type="button"
                aria-label="Önceki"
                className="h-full w-1/3 cursor-w-resize"
                onClick={() => tapped() && prev()}
                onPointerDown={press}
                onPointerUp={release}
                onPointerLeave={release}
              />
              <button
                type="button"
                aria-label={isLast ? "Özete git" : "Sonraki"}
                className="h-full flex-1 cursor-e-resize"
                onClick={() => tapped() && next()}
                onPointerDown={press}
                onPointerUp={release}
                onPointerLeave={release}
              />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={slide.id}
                className="pointer-events-none relative z-0 h-full px-7 pb-14 pt-16"
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.35 }}
              >
                {slide.body}
              </motion.div>
            </AnimatePresence>

            {/* Son kartta paylaşım: üzerine gelince/basınca hikâye durur, paylaşım yarıda kesilmez */}
            {isLast && (
              <div
                className="absolute inset-x-0 bottom-14 z-30 flex justify-center"
                onPointerEnter={() => setPaused(true)}
                onPointerDown={() => setPaused(true)}
              >
                <ShareWrappedButton year={year} label="Hikâyende paylaş" className="bg-white text-violet-700 hover:bg-white/90" />
              </div>
            )}

            <p className="pointer-events-none absolute inset-x-0 bottom-5 z-20 text-center text-[12px] font-medium tracking-wide text-white/55">
              <Clock className="mr-1 inline size-3" /> {index + 1} / {slides.length} · Edebî Haritam
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Özet sayfasındaki "Hikâyeyi oynat" düğmesi; ilk ziyarette hikâye kendiliğinden açılır. */
export default function WrappedStory({ autoOpen, ...data }: WrappedStoryData & { autoOpen: boolean }) {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (!autoOpen) return;
    const key = storySeenKey(data.year);
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      /* depolama kapalıysa yine de aç */
    }
    setOpen(true);
  }, [autoOpen, data.year]);

  const close = React.useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="press inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-semibold text-violet-700 shadow-lg hover:bg-white/90"
      >
        <Play className="size-4 fill-current" /> Hikâyeyi oynat
      </button>
      {/* Bu sayfa zaten ayrıntıları gösterdiği için hikâye bitince yalnızca kapanır */}
      <WrappedStoryOverlay data={data} open={open} onClose={close} onFinish={close} />
    </>
  );
}

/** Hikâyenin izlendiğini işaretleyen anahtar; özet sayfası bir kez izlenmiş hikâyeyi tekrar kendiliğinden açmaz. */
export const storySeenKey = (year: number) => `eh-wrapped-story-${year}`;
