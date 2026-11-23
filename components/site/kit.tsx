"use client";

/**
 * Sitenin herkese açık sayfaları için ortak arayüz parçaları.
 * Sade, Apple tarzı: büyük başlık, hap biçimli kontroller, yumuşak geçişler.
 */

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, X, LayoutGrid, List, Loader2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { pillBtn } from "./buttons";

/* ───────────── Sayfa iskeleti ───────────── */

export function PageShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto max-w-[83rem] px-5 pb-24 lg:px-6", className)}>{children}</div>;
}

export function PageHero({
  eyebrow,
  title,
  description,
  meta,
  children,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Başlığın yanında küçük bilgi (ör. toplam sayı) */
  meta?: React.ReactNode;
  /** Sağdaki eylemler */
  children?: React.ReactNode;
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-5 pb-8 pt-6 sm:flex-row sm:items-end sm:justify-between lg:pt-10"
    >
      <div className="max-w-3xl">
        {eyebrow && <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">{eyebrow}</p>}
        <h1 className="text-balance text-4xl font-semibold tracking-[-0.04em] sm:text-[56px] sm:leading-[1.02]">
          {title}
          {meta && <span className="ml-3 align-middle text-[20px] font-medium tracking-[-0.02em] text-neutral-400 sm:text-[26px]">{meta}</span>}
        </h1>
        {description && <p className="mt-3 max-w-2xl text-pretty text-[16px] leading-relaxed text-neutral-500 dark:text-neutral-400 sm:text-[17px]">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </motion.header>
  );
}

/* ───────────── Araç çubuğu ───────────── */

/** Kaydırınca üstte yapışan, cam efektli araç çubuğu. */
export function StickyToolbar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky top-[4.75rem] z-30 mb-6 lg:top-[5rem]">
      <div className="flex flex-col gap-2 rounded-[22px] border border-black/[0.06] bg-white/75 p-2 shadow-[0_8px_30px_rgba(0,0,0,0.04)] backdrop-blur-xl backdrop-saturate-[1.8] dark:border-white/[0.07] dark:bg-neutral-900/70 sm:flex-row sm:items-center">
        {children}
      </div>
    </div>
  );
}

/** Yazdıkça (gecikmeli) arayan arama alanı. */
export function LiveSearch({
  value,
  onChange,
  placeholder = "Ara…",
  delay = 350,
  busy,
  autoFocusKey = "/",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  delay?: number;
  busy?: boolean;
  /** Bu tuşa basınca alana odaklanır */
  autoFocusKey?: string | null;
}) {
  const [text, setText] = React.useState(value);
  const ref = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => setText(value), [value]);

  React.useEffect(() => {
    if (text === value) return;
    const t = setTimeout(() => onChange(text.trim()), delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  React.useEffect(() => {
    if (!autoFocusKey) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === autoFocusKey && !["INPUT", "TEXTAREA"].includes(el.tagName) && !el.isContentEditable) {
        // Komut paletiyle çakışmasın diye yalnızca bu sayfada aramaya odaklan
        e.preventDefault();
        e.stopImmediatePropagation();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [autoFocusKey]);

  return (
    <label className="relative flex h-11 min-w-0 shrink-0 items-center sm:flex-1 rounded-[16px] bg-black/[0.04] px-3.5 transition-colors focus-within:bg-black/[0.06] dark:bg-white/[0.06] dark:focus-within:bg-white/[0.09]">
      {busy ? <Loader2 className="size-[17px] shrink-0 animate-spin text-neutral-400" /> : <Search className="size-[17px] shrink-0 text-neutral-400" />}
      <input
        ref={ref}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onChange(text.trim());
          if (e.key === "Escape") {
            setText("");
            onChange("");
          }
        }}
        placeholder={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[15px] outline-none placeholder:text-neutral-400"
      />
      {text ? (
        <button
          type="button"
          onClick={() => {
            setText("");
            onChange("");
          }}
          className="flex size-6 items-center justify-center rounded-full bg-black/[0.08] text-neutral-500 hover:bg-black/[0.12] dark:bg-white/[0.12]"
          aria-label="Aramayı temizle"
        >
          <X className="size-3.5" />
        </button>
      ) : (
        autoFocusKey && <span className="kbd max-md:hidden">{autoFocusKey}</span>
      )}
    </label>
  );
}

/** iOS tarzı bölümlü seçici. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  layoutId,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: React.ReactNode; icon?: LucideIcon }[];
  layoutId: string;
  size?: "sm" | "md";
}) {
  return (
    <div className={cn("no-scrollbar inline-flex max-w-full shrink-0 overflow-x-auto rounded-[14px] bg-black/[0.04] p-1 dark:bg-white/[0.06]", size === "sm" && "rounded-xl")}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              "relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[10px] font-medium transition-colors",
              size === "md" ? "h-9 px-3.5 text-[13.5px]" : "h-7 px-2.5 text-[12.5px]",
              active ? "text-neutral-900 dark:text-white" : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
                className="absolute inset-0 rounded-[10px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-white/[0.14]"
              />
            )}
            <span className="relative flex items-center gap-1.5">
              {o.icon && <o.icon className="size-4" />}
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export type ViewMode = "grid" | "list";

/** Izgara / liste görünümü düğmesi; seçim tarayıcıda hatırlanır. */
export function useViewMode(key: string, initial: ViewMode = "grid") {
  const [mode, setMode] = React.useState<ViewMode>(initial);
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(`eh:view:${key}`);
      if (saved === "grid" || saved === "list") setMode(saved);
    } catch {}
  }, [key]);
  const update = (m: ViewMode) => {
    setMode(m);
    try {
      localStorage.setItem(`eh:view:${key}`, m);
    } catch {}
  };
  return [mode, update] as const;
}

