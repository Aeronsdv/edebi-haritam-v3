"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X, Check, ChevronDown, Loader2, Inbox, RefreshCw, type LucideIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/* ───────────── Düğme sınıfları ───────────── */

export const btn = {
  primary:
    "press inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-blue-600 px-4 text-[13.5px] font-medium text-white hover:bg-blue-500 disabled:opacity-50",
  secondary:
    "press inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-black/[0.05] px-4 text-[13.5px] font-medium text-neutral-800 hover:bg-black/[0.08] disabled:opacity-50 dark:bg-white/[0.08] dark:text-neutral-100 dark:hover:bg-white/[0.12]",
  ghost:
    "press inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-neutral-600 hover:bg-black/[0.05] hover:text-neutral-900 disabled:opacity-50 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white",
  danger:
    "press inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-red-500/10 px-4 text-[13.5px] font-medium text-red-600 hover:bg-red-500/15 disabled:opacity-50 dark:text-red-400",
  icon:
    "press inline-flex size-9 items-center justify-center rounded-full text-neutral-500 hover:bg-black/[0.05] hover:text-neutral-900 disabled:opacity-50 dark:hover:bg-white/[0.08] dark:hover:text-white",
};

export const inputCls =
  "h-10 w-full rounded-xl border border-black/[0.08] bg-white px-3.5 text-[14px] outline-none ring-blue-500/30 placeholder:text-neutral-400 focus:border-blue-500/50 focus:ring-4 dark:border-white/10 dark:bg-white/[0.04]";

/* ───────────── Sayfa başlığı ───────────── */

