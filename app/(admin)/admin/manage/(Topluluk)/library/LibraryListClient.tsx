"use client";

import { useState, useEffect } from "react";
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
  POETRY: "dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20 bg-purple-100 text-purple-800 border-purple-200",
  STORY: "dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20 bg-blue-100 text-blue-800 border-blue-200",
  NOVEL: "dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 bg-emerald-100 text-emerald-800 border-emerald-200",
  ESSAY: "dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20 bg-amber-100 text-amber-800 border-amber-200",
  REVIEW: "dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20 bg-rose-100 text-rose-800 border-rose-200",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Taslak",
  PUBLISHED: "Yayında",
  SCHEDULED: "Planlanmış",
};

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "dark:bg-neutral-500/15 bg-neutral-100 dark:text-neutral-400 text-neutral-600 border border-neutral-200 dark:border-neutral-800",
  PUBLISHED: "dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700 border border-green-200 dark:border-green-800/30",
  SCHEDULED: "dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700 border border-blue-200 dark:border-blue-800/30",
};

export default function LibraryListClient({ initialWorks }: { initialWorks: AdminLibraryWorkItem[] }) {
  const router = useRouter();
  const { toast } = useToast();
  
  const [works, setWorks] = useState<AdminLibraryWorkItem[]>(initialWorks);
  const [expandedWorks, setExpandedWorks] = useState<Record<string, boolean>>({});
  
  // Search & Filter state
  const [search, setSearch, resetSearch] = usePersistedState<string>("admin_manage_library_search", "");
  const [sourceFilter, setSourceFilter, resetSourceFilter] = usePersistedState<"all" | "club" | "community">("admin_manage_library_source", "all");
  const [categoryFilter, setCategoryFilter, resetCategoryFilter] = usePersistedState<string>("admin_manage_library_category", "all");
  const [page, setPage, resetPage] = usePersistedState<number>("admin_manage_library_page", 1);

  useSkipFirstEffect(() => {
    setPage(1);
  }, [search, sourceFilter, categoryFilter]);

  // Dropdown open states
  const [showSourceDropdown, setShowSourceDropdown] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

  // Selection states
  const [selectedWork, setSelectedWork] = useState<AdminLibraryWorkItem | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<AdminLibraryEntryItem | null>(null);

  // Modals state
  const [editWorkOpen, setEditWorkOpen] = useState(false);
  const [deleteWorkOpen, setDeleteWorkOpen] = useState(false);
  const [viewEntryOpen, setViewEntryOpen] = useState(false);
  const [editEntryOpen, setEditEntryOpen] = useState(false);
  const [deleteEntryOpen, setDeleteEntryOpen] = useState(false);

  const [loading, setLoading] = useState(false);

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

  // Accordion toggle
  const toggleWorkExpand = (workId: string) => {
    setExpandedWorks((prev) => ({
      ...prev,
      [workId]: !prev[workId],
    }));
  };

  // Filters
  const filteredWorks = works.filter((work) => {
    const matchesCategory = categoryFilter === "all" || work.category === categoryFilter;
    const matchesSource = sourceFilter === "all" || work.source === sourceFilter;
    const matchesSearch =
      search === "" ||
      work.title.toLowerCase().includes(search.toLowerCase()) ||
      (work.description && work.description.toLowerCase().includes(search.toLowerCase())) ||
      work.club.name.toLowerCase().includes(search.toLowerCase()) ||
      (work.author.name && work.author.name.toLowerCase().includes(search.toLowerCase())) ||
      work.entries.some(
        (entry) =>
          entry.title.toLowerCase().includes(search.toLowerCase()) ||
          (entry.description && entry.description.toLowerCase().includes(search.toLowerCase()))
      );

    return matchesCategory && matchesSource && matchesSearch;
  });

  const ITEMS_PER_PAGE = 20;
  const paginatedWorks = filteredWorks.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // Open modals
  const handleEditWorkClick = (work: AdminLibraryWorkItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedWork(work);
    setWorkForm({
      title: work.title,
      category: work.category,
      description: work.description || "",
      reviewedSubject: work.reviewedSubject || "",
    });
    setEditWorkOpen(true);
  };

  const handleDeleteWorkClick = (work: AdminLibraryWorkItem, e: React.MouseEvent) => {
    e.stopPropagation();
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
    setEditOpen(true);
  };

  // Alias setEditOpen to keep the original method signature intact
  const setEditOpen = (val: boolean) => {
    setEditEntryOpen(val);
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

    setLoading(true);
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
      router.refresh();
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleWorkDeleteConfirm = async () => {
    if (!selectedWork) return;

    setLoading(true);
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
      setDeleteWorkOpen(false);
      router.refresh();
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEntryFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry || !selectedWork) return;

    setLoading(true);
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
        description: "Bölüm/Girdi başarıyla güncellendi.",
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
      router.refresh();
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEntryDeleteConfirm = async () => {
    if (!selectedEntry || !selectedWork) return;

    setLoading(true);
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
      router.refresh();
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("tr-TR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Stats calculation
  const totalWorks = works.length;
  const clubWorksCount = works.filter((w) => w.source === "club").length;
  const communityWorksCount = works.filter((w) => w.source === "community").length;
  const totalViews = works.reduce((sum, w) => sum + w.entries.reduce((vSum, e) => vSum + e.views, 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Kütüphane Yönetimi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Kulüp ve Genel Topluluk kütüphanelerindeki tüm eserleri, makaleleri, incelemeleri ve bölümleri yönetin
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Toplam Eser */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Book className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Eser</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{totalWorks}</div>
            </div>
          </div>
        </div>

        {/* Card 2: Kulüp Eserleri */}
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

        {/* Card 3: Topluluk Eserleri */}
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

        {/* Card 4: Toplam Okunma */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Eye className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Okunma</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{totalViews}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Custom Dropdown Filters */}
      <div className="relative z-30 dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
            <Input
              placeholder="Eser adı, bölüm, yazar veya kulüp ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl h-10"
            />
            {search && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
                onClick={() => setSearch("")}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            
            {/* Source Custom Dropdown (Matched to artists layout) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowSourceDropdown(!showSourceDropdown);
                  setShowCategoryDropdown(false);
                }}
                className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl pl-4 pr-10 text-sm text-left h-10 min-w-[160px] relative focus:outline-none flex items-center justify-between"
              >
                <span className="truncate">
                  {sourceFilter === "all" ? "Tüm Kaynaklar" : sourceFilter === "club" ? "Sadece Kulüpler" : "Sadece Topluluk"}
                </span>
                <ChevronDown className="w-4 h-4 text-neutral-400 absolute right-3" />
              </button>
              {showSourceDropdown && (
                <>
                  <div className="fixed inset-0 z-[9998]" onClick={() => setShowSourceDropdown(false)} />
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl p-1 space-y-0.5 min-w-[180px] animate-in fade-in slide-in-from-top-1 duration-100">
                    {[
                      { value: "all", label: "Tüm Kaynaklar", icon: <Layers className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                      { value: "club", label: "Sadece Kulüpler", icon: <Users className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                      { value: "community", label: "Sadece Topluluk", icon: <Globe className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setSourceFilter(option.value as any);
                          setShowSourceDropdown(false);
                        }}
                        className={`w-full px-4 py-2.5 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                          sourceFilter === option.value ? "dark:bg-white/10 bg-black/10 font-semibold" : ""
                        }`}
                      >
                        <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                          {option.icon}
                        </div>
                        <span className="dark:text-white text-neutral-900 flex-1">{option.label}</span>
                        {sourceFilter === option.value && <CheckCircle className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 ml-auto" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Category Custom Dropdown (Matched to artists layout) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowCategoryDropdown(!showCategoryDropdown);
                  setShowSourceDropdown(false);
                }}
                className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl pl-4 pr-10 text-sm text-left h-10 min-w-[160px] relative focus:outline-none flex items-center justify-between"
              >
                <span className="truncate">
                  {categoryFilter === "all" ? "Tüm Kategoriler" : (CATEGORY_LABELS[categoryFilter] || categoryFilter)}
                </span>
                <ChevronDown className="w-4 h-4 text-neutral-400 absolute right-3" />
              </button>
              {showCategoryDropdown && (
                <>
                  <div className="fixed inset-0 z-[9998]" onClick={() => setShowCategoryDropdown(false)} />
                  <div className="absolute right-0 top-full mt-1.5 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl p-1 space-y-0.5 min-w-[180px] max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-100">
                    {[
                      { value: "all", label: "Tüm Kategoriler", icon: <Book className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                      { value: "POETRY", label: "Şiir", icon: <Book className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                      { value: "STORY", label: "Hikaye", icon: <Book className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                      { value: "NOVEL", label: "Roman", icon: <Book className="w-3.5 h-3.5 dark:text-emerald-400 text-emerald-600" /> },
                      { value: "ESSAY", label: "Deneme", icon: <Book className="w-3.5 h-3.5 dark:text-amber-400 text-amber-600" /> },
                      { value: "REVIEW", label: "İnceleme / Eleştiri", icon: <Book className="w-3.5 h-3.5 dark:text-rose-400 text-rose-600" /> },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setCategoryFilter(option.value);
                          setShowCategoryDropdown(false);
                        }}
                        className={`w-full px-4 py-2.5 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                          categoryFilter === option.value ? "dark:bg-white/10 bg-black/10 font-semibold" : ""
                        }`}
                      >
                        <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                          {option.icon}
                        </div>
                        <span className="dark:text-white text-neutral-900 flex-1">{option.label}</span>
                        {categoryFilter === option.value && <CheckCircle className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 ml-auto" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* Improved Eserler Card & Usability Layout */}
      <ScrollArea className="h-[600px] w-full">
        <div className="p-2 space-y-4 min-w-[600px]">
          {paginatedWorks.length > 0 ? (
          paginatedWorks.map((work) => {
            const isExpanded = !!expandedWorks[work.id];
            return (
              <div
                key={work.id}
                className="overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-sm transition-all hover:scale-[1.002] duration-200"
              >
                {/* Work Header Panel */}
                <div
                  className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer select-none hover:bg-neutral-100/50 dark:hover:bg-white/5 transition-colors"
                  onClick={() => toggleWorkExpand(work.id)}
                >
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    {/* Visual Book Icon */}
                    <div className="flex-shrink-0 w-14 h-14 rounded-2xl dark:bg-white/5 bg-black/5 flex items-center justify-center border-2 dark:border-white/10 border-black/10">
                      <Book className="w-6 h-6 dark:text-neutral-400 text-neutral-500" />
                    </div>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${CATEGORY_COLORS[work.category]}`}>
                          {CATEGORY_LABELS[work.category] || work.category}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          work.source === "club"
                            ? "dark:bg-violet-500/10 dark:text-violet-400 bg-violet-100 text-violet-800"
                            : "dark:bg-emerald-500/10 dark:text-emerald-400 bg-emerald-100 text-emerald-800"
                        }`}>
                          {work.source === "club" ? "Kulüp Eseri" : "Topluluk Eseri"}
                        </span>
                        <span className="text-xs text-neutral-500 font-semibold dark:text-neutral-400 flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5" />
                          {work.source === "club" ? work.club.name : "Genel Topluluk"}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold dark:text-white text-neutral-900 truncate">
                        {work.title}
                      </h3>
                      {work.description && (
                        <p className="text-xs dark:text-neutral-400 text-neutral-600 line-clamp-1 max-w-2xl">
                          {work.description}
                        </p>
                      )}
                      {work.reviewedSubject && (
                        <p className="text-xs dark:text-neutral-400 text-neutral-500 italic">
                          İnceleme Konusu: {work.reviewedSubject}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-6 justify-between lg:justify-end flex-wrap sm:flex-nowrap border-t lg:border-t-0 pt-4 lg:pt-0 border-black/5 dark:border-white/5">
                    {/* Meta Indicators */}
                    <div className="flex items-center gap-4 text-xs dark:text-neutral-400 text-neutral-500 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        {work.author.image ? (
                          <img
                            src={work.author.image}
                            alt=""
                            className="w-5 h-5 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center text-[10px] text-white">
                            {(work.author.name || "U")[0]}
                          </div>
                        )}
                        <span className="font-semibold dark:text-white text-neutral-955">{work.author.name || "İsimsiz"}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>{work._count.followers} Takip</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" />
                        <span>{work.entries.length} Bölüm</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="default"
                        size="sm"
                        className="rounded-xl h-9 dark:bg-white/5 bg-black/5 dark:border-white/5 border border-black/5 dark:text-white text-neutral-800 hover:scale-105 active:scale-95 transition-all text-xs gap-1.5"
                        onClick={(e) => handleEditWorkClick(work, e)}
                      >
                        <Edit className="w-3.5 h-3.5" /> Eseri Düzenle
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        className="rounded-xl h-9 dark:bg-red-500/10 hover:bg-red-500/20 text-red-500 hover:scale-105 active:scale-95 transition-all text-xs gap-1.5 border-none"
                        onClick={(e) => handleDeleteWorkClick(work, e)}
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Sil
                      </Button>
                      <div className="w-8 h-8 rounded-full dark:bg-white/5 bg-neutral-200 flex items-center justify-center text-neutral-500 cursor-pointer" onClick={() => toggleWorkExpand(work.id)}>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Improved Work Entries Layout */}
                {isExpanded && (
                  <div className="border-t dark:border-white/5 border-neutral-200 dark:bg-black/10 bg-neutral-50/50 p-6 space-y-4">
                    <div className="flex justify-between items-center">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                        Bölümler & Girdiler
                      </h4>
                    </div>

                    {work.entries.length > 0 ? (
                      <div className="space-y-2">
                        {work.entries.map((entry) => (
                          <div
                            key={entry.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl dark:bg-white/5 bg-white border border-neutral-200 dark:border-white/5 hover:border-neutral-300 dark:hover:border-white/10 transition-colors"
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              {/* Label Info */}
                              <span className="inline-flex items-center justify-center px-3 py-1 rounded-xl text-xs font-bold bg-neutral-100 dark:bg-neutral-800 dark:text-neutral-300 text-neutral-700 border border-neutral-200 dark:border-neutral-700 min-w-[100px] text-center">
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

                              {/* Title & Stats */}
                              <div className="min-w-0 flex-1">
                                <span className="font-semibold dark:text-white text-neutral-900 block text-sm truncate">
                                  {entry.title}
                                </span>
                                <div className="flex items-center gap-3 mt-1 text-[11px] text-neutral-400 dark:text-neutral-500">
                                  <span className="flex items-center gap-1">
                                    <Eye className="w-3 h-3" /> {entry.views} okuma
                                  </span>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" /> {formatDate(entry.createdAt)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Badges & Operations */}
                            <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-none pt-2 sm:pt-0 border-neutral-100 dark:border-neutral-800">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${STATUS_COLORS[entry.status]}`}>
                                {STATUS_LABELS[entry.status] || entry.status}
                              </span>

                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="rounded-xl h-8 text-neutral-500 hover:text-neutral-955 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 text-xs gap-1"
                                  onClick={() => handleViewEntryClick(entry, work)}
                                >
                                  <Eye className="w-3.5 h-3.5" /> Oku
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="rounded-xl h-8 text-blue-500 hover:bg-blue-500/10 text-xs gap-1"
                                  onClick={() => handleEditEntryClick(entry, work)}
                                >
                                  <Edit className="w-3.5 h-3.5" /> Düzenle
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="rounded-xl h-8 text-red-500 hover:bg-red-500/10 text-xs gap-1"
                                  onClick={() => handleDeleteEntryClick(entry, work)}
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Sil
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 border-2 border-dashed dark:border-white/5 border-neutral-300 rounded-3xl">
                        <FileText className="w-8 h-8 text-neutral-500 mx-auto mb-2" />
                        <p className="text-sm dark:text-neutral-400 text-neutral-500">
                          Bu esere ait henüz herhangi bir bölüm veya girdi eklenmemiş.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl">
            <Book className="w-12 h-12 text-neutral-500 mx-auto mb-3" />
            <h3 className="text-lg font-semibold dark:text-white text-neutral-800">Eser Bulunamadı</h3>
            <p className="text-sm dark:text-neutral-400 text-neutral-500 mt-1">
              Kriterlerinize uyan kütüphane eseri bulunmuyor.
            </p>
          </div>
        )}
        </div>
      </ScrollArea>

      <AdminPagination
        page={page}
        setPage={setPage}
        totalCount={filteredWorks.length}
        itemsPerPage={ITEMS_PER_PAGE}
        unitName="eser"
      />

      {/* EDIT WORK MODAL */}
      <Dialog open={editWorkOpen} onOpenChange={setEditWorkOpen}>
        <DialogContent className="max-w-md dark:bg-neutral-900 dark:border-white/10 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold dark:text-white">Eseri Düzenle</DialogTitle>
            <DialogDescription className="dark:text-neutral-400">
              Eser ana bilgilerini güncelleyin.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleWorkFormSubmit} className="space-y-4 my-2">
            <div className="space-y-1.5">
              <Label htmlFor="workTitle" className="text-xs font-semibold uppercase text-neutral-500">Eser Başlığı</Label>
              <Input
                id="workTitle"
                value={workForm.title}
                onChange={(e) => setWorkForm((prev) => ({ ...prev, title: e.target.value }))}
                required
                className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="workCategory" className="text-xs font-semibold uppercase text-neutral-500">Kategori</Label>
              <select
                id="workCategory"
                value={workForm.category}
                onChange={(e) => setWorkForm((prev) => ({ ...prev, category: e.target.value }))}
                className="w-full p-2.5 dark:bg-neutral-900 bg-white border dark:border-white/10 border-neutral-300 rounded-xl dark:text-white text-neutral-900 text-sm focus:outline-none"
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reviewedSubject" className="text-xs font-semibold uppercase text-neutral-500">İnceleme Konusu (İnceleme kategorisi için)</Label>
              <Input
                id="reviewedSubject"
                placeholder="Örn: Nutuk, Sabahat..."
                value={workForm.reviewedSubject}
                onChange={(e) => setWorkForm((prev) => ({ ...prev, reviewedSubject: e.target.value }))}
                className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="workDescription" className="text-xs font-semibold uppercase text-neutral-500">Kısa Açıklama</Label>
              <Textarea
                id="workDescription"
                value={workForm.description}
                onChange={(e) => setWorkForm((prev) => ({ ...prev, description: e.target.value }))}
                rows={3}
                className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl flex-1 dark:bg-neutral-800"
                onClick={() => setEditWorkOpen(false)}
              >
                İptal
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="rounded-xl flex-1 dark:bg-white dark:text-neutral-900 bg-neutral-900 text-white"
              >
                {loading ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE WORK MODAL */}
      <Dialog open={deleteWorkOpen} onOpenChange={setDeleteWorkOpen}>
        <DialogContent className="max-w-md dark:bg-neutral-900 dark:border-white/10 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2 text-red-500">
              <AlertTriangle className="w-5.5 h-5.5 text-red-500" /> Eseri Sil
            </DialogTitle>
            <DialogDescription className="dark:text-neutral-400">
              Bu eseri silmek istediğinizden emin misiniz?
            </DialogDescription>
          </DialogHeader>

          {selectedWork && (
            <div className="p-4 rounded-2xl dark:bg-white/5 bg-neutral-100 my-2 text-sm space-y-2">
              <div>
                <span className="font-semibold text-neutral-500">Eser Başlığı:</span>{" "}
                <span className="font-bold dark:text-white text-neutral-900">{selectedWork.title}</span>
              </div>
              <div>
                <span className="font-semibold text-neutral-500">Kaynak:</span>{" "}
                <span className="font-medium dark:text-neutral-300 text-neutral-800">
                  {selectedWork.source === "club" ? selectedWork.club.name : "Genel Topluluk"}
                </span>
              </div>
              <div className="text-xs text-red-400 dark:text-red-400 font-medium pt-2 border-t dark:border-white/5 border-neutral-200">
                Bu işlem eserle birlikte esere bağlı olan tüm <strong>{selectedWork.entries.length} bölümü</strong> kalıcı olarak silecektir.
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              className="rounded-xl flex-1 dark:bg-neutral-800"
              onClick={() => setDeleteWorkOpen(false)}
            >
              Vazgeç
            </Button>
            <Button
              variant="destructive"
              disabled={loading}
              className="rounded-xl flex-1 bg-red-600 hover:bg-red-700 text-white"
              onClick={handleWorkDeleteConfirm}
            >
              {loading ? "Siliniyor..." : "Eseri ve Bölümleri Sil"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* VIEW ENTRY CONTENT MODAL */}
      <Dialog open={viewEntryOpen} onOpenChange={setViewEntryOpen}>
        <DialogContent className="max-w-2xl dark:bg-neutral-900 dark:border-white/10 rounded-3xl overflow-y-auto max-h-[85vh]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold dark:text-white">Bölüm / Girdi İçeriği</DialogTitle>
            <DialogDescription className="dark:text-neutral-400">
              {selectedWork && `Eser: ${selectedWork.title}`}
            </DialogDescription>
          </DialogHeader>

          {selectedEntry && (
            <div className="space-y-4 my-2 text-sm">
              <div className="p-4 rounded-2xl dark:bg-white/5 bg-neutral-100 flex flex-wrap gap-4 justify-between items-center text-xs dark:text-neutral-400 text-neutral-600">
                <div>
                  <span className="font-semibold text-neutral-500 uppercase tracking-wider block">Başlık</span>
                  <span className="font-bold dark:text-white text-neutral-900 text-sm mt-0.5 block">{selectedEntry.title}</span>
                </div>
                <div>
                  <span className="font-semibold text-neutral-500 uppercase tracking-wider block">Sayfa / Sezon</span>
                  <span className="font-medium dark:text-white text-neutral-900 mt-0.5 block">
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
                  <span className="font-semibold text-neutral-500 uppercase tracking-wider block">Yayın Durumu</span>
                  <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold border mt-0.5 ${STATUS_COLORS[selectedEntry.status]}`}>
                    {STATUS_LABELS[selectedEntry.status]}
                  </span>
                </div>
              </div>

              {selectedEntry.description && (
                <div className="p-3 rounded-xl border border-dashed dark:border-white/5 border-neutral-300">
                  <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1">Açıklama / Özet</h4>
                  <p className="dark:text-neutral-300 text-neutral-600 italic text-xs leading-relaxed">
                    {selectedEntry.description}
                  </p>
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">İçerik Metni</h4>
                <div className="p-4 rounded-2xl dark:bg-white/5 bg-neutral-100 font-normal leading-relaxed dark:text-neutral-200 text-neutral-800 whitespace-pre-wrap max-h-96 overflow-y-auto border border-neutral-200 dark:border-neutral-800">
                  {selectedEntry.content}
                </div>
              </div>

              {selectedEntry.fileUrl && (
                <div className="p-4 rounded-2xl dark:bg-blue-500/10 bg-blue-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Download className="w-5 h-5 text-blue-500" />
                    <div>
                      <p className="text-xs font-semibold dark:text-blue-400 text-blue-700">Ekli Dosya</p>
                      <p className="text-xs dark:text-neutral-400 text-neutral-600 truncate max-w-xs">{selectedEntry.fileName || "Dosya indir"}</p>
                    </div>
                  </div>
                  <a
                    href={selectedEntry.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-blue-500 dark:text-blue-400 hover:underline flex items-center gap-1"
                  >
                    Görüntüle / İndir
                  </a>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              className="w-full rounded-xl dark:bg-white dark:text-neutral-900 bg-neutral-900 text-white"
              onClick={() => setViewEntryOpen(false)}
            >
              Kapat
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EDIT ENTRY MODAL */}
      <Dialog open={editEntryOpen} onOpenChange={setEditEntryOpen}>
        <DialogContent className="max-w-xl dark:bg-neutral-900 dark:border-white/10 rounded-3xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold dark:text-white">Bölümü Düzenle</DialogTitle>
            <DialogDescription className="dark:text-neutral-400">
              {selectedWork && `${selectedWork.title} eserine ait girdiyi güncelleyin.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEntryFormSubmit} className="space-y-4 my-2">
            <div className="space-y-1.5">
              <Label htmlFor="entryTitle" className="text-xs font-semibold uppercase text-neutral-500">Bölüm / Girdi Başlığı</Label>
              <Input
                id="entryTitle"
                value={entryForm.title}
                onChange={(e) => setEntryForm((prev) => ({ ...prev, title: e.target.value }))}
                required
                className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="season" className="text-xs font-semibold uppercase text-neutral-500">Sezon No</Label>
                <Input
                  id="season"
                  type="number"
                  placeholder="Opsiyonel"
                  value={entryForm.season}
                  onChange={(e) => setEntryForm((prev) => ({ ...prev, season: e.target.value }))}
                  className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="episode" className="text-xs font-semibold uppercase text-neutral-500">Bölüm No</Label>
                <Input
                  id="episode"
                  type="number"
                  placeholder="Opsiyonel"
                  value={entryForm.episode}
                  onChange={(e) => setEntryForm((prev) => ({ ...prev, episode: e.target.value }))}
                  className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pageNumber" className="text-xs font-semibold uppercase text-neutral-500">Sayfa No</Label>
                <Input
                  id="pageNumber"
                  type="number"
                  placeholder="Opsiyonel"
                  value={entryForm.pageNumber}
                  onChange={(e) => setEntryForm((prev) => ({ ...prev, pageNumber: e.target.value }))}
                  className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="entryStatus" className="text-xs font-semibold uppercase text-neutral-500">Yayın Durumu</Label>
                <select
                  id="entryStatus"
                  value={entryForm.status}
                  onChange={(e) => setEntryForm((prev) => ({ ...prev, status: e.target.value }))}
                  className="w-full p-2.5 dark:bg-neutral-900 bg-white border dark:border-white/10 border-neutral-300 rounded-xl dark:text-white text-neutral-900 text-sm focus:outline-none"
                >
                  {Object.entries(STATUS_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="entryDesc" className="text-xs font-semibold uppercase text-neutral-500">Özet / Kısa Açıklama</Label>
                <Input
                  id="entryDesc"
                  placeholder="Girdi hakkında kısa notlar"
                  value={entryForm.description}
                  onChange={(e) => setEntryForm((prev) => ({ ...prev, description: e.target.value }))}
                  className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="entryContent" className="text-xs font-semibold uppercase text-neutral-500">İçerik Metni</Label>
              <Textarea
                id="entryContent"
                value={entryForm.content}
                onChange={(e) => setEntryForm((prev) => ({ ...prev, content: e.target.value }))}
                required
                rows={8}
                className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white leading-relaxed font-sans"
              />
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl flex-1 dark:bg-neutral-800"
                onClick={() => setEditEntryOpen(false)}
              >
                İptal
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="rounded-xl flex-1 dark:bg-white dark:text-neutral-900 bg-neutral-900 text-white"
              >
                {loading ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE ENTRY CONFIRMATION MODAL */}
      <Dialog open={deleteEntryOpen} onOpenChange={setDeleteEntryOpen}>
        <DialogContent className="max-w-md dark:bg-neutral-900 dark:border-white/10 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2 text-red-500">
              <AlertTriangle className="w-5.5 h-5.5 text-red-500" /> Bölümü Sil
            </DialogTitle>
            <DialogDescription className="dark:text-neutral-400">
              Bu bölümü kütüphaneden silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
            </DialogDescription>
          </DialogHeader>

          {selectedEntry && (
            <div className="p-4 rounded-2xl dark:bg-white/5 bg-neutral-100 my-2 text-sm space-y-2">
              <div>
                <span className="font-semibold text-neutral-500">Bölüm Başlığı:</span>{" "}
                <span className="font-bold dark:text-white text-neutral-900">{selectedEntry.title}</span>
              </div>
              {selectedWork && (
                <div>
                  <span className="font-semibold text-neutral-500">Ait Olduğu Eser:</span>{" "}
                  <span className="font-medium dark:text-neutral-300 text-neutral-800">{selectedWork.title}</span>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              className="rounded-xl flex-1 dark:bg-neutral-800"
              onClick={() => setDeleteEntryOpen(false)}
            >
              Vazgeç
            </Button>
            <Button
              variant="destructive"
              disabled={loading}
              className="rounded-xl flex-1 bg-red-600 hover:bg-red-700 text-white"
              onClick={handleEntryDeleteConfirm}
            >
              {loading ? "Siliniyor..." : "Bölümü Sil"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
