"use client";

import Link from "next/link";
import { objectY } from "@/lib/tw";
import { motion } from "framer-motion";
import { Share, Eye, Library, Pencil } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export interface CollectionCardData {
  id: string;
  title: string;
  description?: string | null;
  banner?: string | null;
  bannerPosition?: string | null;
  views?: number;
  user?: { name: string | null; image: string | null } | null;
  _count: { routes: number; artists: number; books: number };
}

/** Koleksiyon kartı: kapak görseli, başlık, içerik sayıları. */
export function CollectionCard({ c, index = 0, href, editable, accentStyle }: { c: CollectionCardData; index?: number; href: string; editable?: boolean; accentStyle?: React.CSSProperties }) {
  const { toast } = useToast();

  const share = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/koleksiyonlar/${c.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: c.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast({ title: "Bağlantı kopyalandı" });
    } catch {}
  };

  const counts = [
    c._count.artists && `${c._count.artists} sanatçı`,
    c._count.books && `${c._count.books} eser`,
    c._count.routes && `${c._count.routes} rota`,
  ].filter(Boolean);

  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: Math.min(index, 9) * 0.04, ease: [0.16, 1, 0.3, 1] }}>
      <Link href={href} className="lift group block overflow-hidden rounded-[24px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]" style={accentStyle}>
        <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-neutral-100 to-neutral-200 dark:from-white/[0.06] dark:to-white/[0.02]">
          {c.banner ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={c.banner}
              alt=""
              loading="lazy"
              className={`size-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] ${objectY(c.bannerPosition)}`}
            />
          ) : (
            <div className="relative flex size-full items-end justify-between overflow-hidden p-5">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-2 -top-8 select-none font-serif text-[180px] leading-none text-neutral-900/10 transition-transform duration-700 group-hover:-translate-x-2 dark:text-white/10"
              >
                {c.title.trim().charAt(0).toLocaleUpperCase("tr")}
              </span>
              <Library className="relative size-6 text-neutral-400" strokeWidth={1.4} />
            </div>
          )}
          <div className="absolute right-3 top-3 flex gap-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
            {editable && (
              <span className="glass flex size-9 items-center justify-center rounded-full !bg-white/80 text-neutral-800 dark:!bg-neutral-900/70 dark:text-white" title="Düzenle">
                <Pencil className="size-4" />
              </span>
            )}
            <button onClick={share} className="glass flex size-9 items-center justify-center rounded-full !bg-white/80 text-neutral-800 hover:!bg-white dark:!bg-neutral-900/70 dark:text-white" aria-label="Paylaş">
              <Share className="size-4" />
            </button>
          </div>
        </div>
        <div className="p-5">
          <h2 className="line-clamp-1 text-[17px] font-semibold tracking-[-0.015em]">{c.title}</h2>
          <p className="mt-1 line-clamp-2 min-h-[2.6em] text-[14px] leading-snug text-neutral-500">{c.description || "Açıklama eklenmemiş."}</p>
          <div className="mt-4 flex items-center justify-between gap-3 text-[13px] text-neutral-500">
            {c.user ? (
              <span className="flex min-w-0 items-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-black/[0.06] text-[11px] font-semibold dark:bg-white/[0.08]">
                  {c.user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.user.image} alt="" className="size-full object-cover" />
                  ) : (
                    (c.user.name || "?").charAt(0)
                  )}
                </span>
                <span className="truncate">{c.user.name || "Anonim"}</span>
              </span>
            ) : (
              <span className="truncate">{counts.length ? counts.join(" · ") : "Henüz boş"}</span>
            )}
            {typeof c.views === "number" ? (
              <span className="flex shrink-0 items-center gap-1 tabular-nums">
                <Eye className="size-3.5" /> {c.views.toLocaleString("tr-TR")}
              </span>
            ) : null}
          </div>
          {c.user && counts.length > 0 && <p className="mt-2 text-[12.5px] text-neutral-400">{counts.join(" · ")}</p>}
        </div>
      </Link>
    </motion.div>
  );
}

export function CollectionGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse overflow-hidden rounded-[24px] border border-black/[0.06] dark:border-white/[0.07]">
          <div className="aspect-[16/9] bg-black/[0.05] dark:bg-white/[0.05]" />
          <div className="space-y-2 p-5">
            <div className="h-4 w-2/3 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
            <div className="h-3 w-full rounded-full bg-black/[0.04] dark:bg-white/[0.05]" />
          </div>
        </div>
      ))}
    </div>
  );
}
