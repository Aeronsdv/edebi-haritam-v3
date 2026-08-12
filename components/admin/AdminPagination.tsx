"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

interface AdminPaginationProps {
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  totalCount: number;
  itemsPerPage: number;
  unitName: string;
}

export default function AdminPagination({
  page,
  setPage,
  totalCount,
  itemsPerPage,
  unitName,
}: AdminPaginationProps) {
  if (totalCount === 0) return null;
  const totalPages = Math.ceil(totalCount / itemsPerPage) || 1;

  const pages: (number | string)[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("...");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      pages.push(i);
    }
    if (page < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  return (
    <div className="border-t dark:border-white/5 border-black/5 p-4">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="dark:text-neutral-400 text-neutral-500 text-sm">
          <span className="dark:text-white font-medium">{((page - 1) * itemsPerPage) + 1}</span>
          {" - "}
          <span className="dark:text-white font-medium">{Math.min(page * itemsPerPage, totalCount)}</span>
          {" / "}
          <span className="dark:text-white">{totalCount}</span>
          {` ${unitName}`}
        </div>

        <div className="flex items-center gap-2">
          {/* First Page */}
          <Button
            variant="default"
            size="sm"
            onClick={() => setPage(1)}
            disabled={page === 1}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
          >
            <ChevronsLeft className="w-4 h-4" />
          </Button>

          {/* Previous Page */}
          <Button
            variant="default"
            size="sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          {/* Page Numbers */}
          <div className="flex items-center gap-1">
            {pages.map((p, index) =>
              p === "..." ? (
                <span key={`ellipsis-${index}`} className="dark:text-neutral-600 text-neutral-400 px-2">
                  ...
                </span>
              ) : (
                <Button
                  key={p}
                  variant="default"
                  size="sm"
                  onClick={() => setPage(p as number)}
                  className={
                    p === page
                      ? "!bg-blue-600 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all w-9 h-9 p-0 rounded-xl"
                      : "dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all w-9 h-9 p-0 rounded-xl"
                  }
                >
                  {p}
                </Button>
              )
            )}
          </div>

          {/* Next Page */}
          <Button
            variant="default"
            size="sm"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>

          {/* Last Page */}
          <Button
            variant="default"
            size="sm"
            onClick={() => setPage(totalPages)}
            disabled={page === totalPages}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
          >
            <ChevronsRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
