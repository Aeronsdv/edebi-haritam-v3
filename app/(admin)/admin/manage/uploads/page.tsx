'use client';

import { useState, useEffect, useCallback } from 'react';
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
import {
    Search,
    X,
    RefreshCw,
    Loader2,
    SlidersHorizontal,
    ChevronDown,
    ImageIcon,
    Trash2,
    AlertCircle,
    ArrowUpDown,
    CheckSquare,
    Calendar,
    HardDrive,
    FolderOpen,
    AlertTriangle,
    Clock,
    ExternalLink,
    FileWarning,
    LayoutGrid,
    List,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import { useToast } from '@/components/ui/use-toast';
import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';

interface ImageItem {
    id: string;
    url: string;
    fileName: string;
    entityId: string;
    entityType: string;
    purpose: string;
    createdAt: string;
    fileSize: number;
    fileExists: boolean;
    isOrphan: boolean;
    isStale: boolean;
    selected?: boolean;
}

interface Stats {
    total: number;
    totalSize: number;
    entityTypes: string[];
    purposes: string[];
    orphanCount: number;
    staleCount: number;
    missingFileCount: number;
    entityGroups: Record<string, number>;
}

interface FilterState {
    search: string;
    entityType: string;
    purpose: string;
    orphanOnly: boolean;
    staleOnly: boolean;
    missingOnly: boolean;
    sort: string;
}

const DEFAULT_UPLOAD_FILTERS: FilterState = {
    search: '',
    entityType: '',
    purpose: '',
    orphanOnly: false,
    staleOnly: false,
    missingOnly: false,
    sort: 'date-desc',
};

function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

const entityTypeLabels: Record<string, string> = {
    artist: 'Sanatçı',
    book: 'Eser',
    marker: 'Marker',
    news: 'Haber',
    user: 'Kullanıcı',
};

const entityTypeColors: Record<string, { bg: string; text: string }> = {
    artist: { bg: 'bg-blue-500/15', text: 'text-blue-500' },
    book: { bg: 'bg-green-500/15', text: 'text-green-500' },
    marker: { bg: 'bg-orange-500/15', text: 'text-orange-500' },
    news: { bg: 'bg-purple-500/15', text: 'text-purple-500' },
    user: { bg: 'bg-pink-500/15', text: 'text-pink-500' },
};

export default function UploadsManagePage() {
    const { toast } = useToast();
    const [images, setImages] = useState<ImageItem[]>([]);
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectAll, setSelectAll] = useState(false);
    const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_uploads_page', 1);
    const [isDeleteLoading, setIsDeleteLoading] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [showEntityDropdown, setShowEntityDropdown] = useState(false);
    const [showPurposeDropdown, setShowPurposeDropdown] = useState(false);
    const [showSortDropdown, setShowSortDropdown] = useState(false);
    const [previewImage, setPreviewImage] = useState<ImageItem | null>(null);
    const [viewMode, setViewMode] = usePersistedState<'grid' | 'list'>('admin_manage_uploads_viewmode', 'grid');

    const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
        'admin_manage_uploads_filters',
        DEFAULT_UPLOAD_FILTERS
    );

    useSkipFirstEffect(() => {
        setPage(1);
    }, [filters]);

    const [tempFilters, setTempFilters] = useState<FilterState>(filters);

    const activeFilterCount = Object.entries(filters).filter(
        ([key, value]) => value !== '' && value !== false && key !== 'search' && key !== 'sort'
    ).length;

    const fetchImages = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) setRefreshing(true);
            else setLoading(true);

            const response = await fetch('/api/admin/uploads');
            if (response.ok) {
                const data = await response.json();
                setImages((data.images || []).map((img: ImageItem) => ({ ...img, selected: false })));
                setStats(data.stats || null);
            }
        } catch (error) {
            console.error('Görsel verisi alınamadı:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchImages();
    }, [fetchImages]);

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
            entityType: tempFilters.entityType,
            purpose: tempFilters.purpose,
            orphanOnly: tempFilters.orphanOnly,
            staleOnly: tempFilters.staleOnly,
            missingOnly: tempFilters.missingOnly,
            sort: tempFilters.sort,
        }));
        setShowFilters(false);
        setSelectAll(false);
    };

    const resetFilters = () => {
        setTempFilters(DEFAULT_UPLOAD_FILTERS);
        resetPersistedFilters();
        resetPage();
        setSelectAll(false);
    };

    // Client-side filtering + sorting
    const filteredImages = images
        .filter(img => {
            if (filters.search) {
                const s = filters.search.toLowerCase();
                if (!img.fileName.toLowerCase().includes(s) && !img.entityType.toLowerCase().includes(s) && !img.purpose.toLowerCase().includes(s)) {
                    return false;
                }
            }
            if (filters.entityType && img.entityType.toLowerCase() !== filters.entityType.toLowerCase()) return false;
            if (filters.purpose && img.purpose.toLowerCase() !== filters.purpose.toLowerCase()) return false;
            if (filters.missingOnly && img.fileExists) return false;
            // Orphan ve Stale filtreleri: ikisi de açıksa OR mantığı
            if (filters.orphanOnly && filters.staleOnly) {
                if (!img.isOrphan && !img.isStale) return false;
            } else {
                if (filters.orphanOnly && !img.isOrphan) return false;
                if (filters.staleOnly && !img.isStale) return false;
            }
            return true;
        })
        .sort((a, b) => {
            switch (filters.sort) {
                case 'date-asc': return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                case 'name-asc': return a.fileName.localeCompare(b.fileName);
                case 'name-desc': return b.fileName.localeCompare(a.fileName);
                case 'size-desc': return b.fileSize - a.fileSize;
                case 'size-asc': return a.fileSize - b.fileSize;
                default: return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            }
        });

    const ITEMS_PER_PAGE = 20;
    const paginatedImages = filteredImages.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

    const handleSelectImage = (id: string) => {
        setImages(prev => {
            const updated = prev.map(img => img.id === id ? { ...img, selected: !img.selected } : img);
            setSelectAll(updated.every(img => img.selected));
            return updated;
        });
    };

    const handleSelectAll = () => {
        const next = !selectAll;
        setSelectAll(next);
        const filteredIds = new Set(filteredImages.map(img => img.id));
        setImages(prev => prev.map(img =>
            filteredIds.has(img.id) ? { ...img, selected: next } : img
        ));
    };

    const handleDeleteSelected = async () => {
        const selectedIds = images.filter(img => img.selected).map(img => img.id);
        if (selectedIds.length === 0) return;

        if (!window.confirm(`${selectedIds.length} görseli silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) return;

        setIsDeleteLoading(true);
        try {
            const response = await fetch('/api/admin/uploads', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: selectedIds }),
            });

            if (response.ok) {
                setSelectAll(false);
                toast({
                    title: 'Görseller silindi',
                    description: `${selectedIds.length} görsel başarıyla silindi.`,
                });
                fetchImages(true);
            } else {
                toast({ title: 'Hata', description: 'Silme işlemi başarısız.', variant: 'destructive' });
            }
        } catch (error) {
            console.error('Silme hatası:', error);
            toast({ title: 'Hata', description: 'Silme işlemi sırasında bir hata oluştu.', variant: 'destructive' });
        } finally {
            setIsDeleteLoading(false);
        }
    };

    const selectedCount = images.filter(img => img.selected).length;

    const sortLabels: Record<string, string> = {
        'date-desc': 'Yeni Önce',
        'date-asc': 'Eski Önce',
        'name-asc': 'A-Z',
        'name-desc': 'Z-A',
        'size-desc': 'Büyük Önce',
        'size-asc': 'Küçük Önce',
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <BackButton />
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
                            Görsel Yönetimi
                        </h1>
                        <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
                            Yüklenen görselleri yönetin, filtreleyin ve temizleyin
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="default"
                        size="sm"
                        onClick={() => fetchImages(true)}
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
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <ImageIcon className="w-6 h-6 dark:text-blue-200 text-blue-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Görsel</div>
                            <div className="text-2xl font-semibold dark:text-white">{stats?.total ?? 0}</div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <HardDrive className="w-6 h-6 dark:text-green-200 text-green-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Boyut</div>
                            <div className="text-2xl font-semibold dark:text-white">{formatFileSize(stats?.totalSize ?? 0)}</div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <Clock className="w-6 h-6 dark:text-violet-200 text-violet-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Eski (Stale)</div>
                            <div className="text-2xl font-semibold dark:text-white">{stats?.staleCount ?? 0}</div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <AlertTriangle className="w-6 h-6 dark:text-amber-200 text-amber-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Orphan Görseller</div>
                            <div className="text-2xl font-semibold dark:text-white">{stats?.orphanCount ?? 0}</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Entity Groups Mini Bar */}
            {stats?.entityGroups && Object.keys(stats.entityGroups).length > 0 && (
                <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <FolderOpen className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                        <span className="text-sm font-medium dark:text-neutral-300 text-neutral-700">Entity Dağılımı</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {Object.entries(stats.entityGroups).map(([type, count]) => {
                            const colors = entityTypeColors[type] || { bg: 'bg-gray-500/15', text: 'text-gray-500' };
                            return (
                                <button
                                    key={type}
                                    onClick={() => {
                                        setFilters(prev => ({ ...prev, entityType: prev.entityType === type ? '' : type }));
                                        setTempFilters(prev => ({ ...prev, entityType: prev.entityType === type ? '' : type }));
                                    }}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all hover:scale-105 active:scale-95 ${filters.entityType === type
                                        ? `${colors.bg} ${colors.text} ring-2 ring-current/20`
                                        : `dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10`
                                        }`}
                                >
                                    {entityTypeLabels[type] || type}
                                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${colors.bg} ${colors.text}`}>
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Search & Filters */}
            <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
                <div className="flex flex-col md:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                        <Input
                            placeholder="Dosya adı, entity türü veya amaç ile ara..."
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
                        {/* View Mode Toggle */}
                        <div className="flex items-center dark:bg-white/5 bg-black/5 rounded-xl border-2 dark:border-white/5 border-black/5 p-0.5">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'dark:bg-white/10 bg-black/10 dark:text-white text-neutral-900' : 'dark:text-neutral-500 text-neutral-400'}`}
                            >
                                <LayoutGrid className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'dark:bg-white/10 bg-black/10 dark:text-white text-neutral-900' : 'dark:text-neutral-500 text-neutral-400'}`}
                            >
                                <List className="w-4 h-4" />
                            </button>
                        </div>

                        <Button
                            variant="default"
                            size="default"
                            onClick={handleSelectAll}
                            className={`gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl ${selectAll ? 'dark:!border-blue-500/20 dark:!bg-blue-500/20 !bg-blue-200 border-blue-300' : ''}`}
                        >
                            <CheckSquare className="w-4 h-4" />
                            {selectAll ? 'Seçimi Kaldır' : 'Tümünü Seç'}
                        </Button>

                        {/* Filter Button */}
                        <Popover open={showFilters} onOpenChange={setShowFilters}>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="default"
                                    className={`gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl ${activeFilterCount > 0 ? '!border-blue-500/50 dark:!bg-blue-500/10 !bg-blue-500/10' : ''}`}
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
                                        <button onClick={resetFilters} className="text-sm dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900 flex items-center gap-1 transition-colors">
                                            <X className="w-3.5 h-3.5" />
                                            Sıfırla
                                        </button>
                                    </div>

                                    {/* Entity Type Filter */}
                                    <div className="space-y-2">
                                        <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                            <FolderOpen className="w-4 h-4" />
                                            Entity Türü
                                        </Label>
                                        <div className="relative">
                                            <FolderOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                                            <button type="button" onClick={() => setShowEntityDropdown(!showEntityDropdown)} className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none">
                                                {tempFilters.entityType ? (entityTypeLabels[tempFilters.entityType] || tempFilters.entityType) : 'Hepsi'}
                                            </button>
                                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                                            {showEntityDropdown && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowEntityDropdown(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-48">
                                                        <button onClick={() => { setTempFilters(prev => ({ ...prev, entityType: '' })); setShowEntityDropdown(false); }} className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${!tempFilters.entityType ? 'dark:bg-white/10 bg-black/10' : ''}`}>
                                                            <span className="dark:text-white text-neutral-900">Hepsi</span>
                                                        </button>
                                                        {(stats?.entityTypes || []).map(type => (
                                                            <button key={type} onClick={() => { setTempFilters(prev => ({ ...prev, entityType: type.toLowerCase() })); setShowEntityDropdown(false); }} className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.entityType === type.toLowerCase() ? 'dark:bg-white/10 bg-black/10' : ''}`}>
                                                                <span className="dark:text-white text-neutral-900">{entityTypeLabels[type.toLowerCase()] || type}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Purpose Filter */}
                                    <div className="space-y-2">
                                        <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                            <ImageIcon className="w-4 h-4" />
                                            Amaç (Purpose)
                                        </Label>
                                        <div className="relative">
                                            <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                                            <button type="button" onClick={() => setShowPurposeDropdown(!showPurposeDropdown)} className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none">
                                                {tempFilters.purpose || 'Hepsi'}
                                            </button>
                                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                                            {showPurposeDropdown && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowPurposeDropdown(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-48">
                                                        <button onClick={() => { setTempFilters(prev => ({ ...prev, purpose: '' })); setShowPurposeDropdown(false); }} className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${!tempFilters.purpose ? 'dark:bg-white/10 bg-black/10' : ''}`}>
                                                            <span className="dark:text-white text-neutral-900">Hepsi</span>
                                                        </button>
                                                        {(stats?.purposes || []).map(p => (
                                                            <button key={p} onClick={() => { setTempFilters(prev => ({ ...prev, purpose: p.toLowerCase() })); setShowPurposeDropdown(false); }} className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.purpose === p.toLowerCase() ? 'dark:bg-white/10 bg-black/10' : ''}`}>
                                                                <span className="dark:text-white text-neutral-900">{p}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Orphan Toggle */}
                                    <div className="space-y-2">
                                        <button
                                            onClick={() => setTempFilters(prev => ({ ...prev, orphanOnly: !prev.orphanOnly }))}
                                            className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${tempFilters.orphanOnly
                                                ? 'dark:bg-amber-500/10 bg-amber-50 dark:border-amber-500/30 border-amber-300'
                                                : 'dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10'
                                                }`}
                                        >
                                            <AlertTriangle className={`w-4 h-4 ${tempFilters.orphanOnly ? 'dark:text-amber-400 text-amber-600' : 'dark:text-neutral-400 text-neutral-500'}`} />
                                            <span className={`text-sm ${tempFilters.orphanOnly ? 'dark:text-amber-300 text-amber-700 font-medium' : 'dark:text-neutral-300 text-neutral-700'}`}>
                                                Sadece Orphan Görseller
                                            </span>
                                            <div className={`ml-auto w-9 h-5 rounded-full transition-all ${tempFilters.orphanOnly ? 'bg-amber-500' : 'dark:bg-white/10 bg-black/10'}`}>
                                                <div className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-all mt-0.5 ${tempFilters.orphanOnly ? 'translate-x-4.5 ml-0.5' : 'translate-x-0.5'}`} />
                                            </div>
                                        </button>
                                    </div>

                                    {/* Stale Toggle */}
                                    <div className="space-y-2">
                                        <button
                                            onClick={() => setTempFilters(prev => ({ ...prev, staleOnly: !prev.staleOnly }))}
                                            className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${tempFilters.staleOnly
                                                ? 'dark:bg-violet-500/10 bg-violet-50 dark:border-violet-500/30 border-violet-300'
                                                : 'dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10'
                                                }`}
                                        >
                                            <Clock className={`w-4 h-4 ${tempFilters.staleOnly ? 'dark:text-violet-400 text-violet-600' : 'dark:text-neutral-400 text-neutral-500'}`} />
                                            <span className={`text-sm ${tempFilters.staleOnly ? 'dark:text-violet-300 text-violet-700 font-medium' : 'dark:text-neutral-300 text-neutral-700'}`}>
                                                Sadece Eski (Stale) Görseller
                                            </span>
                                            <div className={`ml-auto w-9 h-5 rounded-full transition-all ${tempFilters.staleOnly ? 'bg-violet-500' : 'dark:bg-white/10 bg-black/10'}`}>
                                                <div className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-all mt-0.5 ${tempFilters.staleOnly ? 'translate-x-4.5 ml-0.5' : 'translate-x-0.5'}`} />
                                            </div>
                                        </button>
                                    </div>

                                    {/* Sort */}
                                    <div className="space-y-2">
                                        <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                            <ArrowUpDown className="w-4 h-4" />
                                            Sıralama
                                        </Label>
                                        <div className="relative">
                                            <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                                            <button type="button" onClick={() => setShowSortDropdown(!showSortDropdown)} className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none">
                                                {sortLabels[tempFilters.sort]}
                                            </button>
                                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                                            {showSortDropdown && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowSortDropdown(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                                                        {Object.entries(sortLabels).map(([value, label]) => (
                                                            <button key={value} onClick={() => { setTempFilters(prev => ({ ...prev, sort: value })); setShowSortDropdown(false); }} className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.sort === value ? 'dark:bg-white/10 bg-black/10' : ''}`}>
                                                                <span className="dark:text-white text-neutral-900">{label}</span>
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
                        {filters.entityType && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                                <FolderOpen className="w-3 h-3" />
                                {entityTypeLabels[filters.entityType] || filters.entityType}
                                <button onClick={() => { setFilters(prev => ({ ...prev, entityType: '' })); setTempFilters(prev => ({ ...prev, entityType: '' })); }} className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                        {filters.purpose && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                                <ImageIcon className="w-3 h-3" />
                                {filters.purpose}
                                <button onClick={() => { setFilters(prev => ({ ...prev, purpose: '' })); setTempFilters(prev => ({ ...prev, purpose: '' })); }} className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                        {filters.orphanOnly && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-amber-500/10 bg-amber-50 dark:text-amber-400 text-amber-700">
                                <AlertTriangle className="w-3 h-3" />
                                Orphan
                                <button onClick={() => { setFilters(prev => ({ ...prev, orphanOnly: false })); setTempFilters(prev => ({ ...prev, orphanOnly: false })); }} className="ml-0.5 dark:hover:text-amber-200 hover:text-amber-900 transition-colors">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                        {filters.staleOnly && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-violet-500/10 bg-violet-50 dark:text-violet-400 text-violet-700">
                                <Clock className="w-3 h-3" />
                                Stale
                                <button onClick={() => { setFilters(prev => ({ ...prev, staleOnly: false })); setTempFilters(prev => ({ ...prev, staleOnly: false })); }} className="ml-0.5 dark:hover:text-violet-200 hover:text-violet-900 transition-colors">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                        {filters.sort !== 'date-desc' && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                                <ArrowUpDown className="w-3 h-3" />
                                {sortLabels[filters.sort]}
                                <button onClick={() => { setFilters(prev => ({ ...prev, sort: 'date-desc' })); setTempFilters(prev => ({ ...prev, sort: 'date-desc' })); }} className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* Image List */}
            <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm rounded-3xl overflow-hidden">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                        <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
                            <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
                        </div>
                        <p className="dark:text-neutral-400 text-neutral-500 text-sm">Görseller yükleniyor...</p>
                    </div>
                ) : filteredImages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                        <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
                            <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
                        </div>
                        <div className="text-center">
                            <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">Görsel bulunamadı</p>
                            <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">Filtrelerinizi değiştirerek tekrar deneyin</p>
                        </div>
                    </div>
                ) : (
                    <>
                        <ScrollArea className={`h-[600px] w-full ${viewMode !== 'grid' ? 'hidden' : ''}`}>
                            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                                {paginatedImages.map((img) => {
                                    const colors = entityTypeColors[img.entityType.toLowerCase()] || { bg: 'bg-gray-500/15', text: 'text-gray-500' };
                                    return (
                                        <div
                                            key={img.id}
                                            className={`group relative rounded-2xl overflow-hidden border-2 transition-all hover:scale-[1.02] ${img.selected
                                                ? 'dark:border-blue-500/50 border-blue-400 dark:bg-blue-500/10 bg-blue-50'
                                                : 'border-transparent dark:hover:border-white/10 hover:border-black/10'
                                                }`}
                                        >
                                            {/* Image */}
                                            <button
                                                onClick={() => setPreviewImage(img)}
                                                className="relative w-full aspect-square bg-black/5 dark:bg-white/5 overflow-hidden"
                                            >
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={img.url}
                                                    alt={img.fileName}
                                                    className="w-full h-full object-cover transition-transform group-hover:scale-110"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).style.display = 'none';
                                                        (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                                                    }}
                                                />
                                                <div className="hidden flex-col items-center justify-center absolute inset-0 dark:bg-white/5 bg-black/5">
                                                    <FileWarning className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
                                                    <span className="text-xs dark:text-neutral-500 text-neutral-400 mt-1">Bulunamadı</span>
                                                </div>

                                                {/* Orphan / Missing Badge */}
                                                {img.isOrphan && (
                                                    <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded-lg bg-amber-500/90 text-white text-[10px] font-bold flex items-center gap-1">
                                                        <AlertTriangle className="w-3 h-3" />
                                                        Orphan
                                                    </div>
                                                )}
                                                {img.isStale && !img.isOrphan && (
                                                    <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded-lg bg-violet-500/90 text-white text-[10px] font-bold flex items-center gap-1">
                                                        <Clock className="w-3 h-3" />
                                                        Eski
                                                    </div>
                                                )}
                                                {!img.fileExists && (
                                                    <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-lg bg-red-500/90 text-white text-[10px] font-bold flex items-center gap-1">
                                                        <FileWarning className="w-3 h-3" />
                                                        Kayıp
                                                    </div>
                                                )}
                                            </button>

                                            {/* Checkbox */}
                                            <button
                                                onClick={() => handleSelectImage(img.id)}
                                                className={`absolute top-2 right-2 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all z-10 ${img.selected
                                                    ? 'bg-blue-600 border-blue-600'
                                                    : 'dark:border-white/30 border-black/20 dark:bg-black/40 bg-white/60 backdrop-blur-sm opacity-0 group-hover:opacity-100'
                                                    }`}
                                            >
                                                {img.selected && (
                                                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                )}
                                            </button>

                                            {/* Info */}
                                            <div className="p-2.5">
                                                <p className="text-xs font-medium dark:text-white text-neutral-900 truncate" title={img.fileName}>
                                                    {img.fileName}
                                                </p>
                                                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                                    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${colors.bg} ${colors.text}`}>
                                                        {entityTypeLabels[img.entityType.toLowerCase()] || img.entityType}
                                                    </span>
                                                    <span className="text-[10px] dark:text-neutral-500 text-neutral-400">
                                                        {formatFileSize(img.fileSize)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </ScrollArea>
                        <ScrollArea className={`h-[600px] w-full ${viewMode !== 'list' ? 'hidden' : ''}`}>
                            <div className="p-2 space-y-1 min-w-[600px]">
                                {paginatedImages.map((img) => {
                                    const colors = entityTypeColors[img.entityType.toLowerCase()] || { bg: 'bg-gray-500/15', text: 'text-gray-500' };
                                    return (
                                        <div
                                            key={img.id}
                                            className={`flex items-center gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 ${img.selected ? 'dark:bg-blue-500/10 bg-blue-50' : ''
                                                }`}
                                        >
                                            {/* Checkbox */}
                                            <button
                                                onClick={() => handleSelectImage(img.id)}
                                                className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${img.selected
                                                    ? 'bg-blue-600 border-blue-600'
                                                    : 'dark:border-neutral-600 border-neutral-300 hover:dark:border-neutral-400 hover:border-neutral-400'
                                                    }`}
                                            >
                                                {img.selected && (
                                                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                )}
                                            </button>

                                            {/* Thumbnail */}
                                            <button onClick={() => setPreviewImage(img)} className="flex-shrink-0 w-12 h-12 rounded-xl overflow-hidden dark:bg-white/5 bg-black/5">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img src={img.url} alt={img.fileName} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                            </button>

                                            {/* Info */}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-medium dark:text-white text-neutral-900 text-sm truncate max-w-[200px]">
                                                        {img.fileName}
                                                    </span>
                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${colors.bg} ${colors.text}`}>
                                                        {entityTypeLabels[img.entityType.toLowerCase()] || img.entityType}
                                                    </span>
                                                    {img.isOrphan && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700">
                                                            <AlertTriangle className="w-3 h-3" />
                                                            Orphan
                                                        </span>
                                                    )}
                                                    {img.isStale && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700">
                                                            <Clock className="w-3 h-3" />
                                                            Eski
                                                        </span>
                                                    )}
                                                    {!img.fileExists && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-red-500/15 bg-red-100 dark:text-red-400 text-red-700">
                                                            <FileWarning className="w-3 h-3" />
                                                            Dosya Kayıp
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-3 mt-1">
                                                    <span className="text-xs dark:text-neutral-500 text-neutral-400">{img.purpose}</span>
                                                    <span className="text-xs dark:text-neutral-500 text-neutral-400">{formatFileSize(img.fileSize)}</span>
                                                    <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                                                        <Calendar className="w-3 h-3" />
                                                        {new Date(img.createdAt).toLocaleDateString('tr-TR')}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Preview Button */}
                                            <Button
                                                variant="default"
                                                size="sm"
                                                onClick={() => setPreviewImage(img)}
                                                className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5 flex-shrink-0"
                                            >
                                                <ExternalLink className="w-3.5 h-3.5" />
                                                Önizle
                                            </Button>
                                        </div>
                                    );
                                })}
                            </div>
                        </ScrollArea>
                        <AdminPagination
                            page={page}
                            setPage={setPage}
                            totalCount={filteredImages.length}
                            itemsPerPage={ITEMS_PER_PAGE}
                            unitName="görsel"
                        />
                    </>
                )}
            </div>

            {/* Result count */}
            <div className="text-center">
                <p className="text-xs dark:text-neutral-500 text-neutral-400">
                    {filteredImages.length} / {images.length} görsel gösteriliyor
                </p>
            </div>

            {/* Preview Modal */}
            {previewImage && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto" onClick={() => setPreviewImage(null)}>
                    <div className="dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10 rounded-3xl max-w-2xl w-full mx-auto shadow-2xl overflow-hidden max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div className="relative p-5 pb-4 bg-gradient-to-br from-blue-500/10 via-indigo-500/5 to-transparent flex-shrink-0">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-11 h-11 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                                        <ImageIcon className="w-5 h-5 dark:text-blue-300 text-blue-600" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold dark:text-white text-neutral-900 truncate max-w-[300px]">{previewImage.fileName}</h3>
                                        <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-0.5">Görsel Önizleme</p>
                                    </div>
                                </div>
                                <button onClick={() => setPreviewImage(null)} className="w-9 h-9 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 dark:hover:bg-white/10 hover:bg-black/10 transition-all">
                                    <X className="w-4.5 h-4.5" />
                                </button>
                            </div>
                        </div>

                        {/* Modal Body */}
                        <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
                            {/* Image Preview */}
                            <div className="relative rounded-2xl overflow-hidden dark:bg-white/5 bg-black/5 flex items-center justify-center" style={{ maxHeight: '400px' }}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={previewImage.url} alt={previewImage.fileName} className="max-w-full max-h-[400px] object-contain" />
                            </div>

                            {/* Details */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3">
                                    <div className="text-xs dark:text-neutral-500 text-neutral-400 mb-1">Entity Türü</div>
                                    <div className="text-sm font-medium dark:text-white text-neutral-900">{entityTypeLabels[previewImage.entityType.toLowerCase()] || previewImage.entityType}</div>
                                </div>
                                <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3">
                                    <div className="text-xs dark:text-neutral-500 text-neutral-400 mb-1">Amaç</div>
                                    <div className="text-sm font-medium dark:text-white text-neutral-900">{previewImage.purpose}</div>
                                </div>
                                <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3">
                                    <div className="text-xs dark:text-neutral-500 text-neutral-400 mb-1">Dosya Boyutu</div>
                                    <div className="text-sm font-medium dark:text-white text-neutral-900">{formatFileSize(previewImage.fileSize)}</div>
                                </div>
                                <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3">
                                    <div className="text-xs dark:text-neutral-500 text-neutral-400 mb-1">Yüklenme Tarihi</div>
                                    <div className="text-sm font-medium dark:text-white text-neutral-900">{new Date(previewImage.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                                </div>
                            </div>

                            {/* Status Badges */}
                            <div className="flex flex-wrap gap-2">
                                {previewImage.isOrphan && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700">
                                        <AlertTriangle className="w-3.5 h-3.5" />
                                        Orphan — Entity silindi veya bulunamadı
                                    </span>
                                )}
                                {previewImage.isStale && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700">
                                        <Clock className="w-3.5 h-3.5" />
                                        Eski — Aynı entity için daha yeni bir görsel var
                                    </span>
                                )}
                                {!previewImage.fileExists && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold dark:bg-red-500/15 bg-red-100 dark:text-red-400 text-red-700">
                                        <FileWarning className="w-3.5 h-3.5" />
                                        Dosya diskte bulunamadı
                                    </span>
                                )}
                                {!previewImage.isOrphan && !previewImage.isStale && previewImage.fileExists && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700">
                                        <CheckSquare className="w-3.5 h-3.5" />
                                        Sağlıklı
                                    </span>
                                )}
                            </div>

                            {/* Entity ID */}
                            <div className="dark:bg-white/[0.03] bg-black/[0.02] border dark:border-white/5 border-black/5 rounded-xl p-3">
                                <div className="text-xs dark:text-neutral-500 text-neutral-400 mb-1">Entity ID</div>
                                <code className="text-xs dark:text-neutral-300 text-neutral-600 font-mono break-all">{previewImage.entityId}</code>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
