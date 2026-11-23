import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { Star } from "lucide-react";
import { AdminPageHeader, AdminPanel, AdminEmpty, AdminPager, AdminSearch } from "@/components/admin/ui";
import AdminDeleteButton from "@/components/admin/AdminDeleteButton";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 25;

function Avatar({ src, name }: { src: string | null; name: string | null }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="size-7 rounded-full object-cover" />
  ) : (
    <span className="flex size-7 items-center justify-center rounded-full bg-neutral-200 text-[11px] font-semibold dark:bg-white/10">{(name ?? "?").charAt(0)}</span>
  );
}

export default async function ReviewsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; rating?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = Math.max(1, parseInt(sp.page ?? "1") || 1);
  const rating = sp.rating ? parseInt(sp.rating) : undefined;

  const where: Prisma.UserReviewWhereInput = {
    ...(q
      ? {
          OR: [
            { content: { contains: q } },
            { reviewer: { name: { contains: q } } },
            { user: { name: { contains: q } } },
          ],
        }
      : {}),
    ...(rating ? { rating } : {}),
  };

  const [total, reviews, avg] = await Promise.all([
    prisma.userReview.count({ where }),
    prisma.userReview.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        reviewer: { select: { id: true, name: true, image: true } },
        user: { select: { id: true, name: true, image: true } },
      },
    }),
    prisma.userReview.aggregate({ _avg: { rating: true } }),
  ]);
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const href = (p: number, r = rating) =>
    `/admin/manage/reviews?${new URLSearchParams({ ...(q ? { q } : {}), ...(r ? { rating: String(r) } : {}), page: String(p) })}`;

  return (
    <div>
      <AdminPageHeader
        title="Profil Yorumları"
        description={`Kullanıcıların birbirinin profiline bıraktığı değerlendirmeler. Ortalama puan: ${(avg._avg.rating ?? 0).toFixed(1)} / 5`}
        actions={<AdminSearch placeholder="Yorum veya kullanıcı ara…" defaultValue={q} hidden={rating ? { rating: String(rating) } : undefined} />}
      />

      <div className="mb-4 flex flex-wrap gap-1.5">
        <Link href={href(1, undefined)} className={`rounded-full px-3 py-1.5 text-[13px] font-medium ${!rating ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-black/[0.04] dark:bg-white/[0.06]"}`}>
          Tümü
        </Link>
        {[5, 4, 3, 2, 1].map((r) => (
          <Link key={r} href={href(1, r)} className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-medium ${rating === r ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-black/[0.04] dark:bg-white/[0.06]"}`}>
            {r} <Star className="size-3.5 fill-current" />
          </Link>
        ))}
      </div>

      <AdminPanel padded={false} title={`${total.toLocaleString("tr-TR")} yorum`}>
        {reviews.length === 0 ? (
          <AdminEmpty icon={Star} title="Yorum bulunamadı" text={q ? "Aramanızı değiştirmeyi deneyin." : "Henüz profil yorumu yok."} />
        ) : (
          <ul className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {reviews.map((r) => (
              <li key={r.id} className="flex gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[13px]">
                    <Link href={`/admin/manage/users/${r.reviewer.id}`} className="flex items-center gap-2 font-medium hover:underline">
                      <Avatar src={r.reviewer.image} name={r.reviewer.name} /> {r.reviewer.name ?? "İsimsiz"}
                    </Link>
                    <span className="text-neutral-400">→</span>
                    <Link href={`/admin/manage/users/${r.user.id}`} className="flex items-center gap-2 font-medium hover:underline">
                      <Avatar src={r.user.image} name={r.user.name} /> {r.user.name ?? "İsimsiz"}
                    </Link>
                    <span className="ml-1 inline-flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`size-3.5 ${i < r.rating ? "fill-current" : "opacity-25"}`} />
                      ))}
                    </span>
                    <span className="text-[12px] text-neutral-400">{r.createdAt.toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-neutral-700 dark:text-neutral-300">{r.content}</p>
                </div>
                <AdminDeleteButton endpoint={`/api/admin/reviews/${r.id}`} confirmText="Bu yorumu kalıcı olarak silmek istiyor musunuz?" />
              </li>
            ))}
          </ul>
        )}
        <AdminPager page={page} totalPages={totalPages} makeHref={(p) => href(p)} />
      </AdminPanel>
    </div>
  );
}
