"use client";

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Search,
  X,
  RefreshCw,
  Loader2,
  SlidersHorizontal,
  ChevronDown,
  Eye,
  Pencil,
  AlertCircle,
  ArrowUpDown,
  Calendar,
  Navigation,
  Home,
  BookOpen,
  GraduationCap,
  Landmark,
  ImageIcon,
  Save,
  Wand2,
  Plus,
  Trash2,
  CheckSquare,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import AdminPagination from '@/components/admin/AdminPagination';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import BackButton from '@/components/BackButton';
import MarkerDeleteButton from '@/components/admin/MarkerDeleteButton';
import { useToast } from '@/components/ui/use-toast';
import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';
import Image from 'next/image';

interface Marker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: string;
  image?: string;
  artistId?: string;
  createdAt: string;
  updatedAt: string;
  artist?: {
    id: string;
    name: string;
  };
  _count: {
    routes: number;
  };
}

interface Artist {
  id: string;
  name: string;
}

interface FilterState {
  search: string;
  category: string;
  artist: string;
  sort: string;
}

const DEFAULT_MARKER_FILTERS: FilterState = {
  search: '',
  category: '',
  artist: '',
  sort: 'date-desc',
};

const categoryLabels: Record<string, string> = {
  LIVING_PLACE: 'Yaşadığı Yer',
  BURIAL_PLACE: 'Mezar Yeri',
  WORKING_PLACE: 'Çalıştığı Yer',
  EDUCATION_RECEIVED: 'Eğitim Aldığı Yer',
  EDUCATION_GIVEN: 'Eğitim Verdiği Yer',
};

const categoryColors: Record<string, string> = {
  LIVING_PLACE: 'dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700',
  BURIAL_PLACE: 'dark:bg-neutral-500/15 bg-neutral-200 dark:text-neutral-400 text-neutral-700',
  WORKING_PLACE: 'dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700',
  EDUCATION_RECEIVED: 'dark:bg-purple-500/15 bg-purple-100 dark:text-purple-400 text-purple-700',
  EDUCATION_GIVEN: 'dark:bg-orange-500/15 bg-orange-100 dark:text-orange-400 text-orange-700',
};

const categoryIcons: Record<string, React.ReactNode> = {
  LIVING_PLACE: <Home className="w-3.5 h-3.5" />,
  BURIAL_PLACE: <Landmark className="w-3.5 h-3.5" />,
  WORKING_PLACE: <BookOpen className="w-3.5 h-3.5" />,
  EDUCATION_RECEIVED: <GraduationCap className="w-3.5 h-3.5" />,
  EDUCATION_GIVEN: <GraduationCap className="w-3.5 h-3.5" />,
};

