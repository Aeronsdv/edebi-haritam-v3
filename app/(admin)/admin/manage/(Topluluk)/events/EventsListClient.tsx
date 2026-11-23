"use client";

import { islandConfirm } from "@/lib/island";
import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import BackButton from "@/components/BackButton";
import AdminPagination from "@/components/admin/AdminPagination";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Search,
  Calendar,
  MapPin,
  Users,
  Trash2,
  Edit,
  Eye,
  Globe,
  Clock,
  CheckCircle,
  X,
  AlertCircle,
  AlertTriangle,
  User,
  Shield,
  Layers,
  Map,
  ListFilter,
  ChevronDown,
  Check,
  CheckSquare,
  Square,
  ExternalLink,
  SlidersHorizontal,
  RefreshCw,
  Copy,
  Tag,
  Loader2,
} from "lucide-react";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";
import { Radio, CalendarDays, UserCheck, Pencil } from "lucide-react";
import {
  ListHeader,
  StatStrip,
  Toolbar,
  SearchField,
  FilterMenu,
  Segmented,
  ListPanel,
  ListRow,
  Pill,
  Checkbox as ListCheckbox,
  EmptyState,
  BulkBar,
  bulkBtn,
  btn,
} from "@/components/admin/list-kit";

export type ClientEventItem = {
  id: string;
  clubId?: string;
  creatorId: string;
  title: string;
  description: string | null;
  type: string;
  startsAt: string; // ISO string from server
  endsAt: string | null; // ISO string from server
  locationType: string;
  location: string | null;
  capacity: number | null;
  createdAt: string;
  updatedAt: string;
  source: "club" | "community";
  club: {
    id: string;
    name: string;
    slug: string;
  };
  creator: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  };
  _count: {
    participants: number;
  };
};

type FilterState = {
  source: "all" | "club" | "community";
  location: "all" | "online" | "physical";
  status: "all" | "upcoming" | "ongoing" | "completed";
  type: string;
};

const DEFAULT_FILTERS: FilterState = {
  source: "all",
  location: "all",
  status: "all",
  type: "",
};

