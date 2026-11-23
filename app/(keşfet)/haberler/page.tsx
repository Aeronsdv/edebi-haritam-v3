import { prisma } from "@/lib/prisma";
import Link from "next/link";
import Image from "next/image";
import { Newspaper, X } from "lucide-react";
import { PageShell, PageHero } from "@/components/site/kit";

export const dynamic = "force-dynamic";

const fmt = (d: Date) => new Date(d).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
const excerpt = (s: string, n = 180) => {
  const t = s.replace(/[#*`>_\[\]()!-]/g, " ").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + "…" : t;
};
const tagsOf = (s: string) => s.split(",").map((t) => t.trim()).filter(Boolean);

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ etiket?: string }> }) {
  const { etiket } = await searchParams;
  const all = await prisma.news.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
    include: { author: { select: { name: true, email: true } } },
  });
  const news = etiket ? all.filter((n) => tagsOf(n.tags).some((t) => t.toLocaleLowerCase("tr") === etiket.toLocaleLowerCase("tr"))) : all;

  // En çok kullanılan etiketler
  const tagCount = new Map<string, number>();
  all.forEach((n) => tagsOf(n.tags).forEach((t) => tagCount.set(t, (tagCount.get(t) ?? 0) + 1)));
  const topTags = [...tagCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t]) => t);

  const [featured, ...rest] = news;
  const author = (a: { name: string | null; email: string | null }) => a.name || (a.email ? a.email.split("@")[0] : "Editör");

  return (
    <PageShell>
      <PageHero eyebrow="Keşfet" title="Haberler" description="Edebiyat dünyasından gelişmeler, etkinlikler ve Edebî Haritam'dan duyurular." />

      {topTags.length > 0 && (
        <div className="no-scrollbar -mx-5 -mt-2 mb-8 flex gap-2 overflow-x-auto px-5 lg:-mx-6 lg:px-6">
          <Link
            href="/haberler"
            className={`press flex h-9 shrink-0 items-center rounded-full px-4 text-[13.5px] font-medium ${!etiket ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-black/[0.04] text-neutral-600 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-300"}`}
          >
            Tümü
          </Link>
          {topTags.map((t) => {
            const on = etiket?.toLocaleLowerCase("tr") === t.toLocaleLowerCase("tr");
            return (
              <Link
                key={t}
                href={on ? "/haberler" : `/haberler?etiket=${encodeURIComponent(t)}`}
                className={`press flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium ${on ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-black/[0.04] text-neutral-600 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-300"}`}
              >
                #{t} {on && <X className="size-3.5" />}
              </Link>
            );
          })}
        </div>
      )}

      {!featured ? (
        <div className="flex flex-col items-center rounded-[28px] border border-dashed border-black/[0.08] px-6 py-20 text-center dark:border-white/[0.08]">
          <Newspaper className="size-8 text-neutral-400" strokeWidth={1.5} />
          <p className="mt-3 text-[17px] font-semibold">{etiket ? "Bu etikette haber yok" : "Henüz haber yok"}</p>
          <p className="mt-1 text-[14px] text-neutral-500">Yeni haberler eklendiğinde burada görünecek.</p>
        </div>
      ) : (
        <>
          {/* Öne çıkan */}
          <Link href={`/haberler/${featured.slug}`} className="group mb-12 grid overflow-hidden rounded-[28px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] lg:grid-cols-[1.4fr_1fr]">
            <div className="relative aspect-[16/10] overflow-hidden bg-neutral-200 dark:bg-white/[0.05] lg:aspect-auto lg:min-h-[400px]">
              {featured.image ? (
                <Image src={featured.image} alt={featured.title} fill priority sizes="(max-width: 1024px) 100vw, 60vw" className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]" />
              ) : (
                <Newspaper className="absolute inset-0 m-auto size-12 text-neutral-400" strokeWidth={1.2} />
              )}
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-10">
              <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">{tagsOf(featured.tags)[0] || "Haber"}</p>
              <h2 className="mt-2 text-balance text-3xl font-semibold leading-tight tracking-[-0.03em] sm:text-[38px]">{featured.title}</h2>
              <p className="mt-4 line-clamp-4 text-[16px] leading-relaxed text-neutral-600 dark:text-neutral-400">{excerpt(featured.content, 260)}</p>
              <p className="mt-6 text-[13.5px] text-neutral-500">
                {author(featured.author)} · {fmt(featured.createdAt)}
              </p>
            </div>
          </Link>

          {rest.length > 0 && (
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((n) => (
                <Link key={n.id} href={`/haberler/${n.slug}`} className="group block">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[22px] bg-neutral-200 dark:bg-white/[0.05]">
                    {n.image ? (
                      <Image src={n.image} alt={n.title} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]" />
                    ) : (
                      <Newspaper className="absolute inset-0 m-auto size-10 text-neutral-400" strokeWidth={1.2} />
                    )}
                  </div>
                  <p className="mt-4 text-[12.5px] font-semibold uppercase tracking-[0.08em] text-neutral-500">{tagsOf(n.tags)[0] || "Haber"}</p>
                  <h3 className="mt-1 line-clamp-2 text-[20px] font-semibold leading-snug tracking-[-0.02em] group-hover:underline">{n.title}</h3>
                  <p className="mt-2 line-clamp-2 text-[14.5px] leading-relaxed text-neutral-500">{excerpt(n.content, 140)}</p>
                  <p className="mt-3 text-[13px] text-neutral-400">{fmt(n.createdAt)}</p>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </PageShell>
  );
}