export default function MarkersManagePage() {
  const { toast } = useToast();
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingMarker, setEditingMarker] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Marker>>({});
  const [showFilters, setShowFilters] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showArtistDropdown, setShowArtistDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [artistSearch, setArtistSearch] = useState('');

  // Batch Selection
  const [selectedMarkers, setSelectedMarkers] = useState<Set<string>>(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_markers_page', 1);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
    'admin_manage_markers_filters',
    DEFAULT_MARKER_FILTERS
  );

  useSkipFirstEffect(() => {
    setPage(1);
  }, [filters]);

  const [tempFilters, setTempFilters] = useState<FilterState>(filters);

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => value !== '' && key !== 'search' && key !== 'sort'
  ).length;

  const fetchArtists = async () => {
    try {
      const response = await fetch('/api/artists/list');
      if (response.ok) {
        const data = await response.json();
        setArtists(data);
      }
    } catch (error) {
      console.error('Artists fetch error:', error);
    }
  };

  const fetchMarkers = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const response = await fetch('/api/admin/markers');

      if (!response.ok) {
        throw new Error('Markerlar yüklenirken hata oluştu');
      }

      const data = await response.json();
      setMarkers(data);
      setError(null);
    } catch (error) {
      console.error('Fetch error:', error);
      setError(error instanceof Error ? error.message : 'Bilinmeyen hata');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMarkers();
    fetchArtists();
  }, [fetchMarkers]);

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
      artist: tempFilters.artist,
      sort: tempFilters.sort,
    }));
    setShowFilters(false);
  };

  const resetFilters = () => {
    setTempFilters(DEFAULT_MARKER_FILTERS);
    resetPersistedFilters();
    resetPage();
  };

  const toggleMarkerSelection = (id: string) => {
    setSelectedMarkers(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setSelectAll(false);
  };

  const handleSelectAll = () => {
    const next = !selectAll;
    setSelectAll(next);
    if (next) {
      setSelectedMarkers(new Set(filteredMarkers.map(m => m.id)));
    } else {
      setSelectedMarkers(new Set());
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedMarkers.size === 0) return;
    if (!window.confirm(`${selectedMarkers.size} marker'ı silmek istediğinizden emin misiniz?`)) return;

    setIsDeleteLoading(true);
    try {
      await Promise.all(
        Array.from(selectedMarkers).map(id =>
          fetch(`/api/admin/markers/${id}`, { method: 'DELETE' }).then(res => {
            if (!res.ok) throw new Error(`Silme hatası: ${id}`);
            return res.json();
          })
        )
      );
      setSelectAll(false);
      setSelectedMarkers(new Set());
      toast({
        title: 'Markerlar silindi',
        description: `${selectedMarkers.size} marker başarıyla silindi.`,
      });
      fetchMarkers(true);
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

  const handleEdit = (marker: Marker) => {
    setEditingMarker(marker.id);
    setEditForm({
      ...marker,
      artistId: marker.artist?.id || ''
    });
  };

  const generateAutoTitle = (artistId: string, category: string) => {
    const artist = artists.find(a => a.id === artistId);
    if (!artist) return '';
    const categoryLabel = categoryLabels[category];
    return `${artist.name}'ın ${categoryLabel}`;
  };

  const handleAutoGenerate = () => {
    if (!editForm.artistId || !editForm.category) return;
    const autoTitle = generateAutoTitle(editForm.artistId, editForm.category);
    setEditForm({ ...editForm, title: autoTitle });
  };

  const handleSaveEdit = async () => {
    if (!editingMarker || !editForm) return;

    try {
      const response = await fetch('/api/admin/markers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingMarker, ...editForm }),
      });

      if (!response.ok) {
        throw new Error('Marker güncellenirken hata oluştu');
      }

      const updatedMarker = await response.json();
      setMarkers(prev => prev.map(marker =>
        marker.id === editingMarker ? { ...marker, ...updatedMarker } : marker
      ));
      setEditingMarker(null);
      setEditForm({});
      toast({ title: 'Marker güncellendi', description: 'Marker başarıyla güncellendi.' });
    } catch (error) {
      console.error('Update error:', error);
      toast({ title: 'Güncelleme hatası', description: 'Marker güncellenirken bir hata oluştu.', variant: 'destructive' });
    }
  };

  const handleCancelEdit = () => {
    setEditingMarker(null);
    setEditForm({});
  };

  const filteredMarkers = markers
    .filter(marker => {
      const s = filters.search.toLowerCase();
      const matchesSearch = !s ||
        marker.title.toLowerCase().includes(s) ||
        marker.description.toLowerCase().includes(s) ||
        (marker.artist?.name.toLowerCase().includes(s) || false);
      const matchesCategory = filters.category === '' || marker.category === filters.category;
      const matchesArtist = filters.artist === '' || marker.artist?.id === filters.artist;
      return matchesSearch && matchesCategory && matchesArtist;
    })
    .sort((a, b) => {
      switch (filters.sort) {
        case 'title-asc': return a.title.localeCompare(b.title);
        case 'title-desc': return b.title.localeCompare(a.title);
        case 'date-asc': return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'routes-desc': return (b._count.routes || 0) - (a._count.routes || 0);
        default: return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

  const ITEMS_PER_PAGE = 20;
  const paginatedMarkers = filteredMarkers.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Category stats
  const categoryStats = Object.keys(categoryLabels).reduce((acc, key) => {
    acc[key] = markers.filter(m => m.category === key).length;
    return acc;
  }, {} as Record<string, number>);

  const totalRoutes = markers.reduce((sum, m) => sum + (m._count?.routes || 0), 0);

  const sortLabels: Record<string, string> = {
    'date-desc': 'Yeni Önce',
    'date-asc': 'Eski Önce',
    'title-asc': 'A-Z',
    'title-desc': 'Z-A',
    'routes-desc': 'Rota Sayısı',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Marker Yönetimi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Harita markerlarını yönetin, düzenleyin ve takip edin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => fetchMarkers(true)}
            disabled={refreshing}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Yenile
          </Button>
          {selectedMarkers.size > 0 && (
            <Button
              variant="default"
              size="sm"
              onClick={handleDeleteSelected}
              disabled={isDeleteLoading}
              className="dark:bg-red-500/20 border-2 dark:hover:bg-red-500/20 bg-red-200 dark:border-red-500/20 border-red-300 dark:text-red-400 text-red-700 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {isDeleteLoading ? 'Siliniyor...' : `Sil (${selectedMarkers.size})`}
            </Button>
          )}
          <Link href="/admin/add/markers">
            <Button
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
            >
              <Plus className="w-4 h-4 mr-2" />
              Marker Ekle
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <MapPin className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Marker</div>
              <div className="text-2xl font-semibold dark:text-white">{markers.length}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Navigation className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Rota</div>
              <div className="text-2xl font-semibold dark:text-white">{totalRoutes}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Home className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Yaşam Yerleri</div>
              <div className="text-2xl font-semibold dark:text-white">{categoryStats['LIVING_PLACE'] || 0}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Landmark className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Mezar Yerleri</div>
              <div className="text-2xl font-semibold dark:text-white">{categoryStats['BURIAL_PLACE'] || 0}</div>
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
              placeholder="Marker başlığı, açıklama veya sanatçı ara..."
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
              className={`gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl ${
                selectAll ? 'dark:!border-blue-500/20 dark:!bg-blue-500/20 !bg-blue-200 border-blue-300' : ''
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
                  className={`gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl ${
                    activeFilterCount > 0 ? '!border-blue-500/50 dark:!bg-blue-500/10 !bg-blue-500/10' : ''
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

                  {/* Category Filter */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Kategori
                    </Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                      <button
                        type="button"
                        onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                        className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                      >
                        {tempFilters.category ? categoryLabels[tempFilters.category] : 'Tüm Kategoriler'}
                      </button>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                      {showCategoryDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowCategoryDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                            <button
                              onClick={() => { setTempFilters(prev => ({ ...prev, category: '' })); setShowCategoryDropdown(false); }}
                              className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${!tempFilters.category ? 'dark:bg-white/10 bg-black/10' : ''}`}
                            >
                              <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                                <MapPin className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" />
                              </div>
                              <span className="dark:text-white text-neutral-900">Tüm Kategoriler</span>
                            </button>
                            {Object.entries(categoryLabels).map(([key, label]) => (
                              <button
                                key={key}
                                onClick={() => { setTempFilters(prev => ({ ...prev, category: key })); setShowCategoryDropdown(false); }}
                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.category === key ? 'dark:bg-white/10 bg-black/10' : ''}`}
                              >
                                <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                                  {categoryIcons[key]}
                                </div>
                                <span className="dark:text-white text-neutral-900 flex-1">{label}</span>
                                <span className="text-xs dark:text-neutral-400 text-neutral-500 dark:bg-white/10 bg-black/5 px-2 py-0.5 rounded-full">
                                  {categoryStats[key] || 0}
                                </span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Artist Filter */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <Eye className="w-4 h-4" />
                      Sanatçı
                    </Label>
                    <div className="relative">
                      <Eye className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                      <button
                        type="button"
                        onClick={() => {
                          setShowArtistDropdown(!showArtistDropdown);
                          setArtistSearch('');
                        }}
                        className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none truncate"
                      >
                        {tempFilters.artist ? artists.find(a => a.id === tempFilters.artist)?.name || 'Sanatçı' : 'Tüm Sanatçılar'}
                      </button>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                      {showArtistDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowArtistDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-60">
                            {/* Search Input */}
                            <div className="p-2 border-b dark:border-white/10 border-black/10 dark:bg-neutral-900 bg-white sticky top-0 z-10">
                              <div className="relative">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                                <input
                                  type="text"
                                  placeholder="Sanatçı ara..."
                                  value={artistSearch}
                                  onChange={(e) => setArtistSearch(e.target.value)}
                                  onClick={(e) => e.stopPropagation()}
                                  className="w-full h-8 pl-8 pr-7 text-xs rounded-lg dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 placeholder:text-neutral-400 outline-none focus:ring-1 focus:ring-blue-500"
                                  autoFocus
                                />
                                {artistSearch && (
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); setArtistSearch(''); }}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Artist List */}
                            <div className="overflow-y-auto max-h-44 p-1">
                              <button
                                onClick={() => { setTempFilters(prev => ({ ...prev, artist: '' })); setShowArtistDropdown(false); }}
                                className={`w-full px-3 py-2 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2.5 transition-all text-xs ${!tempFilters.artist ? 'dark:bg-white/10 bg-black/10 font-semibold' : ''}`}
                              >
                                <span className="dark:text-white text-neutral-900">Tüm Sanatçılar</span>
                              </button>
                              {artists
                                .filter(a => a.name.toLowerCase().includes(artistSearch.toLowerCase().trim()))
                                .map(artist => (
                                  <button
                                    key={artist.id}
                                    onClick={() => { setTempFilters(prev => ({ ...prev, artist: artist.id })); setShowArtistDropdown(false); }}
                                    className={`w-full px-3 py-2 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2.5 transition-all text-xs ${tempFilters.artist === artist.id ? 'dark:bg-blue-500/20 bg-blue-50 text-blue-600 font-semibold' : ''}`}
                                  >
                                    <div className="w-6 h-6 rounded-full dark:bg-white/10 bg-black/10 flex items-center justify-center flex-shrink-0">
                                      <span className="text-[10px] font-bold dark:text-neutral-300 text-neutral-700">{artist.name.charAt(0)}</span>
                                    </div>
                                    <span className="dark:text-white text-neutral-900 truncate">{artist.name}</span>
                                  </button>
                                ))}
                              {artists.filter(a => a.name.toLowerCase().includes(artistSearch.toLowerCase().trim())).length === 0 && (
                                <div className="p-3 text-center text-xs dark:text-neutral-500 text-neutral-400">
                                  Sanatçı bulunamadı
                                </div>
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Sort */}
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
                          'routes-desc': 'Rota Sayısına Göre',
                        }[tempFilters.sort]}
                      </button>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                      {showSortDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowSortDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                            {[
                              { value: 'date-desc', label: 'Tarihe Göre (Yeni Önce)', icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                              { value: 'date-asc', label: 'Tarihe Göre (Eski Önce)', icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                              { value: 'title-asc', label: "A'dan Z'ye", icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                              { value: 'title-desc', label: "Z'den A'ya", icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                              { value: 'routes-desc', label: 'Rota Sayısına Göre', icon: <Navigation className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                            ].map(option => (
                              <button
                                key={option.value}
                                onClick={() => { setTempFilters(prev => ({ ...prev, sort: option.value })); setShowSortDropdown(false); }}
                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.sort === option.value ? 'dark:bg-white/10 bg-black/10' : ''}`}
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

        {/* Active Filters */}
        {(activeFilterCount > 0 || filters.sort !== 'date-desc') && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t dark:border-white/5 border-black/5">
            {filters.category && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                {categoryIcons[filters.category]}
                {categoryLabels[filters.category]}
                <button
                  onClick={() => { setFilters(prev => ({ ...prev, category: '' })); setTempFilters(prev => ({ ...prev, category: '' })); }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.artist && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Eye className="w-3 h-3" />
                {artists.find(a => a.id === filters.artist)?.name}
                <button
                  onClick={() => { setFilters(prev => ({ ...prev, artist: '' })); setTempFilters(prev => ({ ...prev, artist: '' })); }}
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
                  onClick={() => { setFilters(prev => ({ ...prev, sort: 'date-desc' })); setTempFilters(prev => ({ ...prev, sort: 'date-desc' })); }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Marker List */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 text-sm">Markerlar yükleniyor...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-red-500/10 bg-red-50 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-red-400 text-red-600" />
            </div>
            <div className="text-center">
              <p className="dark:text-red-400 text-red-600 text-lg font-medium">Hata Oluştu</p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">{error}</p>
            </div>
            <Button
              onClick={() => fetchMarkers()}
              variant="default"
              size="sm"
              className="mt-2 bg-red-600 hover:bg-red-700 text-white rounded-xl"
            >
              Tekrar Dene
            </Button>
          </div>
        ) : filteredMarkers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <MapPin className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                {filters.search || filters.category || filters.artist ? 'Arama kriterlerinize uygun marker bulunamadı' : 'Henüz marker eklenmemiş'}
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                {filters.search || filters.category || filters.artist ? 'Filtrelerinizi değiştirerek tekrar deneyin' : 'Harita üzerinden marker ekleyebilirsiniz'}
              </p>
            </div>
          </div>
        ) : (
          <>
            <ScrollArea className="h-[600px] w-full">
              <div className="p-2 space-y-1 min-w-[600px]">
              {paginatedMarkers.map((marker) => (
                <div key={marker.id}>
                  {editingMarker === marker.id ? (
                    /* Edit Form */
                    <div className="p-4 rounded-2xl dark:bg-blue-500/5 bg-blue-50 border dark:border-blue-500/20 border-blue-200 space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Pencil className="w-4 h-4 dark:text-blue-400 text-blue-600" />
                        <span className="text-sm font-medium dark:text-blue-400 text-blue-600">Düzenleniyor</span>
                      </div>
                      <div className="flex gap-2">
                        <Input
                          value={editForm.title || ''}
                          onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                          className="flex-1 dark:bg-white/5 bg-white dark:border-white/10 border-black/10 rounded-xl dark:text-white text-neutral-900"
                          placeholder="Marker başlığı"
                        />
                        {editForm.artistId && editForm.category && (
                          <Button
                            type="button"
                            onClick={handleAutoGenerate}
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl whitespace-nowrap gap-1.5"
                          >
                            <Wand2 className="w-3.5 h-3.5" />
                            Otomatik
                          </Button>
                        )}
                      </div>
                      <textarea
                        value={editForm.description || ''}
                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                        className="w-full p-2.5 dark:bg-white/5 bg-white dark:border-white/10 border-black/10 border rounded-xl h-20 resize-none dark:text-white text-neutral-900 text-sm dark:placeholder:text-neutral-500 placeholder:text-neutral-400 focus:ring-2 focus:ring-blue-500/40 outline-none"
                        placeholder="Marker açıklaması"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          type="number"
                          step="any"
                          value={editForm.lat || ''}
                          onChange={(e) => setEditForm({ ...editForm, lat: parseFloat(e.target.value) })}
                          className="dark:bg-white/5 bg-white dark:border-white/10 border-black/10 rounded-xl dark:text-white text-neutral-900"
                          placeholder="Enlem"
                        />
                        <Input
                          type="number"
                          step="any"
                          value={editForm.lng || ''}
                          onChange={(e) => setEditForm({ ...editForm, lng: parseFloat(e.target.value) })}
                          className="dark:bg-white/5 bg-white dark:border-white/10 border-black/10 rounded-xl dark:text-white text-neutral-900"
                          placeholder="Boylam"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={editForm.category || ''}
                          onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                          className="p-2.5 dark:bg-white/5 bg-white dark:border-white/10 border-black/10 border rounded-xl dark:text-white text-neutral-900 text-sm focus:ring-2 focus:ring-blue-500/40 outline-none"
                        >
                          {Object.entries(categoryLabels).map(([key, label]) => (
                            <option key={key} value={key} className="dark:bg-neutral-900 bg-white">
                              {label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={editForm.artistId || ''}
                          onChange={(e) => setEditForm({ ...editForm, artistId: e.target.value || undefined })}
                          className="p-2.5 dark:bg-white/5 bg-white dark:border-white/10 border-black/10 border rounded-xl dark:text-white text-neutral-900 text-sm focus:ring-2 focus:ring-blue-500/40 outline-none"
                        >
                          <option value="" className="dark:bg-neutral-900 bg-white">Sanatçı Seç</option>
                          {artists.map((artist) => (
                            <option key={artist.id} value={artist.id} className="dark:bg-neutral-900 bg-white">
                              {artist.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="relative">
                        <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                        <Input
                          value={editForm.image || ''}
                          onChange={(e) => setEditForm({ ...editForm, image: e.target.value })}
                          className="pl-10 dark:bg-white/5 bg-white dark:border-white/10 border-black/10 rounded-xl dark:text-white text-neutral-900"
                          placeholder="Resim URL'si (opsiyonel)"
                        />
                      </div>
                      <div className="flex gap-2 pt-1">
                        <Button
                          onClick={handleSaveEdit}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all gap-1.5"
                        >
                          <Save className="w-4 h-4" />
                          Kaydet
                        </Button>
                        <Button
                          onClick={handleCancelEdit}
                          variant="default"
                          className="flex-1 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
                        >
                          İptal
                        </Button>
                      </div>
                    </div>
                  ) : (
                    /* Display Row */
                    <div className={`flex items-center gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 group ${
                      selectedMarkers.has(marker.id) ? 'dark:bg-blue-500/10 bg-blue-50' : ''
                    }`}>
                      {/* Checkbox */}
                      <button
                        onClick={() => toggleMarkerSelection(marker.id)}
                        className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                          selectedMarkers.has(marker.id)
                            ? 'bg-blue-600 border-blue-600'
                            : 'dark:border-neutral-600 border-neutral-300 hover:dark:border-neutral-400 hover:border-neutral-400'
                        }`}
                      >
                        {selectedMarkers.has(marker.id) && (
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </button>

                      {/* Marker Image / Icon */}
                      {marker.image ? (
                        <div className="relative w-10 h-10 rounded-xl overflow-hidden flex-shrink-0">
                          <Image
                            src={marker.image}
                            alt={marker.title}
                            fill
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex-shrink-0 w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center">
                          {categoryIcons[marker.category] || <MapPin className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />}
                        </div>
                      )}

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium dark:text-white text-neutral-900 truncate">
                            {marker.title}
                          </span>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${categoryColors[marker.category] || 'dark:bg-neutral-500/15 bg-neutral-200 dark:text-neutral-400 text-neutral-700'}`}>
                            {categoryLabels[marker.category] || marker.category}
                          </span>
                          {marker.artist && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-purple-500/15 bg-purple-100 dark:text-purple-400 text-purple-700">
                              {marker.artist.name}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                            <Navigation className="w-3 h-3" />
                            {marker._count.routes} rota
                          </span>
                          <span className="text-xs dark:text-neutral-500 text-neutral-400 font-mono">
                            {marker.lat.toFixed(4)}, {marker.lng.toFixed(4)}
                          </span>
                          <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(marker.createdAt)}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleEdit(marker)}
                          className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Düzenle
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
          <AdminPagination
            page={page}
            setPage={setPage}
            totalCount={filteredMarkers.length}
            itemsPerPage={ITEMS_PER_PAGE}
            unitName="işaretçi"
          />
        </>
      )}
      </div>
    </div>
  );
}
