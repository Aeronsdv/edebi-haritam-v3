"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminPaginationProps {
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  totalCount: number;
  itemsPerPage: number;
  unitName: string;
}

/** Sade, ortalanmış sayfalama: önceki/sonraki + numaralar. */
export default function AdminPagination({ page, setPage, totalCount, itemsPerPage, unitName }: AdminPaginationProps) {
  if (totalCount === 0) return null;
  const totalPages = Math.ceil(totalCount / itemsPerPage) || 1;

  const pages: (number | "…")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("…");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push("…");
    pages.push(totalPages);
  }

  const go = (p: number) => {
    setPage(Math.min(totalPages, Math.max(1, p)));
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navBtn =
    "flex size-8 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-black/[0.05] disabled:pointer-events-none disabled:opacity-30 dark:text-neutral-300 dark:hover:bg-white/[0.08]";

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-black/[0.05] px-4 py-3 dark:border-white/[0.06] sm:flex-row">
      <p className="text-[12.5px] text-neutral-500 tabular-nums">
        {((page - 1) * itemsPerPage + 1).toLocaleString("tr-TR")}–{Math.min(page * itemsPerPage, totalCount).toLocaleString("tr-TR")} / {totalCount.toLocaleString("tr-TR")} {unitName}
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-0.5">
          <button onClick={() => go(page - 1)} disabled={page === 1} className={navBtn} aria-label="Önceki sayfa">
            <ChevronLeft className="size-4" />
          </button>
          {pages.map((p, i) =>
            p === "…" ? (
              <span key={`e${i}`} className="w-6 text-center text-[13px] text-neutral-400">…</span>
            ) : (
              <button
                key={p}
                onClick={() => go(p)}
                aria-current={p === page ? "page" : undefined}
                className={cn(
                  "h-8 min-w-8 rounded-full px-2 text-[13px] font-medium tabular-nums transition-colors",
                  p === page
                    ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                    : "text-neutral-600 hover:bg-black/[0.05] dark:text-neutral-300 dark:hover:bg-white/[0.08]"
                )}
              >
                {p}
              </button>
            )
          )}
          <button onClick={() => go(page + 1)} disabled={page === totalPages} className={navBtn} aria-label="Sonraki sayfa">
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