export function ViewToggle({ value, onChange, layoutId }: { value: ViewMode; onChange: (v: ViewMode) => void; layoutId: string }) {
  return (
    <Segmented
      layoutId={layoutId}
      value={value}
      onChange={onChange}
      options={[
        { value: "grid", label: <span className="sr-only">Izgara</span>, icon: LayoutGrid },
        { value: "list", label: <span className="sr-only">Liste</span>, icon: List },
      ]}
    />
  );
}

/* ───────────── Durumlar ───────────── */

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center rounded-[28px] border border-dashed border-black/[0.08] px-6 py-20 text-center dark:border-white/[0.08]"
    >
      <span className="app-icon flex size-14 items-center justify-center rounded-[18px] bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
        <Icon className="size-7" strokeWidth={1.5} />
      </span>
      <p className="mt-4 text-[17px] font-semibold tracking-[-0.01em]">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[14px] text-neutral-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}

export function ErrorState({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-[28px] bg-red-500/[0.06] px-6 py-14 text-center">
      <p className="text-[15px] font-medium text-red-600 dark:text-red-400">{text}</p>
      {onRetry && (
        <button onClick={onRetry} className={cn(pillBtn.secondary, "mt-4")}>
          Tekrar dene
        </button>
      )}
    </div>
  );
}

/** Sonsuz kaydırma tetikleyicisi. */
export function LoadMoreSentinel({ onVisible, active, loading, label = "Yükleniyor…" }: { onVisible: () => void; active: boolean; loading: boolean; label?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const cb = React.useRef(onVisible);
  cb.current = onVisible;
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !active) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && cb.current(), { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [active, loading]);
  if (!active) return null;
  return (
    <div ref={ref} className="flex h-20 items-center justify-center text-[13px] text-neutral-400">
      {loading && (
        <span className="flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> {label}
        </span>
      )}
    </div>
  );
}

/* ───────────── Düğmeler ───────────── */

// Düğme sınıfları sunucu bileşenlerinde de kullanılabilsin diye ayrı dosyada (./buttons)
export { pillBtn };

export function ChipLink({ href, children, active }: { href: string; children: React.ReactNode; active?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "press inline-flex h-8 items-center rounded-full px-3.5 text-[13px] font-medium transition-colors",
        active ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-black/[0.04] text-neutral-600 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-300"
      )}
    >
      {children}
    </Link>
  );
}

/** Metinden markdown/HTML işaretlerini temizleyip kısa özet çıkarır. */
export function plainExcerpt(text?: string | null, max = 180) {
  if (!text) return "";
  const t = text
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_>`~\[\]()!|-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return t.length > max ? t.slice(0, max).replace(/\s\S*$/, "") + "…" : t;
}
