"use client";

import * as React from "react";
import Link from "next/link";
import { Clock, CheckCircle2, XCircle, ChevronRight, Inbox, type LucideIcon } from "lucide-react";
import AdminPagination from "@/components/admin/AdminPagination";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";
import { ListHeader, Toolbar, SearchField, Segmented, ListPanel, Thumb, Pill, EmptyState } from "@/components/admin/list-kit";
import { cn } from "@/lib/utils";

export type QueueStatus = "PENDING" | "APPROVED" | "REJECTED";

export type QueueItem = {
  id: string;
  status: QueueStatus;
  createdAt: Date | string;
  title: string;
  subtitle?: string;
  user: { name: string | null; image?: string | null };
  href: string;
  image?: string | null;
  tags?: { label: string; icon?: LucideIcon }[];
  /** Arama için ek metin */
  searchText?: string;
};

const STATUS: Record<QueueStatus, { label: string; tone: "warn" | "good" | "bad"; icon: LucideIcon }> = {
  PENDING: { label: "Bekliyor", tone: "warn", icon: Clock },
  APPROVED: { label: "Onaylandı", tone: "good", icon: CheckCircle2 },
  REJECTED: { label: "Reddedildi", tone: "bad", icon: XCircle },
};

const SIBLINGS = [
  { href: "/admin/manage/edits/artist", label: "Sanatçı" },
  { href: "/admin/manage/edits/book", label: "Eser" },
  { href: "/admin/manage/edits/clubs", label: "Kulüp" },
];

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const fmt = (d: Date | string) => {
  const x = new Date(d);
  return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
};

/**
 * Onay kuyruğu: durum sekmeleri, arama ve inceleme sayfasına giden satırlar.
 * Bekleyenler en eski önce gösterilir (ilk gelen ilk incelenir).
 */
export default function ReviewQueue({
  storageKey,
  title,
  description,
  items,
  currentHref,
  unitName,
  searchPlaceholder,
}: {
  storageKey: string;
  title: string;
  description: string;
  items: QueueItem[];
  currentHref: string;
  unitName: string;
  searchPlaceholder: string;
}) {
  const [filter, setFilter] = usePersistedState<"all" | QueueStatus>(`${storageKey}_filter`, "PENDING");
  const [search, setSearch] = usePersistedState<string>(`${storageKey}_search`, "");
  const [page, setPage] = usePersistedState<number>(`${storageKey}_page`, 1);
  const PER_PAGE = 20;

  useSkipFirstEffect(() => setPage(1), [filter, search]);

  const counts = React.useMemo(
    () => ({
      PENDING: items.filter((i) => i.status === "PENDING").length,
      APPROVED: items.filter((i) => i.status === "APPROVED").length,
      REJECTED: items.filter((i) => i.status === "REJECTED").length,
    }),
    [items]
  );

  const filtered = React.useMemo(() => {
    const q = search.toLocaleLowerCase("tr");
    const list = items.filter(
      (i) =>
        (filter === "all" || i.status === filter) &&
        (!q || `${i.title} ${i.subtitle ?? ""} ${i.user.name ?? ""} ${i.searchText ?? ""}`.toLocaleLowerCase("tr").includes(q))
    );
    // Bekleyenler: en eski önce; diğerleri: en yeni önce
    return list.sort((a, b) =>
      filter === "PENDING" ? +new Date(a.createdAt) - +new Date(b.createdAt) : +new Date(b.createdAt) - +new Date(a.createdAt)
    );
  }, [items, filter, search]);

  const pageItems = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div>
      <ListHeader title={title} description={description} count={counts.PENDING > 0 ? counts.PENDING : undefined}>
        <div className="inline-flex rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.07]">
          {SIBLINGS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[13px] font-medium",
                s.href === currentHref ? "bg-white shadow-sm dark:bg-white/[0.14]" : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              )}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </ListHeader>

      <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4">
        <Segmented
          layoutId={`${storageKey}-status`}
          value={filter}
          onChange={(v) => setFilter(v as "all" | QueueStatus)}
          options={[
            { value: "PENDING", label: `Bekleyen (${counts.PENDING})` },
            { value: "APPROVED", label: `Onaylanan (${counts.APPROVED})` },
            { value: "REJECTED", label: `Reddedilen (${counts.REJECTED})` },
            { value: "all", label: `Tümü (${items.length})` },
          ]}
        />
      </div>

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder={searchPlaceholder} />
      </Toolbar>

      <ListPanel footer={<AdminPagination page={page} setPage={setPage} totalCount={filtered.length} itemsPerPage={PER_PAGE} unitName={unitName} />}>
        {pageItems.length === 0 ? (
          <EmptyState
            icon={filter === "PENDING" ? CheckCircle2 : Inbox}
            title={filter === "PENDING" && !search ? "Bekleyen iş yok" : "Kayıt bulunamadı"}
            text={filter === "PENDING" && !search ? "Tüm talepler incelendi." : "Aramayı veya sekmeyi değiştirin."}
          />
        ) : (
          pageItems.map((i) => {
            const st = STATUS[i.status];
            return (
              <Link
                key={i.id}
                href={i.href}
                className="group flex items-center gap-3.5 border-b border-black/[0.04] px-4 py-3 transition-colors last:border-b-0 hover:bg-black/[0.02] dark:border-white/[0.05] dark:hover:bg-white/[0.025]"
              >
                {i.image !== undefined ? <Thumb src={i.image} text={i.title} /> : <Thumb src={i.user.image} text={i.user.name ?? "?"} round />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[14.5px] font-medium tracking-[-0.01em]">{i.title}</span>
                    <Pill tone={st.tone} icon={st.icon}>{st.label}</Pill>
                    {i.tags?.map((t) => (
                      <Pill key={t.label} icon={t.icon}>{t.label}</Pill>
                    ))}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12.5px] text-neutral-500">
                    <span>{i.user.name ?? "Bilinmeyen kullanıcı"}</span>
                    <span>{fmt(i.createdAt)}</span>
                    {i.subtitle && <span className="truncate">{i.subtitle}</span>}
                  </div>
                </div>
                <span className="hidden text-[13px] font-medium text-blue-600 group-hover:inline dark:text-blue-400">
                  {i.status === "PENDING" ? "İncele" : "Görüntüle"}
                </span>
                <ChevronRight className="size-4 shrink-0 text-neutral-300 transition-transform group-hover:translate-x-0.5 dark:text-neutral-600" />
              </Link>
            );
          })
        )}
      </ListPanel>
    </div>
  );
}
