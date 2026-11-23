import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, Compass, Eye, Info, ShieldCheck } from "lucide-react";

export const INFO_CARD = "border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]";

const PAGES = [
  { href: "/hakkimizda", label: "Hakkımızda", icon: Info },
  { href: "/misyonumuz", label: "Misyonumuz", icon: Compass },
  { href: "/vizyonumuz", label: "Vizyonumuz", icon: Eye },
  { href: "/gizlilik-politikasi", label: "Gizlilik", icon: ShieldCheck },
] as const;

export type InfoPageKey = (typeof PAGES)[number]["href"];

/** Bilgi sayfaları arasında geçiş (sunucu bileşeni, aktif sayfa prop ile) */
export function InfoNav({ active }: { active: InfoPageKey }) {
  return (
    <nav className="no-scrollbar -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" aria-label="Bilgi sayfaları">
      <div className="inline-flex rounded-[14px] bg-black/[0.04] p-1 dark:bg-white/[0.06]">
        {PAGES.map((p) => {
          const on = p.href === active;
          return (
            <Link
              key={p.href}
              href={p.href}
              aria-current={on ? "page" : undefined}
              className={`flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-3.5 text-[13.5px] font-medium transition-colors ${
                on
                  ? "bg-white text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-white/[0.14] dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              <p.icon className="size-4" />
              {p.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** Sayfa iskeleti: üst sekmeler + büyük başlık + içerik */
export function InfoShell({
  active,
  eyebrow = "Edebi Haritam",
  title,
  lead,
  children,
  wide = false,
}: {
  active: InfoPageKey;
  eyebrow?: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="pb-28">
      <section className="mx-auto max-w-[83rem] px-5 lg:px-6">
        <InfoNav active={active} />
        <header className={`mt-10 sm:mt-14 ${wide ? "" : "mx-auto max-w-3xl"}`}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">{eyebrow}</p>
          <h1 className="mt-2 text-balance text-[40px] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-[56px]">{title}</h1>
          {lead && <p className="mt-4 max-w-2xl text-pretty text-[19px] leading-relaxed text-neutral-500 dark:text-neutral-400">{lead}</p>}
        </header>
        <div className={`mt-12 ${wide ? "" : "mx-auto max-w-3xl"}`}>{children}</div>
      </section>
    </div>
  );
}

/** Okuma metni: rahat satır aralığı */
export function Prose({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-5 text-pretty text-[17px] leading-[1.75] text-neutral-700 dark:text-neutral-300 ${className}`}>{children}</div>
  );
}

/** Bölüm başlığı */
export function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-[28px] font-semibold tracking-[-0.03em] sm:text-[32px]">{title}</h2>
      {sub && <p className="mt-1 text-[16px] text-neutral-500 dark:text-neutral-400">{sub}</p>}
    </div>
  );
}

/** Simgeli ilke kartı */
export function PillarCard({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <div className={`rounded-[24px] p-6 ${INFO_CARD}`}>
      <span className="flex size-10 items-center justify-center rounded-full bg-black/[0.04] text-neutral-700 dark:bg-white/[0.07] dark:text-neutral-200">
        <Icon className="size-5" strokeWidth={1.75} />
      </span>
      <h3 className="mt-4 text-[19px] font-semibold tracking-[-0.02em]">{title}</h3>
      <p className="mt-2 text-pretty text-[15.5px] leading-relaxed text-neutral-600 dark:text-neutral-400">{children}</p>
    </div>
  );
}

/** Sayfa sonunda diğer bilgi sayfalarına geçiş */
export function InfoNext({ href, label, title }: { href: InfoPageKey | "/iletisim"; label: string; title: string }) {
  return (
    <Link href={href} className={`group mt-16 flex items-center justify-between gap-4 rounded-[24px] p-6 transition-shadow hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] ${INFO_CARD}`}>
      <div>
        <p className="text-[13px] text-neutral-500">{label}</p>
        <p className="mt-0.5 text-[20px] font-semibold tracking-[-0.02em]">{title}</p>
      </div>
      <span className="flex size-10 items-center justify-center rounded-full bg-neutral-900 text-white transition-transform group-hover:translate-x-0.5 dark:bg-white dark:text-neutral-900">
        <ArrowRight className="size-4" />
      </span>
    </Link>
  );
}
