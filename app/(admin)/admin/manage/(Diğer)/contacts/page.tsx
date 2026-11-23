"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { LifeBuoy, Clock, CheckCircle2, CircleDot, Tag, UserRound, CalendarRange, ChevronRight, MoreHorizontal } from "lucide-react";
import AdminPagination from "@/components/admin/AdminPagination";
import { useToast } from "@/components/ui/use-toast";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ListHeader,
  Toolbar,
  SearchField,
  FilterMenu,
  Segmented,
  ListPanel,
  Pill,
  Thumb,
  LoadingState,
  EmptyState,
  btn,
  inputCls,
} from "@/components/admin/list-kit";

interface Contact {
  id: string;
  title: string;
  category: string;
  status: string;
  name: string;
  email: string;
  createdAt: string;
  user?: { id: string; name: string; email: string };
  messages: { id: string; content: string; isFromUser: boolean; authorName: string; createdAt: string }[];
}

interface ContactStats {
  byStatus?: { OPEN?: number; IN_PROGRESS?: number; CLOSED?: number };
  total?: number;
}

const STATUS: Record<string, { label: string; tone: "good" | "warn" | "neutral"; icon: typeof Clock }> = {
  OPEN: { label: "Açık", tone: "good", icon: CircleDot },
  IN_PROGRESS: { label: "İşlemde", tone: "warn", icon: Clock },
  CLOSED: { label: "Kapalı", tone: "neutral", icon: CheckCircle2 },
};

const CATEGORY: Record<string, string> = {
  FEEDBACK: "Geri bildirim",
  COMPLAINT: "Şikâyet",
  REQUEST: "İstek",
  GENERAL: "Genel",
};

interface FilterState {
  status: string;
  category: string;
  search: string;
  selectedUserId: string;
  selectedUserName: string;
  dateFrom: string;
  dateTo: string;
}

const DEFAULT_FILTERS: FilterState = { status: "", category: "", search: "", selectedUserId: "", selectedUserName: "", dateFrom: "", dateTo: "" };
const PER_PAGE = 20;

