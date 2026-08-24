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
  Book,
  FileText,
  Users,
  Eye,
  Trash2,
  Edit,
  ChevronDown,
  ChevronUp,
  Bookmark,
  Calendar,
  AlertTriangle,
  Download,
  CheckCircle,
  Globe,
  ListFilter,
  User,
  Layers,
  X,
  AlertCircle,
  Check,
  CheckSquare,
  Square,
  ExternalLink,
  SlidersHorizontal,
  RefreshCw,
  Copy,
  Tag,
  BookOpen,
} from "lucide-react";
import { AdminLibraryWorkItem, AdminLibraryEntryItem } from "./page";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";

const CATEGORY_LABELS: Record<string, string> = {
  POETRY: "Şiir",
  STORY: "Hikaye",
  NOVEL: "Roman",
  ESSAY: "Deneme",
  REVIEW: "İnceleme / Eleştiri",
};

const CATEGORY_COLORS: Record<string, string> = {
  POETRY: "dark:bg-purple-500/15 dark:text-purple-400 dark:border-purple-500/20 bg-purple-50 text-purple-700 border-purple-200",
  STORY: "dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/20 bg-blue-50 text-blue-700 border-blue-200",
  NOVEL: "dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/20 bg-emerald-50 text-emerald-700 border-emerald-200",
  ESSAY: "dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/20 bg-amber-50 text-amber-700 border-amber-200",
  REVIEW: "dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/20 bg-rose-50 text-rose-700 border-rose-200",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Taslak",
  PUBLISHED: "Yayında",
  SCHEDULED: "Planlanmış",
};

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "dark:bg-neutral-500/15 bg-neutral-100 dark:text-neutral-400 text-neutral-600 border dark:border-white/10 border-neutral-200",
  PUBLISHED: "dark:bg-emerald-500/15 bg-emerald-50 dark:text-emerald-400 text-emerald-700 border dark:border-emerald-500/20 border-emerald-200 font-semibold",
  SCHEDULED: "dark:bg-blue-500/15 bg-blue-50 dark:text-blue-400 text-blue-700 border dark:border-blue-500/20 border-blue-200",
};

type FilterState = {
  source: "all" | "club" | "community";
  category: string;
  hasEntries: "all" | "yes" | "no";
};

const DEFAULT_FILTERS: FilterState = {
  source: "all",
  category: "all",
  hasEntries: "all",
};

