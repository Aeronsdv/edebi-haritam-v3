"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import StickyBox from "react-sticky-box";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Compass,
  FileSignature,
  Gauge,
  MinusCircle,
  PlusCircle,
  ShieldAlert,
  Trophy,
  Users,
  X,
} from "lucide-react";

export const CLUB_CARD = "border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]";

const NAV = [
  { href: "/topluluk/kulupler", label: "Keşfet", icon: Compass },
  { href: "/topluluk/kuluplerim", label: "Kulüplerim", icon: Users },
  { href: "/topluluk/basvurularim", label: "Başvurularım", icon: FileSignature },
] as const;

function useActive() {
  const pathname = usePathname() || "";
  return (href: string) => pathname === href || (href !== "/topluluk/kulupler" && pathname.startsWith(href + "/"));
}

/** Masaüstü sol menü */
export function ClubsSidebar({ summary }: { summary?: React.ReactNode }) {
  const isActive = useActive();
  return (
    <div className={`flex flex-col gap-5 rounded-[24px] p-5 ${CLUB_CARD}`}>
      <div>
        <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Kulüpler</h2>
        <p className="text-[13px] text-neutral-500">Birlikte oku, tartış, puan topla.</p>
      </div>
      <ul className="-mx-2 flex flex-col">
        {NAV.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors ${
                  active
                    ? "bg-black/[0.05] text-neutral-900 dark:bg-white/[0.08] dark:text-white"
                    : "text-neutral-600 hover:bg-black/[0.03] hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/[0.04] dark:hover:text-white"
                }`}
              >
                <Icon className={`size-5 ${active ? "text-blue-600 dark:text-blue-400" : ""}`} strokeWidth={active ? 2 : 1.75} />
                {item.label}
              </Link>
            </li>
          );
        })}
        <li className="mt-1 border-t border-black/[0.06] pt-1 dark:border-white/[0.07]">
          <Link
            href="/topluluk"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-neutral-600 transition-colors hover:bg-black/[0.03] hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/[0.04] dark:hover:text-white"
          >
            <ArrowLeft className="size-5" strokeWidth={1.75} />
            Topluluğa dön
          </Link>
        </li>
      </ul>
      {summary && <div className="rounded-2xl bg-black/[0.03] p-4 dark:bg-white/[0.05]">{summary}</div>}
    </div>
  );
}

/** Mobil: yatay sekmeler */
export function ClubsMobileNav() {
  const isActive = useActive();
  return (
    <div className="no-scrollbar -mx-5 overflow-x-auto px-5 lg:hidden">
      <div className="inline-flex rounded-[14px] bg-black/[0.04] p-1 dark:bg-white/[0.06]">
        {NAV.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-3.5 text-[13.5px] font-medium transition-colors ${
                active ? "bg-white text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-white/[0.14] dark:text-white" : "text-neutral-500"
              }`}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/** Kulüp sayfalarının ortak başlığı */
export function ClubsHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 px-1">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">Kulüpler</p>
        <h1 className="mt-1 text-4xl font-semibold tracking-[-0.04em] sm:text-[44px]">{title}</h1>
        {description && <p className="mt-1 max-w-xl text-[15px] text-neutral-500 dark:text-neutral-400">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function NewClubButton() {
  return (
    <Link
      href="/topluluk/kulupler/olustur"
      className="press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
    >
      Kulüp kur
    </Link>
  );
}

/** Üç sütunlu kulüp sayfası iskeleti */
export function ClubsShell({ summary, aside, children }: { summary?: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="pb-24">
      <section className="mx-auto min-h-[40vh] max-w-[83rem] px-5 lg:px-6">
        <div className="relative flex w-full gap-6">
          <div className="hidden w-72 shrink-0 lg:block">
            <StickyBox offsetTop={96} offsetBottom={24} className="flex flex-col gap-6">
              <ClubsSidebar summary={summary} />
            </StickyBox>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            <ClubsMobileNav />
            {children}
          </div>
          {aside && (
            <div className="hidden w-80 shrink-0 xl:block">
              <StickyBox offsetTop={96} offsetBottom={24} className="flex flex-col gap-6">
                {aside}
              </StickyBox>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/** Puan sistemi kartı + penceresi */
export function ClubScoreInfo() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`group flex w-full items-center gap-3 rounded-[24px] p-5 text-left transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.05] ${CLUB_CARD}`}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-600 dark:text-amber-300">
          <Trophy className="size-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Puan sistemi</span>
          <span className="block text-[13px] text-neutral-500">Puanlar nasıl kazanılır ve kaybedilir?</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5" />
      </button>
      <ClubScoreModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function ClubScoreModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const gain = [
    "Yaklaşan bir kulüp etkinliğine katılmak üyeye +5 puan kazandırır.",
    "Aynı etkinlik katılımı kulüp toplamına +2,5 puan ekler.",
    "Kulüp kütüphanesine yeni içerik eklemek kullanıcıya puan kazandırır.",
    "Üretim puanı son 24 saatteki içerik sayısına göre kademelidir: 10, 7,5, 5, 2,5, sonra 1.",
    "İçerik oluşturulduğunda kulübe, kullanıcı puanının yarısı eklenir.",
    "Bir kütüphane içeriği okunduğunda yazara +2 okuma puanı işlenir.",
  ];
  const lose = [
    "Etkinlik başlamadan katılımdan ayrılınca +5 üye ve +2,5 kulüp puanı geri alınır.",
    "Yönetici yaklaşan bir etkinliği iptal ederse verilen etkinlik puanları geri düşer.",
    "Kütüphane eseri tamamen silinirse eser sahibinden 10 puan düşülür.",
    "Eserin son sayfası/bölümü silinirse eser de silinir ve 10 puan düşülür.",
    "Tekil içerik silinip eser kalmaya devam ederse puan düşmez.",
    "Silme cezaları kullanıcı puanını düşürür; kulüp puanı geri alınmaz.",
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] bg-white shadow-2xl dark:bg-neutral-900 sm:rounded-[28px]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-black/[0.06] bg-white/90 px-6 py-4 backdrop-blur-xl dark:border-white/[0.07] dark:bg-neutral-900/90">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Kulüp puan sistemi</h2>
                <p className="text-[13px] text-neutral-500">Etkinlik katılımı ve kulüp kütüphanesinden hesaplanır.</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Kapat" className="flex size-8 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 hover:bg-black/[0.08] dark:bg-white/[0.08]">
                <X className="size-4" />
              </button>
            </div>

            <div className="flex flex-col gap-5 p-6">
              <div className="grid grid-cols-3 gap-2 max-sm:grid-cols-1">
                {[
                  { icon: PlusCircle, t: "Etkinlik", d: "Üyeye +5, kulübe +2,5", c: "text-[#30d158]" },
                  { icon: BookOpen, t: "Kütüphane", d: "Üretim puanının yarısı kulübe", c: "text-blue-600 dark:text-blue-400" },
                  { icon: MinusCircle, t: "Geri alma", d: "Ayrılma, iptal ve silmede", c: "text-red-500" },
                ].map((x) => (
                  <div key={x.t} className="rounded-2xl bg-black/[0.03] p-4 dark:bg-white/[0.05]">
                    <x.icon className={`mb-2 size-5 ${x.c}`} />
                    <p className="text-[15px] font-semibold">{x.t}</p>
                    <p className="mt-0.5 text-[13px] text-neutral-500">{x.d}</p>
                  </div>
                ))}
              </div>

              {[
                { title: "Puan kazandıranlar", items: gain, icon: PlusCircle, c: "text-[#30d158]" },
                { title: "Puan kaybettirenler", items: lose, icon: MinusCircle, c: "text-red-500" },
              ].map((g) => (
                <div key={g.title}>
                  <h3 className="mb-2 flex items-center gap-2 px-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
                    <g.icon className={`size-4 ${g.c}`} /> {g.title}
                  </h3>
                  <ul className="divide-y divide-black/[0.06] rounded-2xl bg-black/[0.03] dark:divide-white/[0.07] dark:bg-white/[0.05]">
                    {g.items.map((it) => (
                      <li key={it} className="px-4 py-3 text-[14.5px] leading-relaxed text-neutral-700 dark:text-neutral-300">{it}</li>
                    ))}
                  </ul>
                </div>
              ))}

              <div className="grid grid-cols-2 gap-2 max-sm:grid-cols-1">
                <div className="rounded-2xl bg-black/[0.03] p-4 dark:bg-white/[0.05]">
                  <p className="flex items-center gap-2 text-[15px] font-semibold"><Gauge className="size-4 text-neutral-500" /> Sıralamadaki puan</p>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-neutral-500">Kulübün kendi puanı ile üyelerin kulüp içi puanlarının toplamıdır.</p>
                </div>
                <div className="rounded-2xl bg-black/[0.03] p-4 dark:bg-white/[0.05]">
                  <p className="flex items-center gap-2 text-[15px] font-semibold"><ShieldAlert className="size-4 text-neutral-500" /> Puan vermeyenler</p>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-neutral-500">Sohbet mesajları, başvuru yönetimi ve moderasyon şu an puan etkilemez.</p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Kulüp logosu (kırık görselde simge) */
export function ClubLogo({ src, name, className = "size-14 rounded-[16px]" }: { src?: string | null; name: string; className?: string }) {
  const [broken, setBroken] = React.useState(false);
  if (!src || broken) {
    return (
      <span className={`flex shrink-0 items-center justify-center bg-black/[0.04] text-[20px] font-semibold text-neutral-500 dark:bg-white/[0.07] dark:text-neutral-300 ${className}`}>
        {name.trim().charAt(0).toLocaleUpperCase("tr-TR") || <Users className="size-6" />}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" onError={() => setBroken(true)} className={`shrink-0 object-cover ${className}`} />;
}

/** Küçük yuvarlak avatar */
export function MiniAvatar({ src, name }: { src?: string | null; name?: string | null }) {
  const [broken, setBroken] = React.useState(false);
  return (
    <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-200 text-[12px] font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" onError={() => setBroken(true)} />
      ) : (
        (name || "?").trim().charAt(0).toLocaleUpperCase("tr-TR")
      )}
    </span>
  );
}
