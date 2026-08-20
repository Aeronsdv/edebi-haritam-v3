'use client';

import { useState, useEffect, useCallback } from 'react';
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
  Award,
  Plus,
  Users,
  Trash2,
  Pencil,
  AlertCircle,
  ArrowUpDown,
  CheckSquare,
  Eye,
  EyeOff,
  Calendar,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import { useToast } from '@/components/ui/use-toast';
import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';

interface BadgeItem {
  id: string;
  name: string;
  description: string;
  color: string;
  textColor: string;
  icon?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count: {
    userBadges: number;
  };
  selected?: boolean;
}

interface FilterState {
  search: string;
  isActive: string;
  sort: string;
}

const DEFAULT_BADGE_FILTERS: FilterState = {
  search: '',
  isActive: '',
  sort: 'name-asc',
};

export default function BadgesManagePage() {
  const { toast } = useToast();
  const [badges, setBadges] = useState<BadgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectAll, setSelectAll] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_badges_page', 1);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [editingBadge, setEditingBadge] = useState<BadgeItem | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: 'bg-blue-500/15',
    textColor: 'text-blue-500',
  });

  const colorOptions = [
    { bg: 'bg-blue-500/15', text: 'text-blue-500', name: 'Mavi' },
    { bg: 'bg-green-500/15', text: 'text-green-500', name: 'Yeşil' },
    { bg: 'bg-red-500/15', text: 'text-red-500', name: 'Kırmızı' },
    { bg: 'bg-yellow-500/15', text: 'text-yellow-500', name: 'Sarı' },
    { bg: 'bg-purple-500/15', text: 'text-purple-500', name: 'Mor' },
    { bg: 'bg-pink-500/15', text: 'text-pink-500', name: 'Pembe' },
    { bg: 'bg-indigo-500/15', text: 'text-indigo-500', name: 'İndigo' },
    { bg: 'bg-gray-500/15', text: 'text-gray-500', name: 'Gri' },
  ];

  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
    'admin_manage_badges_filters',
    DEFAULT_BADGE_FILTERS
  );

  useSkipFirstEffect(() => {
    setPage(1);
  }, [filters]);

  const [tempFilters, setTempFilters] = useState<FilterState>(filters);

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => value !== '' && key !== 'search' && key !== 'sort'
  ).length;

  const fetchBadges = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await fetch('/api/admin/badges');
      if (response.ok) {
        const data = await response.json();
        const badgeList: BadgeItem[] = (data.badges || []).map((b: BadgeItem) => ({
          ...b,
          selected: false,
        }));

        setBadges(badgeList);
      }
    } catch (error) {
      console.error('Badge verisi alınamadı:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchBadges();
  }, [fetchBadges]);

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
      isActive: tempFilters.isActive,
      sort: tempFilters.sort,
    }));
    setShowFilters(false);
    setSelectAll(false);
  };

  const resetFilters = () => {
    setTempFilters(DEFAULT_BADGE_FILTERS);
    resetPersistedFilters();
    resetPage();
    setSelectAll(false);
  };

  // Client-side filtering + sorting
  const filteredBadges = badges
    .filter(b => {
      if (filters.search) {
        const s = filters.search.toLowerCase();
        if (!b.name.toLowerCase().includes(s) && !(b.description || '').toLowerCase().includes(s)) {
          return false;
        }
      }
      if (filters.isActive === 'true' && !b.isActive) return false;
      if (filters.isActive === 'false' && b.isActive) return false;
      return true;
    })
    .sort((a, b) => {
      switch (filters.sort) {
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'date-asc':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'date-desc':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'users-desc':
          return (b._count?.userBadges || 0) - (a._count?.userBadges || 0);
        default:
          return a.name.localeCompare(b.name);
      }
    });

  const ITEMS_PER_PAGE = 20;
  const paginatedBadges = filteredBadges.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const handleSelectBadge = (id: string) => {
    setBadges(prev => {
      const updated = prev.map(b =>
        b.id === id ? { ...b, selected: !b.selected } : b
      );
      setSelectAll(updated.every(b => b.selected));
      return updated;
    });
  };

  const handleSelectAll = () => {
    const next = !selectAll;
    setSelectAll(next);
    setBadges(prev => prev.map(b => ({ ...b, selected: next })));
  };

  const handleDeleteSelected = async () => {
    const selectedIds = badges.filter(b => b.selected).map(b => b.id);
    if (selectedIds.length === 0) return;

    if (!window.confirm(`${selectedIds.length} badge'i silmek istediğinizden emin misiniz?`)) return;

    setIsDeleteLoading(true);
    try {
      await Promise.all(
        selectedIds.map(id =>
          fetch(`/api/admin/badges/${id}`, { method: 'DELETE' }).then(res => {
            if (!res.ok) throw new Error(`Silme hatası: ${id}`);
            return res.json();
          })
        )
      );
      setSelectAll(false);
      toast({
        title: 'Badge\'ler silindi',
        description: `${selectedIds.length} badge başarıyla silindi.`,
      });
      fetchBadges(true);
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

  const openAddModal = () => {
    setEditingBadge(null);
    setFormData({ name: '', description: '', color: 'bg-blue-500/15', textColor: 'text-blue-500' });
    setShowModal(true);
  };

  const openEditModal = (badge: BadgeItem) => {
    setEditingBadge(badge);
    setFormData({
      name: badge.name,
      description: badge.description || '',
      color: badge.color,
      textColor: badge.textColor,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingBadge(null);
    setFormData({ name: '', description: '', color: 'bg-blue-500/15', textColor: 'text-blue-500' });
  };

  const handleSubmitBadge = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast({
        title: 'Hata',
        description: 'Badge adı gereklidir.',
        variant: 'destructive',
      });
      return;
    }

    setModalLoading(true);
    try {
      const isEdit = !!editingBadge;
      const url = isEdit
        ? `/api/admin/badges/${editingBadge.id}`
        : '/api/admin/badges';
      const method = isEdit ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        closeModal();
        toast({
          title: isEdit ? 'Badge güncellendi' : 'Badge eklendi',
          description: isEdit
            ? `"${formData.name}" başarıyla güncellendi.`
            : `"${formData.name}" başarıyla oluşturuldu.`,
        });
        fetchBadges(true);
      } else {
        const data = await response.json();
        toast({
          title: 'Hata',
          description: data.error || 'Bir hata oluştu.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: 'Hata',
        description: 'Bir hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setModalLoading(false);
    }
  };

  const selectedCount = badges.filter(b => b.selected).length;
  const totalCount = badges.length;
  const activeCount = badges.filter(b => b.isActive).length;
  const inactiveCount = badges.filter(b => !b.isActive).length;
  const totalUserBadges = badges.reduce((sum, b) => sum + (b._count?.userBadges || 0), 0);

  const sortLabels: Record<string, string> = {
    'name-asc': 'A-Z',
    'name-desc': 'Z-A',
    'date-asc': 'Eski Önce',
    'date-desc': 'Yeni Önce',
    'users-desc': 'Kullanıcı Sayısı',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Badge Yönetimi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Badge'leri yönetin, düzenleyin ve takip edin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => fetchBadges(true)}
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
            onClick={openAddModal}
            className="bg-blue-600 hover:bg-blue-700 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            <Plus className="w-4 h-4 mr-2" />
            Yeni Badge
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Award className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Badge</div>
              <div className="text-2xl font-semibold dark:text-white">{totalCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <ShieldCheck className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Aktif</div>
              <div className="text-2xl font-semibold dark:text-white">{activeCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <ShieldOff className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Pasif</div>
              <div className="text-2xl font-semibold dark:text-white">{inactiveCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Users className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Atanma</div>
              <div className="text-2xl font-semibold dark:text-white">{totalUserBadges}</div>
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
              placeholder="Badge ara..."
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
            {/* Select All Toggle */}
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

                  {/* Durum Filtresi */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <Eye className="w-4 h-4" />
                      Durum
                    </Label>
                    <div className="relative">
                      <Eye className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                      <button
                        type="button"
                        onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                        className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                      >
                        {tempFilters.isActive === '' && 'Hepsi'}
                        {tempFilters.isActive === 'true' && 'Sadece Aktif'}
                        {tempFilters.isActive === 'false' && 'Sadece Pasif'}
                      </button>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                      {showStatusDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowStatusDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                            {[
                              { value: '', label: 'Hepsi', icon: <Eye className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                              { value: 'true', label: 'Sadece Aktif', icon: <ShieldCheck className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                              { value: 'false', label: 'Sadece Pasif', icon: <ShieldOff className="w-3.5 h-3.5 dark:text-amber-400 text-amber-600" /> },
                            ].map((option) => (
                              <button
                                key={option.value}
                                onClick={() => {
                                  setTempFilters(prev => ({ ...prev, isActive: option.value }));
                                  setShowStatusDropdown(false);
                                }}
                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.isActive === option.value ? 'dark:bg-white/10 bg-black/10' : ''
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
                          'name-asc': "A'dan Z'ye",
                          'name-desc': "Z'den A'ya",
                          'date-asc': 'Tarihe Göre (Eski Önce)',
                          'date-desc': 'Tarihe Göre (Yeni Önce)',
                          'users-desc': 'Kullanıcı Sayısına Göre',
                        }[tempFilters.sort]}
                      </button>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                      {showSortDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowSortDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                            {[
                              { value: 'name-asc', label: "A'dan Z'ye", icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                              { value: 'name-desc', label: "Z'den A'ya", icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                              { value: 'date-asc', label: 'Tarihe Göre (Eski Önce)', icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                              { value: 'date-desc', label: 'Tarihe Göre (Yeni Önce)', icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                              { value: 'users-desc', label: 'Kullanıcı Sayısına Göre', icon: <Users className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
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

        {/* Active Filters & Sort indicator */}
        {(activeFilterCount > 0 || filters.sort !== 'name-asc') && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t dark:border-white/5 border-black/5">
            {filters.isActive && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Eye className="w-3 h-3" />
                {filters.isActive === 'true' ? 'Aktif' : 'Pasif'}
                <button
                  onClick={() => {
                    setFilters(prev => ({ ...prev, isActive: '' }));
                    setTempFilters(prev => ({ ...prev, isActive: '' }));
                  }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.sort !== 'name-asc' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <ArrowUpDown className="w-3 h-3" />
                {sortLabels[filters.sort]}
                <button
                  onClick={() => {
                    setFilters(prev => ({ ...prev, sort: 'name-asc' }));
                    setTempFilters(prev => ({ ...prev, sort: 'name-asc' }));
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

      {/* Badge List */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 text-sm">Badge'ler yükleniyor...</p>
          </div>
        ) : filteredBadges.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Badge bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                Filtrelerinizi değiştirerek tekrar deneyin
              </p>
            </div>
          </div>
        ) : (
          <>
            <ScrollArea className="h-[600px] w-full">
              <div className="p-2 space-y-1 min-w-[600px]">
              {paginatedBadges.map((badge) => (
                <div
                  key={badge.id}
                  className={`flex items-center gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 ${badge.selected
                    ? 'dark:bg-blue-500/10 bg-blue-50 '
                    : ''
                    }`}
                >
                  {/* Checkbox */}
                  <button
                    onClick={() => handleSelectBadge(badge.id)}
                    className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${badge.selected
                      ? 'bg-blue-600 border-blue-600'
                      : 'dark:border-neutral-600 border-neutral-300 hover:dark:border-neutral-400 hover:border-neutral-400'
                      }`}
                  >
                    {badge.selected && (
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>

                  {/* Badge Icon */}
                  <div className={`flex-shrink-0 w-10 h-10 rounded-xl ${badge.color} flex items-center justify-center`}>
                    <Award className={`w-5 h-5 ${badge.textColor}`} />
                  </div>

                  {/* Badge Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium dark:text-white text-neutral-900">
                        {badge.name}
                      </span>
                      <Badge className={`${badge.color} ${badge.textColor} text-xs`}>
                        {badge.name}
                      </Badge>
                      {!badge.isActive && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700">
                          <EyeOff className="w-3 h-3" />
                          Pasif
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      {badge.description && (
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 truncate max-w-[200px]">
                          {badge.description}
                        </span>
                      )}
                      <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {badge._count.userBadges} kullanıcı
                      </span>
                      <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(badge.createdAt).toLocaleDateString('tr-TR')}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => openEditModal(badge)}
                    className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5 flex-shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Düzenle
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
          <AdminPagination
            page={page}
            setPage={setPage}
            totalCount={filteredBadges.length}
            itemsPerPage={ITEMS_PER_PAGE}
            unitName="rozet"
          />
        </>
      )}
      </div>

      {/* Add/Edit Badge Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto" onClick={closeModal}>
          <div
            className="dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10 rounded-3xl max-w-md w-full mx-auto shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header with Gradient */}
            <div className={`relative p-6 pb-5 flex-shrink-0 ${editingBadge ? 'bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent' : 'bg-gradient-to-br from-blue-500/10 via-indigo-500/5 to-transparent'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-2xl ${editingBadge ? 'bg-amber-500/20' : 'bg-blue-500/20'} backdrop-blur flex items-center justify-center shadow-inner`}>
                    {editingBadge ? (
                      <Pencil className="w-5 h-5 dark:text-amber-300 text-amber-600" />
                    ) : (
                      <Plus className="w-5 h-5 dark:text-blue-300 text-blue-600" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold dark:text-white text-neutral-900">
                      {editingBadge ? 'Badge Düzenle' : 'Yeni Badge'}
                    </h3>
                    <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-0.5">
                      {editingBadge ? 'Mevcut badge bilgilerini güncelleyin' : 'Yeni bir badge tanımlayın'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeModal}
                  className="w-9 h-9 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 dark:hover:bg-white/10 hover:bg-black/10 transition-all"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitBadge} className="p-6 pt-4 space-y-5 overflow-y-auto flex-1 min-h-0">
              {/* Badge Adı */}
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                  <Award className="w-3.5 h-3.5" />
                  Badge Adı
                </Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Örn: Aktif Üye"
                  required
                  className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl h-11"
                />
              </div>

              {/* Açıklama */}
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5" />
                  Açıklama
                </Label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="w-full dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 p-3 rounded-xl text-sm transition-all focus:ring-2 focus:ring-blue-500/40 outline-none resize-none dark:placeholder:text-neutral-600 placeholder:text-neutral-400"
                  placeholder="Badge açıklaması (isteğe bağlı)..."
                />
              </div>

              {/* Renk Seçimi */}
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                  <Eye className="w-3.5 h-3.5" />
                  Renk Teması
                </Label>
                <div className="grid grid-cols-4 gap-2">
                  {colorOptions.map((option) => (
                    <button
                      key={option.bg}
                      type="button"
                      onClick={() => setFormData({
                        ...formData,
                        color: option.bg,
                        textColor: option.text,
                      })}
                      className={`relative ${option.bg} ${option.text} py-2.5 px-1 rounded-xl text-xs font-semibold border-2 transition-all hover:scale-[1.06] active:scale-95 ${formData.color === option.bg
                          ? 'dark:border-white/30 border-black/20 shadow-lg'
                          : 'border-transparent dark:hover:border-white/10 hover:border-black/10'
                        }`}
                    >
                      {formData.color === option.bg && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center shadow-md">
                          <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </span>
                      )}
                      {option.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Canlı Önizleme */}
              <div className="relative overflow-hidden dark:bg-white/[0.03] bg-black/[0.02] border dark:border-white/5 border-black/5 p-5 rounded-2xl">
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent" />
                <div className="flex items-center justify-between mb-3">
                  <span className="dark:text-neutral-500 text-neutral-400 text-xs font-medium uppercase tracking-wider">Canlı Önizleme</span>
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                </div>
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl ${formData.color} flex items-center justify-center shadow-inner flex-shrink-0`}>
                    <Award className={`w-6 h-6 ${formData.textColor}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold dark:text-white text-neutral-900 text-sm">
                        {formData.name || 'Badge Adı'}
                      </span>
                      <Badge className={`${formData.color} ${formData.textColor} text-xs`}>
                        {formData.name || 'Badge'}
                      </Badge>
                    </div>
                    <p className="text-xs dark:text-neutral-500 text-neutral-400 mt-1 truncate">
                      {formData.description || 'Açıklama buraya gelecek'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Butonlar */}
              <div className="flex gap-3 pt-1">
                <Button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white text-neutral-900 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl h-11"
                  disabled={modalLoading}
                >
                  İptal
                </Button>
                <Button
                  type="submit"
                  disabled={modalLoading || !formData.name.trim()}
                  className={`flex-1 text-white rounded-xl h-11 disabled:opacity-50 transition-all hover:scale-[1.02] active:scale-[0.98] ${editingBadge
                      ? 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500'
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500'
                    }`}
                >
                  {modalLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {editingBadge ? 'Güncelleniyor...' : 'Oluşturuluyor...'}
                    </>
                  ) : (
                    <>
                      {editingBadge ? (
                        <><Pencil className="w-4 h-4 mr-2" />Güncelle</>
                      ) : (
                        <><Plus className="w-4 h-4 mr-2" />Badge Oluştur</>
                      )}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