export default function LibraryListClient({ initialWorks }: { initialWorks: AdminLibraryWorkItem[] }) {
  const router = useRouter();
  const { toast } = useToast();

  const [works, setWorks] = useState<AdminLibraryWorkItem[]>(initialWorks);
  const [expandedWorks, setExpandedWorks] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);

  // Search & Filter state
  const [search, setSearch, resetSearch] = usePersistedState<string>("admin_manage_library_search", "");
  const [tempSearch, setTempSearch] = useState(search);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
    "admin_manage_library_filters",
    DEFAULT_FILTERS
  );
  const [tempFilters, setTempFilters] = useState<FilterState>(filters);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>("admin_manage_library_page", 1);

  // Multi-Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBatchDeleteDialog, setShowBatchDeleteDialog] = useState(false);
  const [isBatchDeleteLoading, setIsBatchDeleteLoading] = useState(false);

  // Selection states for Modals
  const [selectedWork, setSelectedWork] = useState<AdminLibraryWorkItem | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<AdminLibraryEntryItem | null>(null);

  // Modals state
  const [editWorkOpen, setEditWorkOpen] = useState(false);
  const [deleteWorkOpen, setDeleteWorkOpen] = useState(false);
  const [viewEntryOpen, setViewEntryOpen] = useState(false);
  const [editEntryOpen, setEditEntryOpen] = useState(false);
  const [deleteEntryOpen, setDeleteEntryOpen] = useState(false);

  const [isWorkDeleteLoading, setIsWorkDeleteLoading] = useState(false);
  const [isEntryDeleteLoading, setIsEntryDeleteLoading] = useState(false);
  const [isWorkEditLoading, setIsWorkEditLoading] = useState(false);
  const [isEntryEditLoading, setIsEntryEditLoading] = useState(false);

  // Forms state
  const [workForm, setWorkForm] = useState({
    title: "",
    category: "NOVEL",
    description: "",
    reviewedSubject: "",
  });

  const [entryForm, setEntryForm] = useState({
    title: "",
    description: "",
    content: "",
    status: "PUBLISHED",
    season: "",
    episode: "",
    pageNumber: "",
  });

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

  // Accordion toggle
  const toggleWorkExpand = (workId: string) => {
    setExpandedWorks((prev) => ({
      ...prev,
      [workId]: !prev[workId],
    }));
  };

  // Filtered works
  const filteredWorks = useMemo(() => {
    return works.filter((work) => {
      if (search) {
        const q = search.toLowerCase();
        const matchTitle = work.title.toLowerCase().includes(q);
        const matchDesc = work.description?.toLowerCase().includes(q);
        const matchClub = work.club?.name?.toLowerCase().includes(q);
        const matchAuthor = work.author?.name?.toLowerCase().includes(q) || work.author?.email?.toLowerCase().includes(q);
        const matchSubject = work.reviewedSubject?.toLowerCase().includes(q);
        const matchEntries = work.entries.some(
          (entry) =>
            entry.title.toLowerCase().includes(q) ||
            (entry.description && entry.description.toLowerCase().includes(q))
        );

        if (!matchTitle && !matchDesc && !matchClub && !matchAuthor && !matchSubject && !matchEntries) {
          return false;
        }
      }

      if (filters.source !== "all" && work.source !== filters.source) return false;
      if (filters.category !== "all" && work.category !== filters.category) return false;

      if (filters.hasEntries === "yes" && work.entries.length === 0) return false;
      if (filters.hasEntries === "no" && work.entries.length > 0) return false;

      return true;
    });
  }, [works, search, filters]);

  const ITEMS_PER_PAGE = 20;
  const paginatedWorks = filteredWorks.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // Active filter count
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.source !== "all") count++;
    if (filters.category !== "all") count++;
    if (filters.hasEntries !== "all") count++;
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
  const handleSelectWork = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    const pageIds = paginatedWorks.map((w) => w.id);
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
      toast({ title: "Yenilendi", description: "Kütüphane listesi güncellendi." });
    } finally {
      setTimeout(() => setRefreshing(false), 500);
    }
  };

  // Modal Triggers
  const handleEditWorkClick = (work: AdminLibraryWorkItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedWork(work);
    setWorkForm({
      title: work.title,
      category: work.category,
      description: work.description || "",
      reviewedSubject: work.reviewedSubject || "",
    });
    setEditWorkOpen(true);
  };

  const handleDeleteWorkClick = (work: AdminLibraryWorkItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedWork(work);
    setDeleteWorkOpen(true);
  };

  const handleViewEntryClick = (entry: AdminLibraryEntryItem, work: AdminLibraryWorkItem) => {
    setSelectedEntry(entry);
    setSelectedWork(work);
    setViewEntryOpen(true);
  };

  const handleEditEntryClick = (entry: AdminLibraryEntryItem, work: AdminLibraryWorkItem) => {
    setSelectedEntry(entry);
    setSelectedWork(work);
    setEntryForm({
      title: entry.title,
      description: entry.description || "",
      content: entry.content,
      status: entry.status,
      season: entry.season !== null ? String(entry.season) : "",
      episode: entry.episode !== null ? String(entry.episode) : "",
      pageNumber: entry.pageNumber !== null ? String(entry.pageNumber) : "",
    });
    setEditEntryOpen(true);
  };

  const handleDeleteEntryClick = (entry: AdminLibraryEntryItem, work: AdminLibraryWorkItem) => {
    setSelectedEntry(entry);
    setSelectedWork(work);
    setDeleteEntryOpen(true);
  };

  // API Mutators
  const handleWorkFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWork) return;

    setIsWorkEditLoading(true);
    try {
      const response = await fetch(`/api/admin/library/works/${selectedWork.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workForm),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Eser güncellenemedi.");

      toast({
        title: "Başarılı",
        description: "Kütüphane eseri başarıyla güncellendi.",
      });

      setWorks((prev) =>
        prev.map((w) =>
          w.id === selectedWork.id
            ? {
                ...w,
                title: workForm.title,
                category: workForm.category,
                description: workForm.description || null,
                reviewedSubject: workForm.reviewedSubject || null,
              }
            : w
        )
      );

      setEditWorkOpen(false);
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setIsWorkEditLoading(false);
    }
  };

  const handleWorkDeleteConfirm = async () => {
    if (!selectedWork) return;

    setIsWorkDeleteLoading(true);
    try {
      const response = await fetch(`/api/admin/library/works/${selectedWork.id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Eser silinemedi.");

      toast({
        title: "Başarılı",
        description: "Kütüphane eseri ve tüm bölümleri silindi.",
      });

      setWorks((prev) => prev.filter((w) => w.id !== selectedWork.id));
      setSelectedIds((prev) => prev.filter((id) => id !== selectedWork.id));
      setDeleteWorkOpen(false);
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setIsWorkDeleteLoading(false);
    }
  };

  const handleEntryFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry || !selectedWork) return;

    setIsEntryEditLoading(true);
    try {
      const response = await fetch(`/api/admin/library/entries/${selectedEntry.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entryForm),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Bölüm güncellenemedi.");

      toast({
        title: "Başarılı",
        description: "Bölüm / Girdi başarıyla güncellendi.",
      });

      setWorks((prev) =>
        prev.map((w) => {
          if (w.id === selectedWork.id) {
            return {
              ...w,
              entries: w.entries.map((entry) =>
                entry.id === selectedEntry.id
                  ? {
                      ...entry,
                      title: entryForm.title,
                      description: entryForm.description || null,
                      content: entryForm.content,
                      status: entryForm.status,
                      season: entryForm.season ? Number(entryForm.season) : null,
                      episode: entryForm.episode ? Number(entryForm.episode) : null,
                      pageNumber: entryForm.pageNumber ? Number(entryForm.pageNumber) : null,
                      publishedAt: entryForm.status === "PUBLISHED" ? new Date().toISOString() : null,
                    }
                  : entry
              ),
            };
          }
          return w;
        })
      );

      setEditEntryOpen(false);
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setIsEntryEditLoading(false);
    }
  };

  const handleEntryDeleteConfirm = async () => {
    if (!selectedEntry || !selectedWork) return;

    setIsEntryDeleteLoading(true);
    try {
      const response = await fetch(`/api/admin/library/entries/${selectedEntry.id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Bölüm silinemedi.");

      toast({
        title: "Başarılı",
        description: "Bölüm başarıyla silindi.",
      });

      setWorks((prev) =>
        prev.map((w) => {
          if (w.id === selectedWork.id) {
            return {
              ...w,
              entries: w.entries.filter((entry) => entry.id !== selectedEntry.id),
            };
          }
          return w;
        })
      );

      setDeleteEntryOpen(false);
      if (viewEntryOpen) setViewEntryOpen(false);
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setIsEntryDeleteLoading(false);
    }
  };

  // Bulk Delete
  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return;
    setIsBatchDeleteLoading(true);

    try {
      const results = await Promise.allSettled(
        selectedIds.map((id) =>
          fetch(`/api/admin/library/works/${id}`, { method: "DELETE" }).then((res) => {
            if (!res.ok) throw new Error(`Silme başarısız: ${id}`);
            return id;
          })
        )
      );

      const successfulIds = results
        .filter((r): r is PromiseFulfilledResult<string> => r.status === "fulfilled")
        .map((r) => r.value);

      if (successfulIds.length > 0) {
        setWorks((prev) => prev.filter((w) => !successfulIds.includes(w.id)));
        setSelectedIds((prev) => prev.filter((id) => !successfulIds.includes(id)));
        toast({
          title: "Toplu Silme Tamamlandı",
          description: `${successfulIds.length} adet eser başarıyla kaldırıldı.`,
        });
      }

      const failedCount = results.length - successfulIds.length;
      if (failedCount > 0) {
        toast({
          title: "Kısmi Hata",
          description: `${failedCount} adet eser silinirken hata oluştu.`,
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
      return new Date(dateStr).toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // Copy ID helper
  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    toast({ title: "Kopyalandı", description: "Eser ID panoya kopyalandı." });
  };

  // Stats calculation
  const totalWorks = works.length;
  const clubWorksCount = works.filter((w) => w.source === "club").length;
  const communityWorksCount = works.filter((w) => w.source === "community").length;
  const totalViews = works.reduce((sum, w) => sum + w.entries.reduce((vSum, e) => vSum + e.views, 0), 0);
  const selectedCount = selectedIds.length;

  const isAllOnPageSelected =
    paginatedWorks.length > 0 && paginatedWorks.every((w) => selectedIds.includes(w.id));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Kütüphane Yönetimi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 text-xs mt-0.5">
              Kulüp ve Genel Topluluk kütüphanelerindeki tüm eserleri ve bölümleri yönetin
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

          <Link href="/topluluk/kutuphane" target="_blank">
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
        {/* Card 1: Toplam Eser (Mavi) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Book className="w-6 h-6 dark:text-blue-200 text-blue-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Eser</div>
                <div className="text-2xl font-semibold dark:text-white text-neutral-900">{totalWorks}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Kulüp Eserleri (Yeşil) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Users className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Kulüp Eserleri</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{clubWorksCount}</div>
            </div>
          </div>
        </div>

        {/* Card 3: Topluluk Eserleri (Mor) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Globe className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Topluluk Eserleri</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{communityWorksCount}</div>
            </div>
          </div>
        </div>

        {/* Card 4: Toplam Okunma / Seçili (Turuncu) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-orange-500/20 dark:via-amber-500/10 dark:to-transparent from-orange-200 to-amber-100" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Eye className="w-6 h-6 dark:text-orange-200 text-orange-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">
                  {selectedCount > 0 ? "Seçili Eser" : "Toplam Okunma"}
                </div>
                <div className="text-2xl font-semibold dark:text-white text-neutral-900">
                  {selectedCount > 0 ? selectedCount : totalViews}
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
              placeholder="Eser adı, bölüm, yazar, inceleme konusu veya kulüp ara..."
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

                {/* Has Entries Filter */}
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold dark:text-neutral-300 text-neutral-700 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-500" /> Bölüm Durumu
                  </Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "all", label: "Tümü" },
                      { id: "yes", label: "Bölümlü" },
                      { id: "no", label: "Bölümsüz" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTempFilters((prev) => ({ ...prev, hasEntries: opt.id as any }))}
                        className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all ${
                          tempFilters.hasEntries === opt.id
                            ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                            : "border-transparent dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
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
            {filters.source !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-600/10 text-blue-500 border border-blue-500/20 font-semibold">
                Kaynak: {filters.source === "club" ? "Kulüp" : "Topluluk"}
                <button type="button" onClick={() => setFilters((prev) => ({ ...prev, source: "all" }))}>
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
            {filters.hasEntries !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-600/10 text-blue-500 border border-blue-500/20 font-semibold">
                Durum: {filters.hasEntries === "yes" ? "Bölümlü" : "Bölümsüz"}
                <button type="button" onClick={() => setFilters((prev) => ({ ...prev, hasEntries: "all" }))}>
                  <X className="w-3 h-3 ml-0.5 hover:text-blue-700" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Unified List View (Transparent Background & No Border, Hover Effect) */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border dark:border-white/10 border-black/10 rounded-3xl overflow-hidden">
        {filteredWorks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-14 h-14 dark:bg-white/5 bg-black/5 rounded-2xl flex items-center justify-center">
              <AlertCircle className="w-7 h-7 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-200 text-neutral-800 text-sm font-semibold">
                Eser bulunamadı
              </p>
              <p className="dark:text-neutral-400 text-neutral-500 text-xs mt-0.5">
                Filtrelerinizi değiştirerek tekrar deneyin.
              </p>
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[650px] w-full">
            <div className="p-3 space-y-2 min-w-[700px]">
              {paginatedWorks.map((work) => {
                const isSelected = selectedIds.includes(work.id);
                const isExpanded = !!expandedWorks[work.id];

                return (
                  <div
                    key={work.id}
                    className={`flex flex-col gap-2 p-3 rounded-2xl transition-all ${
                      isSelected
                        ? "dark:bg-blue-500/15 bg-blue-100/70"
                        : "bg-transparent dark:hover:bg-white/5 hover:bg-black/5"
                    }`}
                  >
                    {/* Main Row */}
                    <div className="flex items-center gap-3">
                      {/* Checkbox */}
                      <button
                        type="button"
                        onClick={() => handleSelectWork(work.id)}
                        className={`flex-shrink-0 w-4.5 h-4.5 rounded-md border-2 flex items-center justify-center transition-all ${
                          isSelected
                            ? "bg-blue-600 border-blue-600 text-white"
                            : "dark:border-neutral-600 border-neutral-300 hover:border-blue-500"
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </button>

                      {/* Book Icon Box */}
                      <div className="flex-shrink-0 w-10 h-10 rounded-xl dark:bg-white/10 bg-black/10 flex items-center justify-center border dark:border-white/10 border-black/10">
                        <Book className="w-5 h-5 text-blue-500" />
                      </div>

                      {/* Work Details */}
                      <div className="flex-1 min-w-0">
                        {/* Top row */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold dark:text-white text-neutral-900 text-xs truncate max-w-[280px]">
                            {work.title}
                          </span>

                          <span className={`inline-flex items-center px-1.5 py-0.2 rounded-md text-[10px] font-semibold border ${CATEGORY_COLORS[work.category]}`}>
                            {CATEGORY_LABELS[work.category] || work.category}
                          </span>

                          <span
                            className={`inline-flex items-center px-1.5 py-0.2 rounded-md text-[10px] font-semibold border ${
                              work.source === "club"
                                ? "dark:bg-violet-500/15 dark:text-violet-400 dark:border-violet-500/20 bg-violet-50 text-violet-700 border-violet-200"
                                : "dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/20 bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {work.source === "club" ? "Kulüp Eseri" : "Topluluk Eseri"}
                          </span>

                          {work.reviewedSubject && (
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded-md text-[10px] font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 border dark:border-white/10 border-black/10 truncate max-w-[150px]">
                              Konu: {work.reviewedSubject}
                            </span>
                          )}
                        </div>

                        {/* Meta info subrow */}
                        <div className="flex items-center gap-3 mt-1 flex-wrap text-[11px] dark:text-neutral-400 text-neutral-500">
                          {/* Author */}
                          <div className="flex items-center gap-1.5 font-medium dark:text-neutral-300 text-neutral-700">
                            {work.author.image ? (
                              <img
                                src={work.author.image}
                                alt=""
                                className="w-4 h-4 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center text-[9px] text-white font-bold">
                                {(work.author.name || "U")[0].toUpperCase()}
                              </div>
                            )}
                            <span className="truncate max-w-[120px]">{work.author.name || "İsimsiz"}</span>
                          </div>

                          {/* Source Name */}
                          <span className="flex items-center gap-1 truncate max-w-[130px]">
                            <Layers className="w-3 h-3 text-violet-500" />
                            {work.source === "club" ? work.club.name : "Genel Topluluk"}
                          </span>

                          {/* Followers */}
                          <span className="flex items-center gap-1">
                            <Bookmark className="w-3 h-3 text-neutral-400" />
                            {work._count?.followers || 0} takip
                          </span>

                          {/* Chapters */}
                          <span className="flex items-center gap-1 font-semibold dark:text-neutral-200 text-neutral-800">
                            <FileText className="w-3 h-3 text-blue-500" />
                            {work.entries.length} bölüm
                          </span>

                          {/* Created date */}
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-neutral-400" />
                            {formatDate(work.createdAt)}
                          </span>
                        </div>
                      </div>

                      {/* Actions (Blue, White, Black, Red) */}
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <Button
                          type="button"
                          variant="default"
                          size="sm"
                          onClick={() => toggleWorkExpand(work.id)}
                          className="dark:bg-white bg-black dark:text-black text-white hover:opacity-90 active:scale-95 text-xs h-7.5 px-3 rounded-xl font-semibold shadow-xs flex items-center gap-1.5 transition-all"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>Bölümler ({work.entries.length})</span>
                          {isExpanded ? <ChevronUp className="w-3 h-3 ml-0.5" /> : <ChevronDown className="w-3 h-3 ml-0.5" />}
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => handleEditWorkClick(work, e)}
                          className="dark:bg-white/10 bg-black/5 dark:border-white/10 border-neutral-200 dark:text-white text-neutral-800 hover:dark:bg-white/15 hover:bg-black/10 active:scale-95 text-xs h-7.5 px-3 rounded-xl font-medium flex items-center gap-1.5 transition-all"
                        >
                          <Edit className="w-3 h-3" /> Düzenle
                        </Button>

                        <Button
                          type="button"
                          variant="default"
                          size="sm"
                          onClick={(e) => handleDeleteWorkClick(work, e)}
                          className="dark:bg-red-500/15 bg-red-50 dark:text-red-400 text-red-700 hover:bg-red-600 hover:text-white active:scale-95 text-xs h-7.5 px-3 rounded-xl font-semibold transition-all flex items-center gap-1.5 shadow-none"
                        >
                          <Trash2 className="w-3 h-3" /> Sil
                        </Button>
                      </div>
                    </div>

                    {/* Accordion Entries Sublist */}
                    {isExpanded && (
                      <div className="mt-2 pt-2.5 border-t dark:border-white/5 border-black/5 pl-8 pr-1 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold dark:text-neutral-400 text-neutral-500 mb-1">
                          <span>Bölümler & Girdiler ({work.entries.length})</span>
                          {work.description && (
                            <span className="text-[11px] italic text-neutral-400 line-clamp-1 max-w-md">
                              "{work.description}"
                            </span>
                          )}
                        </div>

                        {work.entries.length > 0 ? (
                          <div className="space-y-1">
                            {work.entries.map((entry) => (
                              <div
                                key={entry.id}
                                className="flex items-center justify-between gap-3 p-2 px-3 rounded-xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 text-xs"
                              >
                                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 text-neutral-700 flex-shrink-0">
                                    {entry.season !== null || entry.episode !== null ? (
                                      <>
                                        {entry.season !== null && `${entry.season}.S `}
                                        {entry.episode !== null && `${entry.episode}.Bölüm`}
                                      </>
                                    ) : entry.pageNumber !== null ? (
                                      `Sayfa ${entry.pageNumber}`
                                    ) : (
                                      "Girdi"
                                    )}
                                  </span>

                                  <span className="font-semibold dark:text-white text-neutral-900 truncate">
                                    {entry.title}
                                  </span>

                                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-semibold border ${STATUS_COLORS[entry.status]}`}>
                                    {STATUS_LABELS[entry.status] || entry.status}
                                  </span>
                                </div>

                                <div className="flex items-center gap-3 text-[11px] text-neutral-400 flex-shrink-0">
                                  <span className="flex items-center gap-1">
                                    <Eye className="w-3 h-3" /> {entry.views} okuma
                                  </span>

                                  <div className="flex items-center gap-1">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleViewEntryClick(entry, work)}
                                      className="rounded-lg h-6 px-2 text-[11px] hover:bg-neutral-200 dark:hover:bg-white/10 gap-1 font-semibold"
                                    >
                                      <Eye className="w-3 h-3" /> Oku
                                    </Button>

                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleEditEntryClick(entry, work)}
                                      className="rounded-lg h-6 px-2 text-[11px] text-blue-500 hover:bg-blue-500/10 gap-1 font-semibold"
                                    >
                                      <Edit className="w-3 h-3" /> Düzenle
                                    </Button>

                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleDeleteEntryClick(entry, work)}
                                      className="rounded-lg h-6 px-2 text-[11px] text-red-500 hover:bg-red-500/10 gap-1 font-semibold"
                                    >
                                      <Trash2 className="w-3 h-3" /> Sil
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-4 rounded-xl border border-dashed dark:border-white/10 border-neutral-300 text-neutral-400 text-xs">
                            Bu esere ait henüz bölüm eklenmemiş.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}

        <AdminPagination
          page={page}
          setPage={setPage}
          totalCount={filteredWorks.length}
          itemsPerPage={ITEMS_PER_PAGE}
          unitName="eser"
        />
      </div>

      {/* EDIT WORK MODAL */}
      <Dialog open={editWorkOpen} onOpenChange={setEditWorkOpen}>
        <DialogContent className="max-w-md dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-5 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold dark:text-white flex items-center gap-2">
              <Edit className="w-4 h-4 text-blue-500" />
              Eseri Düzenle
            </DialogTitle>
            <DialogDescription className="text-xs dark:text-neutral-400">
              Eser ana bilgilerini güncelleyin.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleWorkFormSubmit} className="space-y-3 my-2">
            <div className="space-y-1.5">
              <Label htmlFor="workTitle" className="text-xs font-semibold dark:text-neutral-300">Eser Başlığı</Label>
              <Input
                id="workTitle"
                value={workForm.title}
                onChange={(e) => setWorkForm((prev) => ({ ...prev, title: e.target.value }))}
                required
                className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="workCategory" className="text-xs font-semibold dark:text-neutral-300">Kategori</Label>
              <select
                id="workCategory"
                value={workForm.category}
                onChange={(e) => setWorkForm((prev) => ({ ...prev, category: e.target.value }))}
                className="w-full h-8.5 px-2.5 dark:bg-neutral-900 bg-white border dark:border-white/10 border-neutral-300 rounded-xl dark:text-white text-neutral-900 text-xs focus:outline-none"
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reviewedSubject" className="text-xs font-semibold dark:text-neutral-300">İnceleme Konusu (Opsiyonel)</Label>
              <Input
                id="reviewedSubject"
                placeholder="Örn: Nutuk, Sabahat..."
                value={workForm.reviewedSubject}
                onChange={(e) => setWorkForm((prev) => ({ ...prev, reviewedSubject: e.target.value }))}
                className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="workDescription" className="text-xs font-semibold dark:text-neutral-300">Açıklama</Label>
              <Textarea
                id="workDescription"
                value={workForm.description}
                onChange={(e) => setWorkForm((prev) => ({ ...prev, description: e.target.value }))}
                rows={3}
                className="rounded-xl text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl text-xs h-8 px-3.5"
                onClick={() => setEditWorkOpen(false)}
              >
                İptal
              </Button>
              <Button
                type="submit"
                disabled={isWorkEditLoading}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-8 px-4 font-semibold shadow-sm"
              >
                {isWorkEditLoading ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE WORK CONFIRMATION MODAL */}
      <Dialog open={deleteWorkOpen} onOpenChange={setDeleteWorkOpen}>
        <DialogContent className="max-w-md dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center mb-2 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <DialogTitle className="text-center font-bold text-lg dark:text-white">
              Eseri Silmek İstiyor Musunuz?
            </DialogTitle>
            <DialogDescription className="text-center text-xs dark:text-neutral-400">
              Bu işlem geri alınamaz. Eser ve bağlı olan tüm bölümler kalıcı olarak silinecektir.
            </DialogDescription>
          </DialogHeader>

          {selectedWork && (
            <div className="dark:bg-white/5 bg-black/5 p-3.5 rounded-2xl border dark:border-white/5 border-black/5 text-xs space-y-1.5 my-1">
              <div>
                <span className="font-semibold text-neutral-400">Eser Başlığı:</span>{" "}
                <span className="font-bold dark:text-white text-neutral-900">{selectedWork.title}</span>
              </div>
              <div>
                <span className="font-semibold text-neutral-400">Kaynak:</span>{" "}
                <span className="font-medium dark:text-neutral-300 text-neutral-800">
                  {selectedWork.source === "club" ? selectedWork.club.name : "Genel Topluluk"}
                </span>
              </div>
              <div className="text-[11px] text-red-400 font-medium pt-1.5 border-t dark:border-white/5 border-black/5">
                Bu işlemle birlikte <strong>{selectedWork.entries.length} adet bölüm</strong> kalıcı olarak silinecektir.
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:justify-center pt-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl flex-1 text-xs"
              onClick={() => setDeleteWorkOpen(false)}
            >
              Vazgeç
            </Button>
            <Button
              type="button"
              disabled={isWorkDeleteLoading}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl flex-1 text-xs font-semibold shadow-sm"
              onClick={handleWorkDeleteConfirm}
            >
              {isWorkDeleteLoading ? "Siliniyor..." : "Evet, Eseri Sil"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* VIEW ENTRY MODAL */}
      <Dialog open={viewEntryOpen} onOpenChange={setViewEntryOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-5 shadow-2xl flex flex-col gap-0 overflow-hidden">
          {selectedEntry && (
            <>
              <DialogHeader className="p-0 pb-3 border-b dark:border-white/10 border-neutral-200">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <DialogTitle className="text-base font-bold dark:text-white text-neutral-900">
                        {selectedEntry.title}
                      </DialogTitle>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${STATUS_COLORS[selectedEntry.status]}`}>
                        {STATUS_LABELS[selectedEntry.status] || selectedEntry.status}
                      </span>
                    </div>
                    <DialogDescription className="text-xs dark:text-neutral-400 text-neutral-500 mt-1 flex items-center gap-2">
                      <span>Eser: <strong className="dark:text-neutral-200 text-neutral-800">{selectedWork?.title}</strong></span>
                      <span>•</span>
                      <span>{selectedEntry.views} Okunma</span>
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1 text-xs">
                {/* Meta Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5">
                  <div>
                    <span className="text-neutral-400 text-[10px] uppercase font-semibold block">Sıra / Bölüm</span>
                    <span className="font-bold dark:text-white text-neutral-900">
                      {selectedEntry.season !== null || selectedEntry.episode !== null ? (
                        `${selectedEntry.season || 0}. Sezon ${selectedEntry.episode || 0}. Bölüm`
                      ) : selectedEntry.pageNumber !== null ? (
                        `Sayfa ${selectedEntry.pageNumber}`
                      ) : (
                        "Belirtilmemiş"
                      )}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-400 text-[10px] uppercase font-semibold block">Oluşturulma</span>
                    <span className="font-medium dark:text-neutral-200 text-neutral-800">{formatDate(selectedEntry.createdAt)}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 text-[10px] uppercase font-semibold block">Görüntülenme</span>
                    <span className="font-bold text-blue-500">{selectedEntry.views}</span>
                  </div>
                </div>

                {/* Description */}
                {selectedEntry.description && (
                  <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5">
                    <span className="text-neutral-400 font-semibold block mb-0.5">Özet / Not</span>
                    <p className="dark:text-neutral-300 text-neutral-700 italic leading-relaxed">
                      {selectedEntry.description}
                    </p>
                  </div>
                )}

                {/* Content */}
                <div className="space-y-1">
                  <span className="text-neutral-400 font-semibold block">İçerik Metni</span>
                  <div className="p-4 rounded-2xl dark:bg-white/5 bg-black/5 font-normal leading-relaxed dark:text-neutral-200 text-neutral-800 whitespace-pre-wrap max-h-80 overflow-y-auto border dark:border-white/5 border-black/5">
                    {selectedEntry.content}
                  </div>
                </div>

                {/* File Attachment */}
                {selectedEntry.fileUrl && (
                  <div className="p-3.5 rounded-2xl dark:bg-blue-500/10 bg-blue-50 border border-blue-500/20 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-blue-500" />
                      <div>
                        <p className="text-xs font-semibold dark:text-blue-400 text-blue-700">Ekli Dosya</p>
                        <p className="text-[11px] text-neutral-500 truncate max-w-xs">{selectedEntry.fileName || "Dosya"}</p>
                      </div>
                    </div>
                    <a
                      href={selectedEntry.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-bold text-blue-500 hover:underline flex items-center gap-1"
                    >
                      İndir / Görüntüle
                    </a>
                  </div>
                )}
              </div>

              <div className="p-0 pt-3 border-t dark:border-white/10 border-neutral-200 flex items-center justify-between gap-2 mt-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setViewEntryOpen(false)}
                  className="rounded-xl text-xs h-7.5 px-3"
                >
                  Kapat
                </Button>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="default"
                    onClick={() => {
                      const entry = selectedEntry;
                      const work = selectedWork;
                      setViewEntryOpen(false);
                      if (work && entry) handleEditEntryClick(entry, work);
                    }}
                    className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:opacity-90 text-xs h-7.5 px-3 font-semibold shadow-xs"
                  >
                    <Edit className="w-3 h-3 mr-1" /> Düzenle
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* EDIT ENTRY MODAL */}
      <Dialog open={editEntryOpen} onOpenChange={setEditEntryOpen}>
        <DialogContent className="max-w-xl dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-5 shadow-2xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold dark:text-white flex items-center gap-2">
              <Edit className="w-4 h-4 text-blue-500" />
              Bölümü Düzenle
            </DialogTitle>
            <DialogDescription className="text-xs dark:text-neutral-400">
              {selectedWork && `${selectedWork.title} eserine ait bölümü güncelleyin.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEntryFormSubmit} className="space-y-3 my-2">
            <div className="space-y-1.5">
              <Label htmlFor="entryTitle" className="text-xs font-semibold dark:text-neutral-300">Bölüm / Girdi Başlığı</Label>
              <Input
                id="entryTitle"
                value={entryForm.title}
                onChange={(e) => setEntryForm((prev) => ({ ...prev, title: e.target.value }))}
                required
                className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="space-y-1.5">
                <Label htmlFor="season" className="text-xs font-semibold dark:text-neutral-300">Sezon No</Label>
                <Input
                  id="season"
                  type="number"
                  placeholder="Opsiyonel"
                  value={entryForm.season}
                  onChange={(e) => setEntryForm((prev) => ({ ...prev, season: e.target.value }))}
                  className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="episode" className="text-xs font-semibold dark:text-neutral-300">Bölüm No</Label>
                <Input
                  id="episode"
                  type="number"
                  placeholder="Opsiyonel"
                  value={entryForm.episode}
                  onChange={(e) => setEntryForm((prev) => ({ ...prev, episode: e.target.value }))}
                  className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pageNumber" className="text-xs font-semibold dark:text-neutral-300">Sayfa No</Label>
                <Input
                  id="pageNumber"
                  type="number"
                  placeholder="Opsiyonel"
                  value={entryForm.pageNumber}
                  onChange={(e) => setEntryForm((prev) => ({ ...prev, pageNumber: e.target.value }))}
                  className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1.5">
                <Label htmlFor="entryStatus" className="text-xs font-semibold dark:text-neutral-300">Yayın Durumu</Label>
                <select
                  id="entryStatus"
                  value={entryForm.status}
                  onChange={(e) => setEntryForm((prev) => ({ ...prev, status: e.target.value }))}
                  className="w-full h-8.5 px-2.5 dark:bg-neutral-900 bg-white border dark:border-white/10 border-neutral-300 rounded-xl dark:text-white text-neutral-900 text-xs focus:outline-none"
                >
                  {Object.entries(STATUS_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="entryDesc" className="text-xs font-semibold dark:text-neutral-300">Özet / Not</Label>
                <Input
                  id="entryDesc"
                  placeholder="Girdi hakkında kısa not"
                  value={entryForm.description}
                  onChange={(e) => setEntryForm((prev) => ({ ...prev, description: e.target.value }))}
                  className="rounded-xl h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="entryContent" className="text-xs font-semibold dark:text-neutral-300">İçerik Metni</Label>
              <Textarea
                id="entryContent"
                value={entryForm.content}
                onChange={(e) => setEntryForm((prev) => ({ ...prev, content: e.target.value }))}
                required
                rows={6}
                className="rounded-xl text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white leading-relaxed"
              />
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl text-xs h-8 px-3.5"
                onClick={() => setEditEntryOpen(false)}
              >
                İptal
              </Button>
              <Button
                type="submit"
                disabled={isEntryEditLoading}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-8 px-4 font-semibold shadow-sm"
              >
                {isEntryEditLoading ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE ENTRY CONFIRMATION MODAL */}
      <Dialog open={deleteEntryOpen} onOpenChange={setDeleteEntryOpen}>
        <DialogContent className="max-w-md dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center mb-2 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <DialogTitle className="text-center font-bold text-lg dark:text-white">
              Bölümü Silmek İstiyor Musunuz?
            </DialogTitle>
            <DialogDescription className="text-center text-xs dark:text-neutral-400">
              Bu bölüm kalıcı olarak kütüphaneden kaldırılacaktır.
            </DialogDescription>
          </DialogHeader>

          {selectedEntry && (
            <div className="dark:bg-white/5 bg-black/5 p-3.5 rounded-2xl border dark:border-white/5 border-black/5 text-xs space-y-1.5 my-1">
              <div>
                <span className="font-semibold text-neutral-400">Bölüm:</span>{" "}
                <span className="font-bold dark:text-white text-neutral-900">{selectedEntry.title}</span>
              </div>
              {selectedWork && (
                <div>
                  <span className="font-semibold text-neutral-400">Ait Olduğu Eser:</span>{" "}
                  <span className="font-medium dark:text-neutral-300 text-neutral-800">{selectedWork.title}</span>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:justify-center pt-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl flex-1 text-xs"
              onClick={() => setDeleteEntryOpen(false)}
            >
              Vazgeç
            </Button>
            <Button
              type="button"
              disabled={isEntryDeleteLoading}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl flex-1 text-xs font-semibold shadow-sm"
              onClick={handleEntryDeleteConfirm}
            >
              {isEntryDeleteLoading ? "Siliniyor..." : "Evet, Bölümü Sil"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* BULK DELETE WORKS CONFIRMATION MODAL */}
      <Dialog open={showBatchDeleteDialog} onOpenChange={setShowBatchDeleteDialog}>
        <DialogContent className="max-w-md dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center mb-2 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <DialogTitle className="text-center font-bold text-lg dark:text-white">
              Seçilen {selectedCount} Eseri Sil
            </DialogTitle>
            <DialogDescription className="text-center text-xs dark:text-neutral-400">
              Seçtiğiniz {selectedCount} adet eser ve altındaki tüm bölümler kalıcı olarak silinecektir.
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
