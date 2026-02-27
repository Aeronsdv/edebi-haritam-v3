'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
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
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Newspaper,
    Eye,
    EyeOff,
    Trash2,
    Pencil,
    AlertCircle,
    ArrowUpDown,
    CheckSquare,
    Plus,
    Calendar,
    User,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import { useToast } from '@/components/ui/use-toast';

interface NewsItem {
    id: string;
    title: string;
    slug: string;
    isPublished: boolean;
    createdAt: string;
    author: {
        name: string | null;
        email: string | null;
    };
    selected?: boolean;
}

interface FilterState {
    search: string;
    isPublished: string;
    sort: string;
}

const ITEMS_PER_PAGE = 20;

export default function NewsManagement() {
    const { toast } = useToast();
    const [news, setNews] = useState<NewsItem[]>([]);
    const [allNews, setAllNews] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [page, setPage] = useState(1);
    const [selectAll, setSelectAll] = useState(false);
    const [isDeleteLoading, setIsDeleteLoading] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [showPublishDropdown, setShowPublishDropdown] = useState(false);
    const [showSortDropdown, setShowSortDropdown] = useState(false);
    const router = useRouter();

    const [filters, setFilters] = useState<FilterState>({
        search: '',
        isPublished: '',
        sort: 'date-desc',
    });

    const [tempFilters, setTempFilters] = useState<FilterState>(filters);

    const activeFilterCount = Object.entries(filters).filter(
        ([key, value]) => value !== '' && key !== 'search' && key !== 'sort'
    ).length;

    const fetchNews = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const res = await fetch('/api/admin/news');
            if (!res.ok) throw new Error('Failed to fetch news');
            const data: NewsItem[] = await res.json();

            const newsList = data.map((n: NewsItem) => ({
                ...n,
                selected: false,
            }));

            setAllNews(newsList);
        } catch (error) {
            console.error('Error fetching news:', error);
            toast({
                title: 'Hata',
                description: 'Haberler yüklenirken bir hata oluştu.',
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [toast]);

    useEffect(() => {
        fetchNews();
    }, [fetchNews]);

    // Apply filters, sort, and search client-side
    useEffect(() => {
        let filtered = [...allNews];

        // Search filter
        if (filters.search) {
            const q = filters.search.toLowerCase();
            filtered = filtered.filter(
                (n) =>
                    n.title.toLowerCase().includes(q) ||
                    n.slug.toLowerCase().includes(q) ||
                    n.author.name?.toLowerCase().includes(q) ||
                    n.author.email?.toLowerCase().includes(q)
            );
        }

        // Publish status filter
        if (filters.isPublished === 'true') {
            filtered = filtered.filter((n) => n.isPublished);
        } else if (filters.isPublished === 'false') {
            filtered = filtered.filter((n) => !n.isPublished);
        }

        // Sort
        filtered.sort((a, b) => {
            switch (filters.sort) {
                case 'title-asc':
                    return a.title.localeCompare(b.title);
                case 'title-desc':
                    return b.title.localeCompare(a.title);
                case 'date-asc':
                    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                case 'date-desc':
                default:
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            }
        });

        setNews(filtered.map((n) => ({ ...n, selected: false })));
        setSelectAll(false);
        setPage(1);
    }, [allNews, filters]);

    // Debounce search
    useEffect(() => {
        if (tempFilters.search === filters.search) return;

        const timer = setTimeout(() => {
            setFilters((prev) => ({ ...prev, search: tempFilters.search }));
        }, 500);
        return () => clearTimeout(timer);
    }, [tempFilters.search, filters.search]);

    const applyFilters = () => {
        setFilters((prev) => ({
            ...prev,
            isPublished: tempFilters.isPublished,
            sort: tempFilters.sort,
        }));
        setShowFilters(false);
        setSelectAll(false);
    };

    const resetFilters = () => {
        const empty: FilterState = { search: '', isPublished: '', sort: 'date-desc' };
        setTempFilters(empty);
        setFilters(empty);
        setSelectAll(false);
    };

    const handleSelectNews = (id: string) => {
        setNews((prev) => {
            const updated = prev.map((n) =>
                n.id === id ? { ...n, selected: !n.selected } : n
            );
            setSelectAll(updated.length > 0 && updated.every((n) => n.selected));
            return updated;
        });
    };

    const handleSelectAll = () => {
        const next = !selectAll;
        setSelectAll(next);
        setNews((prev) => prev.map((n) => ({ ...n, selected: next })));
    };

    const handlePublishToggle = async (id: string, currentState: boolean) => {
        try {
            const res = await fetch(`/api/admin/news/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isPublished: !currentState }),
            });

            if (!res.ok) throw new Error('Failed to update news');

            toast({
                title: !currentState ? 'Yayınlandı' : 'Yayından kaldırıldı',
                description: `Haber başarıyla ${!currentState ? 'yayınlandı' : 'yayından kaldırıldı'}.`,
            });

            fetchNews(true);
        } catch (error) {
            console.error('Error updating news:', error);
            toast({
                title: 'Hata',
                description: 'Güncelleme sırasında bir hata oluştu.',
                variant: 'destructive',
            });
        }
    };

    const handleDeleteSelected = async () => {
        const selectedIds = news.filter((n) => n.selected).map((n) => n.id);
        if (selectedIds.length === 0) return;

        if (
            !window.confirm(
                `${selectedIds.length} haberi silmek istediğinizden emin misiniz?`
            )
        )
            return;

        setIsDeleteLoading(true);
        try {
            await Promise.all(
                selectedIds.map((id) =>
                    fetch(`/api/admin/news/${id}`, { method: 'DELETE' }).then((res) => {
                        if (!res.ok) throw new Error(`Silme hatası: ${id}`);
                        return res.json();
                    })
                )
            );
            setSelectAll(false);
            toast({
                title: 'Haberler silindi',
                description: `${selectedIds.length} haber başarıyla silindi.`,
            });
            fetchNews(true);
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

    const selectedCount = news.filter((n) => n.selected).length;
    const totalCount = news.length;
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
    const publishedCount = news.filter((n) => n.isPublished).length;
    const unpublishedCount = news.filter((n) => !n.isPublished).length;

    // Paginated items
    const paginatedNews = news.slice(
        (page - 1) * ITEMS_PER_PAGE,
        page * ITEMS_PER_PAGE
    );

    const sortLabels: Record<string, string> = {
        'title-asc': 'A-Z',
        'title-desc': 'Z-A',
        'date-asc': 'Eski Önce',
        'date-desc': 'Yeni Önce',
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <BackButton />
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
                            Haberler
                        </h1>
                        <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
                            Haberleri yönetin, düzenleyin ve yayınlayın
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="default"
                        size="sm"
                        onClick={() => fetchNews(true)}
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
                        onClick={() => router.push('/admin/add/news')}
                        className="bg-blue-600 hover:bg-blue-700 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        Yeni Haber
                    </Button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <Newspaper className="w-6 h-6 dark:text-blue-200 text-blue-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam</div>
                            <div className="text-2xl font-semibold dark:text-white">{allNews.length}</div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <Eye className="w-6 h-6 dark:text-green-200 text-green-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Yayında</div>
                            <div className="text-2xl font-semibold dark:text-white">{publishedCount}</div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <EyeOff className="w-6 h-6 dark:text-amber-200 text-amber-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Yayında Değil</div>
                            <div className="text-2xl font-semibold dark:text-white">{unpublishedCount}</div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <CheckSquare className="w-6 h-6 dark:text-violet-200 text-violet-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Seçili</div>
                            <div className="text-2xl font-semibold dark:text-white">{selectedCount}</div>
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
                            placeholder="Haber ara..."
                            value={tempFilters.search}
                            onChange={(e) => setTempFilters((prev) => ({ ...prev, search: e.target.value }))}
                            className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
                        />
                        {tempFilters.search && (
                            <button
                                className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
                                onClick={() => setTempFilters((prev) => ({ ...prev, search: '' }))}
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

                                    {/* Yayın Durumu */}
                                    <div className="space-y-2">
                                        <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                            <EyeOff className="w-4 h-4" />
                                            Yayın Durumu
                                        </Label>
                                        <div className="relative">
                                            <EyeOff className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                                            <button
                                                type="button"
                                                onClick={() => setShowPublishDropdown(!showPublishDropdown)}
                                                className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                                            >
                                                {tempFilters.isPublished === '' && 'Hepsi'}
                                                {tempFilters.isPublished === 'true' && 'Sadece Yayında'}
                                                {tempFilters.isPublished === 'false' && 'Sadece Yayında Değil'}
                                            </button>
                                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                                            {showPublishDropdown && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowPublishDropdown(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                                                        {[
                                                            { value: '', label: 'Hepsi', icon: <EyeOff className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                                                            { value: 'true', label: 'Sadece Yayında', icon: <Eye className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                                                            { value: 'false', label: 'Sadece Yayında Değil', icon: <EyeOff className="w-3.5 h-3.5 dark:text-amber-400 text-amber-600" /> },
                                                        ].map((option) => (
                                                            <button
                                                                key={option.value}
                                                                onClick={() => {
                                                                    setTempFilters((prev) => ({ ...prev, isPublished: option.value }));
                                                                    setShowPublishDropdown(false);
                                                                }}
                                                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.isPublished === option.value ? 'dark:bg-white/10 bg-black/10' : ''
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
                                                    'title-asc': "A'dan Z'ye",
                                                    'title-desc': "Z'den A'ya",
                                                    'date-asc': 'Tarihe Göre (Eski Önce)',
                                                    'date-desc': 'Tarihe Göre (Yeni Önce)',
                                                }[tempFilters.sort]}
                                            </button>
                                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                                            {showSortDropdown && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowSortDropdown(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                                                        {[
                                                            { value: 'title-asc', label: "A'dan Z'ye", icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                                                            { value: 'title-desc', label: "Z'den A'ya", icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                                                            { value: 'date-asc', label: 'Tarihe Göre (Eski Önce)', icon: <Calendar className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                                                            { value: 'date-desc', label: 'Tarihe Göre (Yeni Önce)', icon: <Calendar className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                                                        ].map((option) => (
                                                            <button
                                                                key={option.value}
                                                                onClick={() => {
                                                                    setTempFilters((prev) => ({ ...prev, sort: option.value }));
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
                {(activeFilterCount > 0 || filters.sort !== 'date-desc') && (
                    <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t dark:border-white/5 border-black/5">
                        {filters.isPublished && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                                <EyeOff className="w-3 h-3" />
                                {filters.isPublished === 'true' ? 'Yayında' : 'Yayında Değil'}
                                <button
                                    onClick={() => {
                                        setFilters((prev) => ({ ...prev, isPublished: '' }));
                                        setTempFilters((prev) => ({ ...prev, isPublished: '' }));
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
                                        setFilters((prev) => ({ ...prev, sort: 'date-desc' }));
                                        setTempFilters((prev) => ({ ...prev, sort: 'date-desc' }));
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

            {/* News List */}
            <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                        <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
                            <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
                        </div>
                        <p className="dark:text-neutral-400 text-neutral-500 text-sm">Haberler yükleniyor...</p>
                    </div>
                ) : news.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                        <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
                            <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
                        </div>
                        <div className="text-center">
                            <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                                Haber bulunamadı
                            </p>
                            <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                                Filtrelerinizi değiştirerek tekrar deneyin
                            </p>
                        </div>
                    </div>
                ) : (
                    <ScrollArea className="h-[600px]">
                        <div className="p-2 space-y-1">
                            {paginatedNews.map((item) => (
                                <div
                                    key={item.id}
                                    className={`flex items-center gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 ${item.selected
                                            ? 'dark:bg-blue-500/10 bg-blue-50 '
                                            : ''
                                        }`}
                                >
                                    {/* Checkbox */}
                                    <button
                                        onClick={() => handleSelectNews(item.id)}
                                        className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${item.selected
                                                ? 'bg-blue-600 border-blue-600'
                                                : 'dark:border-neutral-600 border-neutral-300 hover:dark:border-neutral-400 hover:border-neutral-400'
                                            }`}
                                    >
                                        {item.selected && (
                                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                            </svg>
                                        )}
                                    </button>

                                    {/* News Icon */}
                                    <div className="flex-shrink-0 w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center">
                                        <Newspaper className="w-5 h-5 dark:text-neutral-300 text-neutral-600" />
                                    </div>

                                    {/* News Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-medium dark:text-white text-neutral-900 truncate">
                                                {item.title}
                                            </span>
                                            {item.isPublished ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700">
                                                    <Eye className="w-3 h-3" />
                                                    Yayında
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700">
                                                    <EyeOff className="w-3 h-3" />
                                                    Yayında Değil
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-3 mt-1">
                                            <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                                                <User className="w-3 h-3" />
                                                {item.author.name || item.author.email}
                                            </span>
                                            <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {new Date(item.createdAt).toLocaleDateString('tr-TR')}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-2 flex-shrink-0">
                                        <Button
                                            variant="default"
                                            size="sm"
                                            onClick={() => handlePublishToggle(item.id, item.isPublished)}
                                            className={`rounded-xl hover:scale-105 active:scale-95 transition-all active:rounded-3xl gap-1.5 ${item.isPublished
                                                    ? 'dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700 dark:hover:bg-amber-500/25 hover:bg-amber-200'
                                                    : 'dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700 dark:hover:bg-green-500/25 hover:bg-green-200'
                                                }`}
                                        >
                                            {item.isPublished ? (
                                                <>
                                                    <EyeOff className="w-3.5 h-3.5" />
                                                    Kaldır
                                                </>
                                            ) : (
                                                <>
                                                    <Eye className="w-3.5 h-3.5" />
                                                    Yayınla
                                                </>
                                            )}
                                        </Button>
                                        <Link href={`/admin/edit/news/${item.id}`} className="flex-shrink-0">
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
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="border-t dark:border-white/5 border-black/5 p-4">
                        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                            <div className="dark:text-neutral-400 text-neutral-500 text-sm">
                                <span className="dark:text-white font-medium">{(page - 1) * ITEMS_PER_PAGE + 1}</span>
                                {' - '}
                                <span className="dark:text-white font-medium">{Math.min(page * ITEMS_PER_PAGE, totalCount)}</span>
                                {' / '}
                                <span className="dark:text-white">{totalCount}</span>
                                {' haber'}
                            </div>

                            <div className="flex items-center gap-2">
                                {/* First Page */}
                                <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => setPage(1)}
                                    disabled={page === 1}
                                    className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                                >
                                    <ChevronsLeft className="w-4 h-4" />
                                </Button>

                                {/* Previous Page */}
                                <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </Button>

                                {/* Page Numbers */}
                                <div className="flex items-center gap-1">
                                    {(() => {
                                        const pages: (number | string)[] = [];
                                        if (totalPages <= 7) {
                                            for (let i = 1; i <= totalPages; i++) pages.push(i);
                                        } else {
                                            pages.push(1);
                                            if (page > 3) pages.push('...');
                                            for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
                                                pages.push(i);
                                            }
                                            if (page < totalPages - 2) pages.push('...');
                                            pages.push(totalPages);
                                        }
                                        return pages.map((p, index) =>
                                            p === '...' ? (
                                                <span key={`ellipsis-${index}`} className="dark:text-neutral-600 text-neutral-400 px-2">...</span>
                                            ) : (
                                                <Button
                                                    key={p}
                                                    variant="default"
                                                    size="sm"
                                                    onClick={() => setPage(p as number)}
                                                    className={
                                                        p === page
                                                            ? 'bg-blue-600 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all w-9 h-9 p-0 rounded-xl'
                                                            : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all w-9 h-9 p-0 rounded-xl'
                                                    }
                                                >
                                                    {p}
                                                </Button>
                                            )
                                        );
                                    })()}
                                </div>

                                {/* Next Page */}
                                <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </Button>

                                {/* Last Page */}
                                <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => setPage(totalPages)}
                                    disabled={page === totalPages}
                                    className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                                >
                                    <ChevronsRight className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
