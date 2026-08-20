'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import AdminPagination from '@/components/admin/AdminPagination';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Search,
  X,
  RefreshCw,
  Loader2,
  SlidersHorizontal,
  ChevronDown,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Pin,
  Calendar,
  Tag,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowUpDown,
  CheckSquare,
  Sparkles,
  Bug,
  Zap,
  Palette,
  Gauge,
  Shield,
  FileText,
  MoreHorizontal,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import { useToast } from '@/components/ui/use-toast';
import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';

interface Update {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  version?: string;
  tags?: string;
  isPinned?: boolean;
  isPublished: boolean;
  publishedAt: string | null;
  views: number;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string | null;
    email: string | null;
  };
}

interface FilterState {
  search: string;
  category: string;
  status: string;
  sort: string;
}

const DEFAULT_UPDATE_FILTERS: FilterState = {
  search: '',
  category: '',
  status: '',
  sort: 'date-desc',
};

const CATEGORIES = [
  { value: '', label: 'Tüm Kategoriler' },
  { value: 'GENERAL', label: 'Genel' },
  { value: 'FEATURE', label: 'Yeni Özellik' },
  { value: 'IMPROVEMENT', label: 'İyileştirme' },
  { value: 'FIX', label: 'Hata Düzeltmesi' },
  { value: 'ANNOUNCEMENT', label: 'Duyuru' },
];

const STATUSES = [
  { value: '', label: 'Tüm Durumlar' },
  { value: 'published', label: 'Yayında' },
  { value: 'draft', label: 'Taslak' },
];

const SORT_OPTIONS = [
  { value: 'date-desc', label: 'En Yeni' },
  { value: 'date-asc', label: 'En Eski' },
  { value: 'title-asc', label: 'Başlık (A-Z)' },
  { value: 'title-desc', label: 'Başlık (Z-A)' },
  { value: 'views-desc', label: 'En Çok Okunan' },
];

const categoryColors: Record<string, string> = {
  GENERAL: 'dark:bg-neutral-500/15 bg-neutral-100 dark:text-neutral-300 text-neutral-700',
  FEATURE: 'dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700',
  IMPROVEMENT: 'dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700',
  FIX: 'dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700',
  ANNOUNCEMENT: 'dark:bg-purple-500/15 bg-purple-100 dark:text-purple-400 text-purple-700',
};

const categoryConfig: Record<string, { label: string; color: string; darkColor: string; icon: React.ReactNode }> = {
  FEATURE: {
    label: 'Yeni Özellik',
    color: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    darkColor: 'dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/20',
    icon: <Sparkles className="w-3 h-3" />,
  },
  BUGFIX: {
    label: 'Hata Düzeltme',
    color: 'bg-red-100 text-red-700 border-red-200',
    darkColor: 'dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/20',
    icon: <Bug className="w-3 h-3" />,
  },
  IMPROVEMENT: {
    label: 'İyileştirme',
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    darkColor: 'dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/20',
    icon: <Zap className="w-3 h-3" />,
  },
  DESIGN: {
    label: 'Tasarım',
    color: 'bg-purple-100 text-purple-700 border-purple-200',
    darkColor: 'dark:bg-purple-500/15 dark:text-purple-400 dark:border-purple-500/20',
    icon: <Palette className="w-3 h-3" />,
  },
  PERFORMANCE: {
    label: 'Performans',
    color: 'bg-amber-100 text-amber-700 border-amber-200',
    darkColor: 'dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/20',
    icon: <Gauge className="w-3 h-3" />,
  },
  SECURITY: {
    label: 'Güvenlik',
    color: 'bg-orange-100 text-orange-700 border-orange-200',
    darkColor: 'dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/20',
    icon: <Shield className="w-3 h-3" />,
  },
  CONTENT: {
    label: 'İçerik',
    color: 'bg-pink-100 text-pink-700 border-pink-200',
    darkColor: 'dark:bg-pink-500/15 dark:text-pink-400 dark:border-pink-500/20',
    icon: <FileText className="w-3 h-3" />,
  },
  OTHER: {
    label: 'Diğer',
    color: 'bg-neutral-100 text-neutral-700 border-neutral-200',
    darkColor: 'dark:bg-neutral-500/15 dark:text-neutral-400 dark:border-neutral-500/20',
    icon: <MoreHorizontal className="w-3 h-3" />,
  },
};

