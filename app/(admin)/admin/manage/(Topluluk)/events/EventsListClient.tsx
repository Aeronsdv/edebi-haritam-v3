"use client";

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
  const [showBatchDeleteDialog, setShowBatchDeleteDialog] = useState(false);
  const [isBatchDeleteLoading, setIsBatchDeleteLoading] = useState(false);

  // Modals state
  const [selectedEvent, setSelectedEvent] = useState<ClientEventItem | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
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
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold dark:bg-emerald-500/15 bg-emerald-50 dark:text-emerald-400 text-emerald-700 border dark:border-emerald-500/20 border-emerald-200 animate-pulse">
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
  const handleDeleteClick = (event: ClientEventItem) => {
    setSelectedEvent(event);
    setDeleteOpen(true);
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
  const handleDeleteConfirm = async () => {
    if (!selectedEvent) return;

    setIsSingleDeleteLoading(true);
    try {
      const response = await fetch(`/api/admin/events/${selectedEvent.id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Etkinlik iptal edilemedi.");

      toast({
        title: "Başarılı",
        description: "Etkinlik başarıyla silindi ve katılımcılar bilgilendirildi.",
      });

      setEvents((prev) => prev.filter((ev) => ev.id !== selectedEvent.id));
      setSelectedIds((prev) => prev.filter((id) => id !== selectedEvent.id));
      setDeleteOpen(false);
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

      setShowBatchDeleteDialog(false);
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

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Etkinlik Yönetimi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 text-xs mt-0.5">
              Kulüp ve Genel Topluluk etkinliklerini inceleyin, filtreleyin ve yönetin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="default"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border dark:text-neutral-200 text-neutral-800 hover:dark:bg-white/10 hover:bg-neutral-100 hover:scale-105 active:scale-95 transition-all rounded-xl text-xs h-8 px-3"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${refreshing ? "animate-spin" : ""}`} />
            Yenile
          </Button>

          {selectedCount > 0 && (
            <Button
              variant="default"
              size="sm"
              onClick={() => setShowBatchDeleteDialog(true)}
              disabled={isBatchDeleteLoading}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs h-8 px-3 font-semibold shadow-sm hover:scale-105 active:scale-95 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              {isBatchDeleteLoading ? "Siliniyor..." : `Sil (${selectedCount})`}
            </Button>
          )}

          <Link href="/topluluk/etkinlikler" target="_blank">
            <Button
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-8 px-3.5 font-semibold gap-1.5 shadow-sm hover:scale-105 active:scale-95 transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Toplulukta Gör
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats 4-Grid (Restored Gradient Design) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Toplam Etkinlik (Mavi) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <ListFilter className="w-6 h-6 dark:text-blue-200 text-blue-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Etkinlik</div>
                <div className="text-2xl font-semibold dark:text-white text-neutral-900">{totalCount}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Kulüp Etkinlikleri (Yeşil) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Users className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Kulüp Etkinlikleri</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{clubCount}</div>
            </div>
          </div>
        </div>

        {/* Card 3: Topluluk Etkinlikleri (Mor) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Globe className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Topluluk Etkinlikleri</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{communityCount}</div>
            </div>
          </div>
        </div>

        {/* Card 4: Yaklaşan / Seçili (Turuncu) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Clock className="w-6 h-6 dark:text-amber-200 text-amber-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">
                  {selectedCount > 0 ? "Seçili Etkinlik" : "Yaklaşan Etkinlikler"}
                </div>
                <div className="text-2xl font-semibold dark:text-white text-neutral-900">
                  {selectedCount > 0 ? selectedCount : upcomingCount}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border dark:border-white/10 border-black/10 rounded-2xl p-3">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <Input
              placeholder="Etkinlik başlığı, açıklama, kulüp veya oluşturan ara..."
              value={tempSearch}
              onChange={(e) => setTempSearch(e.target.value)}
              className="pl-9 h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
            />
            {tempSearch && (
              <button
                type="button"
                onClick={() => setTempSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:dark:text-white hover:text-black"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {/* Select All Button */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleToggleSelectAll}
              className="rounded-xl text-xs h-8.5 px-3 gap-1.5 border dark:border-white/10 border-neutral-200 dark:text-neutral-300 text-neutral-700"
            >
              {isAllOnPageSelected ? (
                <CheckSquare className="w-3.5 h-3.5 text-blue-500" />
              ) : (
                <Square className="w-3.5 h-3.5 text-neutral-400" />
              )}
              <span>{isAllOnPageSelected ? "Tümünü Bırak" : "Tümünü Seç"}</span>
            </Button>

            {/* Filter Popover */}
            <Popover open={showFilters} onOpenChange={setShowFilters}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-xl text-xs h-8.5 px-3 gap-1.5 border dark:border-white/10 border-neutral-200 dark:text-neutral-300 text-neutral-700"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-blue-500" />
                  <span>Filtreler</span>
                  {activeFilterCount > 0 && (
                    <span className="h-4 px-1 text-[10px] rounded-full bg-blue-600 text-white font-bold flex items-center justify-center">
                      {activeFilterCount}
                    </span>
                  )}
                  <ChevronDown className="w-3 h-3 text-neutral-400" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-80 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-3.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100 space-y-3 shadow-2xl"
                align="end"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-xs dark:text-white text-neutral-900">Gelişmiş Filtreler</h3>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900 flex items-center gap-1 transition-colors"
                  >
                    <X className="w-3 h-3" />
                    Sıfırla
                  </button>
                </div>

                {/* Source Filter */}
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold dark:text-neutral-300 text-neutral-700 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-blue-500" /> Kaynak
                  </Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "all", label: "Tümü" },
                      { id: "club", label: "Kulüp" },
                      { id: "community", label: "Topluluk" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTempFilters((prev) => ({ ...prev, source: opt.id as any }))}
                        className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all ${
                          tempFilters.source === opt.id
                            ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                            : "border-transparent dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Location Filter */}
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold dark:text-neutral-300 text-neutral-700 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-blue-500" /> Konum Türü
                  </Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "all", label: "Tümü" },
                      { id: "online", label: "Çevrimiçi" },
                      { id: "physical", label: "Fiziksel" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTempFilters((prev) => ({ ...prev, location: opt.id as any }))}
                        className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all ${
                          tempFilters.location === opt.id
                            ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                            : "border-transparent dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Status Filter */}
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold dark:text-neutral-300 text-neutral-700 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-500" /> Durum
                  </Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: "all", label: "Tümü" },
                      { id: "upcoming", label: "Gelecek" },
                      { id: "ongoing", label: "Yayında" },
                      { id: "completed", label: "Tamamlandı" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTempFilters((prev) => ({ ...prev, status: opt.id as any }))}
                        className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all ${
                          tempFilters.status === opt.id
                            ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                            : "border-transparent dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Event Type Filter */}
                {uniqueTypes.length > 0 && (
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-semibold dark:text-neutral-300 text-neutral-700 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-blue-500" /> Etkinlik Türü
                    </Label>
                    <select
                      value={tempFilters.type}
                      onChange={(e) => setTempFilters((prev) => ({ ...prev, type: e.target.value }))}
                      className="w-full h-8 px-2.5 rounded-xl text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border dark:text-white text-neutral-900 focus:outline-none"
                    >
                      <option value="">Tüm Türler</option>
                      {uniqueTypes.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="pt-2 flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetFilters}
                    className="flex-1 rounded-xl text-xs h-8"
                  >
                    Sıfırla
                  </Button>
                  <Button
                    type="button"
                    onClick={applyFilters}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-8 font-semibold shadow-sm"
                  >
                    Uygula
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Active Filter Pills */}
        {activeFilterCount > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-2 mt-2 border-t dark:border-white/5 border-black/5 text-[11px]">
            <span className="text-neutral-400 font-medium">Aktif Filtreler:</span>
            {filters.source !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-600/10 text-blue-500 border border-blue-500/20 font-semibold">
                Kaynak: {filters.source === "club" ? "Kulüp" : "Topluluk"}
                <button type="button" onClick={() => setFilters((prev) => ({ ...prev, source: "all" }))}>
                  <X className="w-3 h-3 ml-0.5 hover:text-blue-700" />
                </button>
              </span>
            )}
            {filters.location !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-600/10 text-blue-500 border border-blue-500/20 font-semibold">
                Konum: {filters.location === "online" ? "Çevrimiçi" : "Fiziksel"}
                <button type="button" onClick={() => setFilters((prev) => ({ ...prev, location: "all" }))}>
                  <X className="w-3 h-3 ml-0.5 hover:text-blue-700" />
                </button>
              </span>
            )}
            {filters.status !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-600/10 text-blue-500 border border-blue-500/20 font-semibold">
                Durum: {filters.status === "upcoming" ? "Gelecek" : filters.status === "ongoing" ? "Yayında" : "Tamamlandı"}
                <button type="button" onClick={() => setFilters((prev) => ({ ...prev, status: "all" }))}>
                  <X className="w-3 h-3 ml-0.5 hover:text-blue-700" />
                </button>
              </span>
            )}
            {filters.type && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-600/10 text-blue-500 border border-blue-500/20 font-semibold">
                Tür: {filters.type}
                <button type="button" onClick={() => setFilters((prev) => ({ ...prev, type: "" }))}>
                  <X className="w-3 h-3 ml-0.5 hover:text-blue-700" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Unified List View (Transparent Background & No Border, Hover Effect) */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border dark:border-white/10 border-black/10 rounded-3xl overflow-hidden">
        {filteredEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-14 h-14 dark:bg-white/5 bg-black/5 rounded-2xl flex items-center justify-center">
              <AlertCircle className="w-7 h-7 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-200 text-neutral-800 text-sm font-semibold">
                Etkinlik bulunamadı
              </p>
              <p className="dark:text-neutral-400 text-neutral-500 text-xs mt-0.5">
                Filtrelerinizi değiştirerek tekrar deneyin.
              </p>
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[650px] w-full">
            <div className="p-3 space-y-1.5 min-w-[700px]">
              {paginatedEvents.map((event) => {
                const isSelected = selectedIds.includes(event.id);

                return (
                  <div
                    key={event.id}
                    className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${
                      isSelected
                        ? "dark:bg-blue-500/15 bg-blue-100/70"
                        : "bg-transparent dark:hover:bg-white/5 hover:bg-black/5"
                    }`}
                  >
                    {/* Checkbox */}
                    <button
                      type="button"
                      onClick={() => handleSelectEvent(event.id)}
                      className={`flex-shrink-0 w-4.5 h-4.5 rounded-md border-2 flex items-center justify-center transition-all ${
                        isSelected
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "dark:border-neutral-600 border-neutral-300 hover:border-blue-500"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>

                    {/* Calendar / Type Icon Box */}
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl dark:bg-white/10 bg-black/10 flex items-center justify-center border dark:border-white/10 border-black/10">
                      <Calendar className="w-5 h-5 text-blue-500" />
                    </div>

                    {/* Event Info */}
                    <div className="flex-1 min-w-0">
                      {/* Top row: Title + Badges */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold dark:text-white text-neutral-900 text-xs truncate max-w-[280px]">
                          {event.title}
                        </span>

                        {/* Status Badge */}
                        {getStatusBadge(event.startsAt, event.endsAt)}

                        {/* Source Badge */}
                        <span
                          className={`inline-flex items-center px-1.5 py-0.2 rounded-md text-[10px] font-semibold border ${
                            event.source === "club"
                              ? "dark:bg-violet-500/15 dark:text-violet-400 dark:border-violet-500/20 bg-violet-50 text-violet-700 border-violet-200"
                              : "dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/20 bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}
                        >
                          {event.source === "club" ? "Kulüp" : "Topluluk"}
                        </span>

                        {/* Location Type Badge */}
                        <span
                          className={`inline-flex items-center px-1.5 py-0.2 rounded-md text-[10px] font-semibold border ${
                            event.locationType === "online"
                              ? "dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/20 bg-blue-50 text-blue-700 border-blue-200"
                              : "dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/20 bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {event.locationType === "online" ? "Çevrimiçi" : "Fiziksel"}
                        </span>

                        {/* Type badge */}
                        <span className="inline-flex items-center px-1.5 py-0.2 rounded-md text-[10px] font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 border dark:border-white/10 border-black/10">
                          {event.type}
                        </span>
                      </div>

                      {/* Meta info row */}
                      <div className="flex items-center gap-3 mt-1 flex-wrap text-[11px] dark:text-neutral-400 text-neutral-500">
                        {/* Timing */}
                        <span className="flex items-center gap-1 font-medium dark:text-neutral-300 text-neutral-700">
                          <Clock className="w-3 h-3 text-blue-500" />
                          {formatDate(event.startsAt)}
                        </span>

                        {/* Location */}
                        <span className="flex items-center gap-1 truncate max-w-[160px]">
                          <MapPin className="w-3 h-3 text-amber-500" />
                          {event.location || (event.locationType === "online" ? "Online Link" : "Konum Yok")}
                        </span>

                        {/* Organizer / Club */}
                        <span className="flex items-center gap-1 truncate max-w-[140px]">
                          {event.source === "club" ? (
                            <>
                              <Shield className="w-3 h-3 text-violet-500" />
                              {event.club.name}
                            </>
                          ) : (
                            <>
                              <User className="w-3 h-3 text-emerald-500" />
                              {event.creator?.name || "Bilinmeyen"}
                            </>
                          )}
                        </span>

                        {/* Participants */}
                        <span className="flex items-center gap-1 font-semibold dark:text-neutral-200 text-neutral-800">
                          <Users className="w-3 h-3 text-neutral-400" />
                          {event._count?.participants || 0} / {event.capacity || "∞"} Katılımcı
                        </span>
                      </div>
                    </div>

                    {/* Actions (Blue, White, Black, Red) */}
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => handleViewClick(event)}
                        className="dark:bg-white bg-black dark:text-black text-white hover:opacity-90 active:scale-95 text-xs h-7.5 px-3 rounded-xl font-semibold shadow-xs flex items-center gap-1.5 transition-all"
                      >
                        <Eye className="w-3 h-3" /> İncele
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditClick(event)}
                        className="dark:bg-white/10 bg-black/5 dark:border-white/10 border-neutral-200 dark:text-white text-neutral-800 hover:dark:bg-white/15 hover:bg-black/10 active:scale-95 text-xs h-7.5 px-3 rounded-xl font-medium flex items-center gap-1.5 transition-all"
                      >
                        <Edit className="w-3 h-3" /> Düzenle
                      </Button>

                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => handleDeleteClick(event)}
                        className="dark:bg-red-500/15 bg-red-50 dark:text-red-400 text-red-700 hover:bg-red-600 hover:text-white active:scale-95 text-xs h-7.5 px-3 rounded-xl font-semibold transition-all flex items-center gap-1.5 shadow-none"
                      >
                        <Trash2 className="w-3 h-3" /> Sil
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}

        <AdminPagination
          page={page}
          setPage={setPage}
          totalCount={filteredEvents.length}
          itemsPerPage={ITEMS_PER_PAGE}
          unitName="etkinlik"
        />
      </div>

      {/* VIEW / INSPECT EVENT MODAL */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-5 shadow-2xl flex flex-col gap-0 overflow-hidden">
          {selectedEvent && (
            <>
              {/* Modal Header */}
              <DialogHeader className="p-0 pb-3 border-b dark:border-white/10 border-neutral-200">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <DialogTitle className="text-base font-bold dark:text-white text-neutral-900">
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
                        className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs h-7 px-2.5 gap-1 font-semibold shadow-xs"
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
                  <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-blue-500">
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
                  <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-500">
                      <MapPin className="w-3.5 h-3.5" /> Konum ({selectedEvent.locationType === "online" ? "Çevrimiçi" : "Fiziksel"})
                    </div>
                    <div className="dark:text-neutral-200 text-neutral-800 break-words font-medium">
                      {selectedEvent.location || "Konum belirtilmemiş"}
                    </div>
                  </div>

                  {/* Organizer / Club Card */}
                  <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-violet-500">
                      <Shield className="w-3.5 h-3.5" /> Organizatör / Kaynak
                    </div>
                    <div className="dark:text-neutral-200 text-neutral-800">
                      <div>Kaynak: <span className="font-semibold">{selectedEvent.source === "club" ? selectedEvent.club.name : "Genel Topluluk"}</span></div>
                      <div>Oluşturan: <span className="font-semibold">{selectedEvent.creator.name || selectedEvent.creator.email || "İsimsiz"}</span></div>
                    </div>
                  </div>

                  {/* Capacity & Participants Card */}
                  <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-emerald-500">
                      <Users className="w-3.5 h-3.5" /> Katılım Durumu
                    </div>
                    <div className="dark:text-neutral-200 text-neutral-800">
                      <div>Kayıtlı Katılımcı: <span className="font-bold text-emerald-500">{selectedEvent._count?.participants || 0}</span></div>
                      <div>Kontenjan: <span className="font-semibold">{selectedEvent.capacity ? selectedEvent.capacity : "Sınırsız"}</span></div>
                    </div>
                  </div>
                </div>

                {/* Description Box */}
                <div className="p-3.5 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-1">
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
        <DialogContent className="max-w-lg dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-5 shadow-2xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold dark:text-white flex items-center gap-2">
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
                className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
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
                  className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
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
                  className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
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
                  className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="endsAt" className="text-xs font-semibold dark:text-neutral-300">Bitiş Tarihi</Label>
                <Input
                  id="endsAt"
                  type="datetime-local"
                  value={editForm.endsAt}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, endsAt: e.target.value }))}
                  className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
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
                  className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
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
                className="rounded-xl text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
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
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-8 px-4 font-semibold shadow-sm"
              >
                {isEditLoading ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* SINGLE DELETE CONFIRMATION MODAL */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-md dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center mb-2 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <DialogTitle className="text-center font-bold text-lg dark:text-white">
              Etkinliği İptal Etmek İstiyor Musunuz?
            </DialogTitle>
            <DialogDescription className="text-center text-xs dark:text-neutral-400">
              Bu işlem geri alınamaz. Etkinlik kaydı silinecek ve kayıtlı katılımcılar bilgilendirilecektir.
            </DialogDescription>
          </DialogHeader>

          {selectedEvent && (
            <div className="dark:bg-white/5 bg-black/5 p-3.5 rounded-2xl border dark:border-white/5 border-black/5 text-xs space-y-1.5 my-1">
              <div>
                <span className="font-semibold text-neutral-400">Etkinlik:</span>{" "}
                <span className="font-bold dark:text-white text-neutral-900">{selectedEvent.title}</span>
              </div>
              <div>
                <span className="font-semibold text-neutral-400">Kaynak:</span>{" "}
                <span className="font-medium dark:text-neutral-300 text-neutral-800">
                  {selectedEvent.source === "club" ? selectedEvent.club.name : "Genel Topluluk"}
                </span>
              </div>
              <div className="text-[11px] text-red-400 font-medium pt-1.5 border-t dark:border-white/5 border-black/5">
                Katılımcılara ({selectedEvent._count?.participants || 0} kişi) bildirim gönderilecektir.
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:justify-center pt-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl flex-1 text-xs"
              onClick={() => setDeleteOpen(false)}
            >
              Vazgeç
            </Button>
            <Button
              type="button"
              disabled={isSingleDeleteLoading}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl flex-1 text-xs font-semibold shadow-sm"
              onClick={handleDeleteConfirm}
            >
              {isSingleDeleteLoading ? "Siliniyor..." : "Evet, İptal Et"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* BULK DELETE CONFIRMATION MODAL */}
      <Dialog open={showBatchDeleteDialog} onOpenChange={setShowBatchDeleteDialog}>
        <DialogContent className="max-w-md dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center mb-2 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <DialogTitle className="text-center font-bold text-lg dark:text-white">
              Seçilen {selectedCount} Etkinliği Sil
            </DialogTitle>
            <DialogDescription className="text-center text-xs dark:text-neutral-400">
              Seçtiğiniz {selectedCount} adet etkinlik kalıcı olarak iptal edilecek ve silinecektir.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:justify-center pt-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl flex-1 text-xs"
              onClick={() => setShowBatchDeleteDialog(false)}
            >
              Vazgeç
            </Button>
            <Button
              type="button"
              disabled={isBatchDeleteLoading}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl flex-1 text-xs font-semibold shadow-sm"
              onClick={handleBatchDelete}
            >
              {isBatchDeleteLoading ? "Siliniyor..." : `Tümünü Sil (${selectedCount})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
