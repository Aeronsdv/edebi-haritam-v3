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
import { Pencil } from "lucide-react";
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

const CATEGORY_LABELS: Record<string, string> = {
  POETRY: "Şiir",
  STORY: "Hikaye",
  NOVEL: "Roman",
  ESSAY: "Deneme",
  REVIEW: "İnceleme / Eleştiri",
};

const CATEGORY_COLORS: Record<string, string> = {
  POETRY: "dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/20 bg-blue-50 text-blue-700 border-blue-200",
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
  const [isBatchDeleteLoading, setIsBatchDeleteLoading] = useState(false);

  // Selection states for Modals
  const [selectedWork, setSelectedWork] = useState<AdminLibraryWorkItem | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<AdminLibraryEntryItem | null>(null);

  // Modals state
  const [editWorkOpen, setEditWorkOpen] = useState(false);
  const [viewEntryOpen, setViewEntryOpen] = useState(false);
  const [editEntryOpen, setEditEntryOpen] = useState(false);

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

  const handleDeleteWorkClick = async (work: AdminLibraryWorkItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const ok = await islandConfirm({
      title: "Eser silinsin mi?",
      description: `"${work.title}" ve bağlı ${work.entries.length} bölüm kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
      confirmLabel: "Sil",
      destructive: true,
    });
    if (ok) await handleWorkDeleteConfirm(work);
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

  const handleDeleteEntryClick = async (entry: AdminLibraryEntryItem, work: AdminLibraryWorkItem) => {
    const ok = await islandConfirm({
      title: "Bölüm silinsin mi?",
      description: `"${entry.title}" kütüphaneden kalıcı olarak kaldırılacak.`,
      confirmLabel: "Sil",
      destructive: true,
    });
    if (ok) await handleEntryDeleteConfirm(entry, work);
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

  const handleWorkDeleteConfirm = async (target: AdminLibraryWorkItem) => {

    setIsWorkDeleteLoading(true);
    try {
      const response = await fetch(`/api/admin/library/works/${target.id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Eser silinemedi.");

      toast({
        title: "Başarılı",
        description: "Kütüphane eseri ve tüm bölümleri silindi.",
      });

      setWorks((prev) => prev.filter((w) => w.id !== target.id));
      setSelectedIds((prev) => prev.filter((id) => id !== target.id));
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

  const handleEntryDeleteConfirm = async (targetEntry: AdminLibraryEntryItem, targetWork: AdminLibraryWorkItem) => {

    setIsEntryDeleteLoading(true);
    try {
      const response = await fetch(`/api/admin/library/entries/${targetEntry.id}`, {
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
          if (w.id === targetWork.id) {
            return {
              ...w,
              entries: w.entries.filter((entry) => entry.id !== targetEntry.id),
            };
          }
          return w;
        })
      );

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

  const setFilterNow = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((p) => ({ ...p, [key]: value }));
    setTempFilters((p) => ({ ...p, [key]: value }));
    setSelectedIds([]);
  };
  const filtersActive = activeFilterCount > 0 || !!search;
  const entryLabel = (e: AdminLibraryEntryItem) =>
    e.season !== null || e.episode !== null
      ? `${e.season !== null ? `${e.season}. sezon ` : ""}${e.episode !== null ? `${e.episode}. bölüm` : ""}`.trim()
      : e.pageNumber !== null
        ? `Sayfa ${e.pageNumber}`
        : null;

  return (
    <div>
      <ListHeader title="Kütüphane" description="Kulüp ve topluluk kütüphanelerindeki eserler ve bölümleri." count={works.length} onRefresh={handleRefresh} refreshing={refreshing}>
        <Link href="/topluluk/kutuphane" target="_blank" className={btn.secondary}><ExternalLink className="size-4" /> Sitede gör</Link>
      </ListHeader>

      <StatStrip
        items={[
          { label: "Toplam eser", value: works.length, icon: BookOpen },
          { label: "Kulüp", value: clubWorksCount, icon: Users },
          { label: "Topluluk", value: communityWorksCount, icon: Layers },
          { label: "Toplam okunma", value: totalViews, icon: Eye },
        ]}
      />

      <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4">
        <Segmented
          layoutId="library-category"
          value={filters.category}
          onChange={(v) => setFilterNow("category", v)}
          options={[{ value: "all", label: "Tümü" }, ...Object.entries(CATEGORY_LABELS).map(([k, l]) => ({ value: k, label: l }))]}
        />
      </div>

      <Toolbar>
        <SearchField value={tempSearch} onChange={setTempSearch} placeholder="Eser, bölüm, yazar veya kulüp ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Kaynak"
            icon={Users}
            value={filters.source}
            defaultValue="all"
            onChange={(v) => setFilterNow("source", v as FilterState["source"])}
            options={[
              { value: "all", label: "Tümü" },
              { value: "club", label: "Kulüp kütüphaneleri" },
              { value: "community", label: "Topluluk kütüphanesi" },
            ]}
          />
          <FilterMenu
            label="Bölümler"
            icon={FileText}
            value={filters.hasEntries}
            defaultValue="all"
            onChange={(v) => setFilterNow("hasEntries", v as FilterState["hasEntries"])}
            options={[
              { value: "all", label: "Tümü" },
              { value: "yes", label: "Bölümü olanlar" },
              { value: "no", label: "Bölümü olmayanlar" },
            ]}
          />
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
          paginatedWorks.length > 0 && (
            <>
              <ListCheckbox checked={isAllOnPageSelected} onChange={handleToggleSelectAll} label="Bu sayfadakilerin tümünü seç" />
              <span>{filteredWorks.length} sonuç</span>
            </>
          )
        }
        footer={<AdminPagination page={page} setPage={setPage} totalCount={filteredWorks.length} itemsPerPage={ITEMS_PER_PAGE} unitName="eser" />}
      >
        {paginatedWorks.length === 0 ? (
          <EmptyState icon={BookOpen} title="Eser bulunamadı" text={filtersActive ? "Filtreleri değiştirerek tekrar deneyin." : "Kütüphanede henüz eser yok."} />
        ) : (
          paginatedWorks.map((work) => {
            const open = !!expandedWorks[work.id];
            return (
              <div key={work.id} className="border-b border-black/[0.04] last:border-b-0 dark:border-white/[0.05]">
                <ListRow
                  selected={selectedIds.includes(work.id)}
                  onSelect={() => handleSelectWork(work.id)}
                  leading={
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-black/[0.05] text-neutral-500 dark:bg-white/[0.07]">
                      <BookOpen className="size-[18px]" strokeWidth={1.8} />
                    </span>
                  }
                  title={work.title}
                  badges={
                    <>
                      <Pill>{CATEGORY_LABELS[work.category] ?? work.category}</Pill>
                      {work.reviewedSubject && <Pill>{work.reviewedSubject}</Pill>}
                    </>
                  }
                  meta={
                    <>
                      <span>{work.author?.name ?? work.author?.email ?? "—"}</span>
                      <span className="flex items-center gap-1">
                        {work.source === "club" ? <Users className="size-3" /> : <Layers className="size-3" />}
                        {work.source === "club" ? work.club?.name : "Topluluk"}
                      </span>
                      <span className="flex items-center gap-1"><Bookmark className="size-3" /> {work._count?.followers || 0}</span>
                      <span>{formatDate(work.createdAt)}</span>
                    </>
                  }
                  actions={
                    <>
                      <button onClick={() => toggleWorkExpand(work.id)} className={btn.ghost} disabled={work.entries.length === 0}>
                        <FileText className="size-3.5" /> {work.entries.length} bölüm
                        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
                      </button>
                      <button onClick={(e) => handleEditWorkClick(work, e)} className={btn.icon} title="Düzenle"><Pencil className="size-4" /></button>
                      <button onClick={(e) => handleDeleteWorkClick(work, e)} className={btn.icon} title="Sil"><Trash2 className="size-4" /></button>
                    </>
                  }
                />
                {open && work.entries.length > 0 && (
                  <ul className="mx-4 mb-3 overflow-hidden rounded-2xl bg-black/[0.025] dark:bg-white/[0.03]">
                    {work.entries.map((entry, i) => (
                      <li key={entry.id} className={`flex items-center gap-3 px-4 py-2.5 ${i > 0 ? "border-t border-black/[0.05] dark:border-white/[0.06]" : ""}`}>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {entryLabel(entry) && <span className="text-[12px] font-medium text-neutral-500">{entryLabel(entry)}</span>}
                            <span className="truncate text-[13.5px] font-medium">{entry.title}</span>
                            <Pill tone={entry.status === "PUBLISHED" ? "good" : entry.status === "SCHEDULED" ? "accent" : "neutral"}>
                              {STATUS_LABELS[entry.status] || entry.status}
                            </Pill>
                          </div>
                          <div className="mt-0.5 flex gap-3 text-[12px] text-neutral-500">
                            <span className="flex items-center gap-1"><Eye className="size-3" /> {entry.views}</span>
                            <span>{formatDate(entry.createdAt)}</span>
                            {entry.fileName && <span className="truncate">{entry.fileName}</span>}
                          </div>
                        </div>
                        <button onClick={() => handleViewEntryClick(entry, work)} className={btn.icon} title="Oku"><Eye className="size-4" /></button>
                        <button onClick={() => handleEditEntryClick(entry, work)} className={btn.icon} title="Düzenle"><Pencil className="size-4" /></button>
                        <button onClick={() => handleDeleteEntryClick(entry, work)} className={btn.icon} title="Sil"><Trash2 className="size-4" /></button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })
        )}
      </ListPanel>

      <BulkBar count={selectedCount} onClear={() => setSelectedIds([])}>
        <button onClick={async () => {
          if (await islandConfirm({ title: `${selectedCount} eser silinsin mi?`, description: "Seçilen eserler ve altındaki tüm bölümler kalıcı olarak silinecek.", confirmLabel: "Tümünü sil", destructive: true })) await handleBatchDelete();
        }} disabled={isBatchDeleteLoading} className={`${bulkBtn} text-red-300`}>
          <Trash2 className="size-4" /> Sil
        </button>
      </BulkBar>

      {/* EDIT WORK MODAL */}
      <Dialog open={editWorkOpen} onOpenChange={setEditWorkOpen}>
        <DialogContent className="max-w-md dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border rounded-[24px] p-5 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold dark:text-white flex items-center gap-2">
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
                className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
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
                className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="workDescription" className="text-xs font-semibold dark:text-neutral-300">Açıklama</Label>
              <Textarea
                id="workDescription"
                value={workForm.description}
                onChange={(e) => setWorkForm((prev) => ({ ...prev, description: e.target.value }))}
                rows={3}
                className="rounded-xl text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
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
                className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs h-8 px-4 font-semibold shadow-sm"
              >
                {isWorkEditLoading ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* VIEW ENTRY MODAL */}
      <Dialog open={viewEntryOpen} onOpenChange={setViewEntryOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border rounded-[24px] p-5 shadow-2xl flex flex-col gap-0 overflow-hidden">
          {selectedEntry && (
            <>
              <DialogHeader className="p-0 pb-3 border-b dark:border-white/10 border-neutral-200">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <DialogTitle className="text-base font-semibold dark:text-white text-neutral-900">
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
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-2xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07]">
                  <div>
                    <span className="text-neutral-400 text-[10px] uppercase font-semibold block">Sıra / Bölüm</span>
                    <span className="font-semibold dark:text-white text-neutral-900">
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
                    <span className="font-semibold text-blue-500">{selectedEntry.views}</span>
                  </div>
                </div>

                {/* Description */}
                {selectedEntry.description && (
                  <div className="p-3 rounded-2xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07]">
                    <span className="text-neutral-400 font-semibold block mb-0.5">Özet / Not</span>
                    <p className="dark:text-neutral-300 text-neutral-700 italic leading-relaxed">
                      {selectedEntry.description}
                    </p>
                  </div>
                )}

                {/* Content */}
                <div className="space-y-1">
                  <span className="text-neutral-400 font-semibold block">İçerik Metni</span>
                  <div className="p-4 rounded-2xl dark:bg-white/[0.04] bg-black/[0.03] font-normal leading-relaxed dark:text-neutral-200 text-neutral-800 whitespace-pre-wrap max-h-80 overflow-y-auto border dark:border-white/5 border-black/5">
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
                      className="text-xs font-semibold text-blue-500 hover:underline flex items-center gap-1"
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
        <DialogContent className="max-w-xl dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border rounded-[24px] p-5 shadow-2xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold dark:text-white flex items-center gap-2">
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
                className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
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
                  className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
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
                  className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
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
                  className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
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
                  className="rounded-xl h-8.5 text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white"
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
                className="rounded-xl text-xs dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-neutral-300 dark:text-white leading-relaxed"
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
                className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs h-8 px-4 font-semibold shadow-sm"
              >
                {isEntryEditLoading ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
}