export function ListHeader({
  title,
  description,
  count,
  onRefresh,
  refreshing,
  children,
}: {
  title: string;
  description?: string;
  count?: number;
  onRefresh?: () => void;
  refreshing?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="flex items-baseline gap-3 text-3xl font-semibold tracking-[-0.035em] sm:text-[34px]">
          {title}
          {typeof count === "number" && (
            <span className="text-[20px] font-medium tracking-[-0.02em] text-neutral-400 tabular-nums">{count.toLocaleString("tr-TR")}</span>
          )}
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-[14.5px] text-neutral-500 dark:text-neutral-400">{description}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {onRefresh && (
          <button onClick={onRefresh} disabled={refreshing} className={btn.icon} title="Yenile" aria-label="Yenile">
            <RefreshCw className={cn("size-[17px]", refreshing && "animate-spin")} />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}

/* ───────────── İstatistik şeridi ───────────── */

export function StatStrip({ items }: { items: { label: string; value: number | string; icon?: LucideIcon; tone?: "default" | "warn" | "good" }[] }) {
  return (
    <div className="mb-4 grid grid-cols-2 overflow-hidden rounded-[20px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] sm:flex">
      {items.map((it, i) => (
        <div
          key={it.label}
          className={cn(
            "flex flex-1 items-center gap-3 px-5 py-4",
            i > 0 && "sm:border-l border-black/[0.05] dark:border-white/[0.06]",
            i >= 2 && "border-t sm:border-t-0",
            i % 2 === 1 && "border-l"
          )}
        >
          {it.icon && <it.icon className="size-[18px] shrink-0 text-neutral-400" strokeWidth={1.8} />}
          <div className="min-w-0">
            <div className="truncate text-[12.5px] text-neutral-500">{it.label}</div>
            <div
              className={cn(
                "text-[22px] font-semibold leading-tight tracking-[-0.03em] tabular-nums",
                it.tone === "warn" && "text-[#c77700] dark:text-[#ffb340]",
                it.tone === "good" && "text-[#1f8f47] dark:text-[#4cc98f]"
              )}
            >
              {typeof it.value === "number" ? it.value.toLocaleString("tr-TR") : it.value}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ───────────── Araç çubuğu ───────────── */

export function Toolbar({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mb-4 flex flex-col gap-2 md:flex-row md:items-center", className)}>{children}</div>;
}

export function SearchField({
  value,
  onChange,
  placeholder = "Ara…",
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label className={cn("relative block flex-1", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onChange("")}
        placeholder={placeholder}
        className={cn(inputCls, "rounded-full pl-10 pr-9")}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-black/[0.06] text-neutral-500 hover:text-neutral-900 dark:bg-white/10 dark:hover:text-white"
          aria-label="Aramayı temizle"
        >
          <X className="size-3.5" />
        </button>
      )}
    </label>
  );
}

export type MenuOption = { value: string; label: string; hint?: string };

/** Anında uygulanan tek seçimli açılır menü (filtre/sıralama). */
export function FilterMenu({
  label,
  icon: Icon,
  value,
  options,
  onChange,
  defaultValue = "",
  searchable,
}: {
  label: string;
  icon?: LucideIcon;
  value: string;
  options: MenuOption[];
  onChange: (v: string) => void;
  defaultValue?: string;
  searchable?: boolean;
}) {
  const [q, setQ] = React.useState("");
  const current = options.find((o) => o.value === value);
  const active = value !== defaultValue;
  const shown = searchable && q ? options.filter((o) => o.label.toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr"))) : options;

  return (
    <DropdownMenu onOpenChange={(o) => !o && setQ("")}>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-medium outline-none transition-colors",
            active
              ? "border-blue-600/30 bg-blue-600/[0.07] text-blue-700 dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-300"
              : "border-black/[0.08] bg-white text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200 dark:hover:bg-white/[0.07]"
          )}
        >
          {Icon && <Icon className="size-4 opacity-70" />}
          <span className="max-w-[160px] truncate">{active && current ? current.label : label}</span>
          <ChevronDown className="size-3.5 opacity-60" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className="max-h-80 w-60 overflow-y-auto rounded-2xl p-1.5">
        <DropdownMenuLabel className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-400">{label}</DropdownMenuLabel>
        {searchable && (
          <div className="px-1 pb-1" onKeyDown={(e) => e.stopPropagation()}>
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ara…"
              className="h-8 w-full rounded-lg bg-black/[0.04] px-2.5 text-[13px] outline-none dark:bg-white/[0.06]"
            />
          </div>
        )}
        {shown.map((o) => (
          <DropdownMenuItem key={o.value} onClick={() => onChange(o.value)} className="gap-2 rounded-lg px-2.5 py-2 text-[13.5px]">
            <span className="flex-1 truncate">{o.label}</span>
            {o.hint && <span className="text-[12px] text-neutral-400">{o.hint}</span>}
            {o.value === value && <Check className="size-4 text-blue-600 dark:text-blue-400" />}
          </DropdownMenuItem>
        ))}
        {shown.length === 0 && <p className="px-2.5 py-3 text-[13px] text-neutral-500">Sonuç yok</p>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** iOS tarzı segment kontrol. */
export function Segmented({
  value,
  options,
  onChange,
  layoutId,
}: {
  value: string;
  options: MenuOption[];
  onChange: (v: string) => void;
  layoutId: string;
}) {
  return (
    <div className="inline-flex shrink-0 rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.07]">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "relative rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors",
            o.value === value ? "text-neutral-900 dark:text-white" : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400"
          )}
        >
          {o.value === value && (
            <motion.span
              layoutId={layoutId}
              className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-white/[0.14]"
              transition={{ type: "spring", stiffness: 500, damping: 38 }}
            />
          )}
          <span className="relative whitespace-nowrap">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ───────────── Liste ───────────── */

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label?: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label ?? "Seç"}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={cn(
        "flex size-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-all",
        checked ? "border-blue-600 bg-blue-600 dark:border-blue-500 dark:bg-blue-500" : "border-neutral-300 hover:border-neutral-400 dark:border-neutral-600"
      )}
    >
      <AnimatePresence>
        {checked && (
          <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ type: "spring", stiffness: 600, damping: 30 }}>
            <Check className="size-3.5 text-white" strokeWidth={3.2} />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

export function ListPanel({ children, header, footer }: { children: React.ReactNode; header?: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
      {header && (
        <div className="flex items-center gap-3 border-b border-black/[0.05] px-4 py-2.5 text-[12.5px] text-neutral-500 dark:border-white/[0.06]">{header}</div>
      )}
      {children}
      {footer}
    </div>
  );
}

// Mobil ızgara: seçim kutusu/küçük görsel sayısına göre sütunlar ve eylemlerin sütunu
const ROW_COLS = ["grid-cols-[minmax(0,1fr)]", "grid-cols-[auto_minmax(0,1fr)]", "grid-cols-[auto_auto_minmax(0,1fr)]"];
const ROW_ACTION_COL = ["col-start-1", "col-start-2", "col-start-3"];

export function ListRow({
  selected,
  onSelect,
  leading,
  title,
  badges,
  meta,
  actions,
  href,
}: {
  selected?: boolean;
  onSelect?: () => void;
  leading?: React.ReactNode;
  title: React.ReactNode;
  badges?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  href?: string;
}) {
  // Mobilde satır ızgaraya döner: eylemler sağda yer kaplamak yerine
  // metnin altında, metinle aynı hizada ikinci satıra iner.
  const lead = (onSelect ? 1 : 0) + (leading ? 1 : 0);
  return (
    <div
      className={cn(
        ROW_COLS[lead],
        "group grid items-center gap-x-3.5 border-b border-black/[0.04] px-4 py-3 transition-colors last:border-b-0 dark:border-white/[0.05] sm:flex",
        selected ? "bg-blue-600/[0.05] dark:bg-blue-400/[0.07]" : "hover:bg-black/[0.02] dark:hover:bg-white/[0.025]"
      )}
    >
      {onSelect && <Checkbox checked={!!selected} onChange={onSelect} />}
      {leading}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {href ? (
            <Link href={href} className="truncate text-[14.5px] font-medium tracking-[-0.01em] hover:underline">
              {title}
            </Link>
          ) : (
            <span className="truncate text-[14.5px] font-medium tracking-[-0.01em]">{title}</span>
          )}
          {badges}
        </div>
        {meta && <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-neutral-500">{meta}</div>}
      </div>
      {actions && (
        <div
          className={cn(ROW_ACTION_COL[lead], "flex shrink-0 flex-wrap items-center gap-1 opacity-80 transition-opacity group-hover:opacity-100 max-sm:-ml-2 max-sm:mt-1.5 max-sm:opacity-100")}
        >
          {actions}
        </div>
      )}
    </div>
  );
}

/** Baş harf veya görsel ile küçük kare/yuvarlak avatar. */
export function Thumb({ src, text, round, className }: { src?: string | null; text?: string; round?: boolean; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className={cn("size-10 shrink-0 object-cover", round ? "rounded-full" : "rounded-[10px]", className)} />
  ) : (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center bg-black/[0.05] text-[14px] font-semibold text-neutral-500 dark:bg-white/[0.07] dark:text-neutral-300",
        round ? "rounded-full" : "rounded-[10px]",
        className
      )}
    >
      {(text ?? "?").charAt(0).toLocaleUpperCase("tr")}
    </span>
  );
}

export function Pill({ children, tone = "neutral", icon: Icon }: { children: React.ReactNode; tone?: "neutral" | "warn" | "good" | "bad" | "accent"; icon?: LucideIcon }) {
  const tones = {
    neutral: "bg-black/[0.05] text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300",
    warn: "bg-[#ff9f0a]/12 text-[#b86e00] dark:text-[#ffb340]",
    good: "bg-[#30d158]/12 text-[#1f8f47] dark:text-[#4cc98f]",
    bad: "bg-red-500/10 text-red-600 dark:text-red-400",
    accent: "bg-blue-600/10 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium", tones[tone])}>
      {Icon && <Icon className="size-3" />}
      {children}
    </span>
  );
}

export function LoadingState({ text = "Yükleniyor…" }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-[13.5px] text-neutral-500">
      <Loader2 className="size-6 animate-spin text-neutral-400" />
      {text}
    </div>
  );
}

export function EmptyState({ title, text, icon: Icon = Inbox, action }: { title: string; text?: string; icon?: LucideIcon; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
        <Icon className="size-6" strokeWidth={1.6} />
      </span>
      <p className="mt-3 text-[15px] font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[13px] text-neutral-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ───────────── Toplu işlem çubuğu ───────────── */

export function BulkBar({ count, onClear, children }: { count: number; onClear: () => void; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          initial={{ y: 80, opacity: 0, x: "-50%" }}
          animate={{ y: 0, opacity: 1, x: "-50%" }}
          exit={{ y: 80, opacity: 0, x: "-50%" }}
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="fixed bottom-[8.75rem] left-1/2 z-[80] flex items-center gap-2 rounded-full bg-neutral-900 py-1.5 pl-4 pr-1.5 text-white shadow-[0_20px_50px_-12px_rgb(0_0_0/0.5)] lg:bottom-6"
        >
          <span className="whitespace-nowrap text-[13.5px] font-medium tabular-nums">{count} seçili</span>
          <span className="mx-1 h-5 w-px bg-white/15" />
          {children}
          <button onClick={onClear} className="flex size-8 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white" aria-label="Seçimi temizle">
            <X className="size-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export const bulkBtn =
  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium hover:bg-white/10 disabled:opacity-50";

/* ───────────── Yan panel (düzenleme formları için) ───────────── */

export function SidePanel({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[90] bg-black/25 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="fixed inset-y-2 right-2 z-[91] flex w-[min(480px,calc(100vw-1rem))] flex-col overflow-hidden rounded-[26px] border border-black/[0.08] bg-white shadow-[0_30px_80px_-20px_rgb(0_0_0/0.4)] dark:border-white/10 dark:bg-neutral-900"
            initial={{ x: "105%" }}
            animate={{ x: 0 }}
            exit={{ x: "105%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
          >
            <header className="flex items-start justify-between gap-4 border-b border-black/[0.06] px-6 py-5 dark:border-white/[0.07]">
              <div className="min-w-0">
                <h2 className="truncate text-[19px] font-semibold tracking-[-0.02em]">{title}</h2>
                {description && <p className="mt-0.5 text-[13px] text-neutral-500">{description}</p>}
              </div>
              <button onClick={onClose} className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 hover:text-neutral-900 dark:bg-white/[0.08] dark:hover:text-white" aria-label="Kapat">
                <X className="size-4" />
              </button>
            </header>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">{children}</div>
            {footer && <footer className="flex items-center justify-end gap-2 border-t border-black/[0.06] px-6 py-4 dark:border-white/[0.07]">{footer}</footer>}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/** Etiketli form alanı. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[12px] text-neutral-500">{hint}</span>}
    </label>
  );
}
