import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Smile } from "lucide-react";
import { AdminPageHeader, AdminPanel, AdminEmpty, AdminPager } from "@/components/admin/ui";
import AdminDeleteButton from "@/components/admin/AdminDeleteButton";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 48;

export default async function MediaAdminPage({ searchParams }: { searchParams: Promise<{ kind?: string; page?: string }> }) {
  const sp = await searchParams;
  const kind = sp.kind === "gif" ? "gif" : "sticker";
  const page = Math.max(1, parseInt(sp.page ?? "1") || 1);
  const userSelect = { select: { id: true, name: true } } as const;

  const [stickerCount, gifCount] = await Promise.all([prisma.userCustomSticker.count(), prisma.userCustomGif.count()]);

  const items =
    kind === "sticker"
      ? (
          await prisma.userCustomSticker.findMany({
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
            include: { user: userSelect },
          })
        ).map((s) => ({ id: s.id, url: s.url, label: s.name, user: s.user, createdAt: s.createdAt }))
      : (
          await prisma.userCustomGif.findMany({
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
            include: { user: userSelect },
          })
        ).map((g) => ({ id: g.id, url: g.previewUrl || g.url, label: g.title, user: g.user, createdAt: g.createdAt }));

  const total = kind === "sticker" ? stickerCount : gifCount;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div>
      <AdminPageHeader title="Sticker & GIF" description="Kullanıcıların yorumlarda kullanmak için kaydettiği özel sticker ve GIF'ler. Uygunsuz olanları kaldırın." />

      <div className="mb-4 inline-flex rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.07]">
        {[
          { key: "sticker", label: `Sticker (${stickerCount})` },
          { key: "gif", label: `GIF (${gifCount})` },
        ].map((t) => (
          <Link
            key={t.key}
            href={`/admin/manage/media?kind=${t.key}`}
            className={`rounded-full px-4 py-1.5 text-[13px] font-medium ${kind === t.key ? "bg-white shadow-sm dark:bg-white/[0.14]" : "text-neutral-500"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <AdminPanel padded={false}>
        {items.length === 0 ? (
          <AdminEmpty icon={Smile} title="Kayıt yok" text="Bu türde kullanıcı yüklemesi bulunmuyor." />
        ) : (
          <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {items.map((m) => (
              <li key={m.id} className="group overflow-hidden rounded-2xl border border-black/[0.06] dark:border-white/[0.07]">
                <div className="relative flex aspect-square items-center justify-center bg-[repeating-conic-gradient(#0000000a_0_25%,transparent_0_50%)] bg-[length:16px_16px] p-3 dark:bg-[repeating-conic-gradient(#ffffff0a_0_25%,transparent_0_50%)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={m.label ?? ""} loading="lazy" className="max-h-full max-w-full object-contain" />
                  <div className="absolute right-1.5 top-1.5 rounded-full bg-white/90 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 dark:bg-neutral-900/90">
                    <AdminDeleteButton endpoint={`/api/admin/media/${kind}/${m.id}`} confirmText="Bu dosya kaydı silinsin mi?" />
                  </div>
                </div>
                <div className="px-3 py-2">
                  <p className="truncate text-[12.5px] font-medium">{m.label || "Adsız"}</p>
                  <Link href={`/admin/manage/users/${m.user.id}`} className="block truncate text-[11.5px] text-neutral-500 hover:underline">
                    {m.user.name ?? "İsimsiz"} · {m.createdAt.toLocaleDateString("tr-TR")}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
        <AdminPager page={page} totalPages={totalPages} makeHref={(p) => `/admin/manage/media?kind=${kind}&page=${p}`} />
      </AdminPanel>
    </div>
  );
}