export default function GuncellemeleriYonetPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [updates, setUpdates] = useState<Update[]>([]);
  const [filteredUpdates, setFilteredUpdates] = useState<Update[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectAll, setSelectAll] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_updates_page', 1);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
    'admin_manage_updates_filters',
    DEFAULT_UPDATE_FILTERS
  );

  useSkipFirstEffect(() => {
    setPage(1);
  }, [filters]);

  const [tempFilters, setTempFilters] = useState<FilterState>(filters);

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => value !== '' && key !== 'search' && key !== 'sort'
  ).length;

  const fetchUpdates = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await fetch('/api/updates?limit=1000&includeUnpublished=true');
      const data = await response.json();
      setUpdates(data.updates || []);
    } catch (error) {
      console.error('Güncellemeler yüklenemedi:', error);
      toast({
        title: 'Hata',
        description: 'Güncellemeler yüklenirken bir hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchUpdates();
  }, [fetchUpdates]);

  // Filter & Sort updates
  useEffect(() => {
    let result = [...updates];

    // Search
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        u =>
          u.title.toLowerCase().includes(q) ||
          u.excerpt?.toLowerCase().includes(q) ||
          u.author.name?.toLowerCase().includes(q)
      );
    }

    // Category
    if (filters.category) {
      result = result.filter(u => u.category === filters.category);
    }

    // Status
    if (filters.status === 'published') {
      result = result.filter(u => u.isPublished);
    } else if (filters.status === 'draft') {
      result = result.filter(u => !u.isPublished);
    }

    // Sort
    result.sort((a, b) => {
      switch (filters.sort) {
        case 'date-asc':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'title-asc':
          return a.title.localeCompare(b.title);
        case 'title-desc':
          return b.title.localeCompare(a.title);
        case 'views-desc':
          return b.views - a.views;
        default: // date-desc
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    setFilteredUpdates(result);
  }, [updates, filters]);

  // Debounce search
  useSkipFirstEffect(() => {
    if (tempFilters.search === filters.search) return;

    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: tempFilters.search }));
    }, 500);
    return () => clearTimeout(timer);
  }, [tempFilters.search, filters.search]);

  const applyFilters = () => {
    setFilters(prev => ({
      ...prev,
      category: tempFilters.category,
      status: tempFilters.status,
      sort: tempFilters.sort,
    }));
    setShowFilters(false);
    setSelectAll(false);
    setSelectedIds(new Set());
  };

  const resetFilters = () => {
    setTempFilters(DEFAULT_UPDATE_FILTERS);
    resetPersistedFilters();
    resetPage();
    setSelectAll(false);
    setSelectedIds(new Set());
  };

  const ITEMS_PER_PAGE = 20;
  const paginatedUpdates = filteredUpdates.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const handleSelectUpdate = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      setSelectAll(next.size === filteredUpdates.length && filteredUpdates.length > 0);
      return next;
    });
  };

  const handleSelectAll = () => {
    const next = !selectAll;
    setSelectAll(next);
    if (next) {
      setSelectedIds(new Set(filteredUpdates.map(u => u.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;

    const selectedUpdates = updates.filter(u => selectedIds.has(u.id));
    if (!window.confirm(`${selectedIds.size} güncellemeyi silmek istediğinizden emin misiniz?`)) return;

    setIsDeleteLoading(true);
    try {
      await Promise.all(
        selectedUpdates.map(u =>
          fetch(`/api/updates/${u.slug}`, { method: 'DELETE' }).then(res => {
            if (!res.ok) throw new Error(`Silme hatası: ${u.slug}`);
            return res;
          })
        )
      );
      setSelectAll(false);
      setSelectedIds(new Set());
      toast({
        title: 'Güncellemeler silindi',
        description: `${selectedUpdates.length} güncelleme başarıyla silindi.`,
      });
      fetchUpdates(true);
    } catch (error) {
      console.error('Silme hatası:', error);
      toast({
        title: 'Silme hatası',
        description: 'Silme işlemi sırasında bir hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setIsDeleteLoading(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Yayınlanmamış';
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const selectedCount = selectedIds.size;
  const publishedCount = updates.filter(u => u.isPublished).length;
  const draftCount = updates.filter(u => !u.isPublished).length;
  const pinnedCount = updates.filter(u => u.isPinned).length;
  const totalViews = updates.reduce((sum, u) => sum + u.views, 0);

  const sortLabels: Record<string, string> = {
    'date-desc': 'Yeni Önce',
    'date-asc': 'Eski Önce',
    'title-asc': 'A-Z',
    'title-desc': 'Z-A',
    'views-desc': 'Görüntülenme',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Güncellemeler
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Site güncellemelerini oluşturun, düzenleyin ve yönetin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => fetchUpdates(true)}
            disabled={refreshing}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Yenile
          </Button>
          {selectedCount > 0 && (
            <Button
              variant="default"
              size="sm"
              onClick={handleDeleteSelected}
              disabled={isDeleteLoading}
              className="dark:bg-red-500/20 border-2 dark:hover:bg-red-500/20 bg-red-200 dark:border-red-500/20 border-red-300 dark:text-red-400 text-red-700 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {isDeleteLoading ? 'Siliniyor...' : `Sil (${selectedCount})`}
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => router.push('/admin/add/updates')}
            className="bg-blue-600 hover:bg-blue-700 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            <Plus className="w-4 h-4 mr-2" />
            Yeni Güncelleme
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Calendar className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam</div>
              <div className="text-2xl font-semibold dark:text-white">{updates.length}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Yayınlanan</div>
              <div className="text-2xl font-semibold dark:text-white">{publishedCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <XCircle className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Taslak</div>
              <div className="text-2xl font-semibold dark:text-white">{draftCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Pin className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Öne Çıkan</div>
              <div className="text-2xl font-semibold dark:text-white">{pinnedCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
            <Input
              placeholder="Güncelleme ara..."
              value={tempFilters.search}
              onChange={(e) => setTempFilters(prev => ({ ...prev, search: e.target.value }))}
              className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
            />
            {tempFilters.search && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
                onClick={() => setTempFilters(prev => ({ ...prev, search: '' }))}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Select All */}
            <Button
              variant="default"
              size="default"
              onClick={handleSelectAll}
              className={`gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl ${selectAll ? 'dark:!border-blue-500/20 dark:!bg-blue-500/20 !bg-blue-200 border-blue-300' : ''
                }`}
            >
              <CheckSquare className="w-4 h-4" />
              {selectAll ? 'Seçimi Kaldır' : 'Tümünü Seç'}
            </Button>

            {/* Filter Button */}
            <Popover open={showFilters} onOpenChange={setShowFilters}>
              <PopoverTrigger asChild>
                <Button
                  variant="default"
                  className={`gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl ${activeFilterCount > 0 ? '!border-blue-500/50 dark:!bg-blue-500/10 !bg-blue-500/10' : ''
                    }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Filtreler
                  {activeFilterCount > 0 && (
                    <span className="ml-1 h-5 px-1.5 text-xs rounded-full dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-600 flex items-center justify-center">
                      {activeFilterCount}
                    </span>
                  )}
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-4 backdrop-blur-xl" align="end">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold dark:text-white text-neutral-900">Gelişmiş Filtreler</h3>
                    <button
                      onClick={resetFilters}
                      className="text-sm dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900 flex items-center gap-1 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      Sıfırla
                    </button>
                  </div>

                  {/* Kategori */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <Tag className="w-4 h-4" />
                      Kategori
                    </Label>
                    <div className="relative">
                      <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                      <button
                        type="button"
                        onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                        className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                      >
                        {tempFilters.category === '' ? 'Tüm Kategoriler' : categoryConfig[tempFilters.category]?.label}
                      </button>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                      {showCategoryDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowCategoryDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-60">
                            <button
                              onClick={() => {
                                setTempFilters(prev => ({ ...prev, category: '' }));
                                setShowCategoryDropdown(false);
                              }}
                              className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.category === '' ? 'dark:bg-white/10 bg-black/10' : ''
                                }`}
                            >
                              <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                                <Tag className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" />
                              </div>
                              <span className="dark:text-white text-neutral-900">Tüm Kategoriler</span>
                            </button>
                            {Object.entries(categoryConfig).map(([key, config]) => (
                              <button
                                key={key}
                                onClick={() => {
                                  setTempFilters(prev => ({ ...prev, category: key }));
                                  setShowCategoryDropdown(false);
                                }}
                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.category === key ? 'dark:bg-white/10 bg-black/10' : ''
                                  }`}
                              >
                                <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                                  {config.icon}
                                </div>
                                <span className="dark:text-white text-neutral-900">{config.label}</span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Durum */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      Yayın Durumu
                    </Label>
                    <div className="relative">
                      <CheckCircle2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                      <button
                        type="button"
                        onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                        className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                      >
                        {tempFilters.status === '' && 'Hepsi'}
                        {tempFilters.status === 'published' && 'Yayınlanan'}
                        {tempFilters.status === 'draft' && 'Taslak'}
                        {tempFilters.status === 'pinned' && 'Öne Çıkan'}
                      </button>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                      {showStatusDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowStatusDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                            {[
                              { value: '', label: 'Hepsi', icon: <CheckCircle2 className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                              { value: 'published', label: 'Yayınlanan', icon: <CheckCircle2 className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                              { value: 'draft', label: 'Taslak', icon: <XCircle className="w-3.5 h-3.5 dark:text-amber-400 text-amber-600" /> },
                              { value: 'pinned', label: 'Öne Çıkan', icon: <Pin className="w-3.5 h-3.5 dark:text-violet-400 text-violet-600" /> },
                            ].map((option) => (
                              <button
                                key={option.value}
                                onClick={() => {
                                  setTempFilters(prev => ({ ...prev, status: option.value }));
                                  setShowStatusDropdown(false);
                                }}
                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.status === option.value ? 'dark:bg-white/10 bg-black/10' : ''
                                  }`}
                              >
                                <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                                  {option.icon}
                                </div>
                                <span className="dark:text-white text-neutral-900">{option.label}</span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Sıralama */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <ArrowUpDown className="w-4 h-4" />
                      Sıralama
                    </Label>
                    <div className="relative">
                      <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                      <button
                        type="button"
                        onClick={() => setShowSortDropdown(!showSortDropdown)}
                        className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                      >
                        {{
                          'date-desc': 'Tarihe Göre (Yeni Önce)',
                          'date-asc': 'Tarihe Göre (Eski Önce)',
                          'title-asc': "A'dan Z'ye",
                          'title-desc': "Z'den A'ya",
                          'views-desc': 'Görüntülenmeye Göre',
                        }[tempFilters.sort]}
                      </button>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                      {showSortDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowSortDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                            {[
                              { value: 'date-desc', label: 'Tarihe Göre (Yeni Önce)', icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                              { value: 'date-asc', label: 'Tarihe Göre (Eski Önce)', icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                              { value: 'title-asc', label: "A'dan Z'ye", icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                              { value: 'title-desc', label: "Z'den A'ya", icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                              { value: 'views-desc', label: 'Görüntülenmeye Göre', icon: <Eye className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                            ].map((option) => (
                              <button
                                key={option.value}
                                onClick={() => {
                                  setTempFilters(prev => ({ ...prev, sort: option.value }));
                                  setShowSortDropdown(false);
                                }}
                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.sort === option.value ? 'dark:bg-white/10 bg-black/10' : ''
                                  }`}
                              >
                                <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                                  {option.icon}
                                </div>
                                <span className="dark:text-white text-neutral-900">{option.label}</span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <Button onClick={applyFilters} className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all">
                    Filtreleri Uygula
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Active Filters & Sort */}
        {(activeFilterCount > 0 || filters.sort !== 'date-desc') && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t dark:border-white/5 border-black/5">
            {filters.category && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                {categoryConfig[filters.category]?.icon}
                {categoryConfig[filters.category]?.label}
                <button
                  onClick={() => {
                    setFilters(prev => ({ ...prev, category: '' }));
                    setTempFilters(prev => ({ ...prev, category: '' }));
                  }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.status && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <CheckCircle2 className="w-3 h-3" />
                {filters.status === 'published' ? 'Yayınlanan' : filters.status === 'draft' ? 'Taslak' : 'Öne Çıkan'}
                <button
                  onClick={() => {
                    setFilters(prev => ({ ...prev, status: '' }));
                    setTempFilters(prev => ({ ...prev, status: '' }));
                  }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.sort !== 'date-desc' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <ArrowUpDown className="w-3 h-3" />
                {sortLabels[filters.sort]}
                <button
                  onClick={() => {
                    setFilters(prev => ({ ...prev, sort: 'date-desc' }));
                    setTempFilters(prev => ({ ...prev, sort: 'date-desc' }));
                  }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Updates List */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 text-sm">Güncellemeler yükleniyor...</p>
          </div>
        ) : filteredUpdates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Güncelleme bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                {filters.search || filters.category || filters.status
                  ? 'Filtrelerinizi değiştirerek tekrar deneyin'
                  : 'Henüz güncelleme eklenmemiş'}
              </p>
            </div>
          </div>
        ) : (
          <>
            <ScrollArea className="h-[600px] w-full">
              <div className="p-2 space-y-1 min-w-[600px]">
              {paginatedUpdates.map((update) => {
                const catConfig = categoryConfig[update.category] || categoryConfig.OTHER;
                const isSelected = selectedIds.has(update.id);

                return (
                  <div
                    key={update.id}
                    className={`flex items-center gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 ${isSelected
                        ? 'dark:bg-blue-500/10 bg-blue-50'
                        : ''
                      }`}
                  >
                    {/* Checkbox */}
                    <button
                      onClick={() => handleSelectUpdate(update.id)}
                      className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${isSelected
                          ? 'bg-blue-600 border-blue-600'
                          : 'dark:border-neutral-600 border-neutral-300 hover:dark:border-neutral-400 hover:border-neutral-400'
                        }`}
                    >
                      {isSelected && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>

                    {/* Category Icon */}
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center">
                      <span className="dark:text-neutral-300 text-neutral-600">
                        {catConfig.icon}
                      </span>
                    </div>

                    {/* Update Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium dark:text-white text-neutral-900 truncate">
                          {update.title}
                        </span>
                        {update.isPinned && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700">
                            <Pin className="w-3 h-3" />
                            Sabit
                          </span>
                        )}
                        {!update.isPublished && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700">
                            <XCircle className="w-3 h-3" />
                            Taslak
                          </span>
                        )}
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${catConfig.color} ${catConfig.darkColor}`}>
                          {catConfig.icon}
                          {catConfig.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        {update.version && (
                          <span className="text-xs dark:text-neutral-500 text-neutral-400 font-mono flex items-center gap-1">
                            <Tag className="w-3 h-3" />
                            {update.version}
                          </span>
                        )}
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {update.views} görüntülenme
                        </span>
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(update.publishedAt || update.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <Link
                      href={`/admin/edit/updates/${update.slug}`}
                      className="flex-shrink-0"
                    >
                      <Button
                        variant="default"
                        size="sm"
                        className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Düzenle
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
          <AdminPagination
            page={page}
            setPage={setPage}
            totalCount={filteredUpdates.length}
            itemsPerPage={ITEMS_PER_PAGE}
            unitName="güncelleme"
          />
        </>
      )}
      </div>
    </div>
  );
}
