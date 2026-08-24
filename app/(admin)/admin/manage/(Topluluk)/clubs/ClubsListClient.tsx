'use client';

import { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import { Label } from "@/components/ui/label";
import {
  Search,
  X,
  Users,
  Shield,
  Globe,
  Lock,
  Mail,
  Crown,
  Star,
  AlertCircle,
  AlertTriangle,
  Calendar,
  User,
  ListFilter,
  Eye,
  EyeOff,
  Trophy,
  Trash2,
  Edit,
  ExternalLink,
  Check,
  CheckSquare,
  Square,
  SlidersHorizontal,
  RefreshCw,
  Copy,
  Layers,
  Tag,
  ChevronDown,
} from "lucide-react";
import { ClubItem } from "./page";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";

const PRIVACY_CONFIG: Record<string, { label: string; icon: typeof Globe; color: string }> = {
  acik: { label: "Açık", icon: Globe, color: "dark:bg-emerald-500/15 bg-emerald-50 dark:text-emerald-400 text-emerald-700 border dark:border-emerald-500/20 border-emerald-200" },
  kapali: { label: "Kapalı", icon: Lock, color: "dark:bg-red-500/15 bg-red-50 dark:text-red-400 text-red-700 border dark:border-red-500/20 border-red-200" },
  davetli: { label: "Davetli", icon: Mail, color: "dark:bg-amber-500/15 bg-amber-50 dark:text-amber-400 text-amber-700 border dark:border-amber-500/20 border-amber-200" },
};

const CATEGORY_LABELS: Record<string, string> = {
  siir: "Şiir",
  roman: "Roman",
  hikaye: "Hikaye",
  deneme: "Deneme",
  elestiri: "Eleştiri",
  genel: "Genel Edebiyat",
  ceviri: "Çeviri",
  diger: "Diğer",
};

type FilterState = {
  status: "all" | "active" | "inactive";
  privacy: string;
  category: string;
};

const DEFAULT_FILTERS: FilterState = {
  status: "all",
  privacy: "all",
  category: "all",
};

export default function ClubsListClient({ initialClubs }: { initialClubs: ClubItem[] }) {
  const router = useRouter();
  const { toast } = useToast();

  const [clubs, setClubs] = useState<ClubItem[]>(initialClubs);
  const [refreshing, setRefreshing] = useState(false);

  // Search & Filter state
  const [search, setSearch, resetSearch] = usePersistedState<string>('admin_manage_clubs_search', '');
  const [tempSearch, setTempSearch] = useState(search);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
    'admin_manage_clubs_filters',
    DEFAULT_FILTERS
  );
  const [tempFilters, setTempFilters] = useState<FilterState>(filters);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_clubs_page', 1);

  // Multi-Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBatchDeleteDialog, setShowBatchDeleteDialog] = useState(false);
  const [isBatchDeleteLoading, setIsBatchDeleteLoading] = useState(false);

  // Modals state
  const [selectedClub, setSelectedClub] = useState<ClubItem | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isSingleDeleteLoading, setIsSingleDeleteLoading] = useState(false);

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

  // Filtered clubs
  const filteredClubs = useMemo(() => {
    return clubs.filter((club) => {
      if (search) {
        const q = search.toLowerCase();
        const matchName = club.name.toLowerCase().includes(q);
        const matchOwner = club.owner.name?.toLowerCase().includes(q);
        const matchVP = club.vicePresident?.name?.toLowerCase().includes(q);
        const matchCategory = club.category?.toLowerCase().includes(q);
        const matchDesc = club.description?.toLowerCase().includes(q);

        if (!matchName && !matchOwner && !matchVP && !matchCategory && !matchDesc) {
          return false;
        }
      }

      if (filters.status === "active" && !club.isActive) return false;
      if (filters.status === "inactive" && club.isActive) return false;
      if (filters.privacy !== "all" && club.privacy !== filters.privacy) return false;
      if (filters.category !== "all" && club.category !== filters.category) return false;

      return true;
    });
  }, [clubs, search, filters]);

  const ITEMS_PER_PAGE = 20;
  const paginatedClubs = filteredClubs.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // Active filter count
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.status !== "all") count++;
    if (filters.privacy !== "all") count++;
    if (filters.category !== "all") count++;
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
  const handleSelectClub = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    const pageIds = paginatedClubs.map((c) => c.id);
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
      toast({ title: "Yenilendi", description: "Kulüp listesi güncellendi." });
    } finally {
      setTimeout(() => setRefreshing(false), 500);
    }
  };

  // Modal Triggers
  const handleViewClick = (club: ClubItem) => {
    setSelectedClub(club);
    setViewOpen(true);
  };

  const handleDeleteClick = (club: ClubItem) => {
    setSelectedClub(club);
    setDeleteOpen(true);
  };

  // Delete Single Club
  const handleDeleteConfirm = async () => {
    if (!selectedClub) return;

    setIsSingleDeleteLoading(true);
    try {
      const response = await fetch(`/api/admin/clubs/${selectedClub.id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Kulüp silinemedi.");

      toast({
        title: "Başarılı",
        description: "Kulüp başarıyla silindi.",
      });

      setClubs((prev) => prev.filter((c) => c.id !== selectedClub.id));
      setSelectedIds((prev) => prev.filter((id) => id !== selectedClub.id));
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
          fetch(`/api/admin/clubs/${id}`, { method: "DELETE" }).then((res) => {
            if (!res.ok) throw new Error(`Silme başarısız: ${id}`);
            return id;
          })
        )
      );

      const successfulIds = results
        .filter((r): r is PromiseFulfilledResult<string> => r.status === "fulfilled")
        .map((r) => r.value);

      if (successfulIds.length > 0) {
        setClubs((prev) => prev.filter((c) => !successfulIds.includes(c.id)));
        setSelectedIds((prev) => prev.filter((id) => !successfulIds.includes(id)));
        toast({
          title: "Toplu Silme Tamamlandı",
          description: `${successfulIds.length} adet kulüp başarıyla kaldırıldı.`,
        });
      }

      const failedCount = results.length - successfulIds.length;
      if (failedCount > 0) {
        toast({
          title: "Kısmi Hata",
          description: `${failedCount} adet kulüp silinirken hata oluştu.`,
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

  // Copy ID helper
  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    toast({ title: "Kopyalandı", description: "Kulüp ID panoya kopyalandı." });
  };

  // Stats calculation
  const totalClubs = clubs.length;
  const activeCount = clubs.filter((c) => c.isActive).length;
  const inactiveCount = clubs.filter((c) => !c.isActive).length;
  const totalMembers = clubs.reduce((sum, c) => sum + (c._count?.members || 0), 0);
  const selectedCount = selectedIds.length;

  const isAllOnPageSelected =
    paginatedClubs.length > 0 && paginatedClubs.every((c) => selectedIds.includes(c.id));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Kulüp Yönetimi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 text-xs mt-0.5">
              Topluluk kulüplerini inceleyin, üyelerini takip edin ve yönetin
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

          <Link href="/topluluk/kulupler" target="_blank">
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
        {/* Card 1: Toplam Kulüp (Mavi) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <ListFilter className="w-6 h-6 dark:text-blue-200 text-blue-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Kulüp</div>
                <div className="text-2xl font-semibold dark:text-white text-neutral-900">{totalClubs}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Aktif Kulüpler (Yeşil) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Eye className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Aktif Kulüpler</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{activeCount}</div>
            </div>
          </div>
        </div>

        {/* Card 3: Toplam Üye (Mor) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Users className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Üye</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{totalMembers}</div>
            </div>
          </div>
        </div>

        {/* Card 4: Pasif / Seçili (Turuncu) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <EyeOff className="w-6 h-6 dark:text-amber-200 text-amber-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">
                  {selectedCount > 0 ? "Seçili Kulüp" : "Pasif Kulüpler"}
                </div>
                <div className="text-2xl font-semibold dark:text-white text-neutral-900">
                  {selectedCount > 0 ? selectedCount : inactiveCount}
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
              placeholder="Kulüp adı, başkan, yardımcı, kategori veya açıklama ara..."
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

                {/* Status Filter */}
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold dark:text-neutral-300 text-neutral-700 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-blue-500" /> Durum
                  </Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "all", label: "Tümü" },
                      { id: "active", label: "Aktif" },
                      { id: "inactive", label: "Pasif" },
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

                {/* Privacy Filter */}
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold dark:text-neutral-300 text-neutral-700 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-blue-500" /> Gizlilik
                  </Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: "all", label: "Tümü" },
                      { id: "acik", label: "Açık" },
                      { id: "kapali", label: "Kapalı" },
                      { id: "davetli", label: "Davetli" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTempFilters((prev) => ({ ...prev, privacy: opt.id }))}
                        className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all ${
                          tempFilters.privacy === opt.id
                            ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                            : "border-transparent dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Category Filter */}
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold dark:text-neutral-300 text-neutral-700 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-blue-500" /> Kategori
                  </Label>
                  <select
                    value={tempFilters.category}
                    onChange={(e) => setTempFilters((prev) => ({ ...prev, category: e.target.value }))}
                    className="w-full h-8 px-2.5 rounded-xl text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border dark:text-white text-neutral-900 focus:outline-none"
                  >
                    <option value="all">Tüm Kategoriler</option>
                    {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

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
            {filters.status !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-600/10 text-blue-500 border border-blue-500/20 font-semibold">
                Durum: {filters.status === "active" ? "Aktif" : "Pasif"}
                <button type="button" onClick={() => setFilters((prev) => ({ ...prev, status: "all" }))}>
                  <X className="w-3 h-3 ml-0.5 hover:text-blue-700" />
                </button>
              </span>
            )}
            {filters.privacy !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-600/10 text-blue-500 border border-blue-500/20 font-semibold">
                Gizlilik: {PRIVACY_CONFIG[filters.privacy]?.label || filters.privacy}
                <button type="button" onClick={() => setFilters((prev) => ({ ...prev, privacy: "all" }))}>
                  <X className="w-3 h-3 ml-0.5 hover:text-blue-700" />
                </button>
              </span>
            )}
            {filters.category !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-600/10 text-blue-500 border border-blue-500/20 font-semibold">
                Kategori: {CATEGORY_LABELS[filters.category] || filters.category}
                <button type="button" onClick={() => setFilters((prev) => ({ ...prev, category: "all" }))}>
                  <X className="w-3 h-3 ml-0.5 hover:text-blue-700" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Unified List View (Transparent Background & No Border, Hover Effect) */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border dark:border-white/10 border-black/10 rounded-3xl overflow-hidden">
        {filteredClubs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-14 h-14 dark:bg-white/5 bg-black/5 rounded-2xl flex items-center justify-center">
              <AlertCircle className="w-7 h-7 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-200 text-neutral-800 text-sm font-semibold">
                Kulüp bulunamadı
              </p>
              <p className="dark:text-neutral-400 text-neutral-500 text-xs mt-0.5">
                Filtrelerinizi değiştirerek tekrar deneyin.
              </p>
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[650px] w-full">
            <div className="p-3 space-y-1.5 min-w-[700px]">
              {paginatedClubs.map((club) => {
                const isSelected = selectedIds.includes(club.id);
                const privacyConfig = PRIVACY_CONFIG[club.privacy] || PRIVACY_CONFIG.acik;
                const PrivacyIcon = privacyConfig.icon;

                return (
                  <div
                    key={club.id}
                    className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${
                      isSelected
                        ? "dark:bg-blue-500/15 bg-blue-100/70"
                        : "bg-transparent dark:hover:bg-white/5 hover:bg-black/5"
                    }`}
                  >
                    {/* Checkbox */}
                    <button
                      type="button"
                      onClick={() => handleSelectClub(club.id)}
                      className={`flex-shrink-0 w-4.5 h-4.5 rounded-md border-2 flex items-center justify-center transition-all ${
                        isSelected
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "dark:border-neutral-600 border-neutral-300 hover:border-blue-500"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>

                    {/* Club Logo */}
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl dark:bg-white/10 bg-black/10 flex items-center justify-center overflow-hidden border dark:border-white/10 border-black/10">
                      {club.logo ? (
                        <Image
                          src={club.logo}
                          alt={club.name}
                          width={40}
                          height={40}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Shield className="w-5 h-5 text-blue-500" />
                      )}
                    </div>

                    {/* Club Info */}
                    <div className="flex-1 min-w-0">
                      {/* Top row */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold dark:text-white text-neutral-900 text-xs truncate max-w-[280px]">
                          {club.name}
                        </span>

                        {/* Active/Inactive badge */}
                        {club.isActive ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-md text-[10px] font-semibold dark:bg-emerald-500/15 bg-emerald-50 dark:text-emerald-400 text-emerald-700 border dark:border-emerald-500/20 border-emerald-200">
                            <Eye className="w-2.5 h-2.5" /> Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-md text-[10px] font-semibold dark:bg-red-500/15 bg-red-50 dark:text-red-400 text-red-700 border dark:border-red-500/20 border-red-200">
                            <EyeOff className="w-2.5 h-2.5" /> Pasif
                          </span>
                        )}

                        {/* Category badge */}
                        {club.category && (
                          <span className="inline-flex items-center px-1.5 py-0.2 rounded-md text-[10px] font-semibold dark:bg-violet-500/15 bg-violet-50 dark:text-violet-400 text-violet-700 border dark:border-violet-500/20 border-violet-200">
                            {CATEGORY_LABELS[club.category] || club.category}
                          </span>
                        )}

                        {/* Privacy badge */}
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded-md text-[10px] font-semibold ${privacyConfig.color}`}>
                          <PrivacyIcon className="w-2.5 h-2.5" />
                          {privacyConfig.label}
                        </span>
                      </div>

                      {/* Meta subrow */}
                      <div className="flex items-center gap-3 mt-1 flex-wrap text-[11px] dark:text-neutral-400 text-neutral-500">
                        {/* Owner */}
                        <span className="flex items-center gap-1 font-medium dark:text-neutral-300 text-neutral-700 truncate max-w-[140px]">
                          <Crown className="w-3 h-3 text-amber-500 flex-shrink-0" />
                          {club.owner.name || "Bilinmeyen"}
                        </span>

                        {/* Vice President */}
                        {club.vicePresident && (
                          <span className="flex items-center gap-1 truncate max-w-[140px]">
                            <Star className="w-3 h-3 text-blue-500 flex-shrink-0" />
                            {club.vicePresident.name}
                          </span>
                        )}

                        {/* Members */}
                        <span className="flex items-center gap-1 font-semibold dark:text-neutral-200 text-neutral-800">
                          <Users className="w-3 h-3 text-neutral-400" />
                          {club._count?.members || 0}/{club.capacity} Üye
                        </span>

                        {/* Points */}
                        <span className="flex items-center gap-1 font-semibold text-amber-500">
                          <Trophy className="w-3 h-3" />
                          {club.points} Puan
                        </span>

                        {/* Date */}
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-neutral-400" />
                          {new Date(club.createdAt).toLocaleDateString("tr-TR")}
                        </span>
                      </div>

                      {/* Description preview */}
                      {club.description && (
                        <p className="text-[11px] dark:text-neutral-500 text-neutral-400 mt-0.5 truncate max-w-xl">
                          {club.description}
                        </p>
                      )}
                    </div>

                    {/* Actions (Blue, White, Black, Red) */}
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => handleViewClick(club)}
                        className="dark:bg-white bg-black dark:text-black text-white hover:opacity-90 active:scale-95 text-xs h-7.5 px-3 rounded-xl font-semibold shadow-xs flex items-center gap-1.5 transition-all"
                      >
                        <Eye className="w-3 h-3" /> İncele
                      </Button>

                      <Link href={`/admin/edit/clubs/${club.id}`}>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="dark:bg-white/10 bg-black/5 dark:border-white/10 border-neutral-200 dark:text-white text-neutral-800 hover:dark:bg-white/15 hover:bg-black/10 active:scale-95 text-xs h-7.5 px-3 rounded-xl font-medium flex items-center gap-1.5 transition-all"
                        >
                          <Edit className="w-3 h-3" /> Yönet
                        </Button>
                      </Link>

                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => handleDeleteClick(club)}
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
          totalCount={filteredClubs.length}
          itemsPerPage={ITEMS_PER_PAGE}
          unitName="kulüp"
        />
      </div>

      {/* VIEW / INSPECT CLUB MODAL */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-5 shadow-2xl flex flex-col gap-0 overflow-hidden">
          {selectedClub && (
            <>
              {/* Modal Header */}
              <DialogHeader className="p-0 pb-3 border-b dark:border-white/10 border-neutral-200">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl dark:bg-white/10 bg-black/10 flex items-center justify-center overflow-hidden border dark:border-white/10 border-black/10 flex-shrink-0">
                      {selectedClub.logo ? (
                        <Image
                          src={selectedClub.logo}
                          alt={selectedClub.name}
                          width={48}
                          height={48}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Shield className="w-6 h-6 text-blue-500" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <DialogTitle className="text-base font-bold dark:text-white text-neutral-900">
                          {selectedClub.name}
                        </DialogTitle>
                        {selectedClub.isActive ? (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold dark:bg-emerald-500/15 bg-emerald-50 dark:text-emerald-400 text-emerald-700 border dark:border-emerald-500/20 border-emerald-200">
                            Aktif
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold dark:bg-red-500/15 bg-red-50 dark:text-red-400 text-red-700 border dark:border-red-500/20 border-red-200">
                            Pasif
                          </span>
                        )}
                      </div>
                      <DialogDescription className="text-xs dark:text-neutral-400 text-neutral-500 mt-1 flex items-center gap-2">
                        <span>ID: <code className="font-mono text-[10px] dark:bg-white/5 bg-black/5 px-1 py-0.5 rounded">{selectedClub.id}</code></span>
                        <button
                          type="button"
                          onClick={() => handleCopyId(selectedClub.id)}
                          className="text-neutral-400 hover:dark:text-white hover:text-black"
                          title="ID Kopyala"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </DialogDescription>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Link
                      href={`/topluluk/kuluplerim/${selectedClub.id}`}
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
                  {/* Management Card */}
                  <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-500">
                      <Crown className="w-3.5 h-3.5" /> Yönetim Ekibi
                    </div>
                    <div className="dark:text-neutral-200 text-neutral-800">
                      <div>Başkan: <span className="font-semibold">{selectedClub.owner.name || "Bilinmiyor"}</span></div>
                      <div>Başkan Yardımcısı: <span className="font-semibold">{selectedClub.vicePresident?.name || "Atanmadı"}</span></div>
                    </div>
                  </div>

                  {/* Membership Card */}
                  <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-blue-500">
                      <Users className="w-3.5 h-3.5" /> Üyelik & Kapasite
                    </div>
                    <div className="dark:text-neutral-200 text-neutral-800">
                      <div>Kayıtlı Üye: <span className="font-bold text-blue-500">{selectedClub._count?.members || 0}</span></div>
                      <div>Maksimum Kapasite: <span className="font-semibold">{selectedClub.capacity}</span></div>
                    </div>
                  </div>

                  {/* Privacy & Points Card */}
                  <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-emerald-500">
                      <Trophy className="w-3.5 h-3.5" /> Puan & Gizlilik
                    </div>
                    <div className="dark:text-neutral-200 text-neutral-800">
                      <div>Kulüp Puanı: <span className="font-bold text-amber-500">{selectedClub.points} Puan</span></div>
                      <div>Gizlilik: <span className="font-semibold">{PRIVACY_CONFIG[selectedClub.privacy]?.label || selectedClub.privacy}</span></div>
                    </div>
                  </div>

                  {/* Category & Date Card */}
                  <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-violet-500">
                      <Calendar className="w-3.5 h-3.5" /> Kategori & Tarih
                    </div>
                    <div className="dark:text-neutral-200 text-neutral-800">
                      <div>Kategori: <span className="font-semibold">{selectedClub.category ? (CATEGORY_LABELS[selectedClub.category] || selectedClub.category) : "Belirtilmemiş"}</span></div>
                      <div>Kuruluş Tarihi: <span className="font-semibold">{new Date(selectedClub.createdAt).toLocaleDateString("tr-TR")}</span></div>
                    </div>
                  </div>
                </div>

                {/* Description Box */}
                <div className="p-3.5 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-1">
                  <div className="font-semibold text-neutral-400">Kulüp Açıklaması</div>
                  <p className="dark:text-neutral-200 text-neutral-800 leading-relaxed whitespace-pre-wrap">
                    {selectedClub.description || "Açıklama girilmemiş."}
                  </p>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-0 pt-3 border-t dark:border-white/10 border-neutral-200 flex items-center justify-between gap-2 mt-auto">
                <div className="text-[11px] dark:text-neutral-400 text-neutral-500">
                  Slug: <code className="font-mono text-[10px]">{selectedClub.slug}</code>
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

                  <Link href={`/admin/edit/clubs/${selectedClub.id}`}>
                    <Button
                      type="button"
                      variant="default"
                      className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:opacity-90 text-xs h-7.5 px-3 font-semibold shadow-xs"
                    >
                      <Edit className="w-3 h-3 mr-1" />
                      Yönet
                    </Button>
                  </Link>

                  <Button
                    type="button"
                    variant="default"
                    onClick={() => {
                      const target = selectedClub;
                      setViewOpen(false);
                      handleDeleteClick(target);
                    }}
                    className="rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs h-7.5 px-3 font-semibold shadow-sm"
                  >
                    <Trash2 className="w-3 h-3 mr-1" />
                    Kulübü Sil
                  </Button>
                </div>
              </div>
            </>
          )}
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
              Kulübü Silmek İstiyor Musunuz?
            </DialogTitle>
            <DialogDescription className="text-center text-xs dark:text-neutral-400">
              Bu işlem geri alınamaz. Kulübe ait tüm veriler, etkinlikler ve üyelikler kalıcı olarak silinecektir.
            </DialogDescription>
          </DialogHeader>

          {selectedClub && (
            <div className="dark:bg-white/5 bg-black/5 p-3.5 rounded-2xl border dark:border-white/5 border-black/5 text-xs space-y-1.5 my-1">
              <div>
                <span className="font-semibold text-neutral-400">Kulüp Adı:</span>{" "}
                <span className="font-bold dark:text-white text-neutral-900">{selectedClub.name}</span>
              </div>
              <div>
                <span className="font-semibold text-neutral-400">Başkan:</span>{" "}
                <span className="font-medium dark:text-neutral-300 text-neutral-800">
                  {selectedClub.owner.name || "Bilinmiyor"}
                </span>
              </div>
              <div className="text-[11px] text-red-400 font-medium pt-1.5 border-t dark:border-white/5 border-black/5">
                Kayıtlı <strong>{selectedClub._count?.members || 0} üyenin</strong> kulüp üyeliği sonlandırılacaktır.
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
              {isSingleDeleteLoading ? "Siliniyor..." : "Evet, Kulübü Sil"}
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
              Seçilen {selectedCount} Kulübü Sil
            </DialogTitle>
            <DialogDescription className="text-center text-xs dark:text-neutral-400">
              Seçtiğiniz {selectedCount} adet kulüp ve bağlı tüm kayıtlar kalıcı olarak silinecektir.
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