const timeAgo = (d: string) => {
  const s = Math.floor((Date.now() - +new Date(d)) / 1000);
  if (s < 60) return "az önce";
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} sa önce`;
  if (s < 604800) return `${Math.floor(s / 86400)} gün önce`;
  return new Date(d).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
};

export default function AdminContactsPage() {
  const { toast } = useToast();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [stats, setStats] = useState<ContactStats>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>("admin_manage_contacts_page", 1);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>("admin_manage_contacts_filters", DEFAULT_FILTERS);
  const [search, setSearch] = useState(filters.search);

  useSkipFirstEffect(() => setPage(1), [filters]);

  const fetchContacts = useCallback(
    async (isRefresh = false) => {
      isRefresh ? setRefreshing(true) : setLoading(true);
      try {
        const params = new URLSearchParams({ limit: "1000" });
        if (filters.status) params.append("status", filters.status);
        if (filters.category) params.append("category", filters.category);
        const res = await fetch(`/api/admin/contacts?${params}`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setContacts(data.contacts || []);
        setStats(data.stats || {});
      } catch {
        toast({ variant: "destructive", title: "Destek talepleri yüklenemedi" });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters.status, filters.category, toast]
  );

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  useSkipFirstEffect(() => {
    if (search === filters.search) return;
    const t = setTimeout(() => setFilters((p) => ({ ...p, search })), 300);
    return () => clearTimeout(t);
  }, [search, filters.search]);

  const setFilter = (patch: Partial<FilterState>) => setFilters((p) => ({ ...p, ...patch }));

  const users = useMemo(() => {
    const map = new Map<string, string>();
    contacts.forEach((c) => c.user && map.set(c.user.id, c.user.name || c.user.email));
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], "tr"));
  }, [contacts]);

  const filtered = useMemo(() => {
    const q = filters.search.toLocaleLowerCase("tr");
    return contacts.filter((c) => {
      if (q && ![c.title, c.name, c.email, c.messages.at(-1)?.content].some((v) => v?.toLocaleLowerCase("tr").includes(q))) return false;
      if (filters.selectedUserId && c.user?.id !== filters.selectedUserId) return false;
      if (filters.dateFrom && new Date(c.createdAt) < new Date(`${filters.dateFrom}T00:00:00`)) return false;
      if (filters.dateTo && new Date(c.createdAt) > new Date(`${filters.dateTo}T23:59:59`)) return false;
      return true;
    });
  }, [contacts, filters]);

  const pageItems = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const updateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/contact/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      toast({ title: "Durum güncellendi", description: STATUS[status]?.label });
    } catch {
      toast({ variant: "destructive", title: "Durum güncellenemedi" });
    }
  };

  const by = stats.byStatus ?? {};
  const filtersActive = !!(filters.category || filters.selectedUserId || filters.dateFrom || filters.dateTo || filters.search);

  return (
    <div>
      <ListHeader
        title="Destek Talepleri"
        description="Kullanıcıların iletişim formundan gönderdiği mesajlar. Açık talepler önce yanıtlanmalı."
        count={stats.total ?? contacts.length}
        onRefresh={() => fetchContacts(true)}
        refreshing={refreshing}
      />

      <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4">
        <Segmented
          layoutId="contacts-status"
          value={filters.status}
          onChange={(v) => setFilter({ status: v })}
          options={[
            { value: "", label: `Tümü (${stats.total ?? 0})` },
            { value: "OPEN", label: `Açık (${by.OPEN ?? 0})` },
            { value: "IN_PROGRESS", label: `İşlemde (${by.IN_PROGRESS ?? 0})` },
            { value: "CLOSED", label: `Kapalı (${by.CLOSED ?? 0})` },
          ]}
        />
      </div>

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Konu, ad, e-posta veya mesaj ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Kategori"
            icon={Tag}
            value={filters.category}
            onChange={(v) => setFilter({ category: v })}
            options={[{ value: "", label: "Tüm kategoriler" }, ...Object.entries(CATEGORY).map(([k, l]) => ({ value: k, label: l }))]}
          />
          {users.length > 0 && (
            <FilterMenu
              label="Kullanıcı"
              icon={UserRound}
              value={filters.selectedUserId}
              searchable
              onChange={(v) => setFilter({ selectedUserId: v, selectedUserName: users.find(([id]) => id === v)?.[1] ?? "" })}
              options={[{ value: "", label: "Herkes" }, ...users.map(([id, name]) => ({ value: id, label: name }))]}
            />
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={`press inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-medium ${
                  filters.dateFrom || filters.dateTo
                    ? "border-blue-600/30 bg-blue-600/[0.07] text-blue-700 dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-300"
                    : "border-black/[0.08] bg-white text-neutral-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200"
                }`}
              >
                <CalendarRange className="size-4 opacity-70" /> Tarih
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64 space-y-2 rounded-2xl p-3" onKeyDown={(e) => e.stopPropagation()}>
              <label className="block text-[12px] text-neutral-500">
                Başlangıç
                <input type="date" className={`${inputCls} mt-1 h-9`} value={filters.dateFrom} onChange={(e) => setFilter({ dateFrom: e.target.value })} />
              </label>
              <label className="block text-[12px] text-neutral-500">
                Bitiş
                <input type="date" className={`${inputCls} mt-1 h-9`} value={filters.dateTo} onChange={(e) => setFilter({ dateTo: e.target.value })} />
              </label>
            </DropdownMenuContent>
          </DropdownMenu>
          {filtersActive && (
            <button
              onClick={() => {
                resetPersistedFilters();
                setSearch("");
                resetPage();
              }}
              className={btn.ghost}
            >
              Sıfırla
            </button>
          )}
        </div>
      </Toolbar>

      <ListPanel footer={<AdminPagination page={page} setPage={setPage} totalCount={filtered.length} itemsPerPage={PER_PAGE} unitName="talep" />}>
        {loading ? (
          <LoadingState text="Talepler yükleniyor…" />
        ) : pageItems.length === 0 ? (
          <EmptyState
            icon={filters.status === "OPEN" ? CheckCircle2 : LifeBuoy}
            title={filters.status === "OPEN" && !filtersActive ? "Açık talep yok" : "Talep bulunamadı"}
            text={filters.status === "OPEN" && !filtersActive ? "Yanıt bekleyen bir mesaj kalmadı." : "Filtreleri değiştirerek tekrar deneyin."}
          />
        ) : (
          pageItems.map((c) => {
            const st = STATUS[c.status] ?? STATUS.OPEN;
            const last = c.messages.at(-1);
            const awaitingReply = last ? last.isFromUser : true;
            return (
              <div key={c.id} className="group flex items-center gap-3.5 border-b border-black/[0.04] px-4 py-3 last:border-b-0 hover:bg-black/[0.02] dark:border-white/[0.05] dark:hover:bg-white/[0.025]">
                <span className="relative">
                  <Thumb text={c.name} round />
                  {awaitingReply && c.status !== "CLOSED" && <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-white bg-blue-600 dark:border-neutral-900" title="Yanıt bekliyor" />}
                </span>
                <Link href={`/admin/manage/contacts/${c.id}`} className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`truncate text-[14.5px] tracking-[-0.01em] ${awaitingReply && c.status !== "CLOSED" ? "font-semibold" : "font-medium"}`}>{c.title}</span>
                    <Pill tone={st.tone} icon={st.icon}>{st.label}</Pill>
                    <Pill>{CATEGORY[c.category] ?? c.category}</Pill>
                  </div>
                  <p className="mt-0.5 truncate text-[13px] text-neutral-500">
                    <span className="text-neutral-700 dark:text-neutral-300">{c.name}</span> · {c.email}
                    {last && <> — {last.isFromUser ? "" : "Siz: "}{last.content}</>}
                  </p>
                </Link>
                <div className="flex shrink-0 items-center gap-1">
                  <span className="mr-1 hidden text-[12px] tabular-nums text-neutral-400 sm:inline">{timeAgo(last?.createdAt ?? c.createdAt)}</span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className={btn.icon} aria-label="Durumu değiştir"><MoreHorizontal className="size-[18px]" /></button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48 rounded-2xl p-1.5">
                      {Object.entries(STATUS).map(([k, s]) => (
                        <DropdownMenuItem key={k} disabled={k === c.status} onClick={() => updateStatus(c.id, k)} className="gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px]">
                          <s.icon className="size-4 text-neutral-500" /> {s.label} olarak işaretle
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Link href={`/admin/manage/contacts/${c.id}`} className={btn.icon} aria-label="Aç"><ChevronRight className="size-4" /></Link>
                </div>
              </div>
            );
          })
        )}
      </ListPanel>
    </div>
  );
}