export default function EventsListClient({ initialEvents }: { initialEvents: ClientEventItem[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [events, setEvents] = useState<ClientEventItem[]>(initialEvents);
  const [refreshing, setRefreshing] = useState(false);

  // Search & Filter state
  const [search, setSearch, resetSearch] = usePersistedState<string>("admin_manage_events_search", "");
  const [tempSearch, setTempSearch] = useState(search);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
    "admin_manage_events_filters",
    DEFAULT_FILTERS
  );
  const [tempFilters, setTempFilters] = useState<FilterState>(filters);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>("admin_manage_events_page", 1);

  // Multi-Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBatchDeleteLoading, setIsBatchDeleteLoading] = useState(false);

  // Modals state
  const [selectedEvent, setSelectedEvent] = useState<ClientEventItem | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [isSingleDeleteLoading, setIsSingleDeleteLoading] = useState(false);

  // Edit Form state
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    type: "Okuma Kulübü",
    startsAt: "",
    endsAt: "",
    locationType: "online",
    location: "",
    capacity: "",
  });
  const [isEditLoading, setIsEditLoading] = useState(false);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(tempSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [tempSearch, setSearch]);

  useSkipFirstEffect(() => {
    setPage(1);
  }, [search, filters]);

  // Unique event types from data
  const uniqueTypes = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => {
      if (e.type) set.add(e.type);
    });
    return Array.from(set).sort();
  }, [events]);

  // Helper for current event status
  const getStatus = (startsAtStr: string, endsAtStr: string | null) => {
    const now = Date.now();
    const start = new Date(startsAtStr).getTime();
    const end = endsAtStr ? new Date(endsAtStr).getTime() : start + 2 * 60 * 60 * 1000;

    if (now < start) return "upcoming";
    if (now >= end) return "completed";
    return "ongoing";
  };

  const getStatusBadge = (startsAtStr: string, endsAtStr: string | null) => {
    const status = getStatus(startsAtStr, endsAtStr);
    switch (status) {
      case "upcoming":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold dark:bg-blue-500/15 bg-blue-50 dark:text-blue-400 text-blue-700 border dark:border-blue-500/20 border-blue-200">
            <Clock className="w-2.5 h-2.5" /> Gelecek
          </span>
        );
      case "ongoing":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold dark:bg-emerald-500/15 bg-emerald-50 dark:text-emerald-400 text-emerald-700 border dark:border-emerald-500/20 border-emerald-200 animate-pulse">
            <Globe className="w-2.5 h-2.5" /> Yayında
          </span>
        );
      case "completed":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold dark:bg-neutral-500/15 bg-neutral-100 dark:text-neutral-400 text-neutral-600 border dark:border-white/10 border-neutral-200">
            <CheckCircle className="w-2.5 h-2.5" /> Tamamlandı
          </span>
        );
    }
  };

  // Filter events
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      if (search) {
        const q = search.toLowerCase();
        const matchTitle = event.title.toLowerCase().includes(q);
        const matchDesc = event.description?.toLowerCase().includes(q);
        const matchClub = event.club?.name?.toLowerCase().includes(q);
        const matchCreator = event.creator?.name?.toLowerCase().includes(q) || event.creator?.email?.toLowerCase().includes(q);
        const matchType = event.type?.toLowerCase().includes(q);
        const matchLocation = event.location?.toLowerCase().includes(q);

        if (!matchTitle && !matchDesc && !matchClub && !matchCreator && !matchType && !matchLocation) {
          return false;
        }
      }

      if (filters.source !== "all" && event.source !== filters.source) return false;
      if (filters.location !== "all" && event.locationType !== filters.location) return false;

      const status = getStatus(event.startsAt, event.endsAt);
      if (filters.status !== "all" && status !== filters.status) return false;
      if (filters.type && event.type !== filters.type) return false;

      return true;
    });
  }, [events, search, filters]);

  const ITEMS_PER_PAGE = 20;
  const paginatedEvents = filteredEvents.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // Active filter count
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.source !== "all") count++;
    if (filters.location !== "all") count++;
    if (filters.status !== "all") count++;
    if (filters.type !== "") count++;
    return count;
  }, [filters]);

  const applyFilters = () => {
    setFilters(tempFilters);
    setShowFilters(false);
  };

  const resetFilters = () => {
    setTempFilters(DEFAULT_FILTERS);
    setFilters(DEFAULT_FILTERS);
    resetPersistedFilters();
  };

  // Multi-Selection Handlers
  const handleSelectEvent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    const pageIds = paginatedEvents.map((e) => e.id);
    const isAllSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

    if (isAllSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  // Refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      router.refresh();
      toast({ title: "Yenilendi", description: "Etkinlik listesi güncellendi." });
    } finally {
      setTimeout(() => setRefreshing(false), 500);
    }
  };

  // Modal Triggers
  const handleDeleteClick = async (event: ClientEventItem) => {
    const ok = await islandConfirm({
      title: "Etkinlik iptal edilsin mi?",
      description: `"${event.title}" silinecek ve ${event._count?.participants || 0} katılımcıya bildirim gidecek. Bu işlem geri alınamaz.`,
      confirmLabel: "İptal et",
      destructive: true,
    });
    if (ok) await handleDeleteConfirm(event);
  };

  const handleEditClick = (event: ClientEventItem) => {
    setSelectedEvent(event);
    setEditForm({
      title: event.title,
      description: event.description || "",
      type: event.type,
      startsAt: new Date(event.startsAt).toISOString().slice(0, 16),
      endsAt: event.endsAt ? new Date(event.endsAt).toISOString().slice(0, 16) : "",
      locationType: event.locationType,
      location: event.location || "",
      capacity: event.capacity !== null ? String(event.capacity) : "",
    });
    setEditOpen(true);
  };

  const handleViewClick = (event: ClientEventItem) => {
    setSelectedEvent(event);
    setViewOpen(true);
  };

  // Perform Edit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;

    setIsEditLoading(true);
    try {
      const response = await fetch(`/api/admin/events/${selectedEvent.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Güncelleme başarısız.");

      toast({
        title: "Başarılı",
        description: "Etkinlik başarıyla güncellendi.",
      });

      // Update local state
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === selectedEvent.id
            ? {
                ...ev,
                title: editForm.title,
                description: editForm.description || null,
                type: editForm.type,
                startsAt: new Date(editForm.startsAt).toISOString(),
                endsAt: editForm.endsAt ? new Date(editForm.endsAt).toISOString() : null,
                locationType: editForm.locationType,
                location: editForm.location || null,
                capacity: editForm.capacity ? Number(editForm.capacity) : null,
              }
            : ev
        )
      );

      setEditOpen(false);
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setIsEditLoading(false);
    }
  };

  // Single Delete
  const handleDeleteConfirm = async (target: ClientEventItem) => {

    setIsSingleDeleteLoading(true);
    try {
      const response = await fetch(`/api/admin/events/${target.id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Etkinlik iptal edilemedi.");

      toast({
        title: "Başarılı",
        description: "Etkinlik başarıyla silindi ve katılımcılar bilgilendirildi.",
      });

      setEvents((prev) => prev.filter((ev) => ev.id !== target.id));
      setSelectedIds((prev) => prev.filter((id) => id !== target.id));
      if (viewOpen) setViewOpen(false);
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setIsSingleDeleteLoading(false);
    }
  };

  // Bulk Delete
  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return;
    setIsBatchDeleteLoading(true);

    try {
      const results = await Promise.allSettled(
        selectedIds.map((id) =>
          fetch(`/api/admin/events/${id}`, { method: "DELETE" }).then((res) => {
            if (!res.ok) throw new Error(`Silme başarısız: ${id}`);
            return id;
          })
        )
      );

      const successfulIds = results
        .filter((r): r is PromiseFulfilledResult<string> => r.status === "fulfilled")
        .map((r) => r.value);

      if (successfulIds.length > 0) {
        setEvents((prev) => prev.filter((ev) => !successfulIds.includes(ev.id)));
        setSelectedIds((prev) => prev.filter((id) => !successfulIds.includes(id)));
        toast({
          title: "Toplu Silme Tamamlandı",
          description: `${successfulIds.length} adet etkinlik başarıyla kaldırıldı.`,
        });
      }

      const failedCount = results.length - successfulIds.length;
      if (failedCount > 0) {
        toast({
          title: "Kısmi Hata",
          description: `${failedCount} adet etkinlik silinirken hata oluştu.`,
          variant: "destructive",
        });
      }

    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Toplu silme sırasında bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setIsBatchDeleteLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString("tr-TR", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  // Copy ID helper
  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    toast({ title: "Kopyalandı", description: "Etkinlik ID panoya kopyalandı." });
  };

  // Statistics calculation
  const totalCount = events.length;
  const clubCount = events.filter((e) => e.source === "club").length;
  const communityCount = events.filter((e) => e.source === "community").length;
  const upcomingCount = events.filter((e) => getStatus(e.startsAt, e.endsAt) === "upcoming").length;
  const selectedCount = selectedIds.length;

  const isAllOnPageSelected =
    paginatedEvents.length > 0 && paginatedEvents.every((e) => selectedIds.includes(e.id));

  const setFilterNow = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((p) => ({ ...p, [key]: value }));
    setTempFilters((p) => ({ ...p, [key]: value }));
    setSelectedIds([]);
  };
  const statusPill = (e: ClientEventItem) => {
    const st = getStatus(e.startsAt, e.endsAt);
    if (st === "upcoming") return <Pill tone="accent" icon={Clock}>Yaklaşan</Pill>;
    if (st === "ongoing") return <Pill tone="good" icon={Radio}>Şu an</Pill>;
    return <Pill icon={CheckCircle}>Tamamlandı</Pill>;
  };
  const filtersActive = activeFilterCount > 0 || !!search;

  return (
    <div>
      <ListHeader title="Etkinlikler" description="Kulüp ve topluluk etkinliklerini görüntüleyin, düzenleyin veya iptal edin." count={totalCount} onRefresh={handleRefresh} refreshing={refreshing}>
        <Link href="/topluluk/etkinlikler" target="_blank" className={btn.secondary}><ExternalLink className="size-4" /> Sitede gör</Link>
      </ListHeader>

      <StatStrip
        items={[
          { label: "Toplam", value: totalCount, icon: CalendarDays },
          { label: "Kulüp", value: clubCount, icon: Users },
          { label: "Topluluk", value: communityCount, icon: Globe },
          { label: "Yaklaşan", value: upcomingCount, icon: Clock, tone: upcomingCount > 0 ? "good" : "default" },
        ]}
      />

      <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4">
        <Segmented
          layoutId="events-status"
          value={filters.status}
          onChange={(v) => setFilterNow("status", v as FilterState["status"])}
          options={[
            { value: "all", label: "Tümü" },
            { value: "upcoming", label: "Yaklaşan" },
            { value: "ongoing", label: "Şu an" },
            { value: "completed", label: "Tamamlanan" },
          ]}
        />
      </div>

      <Toolbar>
        <SearchField value={tempSearch} onChange={setTempSearch} placeholder="Etkinlik, kulüp, düzenleyen veya konum ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Kaynak"
            icon={Users}
            value={filters.source}
            defaultValue="all"
            onChange={(v) => setFilterNow("source", v as FilterState["source"])}
            options={[
              { value: "all", label: "Tümü" },
              { value: "club", label: "Kulüp etkinlikleri" },
              { value: "community", label: "Topluluk etkinlikleri" },
            ]}
          />
          <FilterMenu
            label="Konum"
            icon={MapPin}
            value={filters.location}
            defaultValue="all"
            onChange={(v) => setFilterNow("location", v as FilterState["location"])}
            options={[
              { value: "all", label: "Tümü" },
              { value: "online", label: "Çevrim içi" },
              { value: "physical", label: "Yüz yüze" },
            ]}
          />
          {uniqueTypes.length > 0 && (
            <FilterMenu
              label="Tür"
              icon={Tag}
              value={filters.type}
              onChange={(v) => setFilterNow("type", v)}
              options={[{ value: "", label: "Tüm türler" }, ...uniqueTypes.map((t) => ({ value: t, label: t }))]}
            />
          )}
          {filtersActive && (
            <button
              onClick={() => {
                resetFilters();
                resetSearch();
                setTempSearch("");
                resetPage();
              }}
              className={btn.ghost}
            >
              Sıfırla
            </button>
          )}
        </div>
      </Toolbar>

      <ListPanel
        header={
          paginatedEvents.length > 0 && (
            <>
              <ListCheckbox checked={isAllOnPageSelected} onChange={handleToggleSelectAll} label="Bu sayfadakilerin tümünü seç" />
              <span>{filteredEvents.length} sonuç</span>
            </>
          )
        }
        footer={<AdminPagination page={page} setPage={setPage} totalCount={filteredEvents.length} itemsPerPage={ITEMS_PER_PAGE} unitName="etkinlik" />}
      >
        {paginatedEvents.length === 0 ? (
          <EmptyState icon={CalendarDays} title="Etkinlik bulunamadı" text={filtersActive ? "Filtreleri değiştirerek tekrar deneyin." : "Henüz etkinlik yok."} />
        ) : (
          paginatedEvents.map((ev) => {
            const d = new Date(ev.startsAt);
            const full = ev.capacity !== null && ev._count.participants >= ev.capacity;
            return (
              <ListRow
                key={ev.id}
                selected={selectedIds.includes(ev.id)}
                onSelect={() => handleSelectEvent(ev.id)}
                leading={
                  <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-[11px] bg-black/[0.04] leading-none dark:bg-white/[0.06]">
                    <span className="text-[10px] font-semibold uppercase text-red-500">{d.toLocaleDateString("tr-TR", { month: "short" })}</span>
                    <span className="mt-0.5 text-[17px] font-semibold tabular-nums">{d.getDate()}</span>
                  </span>
                }
                title={<button onClick={() => handleViewClick(ev)} className="truncate text-left hover:underline">{ev.title}</button>}
                badges={
                  <>
                    {statusPill(ev)}
                    <Pill icon={ev.locationType === "online" ? Globe : MapPin}>{ev.locationType === "online" ? "Çevrim içi" : "Yüz yüze"}</Pill>
                    {ev.type && <Pill>{ev.type}</Pill>}
                  </>
                }
                meta={
                  <>
                    <span className="flex items-center gap-1"><Clock className="size-3" /> {formatDate(ev.startsAt)}</span>
                    <span className="flex items-center gap-1">
                      {ev.source === "club" ? <Users className="size-3" /> : <Globe className="size-3" />}
                      {ev.source === "club" ? ev.club?.name ?? "Kulüp" : "Topluluk"}
                    </span>
                    <span>{ev.creator?.name ?? ev.creator?.email ?? "—"}</span>
                    <span className={`flex items-center gap-1 ${full ? "text-[#b86e00] dark:text-[#ffb340]" : ""}`}>
                      <UserCheck className="size-3" /> {ev._count.participants}{ev.capacity !== null ? ` / ${ev.capacity}` : ""}
                    </span>
                    {ev.location && <span className="truncate">{ev.location}</span>}
                  </>
                }
                actions={
                  <>
                    <button onClick={() => handleViewClick(ev)} className={btn.icon} title="Ayrıntılar"><Eye className="size-4" /></button>
                    <button onClick={() => handleEditClick(ev)} className={btn.ghost}><Pencil className="size-3.5" /> Düzenle</button>
                    <button onClick={() => handleDeleteClick(ev)} className={btn.icon} title="İptal et / sil"><Trash2 className="size-4" /></button>
                  </>
                }
              />
            );
          })
        )}
      </ListPanel>

      <BulkBar count={selectedCount} onClear={() => setSelectedIds([])}>
        <button onClick={async () => {
          if (await islandConfirm({ title: `${selectedCount} etkinlik silinsin mi?`, description: "Seçilen etkinlikler kalıcı olarak iptal edilip silinecek.", confirmLabel: "Tümünü sil", destructive: true })) await handleBatchDelete();
        }} disabled={isBatchDeleteLoading} className={`${bulkBtn} text-red-300`}>
          <Trash2 className="size-4" /> Sil
        </button>
      </BulkBar>

      {/* VIEW / INSPECT EVENT MODAL */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border rounded-[24px] p-5 shadow-2xl flex flex-col gap-0 overflow-hidden">
          {selectedEvent && (
            <>
              {/* Modal Header */}
              <DialogHeader className="p-0 pb-3 border-b dark:border-white/10 border-neutral-200">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <DialogTitle className="text-base font-semibold dark:text-white text-neutral-900">
                        {selectedEvent.title}
                      </DialogTitle>
                      {getStatusBadge(selectedEvent.startsAt, selectedEvent.endsAt)}
                    </div>
                    <DialogDescription className="text-xs dark:text-neutral-400 text-neutral-500 mt-1 flex items-center gap-2">
                      <span>ID: <code className="font-mono text-[10px] dark:bg-white/5 bg-black/5 px-1 py-0.5 rounded">{selectedEvent.id}</code></span>
                      <button
                        type="button"
                        onClick={() => handleCopyId(selectedEvent.id)}
                        className="text-neutral-400 hover:dark:text-white hover:text-black"
                        title="ID Kopyala"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </DialogDescription>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Link
                      href={selectedEvent.source === "club" ? `/topluluk/kuluplerim/${selectedEvent.clubId}` : `/topluluk/etkinlikler`}
                      target="_blank"
                    >
                      <Button
                        size="sm"
                        className="rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs h-7 px-2.5 gap-1 font-semibold shadow-xs"
                      >
                        <ExternalLink className="w-3 h-3" /> Toplulukta Aç
                      </Button>
                    </Link>
                  </div>
                </div>
              </DialogHeader>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1 text-xs">
                {/* 2-Col Info Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Timing Card */}
                  <div className="p-3 rounded-2xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07] space-y-1">
                    <div className="flex items-center gap-1.5 font-medium text-neutral-500">
                      <Clock className="w-3.5 h-3.5" /> Zamanlama
                    </div>
                    <div className="dark:text-neutral-200 text-neutral-800">
                      <div>Başlangıç: <span className="font-semibold">{formatDate(selectedEvent.startsAt)}</span></div>
                      {selectedEvent.endsAt && (
                        <div>Bitiş: <span className="font-semibold">{formatDate(selectedEvent.endsAt)}</span></div>
                      )}
                    </div>
                  </div>

                  {/* Location Card */}
                  <div className="p-3 rounded-2xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07] space-y-1">
                    <div className="flex items-center gap-1.5 font-medium text-neutral-500">
                      <MapPin className="w-3.5 h-3.5" /> Konum ({selectedEvent.locationType === "online" ? "Çevrimiçi" : "Fiziksel"})
                    </div>
                    <div className="dark:text-neutral-200 text-neutral-800 break-words font-medium">
                      {selectedEvent.location || "Konum belirtilmemiş"}
                    </div>
                  </div>

                  {/* Organizer / Club Card */}
                  <div className="p-3 rounded-2xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07] space-y-1">
                    <div className="flex items-center gap-1.5 font-medium text-neutral-500">
                      <Shield className="w-3.5 h-3.5" /> Organizatör / Kaynak
                    </div>
                    <div className="dark:text-neutral-200 text-neutral-800">
                      <div>Kaynak: <span className="font-semibold">{selectedEvent.source === "club" ? selectedEvent.club.name : "Genel Topluluk"}</span></div>
                      <div>Oluşturan: <span className="font-semibold">{selectedEvent.creator.name || selectedEvent.creator.email || "İsimsiz"}</span></div>
                    </div>
                  </div>

                  {/* Capacity & Participants Card */}
                  <div className="p-3 rounded-2xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07] space-y-1">
                    <div className="flex items-center gap-1.5 font-medium text-neutral-500">
                      <Users className="w-3.5 h-3.5" /> Katılım Durumu
                    </div>
                    <div className="dark:text-neutral-200 text-neutral-800">
                      <div>Kayıtlı Katılımcı: <span className="font-semibold text-emerald-500">{selectedEvent._count?.participants || 0}</span></div>
                      <div>Kontenjan: <span className="font-semibold">{selectedEvent.capacity ? selectedEvent.capacity : "Sınırsız"}</span></div>
                    </div>
                  </div>
                </div>

                {/* Description Box */}
                <div className="p-3.5 rounded-2xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07] space-y-1">
                  <div className="font-semibold text-neutral-400">Açıklama</div>
                  <p className="dark:text-neutral-200 text-neutral-800 leading-relaxed whitespace-pre-wrap">
                    {selectedEvent.description || "Açıklama girilmemiş."}
                  </p>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-0 pt-3 border-t dark:border-white/10 border-neutral-200 flex items-center justify-between gap-2 mt-auto">
                <div className="text-[11px] dark:text-neutral-400 text-neutral-500">
                  Oluşturulma: {formatDate(selectedEvent.createdAt)}
                </div>

                <div className="flex items-center gap-1.5 ml-auto">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setViewOpen(false)}
                    className="rounded-xl text-xs h-7.5 px-3 border dark:border-white/10 border-neutral-200 dark:text-neutral-300 text-neutral-700"
                  >
                    Kapat
                  </Button>

                  <Button
                    type="button"
                    variant="default"
                    onClick={() => {
                      const target = selectedEvent;
                      setViewOpen(false);
                      handleEditClick(target);
                    }}
                    className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:opacity-90 text-xs h-7.5 px-3 font-semibold shadow-xs"
                  >
                    <Edit className="w-3 h-3 mr-1" />
                    Düzenle
                  </Button>

                  <Button
                    type="button"
                    variant="default"
                    onClick={() => {
                      const target = selectedEvent;
                      setViewOpen(false);
                      handleDeleteClick(target);
                    }}
                    className="rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs h-7.5 px-3 font-semibold shadow-sm"
                  >
                    <Trash2 className="w-3 h-3 mr-1" />
                    Etkinliği Sil
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* EDIT EVENT MODAL */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border rounded-[24px] p-5 shadow-2xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold dark:text-white flex items-center gap-2">
              <Edit className="w-4 h-4 text-blue-500" />
              Etkinliği Düzenle
            </DialogTitle>
            <DialogDescription className="text-xs dark:text-neutral-400">
              Etkinlik bilgilerini güncelleyin. Değişiklikler anında yansır.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-3 my-2">
            <div className="space-y-1.5">
              <Label htmlFor="title" className="text-xs font-semibold dark:text-neutral-300">Etkinlik Başlığı</Label>
              <Input
                id="title"
                value={editForm.title}
                onChange={(e) => setEditForm((prev) => ({ ...prev, title: e.target.value }))}
                required
                className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1.5">
                <Label htmlFor="type" className="text-xs font-semibold dark:text-neutral-300">Etkinlik Türü</Label>
                <Input
                  id="type"
                  value={editForm.type}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, type: e.target.value }))}
                  required
                  className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="capacity" className="text-xs font-semibold dark:text-neutral-300">Kontenjan (Boş = Sınırsız)</Label>
                <Input
                  id="capacity"
                  type="number"
                  placeholder="Sınırsız"
                  value={editForm.capacity}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, capacity: e.target.value }))}
                  className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1.5">
                <Label htmlFor="startsAt" className="text-xs font-semibold dark:text-neutral-300">Başlangıç Tarihi</Label>
                <Input
                  id="startsAt"
                  type="datetime-local"
                  value={editForm.startsAt}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, startsAt: e.target.value }))}
                  required
                  className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="endsAt" className="text-xs font-semibold dark:text-neutral-300">Bitiş Tarihi</Label>
                <Input
                  id="endsAt"
                  type="datetime-local"
                  value={editForm.endsAt}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, endsAt: e.target.value }))}
                  className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1.5">
                <Label htmlFor="locationType" className="text-xs font-semibold dark:text-neutral-300">Konum Tipi</Label>
                <select
                  id="locationType"
                  value={editForm.locationType}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, locationType: e.target.value }))}
                  className="w-full h-8.5 px-2.5 dark:bg-neutral-900 bg-white border dark:border-white/10 border-neutral-300 rounded-xl dark:text-white text-neutral-900 text-xs focus:outline-none"
                >
                  <option value="online">Online / Çevrimiçi</option>
                  <option value="physical">Physical / Fiziksel</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="location" className="text-xs font-semibold dark:text-neutral-300">Konum Linki / Adres</Label>
                <Input
                  id="location"
                  placeholder={editForm.locationType === "online" ? "Zoom linki, Discord..." : "Kütüphane salon 3, Kafe..."}
                  value={editForm.location}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, location: e.target.value }))}
                  className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-semibold dark:text-neutral-300">Açıklama</Label>
              <Textarea
                id="description"
                value={editForm.description}
                onChange={(e) => setEditForm((prev) => ({ ...prev, description: e.target.value }))}
                rows={3}
                className="rounded-xl text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl text-xs h-8 px-3.5"
                onClick={() => setEditOpen(false)}
              >
                İptal
              </Button>
              <Button
                type="submit"
                disabled={isEditLoading}
                className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs h-8 px-4 font-semibold shadow-sm"
              >
                {isEditLoading ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
}
