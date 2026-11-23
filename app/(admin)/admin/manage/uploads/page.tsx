'use client';

import { islandConfirm } from "@/lib/island";
import { useState, useEffect, useCallback } from 'react';
import * as kit from '@/components/admin/list-kit';
import { Trash2 as TrashIcon } from 'lucide-react';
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
    marker: { bg: 'bg-black/[0.04]', text: 'text-neutral-500' },
    news: { bg: 'bg-blue-500/15', text: 'text-blue-500' },
    user: { bg: 'bg-black/[0.05] dark:bg-white/[0.08]', text: 'text-neutral-600 dark:text-neutral-300' },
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

        if (!(await islandConfirm(`${selectedIds.length} görseli silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`))) return;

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

    const setFilterNow = (patch: Partial<FilterState>) => {
        setFilters((p) => ({ ...p, ...patch }));
        setTempFilters((p) => ({ ...p, ...patch }));
    };
    const health = filters.orphanOnly ? 'orphan' : filters.staleOnly ? 'stale' : filters.missingOnly ? 'missing' : '';
    const filtersActive = activeFilterCount > 0 || !!filters.search || filters.sort !== 'date-desc';
    const pageAllSelected = paginatedImages.length > 0 && paginatedImages.every((i) => i.selected);
    const statusPills = (img: ImageItem) => (
        <>
            {img.isOrphan && <kit.Pill tone="warn" icon={AlertTriangle}>Sahipsiz</kit.Pill>}
            {img.isStale && !img.isOrphan && <kit.Pill icon={Clock}>Eski</kit.Pill>}
            {!img.fileExists && <kit.Pill tone="bad" icon={FileWarning}>Dosya yok</kit.Pill>}
        </>
    );

    return (
        <div>
            <kit.ListHeader title="Dosyalar" description="Sunucuya yüklenen görseller. Sahipsiz (hiçbir kayda bağlı olmayan) ve dosyası kaybolmuş görselleri temizleyin." count={images.length} onRefresh={() => fetchImages(true)} refreshing={refreshing}>
                <kit.Segmented
                    layoutId="uploads-view"
                    value={viewMode}
                    onChange={(v) => setViewMode(v as 'grid' | 'list')}
                    options={[
                        { value: 'grid', label: 'Izgara' },
                        { value: 'list', label: 'Liste' },
                    ]}
                />
            </kit.ListHeader>

            <kit.StatStrip
                items={[
                    { label: 'Toplam görsel', value: stats?.total ?? images.length, icon: ImageIcon },
                    { label: 'Toplam boyut', value: formatFileSize(stats?.totalSize ?? 0), icon: HardDrive },
                    { label: 'Sahipsiz', value: stats?.orphanCount ?? 0, icon: AlertTriangle, tone: (stats?.orphanCount ?? 0) > 0 ? 'warn' : 'default' },
                    { label: 'Dosyası kayıp', value: stats?.missingFileCount ?? 0, icon: FileWarning, tone: (stats?.missingFileCount ?? 0) > 0 ? 'warn' : 'default' },
                ]}
            />

            <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4">
                <kit.Segmented
                    layoutId="uploads-health"
                    value={health}
                    onChange={(v) => setFilterNow({ orphanOnly: v === 'orphan', staleOnly: v === 'stale', missingOnly: v === 'missing' })}
                    options={[
                        { value: '', label: 'Tümü' },
                        { value: 'orphan', label: `Sahipsiz (${stats?.orphanCount ?? 0})` },
                        { value: 'stale', label: `Eski (${stats?.staleCount ?? 0})` },
                        { value: 'missing', label: `Dosyası kayıp (${stats?.missingFileCount ?? 0})` },
                    ]}
                />
            </div>

            <kit.Toolbar>
                <kit.SearchField value={tempFilters.search} onChange={(v) => setTempFilters((p) => ({ ...p, search: v }))} placeholder="Dosya adı, tür veya amaç ara…" />
                <div className="flex flex-wrap gap-2">
                    <kit.FilterMenu
                        label="Kayıt türü"
                        value={filters.entityType}
                        onChange={(v) => setFilterNow({ entityType: v })}
                        options={[{ value: '', label: 'Tümü' }, ...(stats?.entityTypes ?? []).map((t) => ({ value: t, label: entityTypeLabels[t.toLowerCase()] ?? t, hint: String(stats?.entityGroups?.[t] ?? '') }))]}
                    />
                    <kit.FilterMenu label="Amaç" value={filters.purpose} onChange={(v) => setFilterNow({ purpose: v })} options={[{ value: '', label: 'Tümü' }, ...(stats?.purposes ?? []).map((p) => ({ value: p, label: p }))]} />
                    <kit.FilterMenu label="Sıralama" value={filters.sort} defaultValue="date-desc" onChange={(v) => setFilterNow({ sort: v })} options={Object.entries(sortLabels).map(([value, label]) => ({ value, label }))} />
                    {filtersActive && <button onClick={resetFilters} className={kit.btn.ghost}>Sıfırla</button>}
                </div>
            </kit.Toolbar>

            <kit.ListPanel
                header={
                    paginatedImages.length > 0 && (
                        <>
                            <kit.Checkbox checked={pageAllSelected} onChange={handleSelectAll} />
                            <span>{filteredImages.length} / {images.length} görsel</span>
                        </>
                    )
                }
                footer={<AdminPagination page={page} setPage={setPage} totalCount={filteredImages.length} itemsPerPage={ITEMS_PER_PAGE} unitName="görsel" />}
            >
                {loading ? (
                    <kit.LoadingState text="Görseller taranıyor…" />
                ) : paginatedImages.length === 0 ? (
                    <kit.EmptyState icon={ImageIcon} title={health ? 'Temizlenecek görsel yok' : 'Görsel bulunamadı'} text={health ? 'Bu kategoride sorunlu dosya kalmadı.' : 'Filtreleri değiştirin.'} />
                ) : viewMode === 'grid' ? (
                    <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                        {paginatedImages.map((img) => (
                            <li key={img.id} className={`group relative overflow-hidden rounded-2xl border transition-colors ${img.selected ? 'border-blue-600 dark:border-blue-400' : 'border-black/[0.06] dark:border-white/[0.07]'}`}>
                                <button onClick={() => setPreviewImage(img)} className="relative block aspect-square w-full overflow-hidden bg-black/[0.04] dark:bg-white/[0.04]">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={img.url} alt={img.fileName} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" onError={(e) => { (e.target as HTMLImageElement).style.visibility = 'hidden'; }} />
                                    <span className="absolute left-2 top-2 flex flex-wrap gap-1">{statusPills(img)}</span>
                                </button>
                                <span className={`absolute right-2 top-2 transition-opacity ${img.selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                                    <span className="block rounded-full bg-white/90 dark:bg-neutral-900/90"><kit.Checkbox checked={!!img.selected} onChange={() => handleSelectImage(img.id)} /></span>
                                </span>
                                <div className="px-3 py-2">
                                    <p className="truncate text-[12.5px] font-medium" title={img.fileName}>{img.fileName}</p>
                                    <p className="text-[11.5px] text-neutral-500">{entityTypeLabels[img.entityType.toLowerCase()] ?? img.entityType} · {formatFileSize(img.fileSize)}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    paginatedImages.map((img) => (
                        <kit.ListRow
                            key={img.id}
                            selected={!!img.selected}
                            onSelect={() => handleSelectImage(img.id)}
                            leading={<button onClick={() => setPreviewImage(img)}><kit.Thumb src={img.url} text={img.fileName} /></button>}
                            title={<button onClick={() => setPreviewImage(img)} className="max-w-[260px] truncate text-left hover:underline">{img.fileName}</button>}
                            badges={<><kit.Pill>{entityTypeLabels[img.entityType.toLowerCase()] ?? img.entityType}</kit.Pill>{statusPills(img)}</>}
                            meta={
                                <>
                                    <span>{img.purpose}</span>
                                    <span>{formatFileSize(img.fileSize)}</span>
                                    <span>{new Date(img.createdAt).toLocaleDateString('tr-TR')}</span>
                                </>
                            }
                            actions={<a href={img.url} target="_blank" rel="noreferrer" className={kit.btn.icon} title="Yeni sekmede aç"><ExternalLink className="size-4" /></a>}
                        />
                    ))
                )}
            </kit.ListPanel>

            <kit.BulkBar count={selectedCount} onClear={() => { setSelectAll(false); setImages((p) => p.map((i) => ({ ...i, selected: false }))); }}>
                <button onClick={handleDeleteSelected} disabled={isDeleteLoading} className={`${kit.bulkBtn} text-red-300`}><TrashIcon className="size-4" /> {isDeleteLoading ? 'Siliniyor…' : 'Sil'}</button>
            </kit.BulkBar>

            {/* Preview Modal */}
            {previewImage && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto" onClick={() => setPreviewImage(null)}>
                    <div className="dark:bg-neutral-900 bg-white border dark:border-white/10 border-black/10 rounded-[24px] max-w-2xl w-full mx-auto shadow-2xl overflow-hidden max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div className="relative flex-shrink-0 border-b border-black/[0.06] p-5 pb-4 dark:border-white/[0.07]">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-11 h-11 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                                        <ImageIcon className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold dark:text-white text-neutral-900 truncate max-w-[300px]">{previewImage.fileName}</h3>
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
                            <div className="relative rounded-2xl overflow-hidden dark:bg-white/[0.04] bg-black/[0.03] flex max-h-[400px] items-center justify-center">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={previewImage.url} alt={previewImage.fileName} className="max-w-full max-h-[400px] object-contain" />
                            </div>

                            {/* Details */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="dark:bg-white/[0.04] bg-black/[0.03] rounded-xl p-3">
                                    <div className="text-xs dark:text-neutral-500 text-neutral-400 mb-1">Entity Türü</div>
                                    <div className="text-sm font-medium dark:text-white text-neutral-900">{entityTypeLabels[previewImage.entityType.toLowerCase()] || previewImage.entityType}</div>
                                </div>
                                <div className="dark:bg-white/[0.04] bg-black/[0.03] rounded-xl p-3">
                                    <div className="text-xs dark:text-neutral-500 text-neutral-400 mb-1">Amaç</div>
                                    <div className="text-sm font-medium dark:text-white text-neutral-900">{previewImage.purpose}</div>
                                </div>
                                <div className="dark:bg-white/[0.04] bg-black/[0.03] rounded-xl p-3">
                                    <div className="text-xs dark:text-neutral-500 text-neutral-400 mb-1">Dosya Boyutu</div>
                                    <div className="text-sm font-medium dark:text-white text-neutral-900">{formatFileSize(previewImage.fileSize)}</div>
                                </div>
                                <div className="dark:bg-white/[0.04] bg-black/[0.03] rounded-xl p-3">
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
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700">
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
