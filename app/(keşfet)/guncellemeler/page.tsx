import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Pin, Sparkles, ChevronRight } from "lucide-react";
import type { UpdateCategory } from "@prisma/client";
import { PageShell, PageHero } from "@/components/site/kit";

export const dynamic = "force-dynamic";

const CATEGORIES: { value: UpdateCategory | ""; label: string }[] = [
  { value: "", label: "Tümü" },
  { value: "FEATURE", label: "Yeni özellik" },
  { value: "IMPROVEMENT", label: "İyileştirme" },
  { value: "DESIGN", label: "Tasarım" },
  { value: "BUGFIX", label: "Düzeltme" },
  { value: "PERFORMANCE", label: "Performans" },
  { value: "SECURITY", label: "Güvenlik" },
  { value: "CONTENT", label: "İçerik" },
];
const LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label])) as Record<string, string>;

const excerptOf = (u: { excerpt: string | null; content: string }) => {
  const t = (u.excerpt || u.content).replace(/[#*`>_\[\]()|-]/g, " ").replace(/\s+/g, " ").trim();
  return t.length > 220 ? t.slice(0, 220).replace(/\s\S*$/, "") + "…" : t;
};

export default async function GuncellemelerPage({ searchParams }: { searchParams: Promise<{ tur?: string }> }) {
  const { tur } = await searchParams;
  const category = CATEGORIES.some((c) => c.value && c.value === tur) ? (tur as UpdateCategory) : undefined;

  const updates = await prisma.siteUpdate.findMany({
    where: { isPublished: true, ...(category ? { category } : {}) },
    orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
    take: 100,
    select: { id: true, slug: true, title: true, excerpt: true, content: true, category: true, version: true, isPinned: true, publishedAt: true, createdAt: true },
  });

  // Aylara göre grupla (sabitlenenler en üstte ayrı)
  const pinned = updates.filter((u) => u.isPinned);
  const groups = new Map<string, typeof updates>();
  updates
    .filter((u) => !u.isPinned)
    .forEach((u) => {
      const d = u.publishedAt ?? u.createdAt;
      const key = d.toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
      groups.set(key, [...(groups.get(key) ?? []), u]);
    });
  const latest = updates.find((u) => u.version)?.version;

  const Entry = ({ u }: { u: (typeof updates)[number] }) => (
    <li className="relative pl-8 sm:pl-10">
      <span className="absolute left-0 top-2 flex size-[15px] items-center justify-center rounded-full border-2 border-white bg-blue-600 ring-4 ring-blue-600/10 dark:border-neutral-950" />
      <Link href={`/guncellemeler/${u.slug}`} className="group block rounded-[22px] border border-black/[0.06] bg-white p-5 transition-colors hover:border-black/[0.12] dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:border-white/[0.14] sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
          {u.version && <span className="rounded-full bg-neutral-900 px-2.5 py-0.5 font-semibold tabular-nums text-white dark:bg-white dark:text-neutral-900">v{u.version}</span>}
          <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 font-medium text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300">{LABEL[u.category] ?? "Diğer"}</span>
          {u.isPinned && (
            <span className="flex items-center gap-1 text-neutral-500">
              <Pin className="size-3.5" /> Sabit
            </span>
          )}
          <time className="ml-auto text-neutral-500">{(u.publishedAt ?? u.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}</time>
        </div>
        <h2 className="mt-3 text-balance text-[21px] font-semibold leading-snug tracking-[-0.02em] group-hover:underline">{u.title}</h2>
        <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">{excerptOf(u)}</p>
        <span className="mt-4 inline-flex items-center gap-1 text-[14px] font-medium text-blue-600 dark:text-blue-400">
          Ayrıntılar <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </Link>
    </li>
  );

  return (
    <PageShell>
      <PageHero
        eyebrow="Keşfet"
        title="Yenilikler"
        meta={latest ? `v${latest}` : undefined}
        description="Edebî Haritam'a gelen yeni özellikler, iyileştirmeler ve düzeltmeler."
      />

      <div className="no-scrollbar -mx-5 -mt-2 mb-10 flex gap-2 overflow-x-auto px-5 lg:-mx-6 lg:px-6">
        {CATEGORIES.map((c) => {
          const on = (category ?? "") === c.value;
          return (
            <Link
              key={c.value || "all"}
              href={c.value ? `/guncellemeler?tur=${c.value}` : "/guncellemeler"}
              className={`press flex h-9 shrink-0 items-center rounded-full px-4 text-[13.5px] font-medium ${on ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-black/[0.04] text-neutral-600 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-300"}`}
            >
              {c.label}
            </Link>
          );
        })}
      </div>

      {updates.length === 0 ? (
        <div className="flex flex-col items-center rounded-[28px] border border-dashed border-black/[0.08] px-6 py-20 text-center dark:border-white/[0.08]">
          <Sparkles className="size-8 text-neutral-400" strokeWidth={1.5} />
          <p className="mt-3 text-[17px] font-semibold">Bu türde güncelleme yok</p>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl">
          {pinned.length > 0 && (
            <section className="mb-12">
              <h3 className="mb-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-neutral-500">Öne çıkanlar</h3>
              <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-black/[0.08] dark:before:bg-white/[0.1]">
                {pinned.map((u) => (
                  <Entry key={u.id} u={u} />
                ))}
              </ol>
            </section>
          )}
          {[...groups.entries()].map(([month, list]) => (
            <section key={month} className="mb-12">
              <h3 className="mb-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-neutral-500">{month}</h3>
              <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-black/[0.08] dark:before:bg-white/[0.1]">
                {list.map((u) => (
                  <Entry key={u.id} u={u} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </PageShell>
  );
}
