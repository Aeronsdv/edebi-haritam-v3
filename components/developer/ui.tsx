"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export const nf = new Intl.NumberFormat("tr-TR");

export function formatDate(value: string | Date | null | undefined, withTime = false) {
  if (!value) return "—";
  const d = new Date(value);
  return d.toLocaleString("tr-TR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function formatRelative(value: string | Date | null | undefined) {
  if (!value) return "Hiç kullanılmadı";
  const diff = Date.now() - new Date(value).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "Az önce";
  if (min < 60) return `${min} dk önce`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} sa önce`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} gün önce`;
  return formatDate(value);
}

export function formatPrice(kurus: number) {
  if (!kurus) return "Ücretsiz";
  return `${(kurus / 100).toLocaleString("tr-TR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ₺/ay`;
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <section
      className={cn(
        "rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.06] dark:bg-white/[0.03] max-sm:p-5",
        className
      )}
    >
      {children}
    </section>
  );
}

export function SectionTitle({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-neutral-900 dark:text-white">{title}</h2>
        {description && <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Kota çubuğu: dinamik genişlik için satır içi stil yerine yerel <progress> kullanılır. */
export function Meter({ used, limit, label, hint }: { used: number; limit: number; label: string; hint?: string }) {
  const ratio = limit > 0 ? used / limit : 0;
  const tone = ratio >= 1 ? "red" : ratio >= 0.8 ? "amber" : "blue";
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{label}</span>
        <span className="text-sm tabular-nums text-neutral-500 dark:text-neutral-400">
          <span className="font-semibold text-neutral-900 dark:text-white">{nf.format(used)}</span> / {nf.format(limit)}
        </span>
      </div>
      <progress
        value={Math.min(used, limit)}
        max={Math.max(limit, 1)}
        aria-label={label}
        className={cn(
          "h-2 w-full appearance-none overflow-hidden rounded-full",
          "[&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-black/[0.06] dark:[&::-webkit-progress-bar]:bg-white/[0.08]",
          "[&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:transition-all",
          "[&::-moz-progress-bar]:rounded-full bg-black/[0.06] dark:bg-white/[0.08]",
          tone === "blue" && "[&::-webkit-progress-value]:bg-blue-500 [&::-moz-progress-bar]:bg-blue-500",
          tone === "amber" && "[&::-webkit-progress-value]:bg-amber-500 [&::-moz-progress-bar]:bg-amber-500",
          tone === "red" && "[&::-webkit-progress-value]:bg-red-500 [&::-moz-progress-bar]:bg-red-500"
        )}
      />
      {hint && <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">{hint}</p>}
    </div>
  );
}

export function Pill({ tone = "neutral", children }: { tone?: "neutral" | "blue" | "green" | "red" | "amber"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        tone === "neutral" && "bg-black/[0.05] text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300",
        tone === "blue" && "bg-blue-500/10 text-blue-600 dark:text-blue-400",
        tone === "green" && "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        tone === "red" && "bg-red-500/10 text-red-600 dark:text-red-400",
        tone === "amber" && "bg-amber-500/10 text-amber-700 dark:text-amber-400"
      )}
    >
      {children}
    </span>
  );
}

const TABS = [
  { href: "/gelistirici", label: "API anahtarları" },
  { href: "/gelistirici/plan", label: "Plan ve kullanım" },
  { href: "/gelistirici/dokuman", label: "Doküman" },
];

export function DeveloperHeader({ title, description }: { title: string; description: string }) {
  const pathname = usePathname();
  return (
    <header className="mb-8">
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">Geliştirici</p>
      <h1 className="mt-1 text-4xl font-semibold tracking-[-0.04em] text-neutral-900 dark:text-white sm:text-[44px]">{title}</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-neutral-500 dark:text-neutral-400">{description}</p>
      <nav className="no-scrollbar mt-6 inline-flex max-w-full overflow-x-auto rounded-full bg-black/[0.04] p-1 dark:bg-white/[0.06]" aria-label="Geliştirici sekmeleri">
        {TABS.map((t) => {
          const active = pathname === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition",
                active
                  ? "bg-white text-neutral-900 shadow-sm dark:bg-white/[0.12] dark:text-white"
                  : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

/** 30 günlük çubuk grafik için yüzde yükseklik sınıfları (Tailwind'in görebilmesi için sabit liste). */
const BAR_HEIGHTS = [
  "h-0", "h-[5%]", "h-[10%]", "h-[15%]", "h-[20%]", "h-[25%]", "h-[30%]", "h-[35%]", "h-[40%]", "h-[45%]",
  "h-[50%]", "h-[55%]", "h-[60%]", "h-[65%]", "h-[70%]", "h-[75%]", "h-[80%]", "h-[85%]", "h-[90%]", "h-[95%]", "h-full",
];

export function barHeightClass(value: number, max: number) {
  if (max <= 0 || value <= 0) return BAR_HEIGHTS[0];
  const step = Math.max(1, Math.round((value / max) * 20));
  return BAR_HEIGHTS[Math.min(step, 20)];
}

export const inputClass =
  "w-full rounded-xl border border-black/[0.08] bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-full bg-black/[0.05] px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-black/[0.08] disabled:opacity-50 dark:bg-white/[0.08] dark:text-neutral-200 dark:hover:bg-white/[0.12]";
