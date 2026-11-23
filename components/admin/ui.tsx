import * as React from "react";
import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Yönetim sayfası başlığı: büyük başlık, açıklama ve sağda eylemler. */
export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-[34px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[14.5px] text-neutral-500 dark:text-neutral-400">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Sade kart kabı. */
export function AdminPanel({
  title,
  description,
  action,
  className,
  children,
  padded = true,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
  padded?: boolean;
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]",
        className
      )}
    >
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-black/[0.05] px-5 py-3.5 dark:border-white/[0.06]">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>}
            {description && <p className="text-[12.5px] text-neutral-500">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn(padded && "p-5")}>{children}</div>
    </section>
  );
}

/** Tek sayı gösteren istatistik kartı. */
export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  href,
  trend,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  hint?: string;
  href?: string;
  trend?: { value: number; label?: string };
}) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-neutral-500">{label}</span>
        <Icon className="size-[18px] text-neutral-400" strokeWidth={1.8} />
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <span className="text-[30px] font-semibold leading-none tracking-[-0.035em] tabular-nums">
          {typeof value === "number" ? value.toLocaleString("tr-TR") : value}
        </span>
        {trend && (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11.5px] font-medium tabular-nums",
              trend.value > 0
                ? "bg-[#30d158]/12 text-[#1f8f47] dark:text-[#4cc98f]"
                : trend.value < 0
                  ? "bg-red-500/10 text-red-600 dark:text-red-400"
                  : "bg-black/[0.04] text-neutral-500 dark:bg-white/[0.06]"
            )}
          >
            {trend.value > 0 ? "+" : ""}
            {trend.value}
            {trend.label ? ` ${trend.label}` : ""}
          </span>
        )}
      </div>
      {hint && <p className="mt-2 text-[12px] text-neutral-500">{hint}</p>}
    </>
  );
  const cls =
    "block rounded-[20px] border border-black/[0.06] bg-white p-4 transition-shadow dark:border-white/[0.07] dark:bg-white/[0.03]";
  return href ? (
    <Link href={href} className={cn(cls, "hover:shadow-[var(--shadow-soft)]")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Listelerde boş durum. */
export function AdminEmpty({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
        <Icon className="size-6" strokeWidth={1.6} />
      </span>
      <p className="mt-3 text-[15px] font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[13px] text-neutral-500">{text}</p>}
    </div>
  );
}

/** Liste satırı bağlantısı (ok ile). */
export function RowLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-black/[0.035] dark:hover:bg-white/[0.04]"
    >
      <div className="min-w-0 flex-1">{children}</div>
      <ChevronRight className="size-4 shrink-0 text-neutral-300 transition-transform group-hover:translate-x-0.5 dark:text-neutral-600" />
    </Link>
  );
}

/** Basit sayfalama (searchParams tabanlı). */
export function AdminPager({
  page,
  totalPages,
  makeHref,
}: {
  page: number;
  totalPages: number;
  makeHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-black/[0.05] px-5 py-3 text-[13px] dark:border-white/[0.06]">
      <span className="text-neutral-500">
        Sayfa {page} / {totalPages}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={makeHref(page - 1)} className="rounded-full bg-black/[0.04] px-3 py-1.5 font-medium hover:bg-black/[0.07] dark:bg-white/[0.06] dark:hover:bg-white/[0.1]">
            Önceki
          </Link>
        )}
        {page < totalPages && (
          <Link href={makeHref(page + 1)} className="rounded-full bg-black/[0.04] px-3 py-1.5 font-medium hover:bg-black/[0.07] dark:bg-white/[0.06] dark:hover:bg-white/[0.1]">
            Sonraki
          </Link>
        )}
      </div>
    </div>
  );
}

/** searchParams tabanlı arama kutusu (sunucu formu, JS gerektirmez). */
export function AdminSearch({ placeholder, defaultValue, hidden }: { placeholder: string; defaultValue?: string; hidden?: Record<string, string> }) {
  return (
    <form className="relative w-full sm:w-72">
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <input
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="h-10 w-full rounded-full border border-black/[0.08] bg-white px-4 text-[13.5px] outline-none ring-blue-500/30 placeholder:text-neutral-400 focus:ring-4 dark:border-white/10 dark:bg-white/[0.04]"
      />
    </form>
  );
}
