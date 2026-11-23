import { prisma } from "@/lib/prisma";
import { Hash } from "lucide-react";
import { AdminPageHeader, AdminPanel, AdminEmpty, AdminPager, AdminSearch } from "@/components/admin/ui";
import AdminDeleteButton from "@/components/admin/AdminDeleteButton";
import TagRenameButton from "./TagRenameButton";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 40;

export default async function TagsAdminPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; sort?: string }> }) {
  const sp = await searchParams;
  const q = sp.q?.trim().replace(/^#/, "") ?? "";
  const page = Math.max(1, parseInt(sp.page ?? "1") || 1);
  const sort = sp.sort === "new" ? "new" : sp.sort === "name" ? "name" : "popular";

  const where = q ? { name: { contains: q } } : {};
  const [total, tags] = await Promise.all([
    prisma.communityTag.count({ where }),
    prisma.communityTag.findMany({
      where,
      orderBy: sort === "new" ? { createdAt: "desc" } : sort === "name" ? { name: "asc" } : { useCount: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { posts: true } } },
    }),
  ]);
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const href = (p: number, s = sort) => `/admin/manage/tags?${new URLSearchParams({ ...(q ? { q } : {}), sort: s, page: String(p) })}`;

  const sorts = [
    { key: "popular", label: "En çok kullanılan" },
    { key: "new", label: "En yeni" },
    { key: "name", label: "A–Z" },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Etiketler"
        description="Topluluk gönderilerinde kullanılan etiketler. Yeniden adlandırabilir veya gereksiz/uygunsuz etiketleri kaldırabilirsiniz."
        actions={<AdminSearch placeholder="Etiket ara…" defaultValue={q} hidden={{ sort }} />}
      />
      <div className="mb-4 flex flex-wrap gap-1.5">
        {sorts.map((s) => (
          <a
            key={s.key}
            href={href(1, s.key)}
            className={`rounded-full px-3 py-1.5 text-[13px] font-medium ${sort === s.key ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-black/[0.04] dark:bg-white/[0.06]"}`}
          >
            {s.label}
          </a>
        ))}
      </div>
      <AdminPanel padded={false} title={`${total.toLocaleString("tr-TR")} etiket`}>
        {tags.length === 0 ? (
          <AdminEmpty icon={Hash} title="Etiket yok" text={q ? "Aramanızla eşleşen etiket bulunamadı." : undefined} />
        ) : (
          <ul className="grid divide-y divide-black/[0.05] dark:divide-white/[0.06] md:grid-cols-2 md:divide-y-0">
            {tags.map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-5 py-3 md:border-b md:border-black/[0.05] md:dark:border-white/[0.06]">
                <span className="flex size-8 items-center justify-center rounded-lg bg-black/[0.04] text-neutral-500 dark:bg-white/[0.06]">
                  <Hash className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium">{t.name}</p>
                  <p className="text-[12px] text-neutral-500">
                    {t._count.posts} gönderi · {t.createdAt.toLocaleDateString("tr-TR")}
                  </p>
                </div>
                <TagRenameButton id={t.id} name={t.name} />
                <AdminDeleteButton endpoint={`/api/admin/tags/${t.id}`} confirmText={`#${t.name} etiketi tüm gönderilerden kaldırılacak. Devam edilsin mi?`} />
              </li>
            ))}
          </ul>
        )}
        <AdminPager page={page} totalPages={totalPages} makeHref={(p) => href(p)} />
      </AdminPanel>
    </div>
  );
}
