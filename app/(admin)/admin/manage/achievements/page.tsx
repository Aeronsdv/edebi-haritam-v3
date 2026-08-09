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
    Plus,
    Trophy,
    Trash2,
    Pencil,
    AlertCircle,
    ArrowUpDown,
    CheckSquare,
    Eye,
    EyeOff,
    Star,
    Compass,
    Palette,
    Users,
    Heart,
    Sparkles,
    Crown,
    Gem,
    Flame,
    Zap,
    Shield,
    Target,
    Award,
    Medal,
    BookOpen,
    Map,
    MessageCircle,
    Calendar,
    Hash,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import { useToast } from '@/components/ui/use-toast';

// Dynamic icon rendering helper
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    Trophy, Star, Compass, Palette, Users, Heart, Sparkles, Crown, Gem, Flame,
    Zap, Shield, Target, Award, Medal, BookOpen, Map, MessageCircle, Eye,
    Calendar, Hash, Search,
};

function DynamicIcon({ name, className }: { name: string; className?: string }) {
    const Icon = iconMap[name] || Trophy;
    return <Icon className={className} />;
}

interface AchievementItem {
    id: string;
    name: string;
    description: string;
    icon: string;
    category: string;
    rarity: string;
    points: number;
    criteria: unknown;
    isHidden: boolean;
    createdAt: string;
    _count: { userAchievements: number };
    selected?: boolean;
}

interface FilterState {
    search: string;
    category: string;
    rarity: string;
    sort: string;
}

interface ModalForm {
    name: string;
    description: string;
    icon: string;
    category: string;
    rarity: string;
    points: number;
    isHidden: boolean;
    criteriaType: string;
    criteriaCount: number;
    criteriaSpecialId: string;
}

const categoryLabels: Record<string, string> = {
    EXPLORATION: 'Keşif',
    CREATION: 'Yaratıcılık',
    SOCIAL: 'Sosyal',
    LOYALTY: 'Sadakat',
    SPECIAL: 'Özel',
};

const categoryIcons: Record<string, React.ReactNode> = {
    EXPLORATION: <Compass className="w-3.5 h-3.5" />,
    CREATION: <Palette className="w-3.5 h-3.5" />,
    SOCIAL: <Users className="w-3.5 h-3.5" />,
    LOYALTY: <Heart className="w-3.5 h-3.5" />,
    SPECIAL: <Sparkles className="w-3.5 h-3.5" />,
};

const categoryColors: Record<string, string> = {
    EXPLORATION: 'dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700',
    CREATION: 'dark:bg-purple-500/15 bg-purple-100 dark:text-purple-400 text-purple-700',
    SOCIAL: 'dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700',
    LOYALTY: 'dark:bg-pink-500/15 bg-pink-100 dark:text-pink-400 text-pink-700',
    SPECIAL: 'dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700',
};

const rarityLabels: Record<string, string> = {
    COMMON: 'Yaygın',
    RARE: 'Nadir',
    EPIC: 'Destansı',
    LEGENDARY: 'Efsanevi',
};

const rarityColors: Record<string, string> = {
    COMMON: 'dark:bg-neutral-500/15 bg-neutral-100 dark:text-neutral-400 text-neutral-600',
    RARE: 'dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700',
    EPIC: 'dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700',
    LEGENDARY: 'dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700',
};

const rarityIcons: Record<string, React.ReactNode> = {
    COMMON: <Star className="w-3 h-3" />,
    RARE: <Gem className="w-3 h-3" />,
    EPIC: <Crown className="w-3 h-3" />,
    LEGENDARY: <Flame className="w-3 h-3" />,
};

const criteriaTypeLabels: Record<string, string> = {
    VIEW_ARTIST: 'Sanatçı Görüntüle',
    VIEW_BOOK: 'Eser Görüntüle',
    CREATE_ROUTE: 'Rota Oluştur',
    CREATE_COLLECTION: 'Koleksiyon Oluştur',
    LOGIN_STREAK: 'Giriş Serisi',
    SPECIAL: 'Özel',
};

export default function AchievementsManagePage() {
    const { toast } = useToast();
    const [achievements, setAchievements] = useState<AchievementItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectAll, setSelectAll] = useState(false);
    const [page, setPage] = useState(1);
    const [isDeleteLoading, setIsDeleteLoading] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
    const [showRarityDropdown, setShowRarityDropdown] = useState(false);
    const [showSortDropdown, setShowSortDropdown] = useState(false);

    // Modal state
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [modalSaving, setModalSaving] = useState(false);
    const [showModalCategoryDD, setShowModalCategoryDD] = useState(false);
    const [showModalRarityDD, setShowModalRarityDD] = useState(false);
    const [showModalCriteriaDD, setShowModalCriteriaDD] = useState(false);
    const [modalForm, setModalForm] = useState<ModalForm>({
        name: '',
        description: '',
        icon: 'Trophy',
        category: 'EXPLORATION',
        rarity: 'COMMON',
        points: 10,
        isHidden: false,
        criteriaType: 'VIEW_ARTIST',
        criteriaCount: 1,
        criteriaSpecialId: '',
    });

    const [filters, setFilters] = useState<FilterState>({
        search: '',
        category: '',
        rarity: '',
        sort: 'name-asc',
    });

    useEffect(() => {
        setPage(1);
    }, [filters]);

    const [tempFilters, setTempFilters] = useState<FilterState>(filters);

    const activeFilterCount = Object.entries(filters).filter(
        ([key, value]) => value !== '' && key !== 'search' && key !== 'sort'
    ).length;

    // Fetch achievements
    const fetchAchievements = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) setRefreshing(true);
            else setLoading(true);

            const res = await fetch('/api/admin/achievements');
            if (res.ok) {
                const data = await res.json();
                setAchievements(
                    (data.achievements || []).map((a: AchievementItem) => ({ ...a, selected: false }))
                );
            }
        } catch (error) {
            console.error('Error fetching achievements:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchAchievements();
    }, [fetchAchievements]);

    // Debounce search
    useEffect(() => {
        if (tempFilters.search === filters.search) return;
        const timer = setTimeout(() => {
            setFilters(prev => ({ ...prev, search: tempFilters.search }));
        }, 300);
        return () => clearTimeout(timer);
    }, [tempFilters.search, filters.search]);

    // Apply client-side filtering & sorting
    const filteredAchievements = achievements
        .filter(a => {
            if (filters.search) {
                const term = filters.search.toLowerCase();
                if (!a.name.toLowerCase().includes(term) && !a.description.toLowerCase().includes(term)) return false;
            }
            if (filters.category && a.category !== filters.category) return false;
            if (filters.rarity && a.rarity !== filters.rarity) return false;
            return true;
        })
        .sort((a, b) => {
            switch (filters.sort) {
                case 'name-desc': return b.name.localeCompare(a.name);
                case 'points-asc': return a.points - b.points;
                case 'points-desc': return b.points - a.points;
                case 'date-desc': return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                case 'date-asc': return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                case 'users-desc': return b._count.userAchievements - a._count.userAchievements;
                default: return a.name.localeCompare(b.name);
            }
        });

    const ITEMS_PER_PAGE = 20;
    const paginatedAchievements = filteredAchievements.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

    const applyFilters = () => {
        setFilters(prev => ({
            ...prev,
            category: tempFilters.category,
            rarity: tempFilters.rarity,
            sort: tempFilters.sort,
        }));
        setShowFilters(false);
        setSelectAll(false);
    };

    const resetFilters = () => {
        const empty: FilterState = { search: '', category: '', rarity: '', sort: 'name-asc' };
        setTempFilters(empty);
        setFilters(empty);
        setSelectAll(false);
    };

    const handleSelectAchievement = (id: string) => {
        setAchievements(prev => {
            const updated = prev.map(a =>
                a.id === id ? { ...a, selected: !a.selected } : a
            );
            setSelectAll(updated.every(a => a.selected));
            return updated;
        });
    };

    const handleSelectAll = () => {
        const next = !selectAll;
        setSelectAll(next);
        setAchievements(prev => prev.map(a => ({ ...a, selected: next })));
    };

    const handleDeleteSelected = async () => {
        const selectedIds = achievements.filter(a => a.selected).map(a => a.id);
        if (selectedIds.length === 0) return;
        if (!window.confirm(`${selectedIds.length} başarımı silmek istediğinizden emin misiniz?`)) return;

        setIsDeleteLoading(true);
        try {
            await Promise.all(
                selectedIds.map(id =>
                    fetch(`/api/admin/achievements/${id}`, { method: 'DELETE' }).then(res => {
                        if (!res.ok) throw new Error(`Silme hatası: ${id}`);
                    })
                )
            );
            setSelectAll(false);
            toast({ title: 'Başarımlar silindi', description: `${selectedIds.length} başarım başarıyla silindi.` });
            fetchAchievements(true);
        } catch (error) {
            console.error('Silme hatası:', error);
            toast({ title: 'Silme hatası', description: 'Silme işlemi sırasında bir hata oluştu.', variant: 'destructive' });
        } finally {
            setIsDeleteLoading(false);
        }
    };

    // Modal functions
    const openAddModal = () => {
        setEditingId(null);
        setModalForm({ name: '', description: '', icon: 'Trophy', category: 'EXPLORATION', rarity: 'COMMON', points: 10, isHidden: false, criteriaType: 'VIEW_ARTIST', criteriaCount: 1, criteriaSpecialId: '' });
        setShowModal(true);
    };

    const openEditModal = (a: AchievementItem) => {
        setEditingId(a.id);
        const crit = a.criteria as { type?: string; count?: number } | null;
        setModalForm({
            name: a.name,
            description: a.description,
            icon: a.icon,
            category: a.category,
            rarity: a.rarity,
            points: a.points,
            isHidden: a.isHidden,
            criteriaType: crit?.type || 'VIEW_ARTIST',
            criteriaCount: crit?.count || 1,
            criteriaSpecialId: (crit as { id?: string })?.id || '',
        });
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingId(null);
    };

    const handleSubmitAchievement = async (e: React.FormEvent) => {
        e.preventDefault();
        setModalSaving(true);
        try {
            const url = editingId ? `/api/admin/achievements/${editingId}` : '/api/admin/achievements';
            const method = editingId ? 'PUT' : 'POST';
            const { criteriaType, criteriaCount, criteriaSpecialId, ...rest } = modalForm;
            const criteria = criteriaType === 'SPECIAL'
                ? { type: 'SPECIAL', id: criteriaSpecialId || 'CUSTOM' }
                : { type: criteriaType, count: criteriaCount };
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...rest, criteria }),
            });
            if (!res.ok) throw new Error('İşlem başarısız');

            toast({
                title: editingId ? 'Başarım güncellendi' : 'Başarım oluşturuldu',
                description: `"${modalForm.name}" başarıyla ${editingId ? 'güncellendi' : 'oluşturuldu'}.`,
            });
            closeModal();
            fetchAchievements(true);
        } catch (error) {
            console.error('Submit error:', error);
            toast({ title: 'Hata', description: 'İşlem sırasında bir hata oluştu.', variant: 'destructive' });
        } finally {
            setModalSaving(false);
        }
    };

    const selectedCount = achievements.filter(a => a.selected).length;
    const totalUsers = achievements.reduce((sum, a) => sum + a._count.userAchievements, 0);

    const sortLabels: Record<string, string> = {
        'name-asc': 'A-Z',
        'name-desc': 'Z-A',
        'points-asc': 'Puan (Az-Çok)',
        'points-desc': 'Puan (Çok-Az)',
        'date-desc': 'Yeni Önce',
        'date-asc': 'Eski Önce',
        'users-desc': 'Popülerlik',
    };

    // Count by rarity
    const rarityCounts: Record<string, number> = { COMMON: 0, RARE: 0, EPIC: 0, LEGENDARY: 0 };
    achievements.forEach(a => { if (rarityCounts[a.rarity] !== undefined) rarityCounts[a.rarity]++; });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <BackButton />
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
                            Başarımlar
                        </h1>
                        <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
                            Başarımları yönetin, düzenleyin ve takip edin
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="default"
                        size="sm"
                        onClick={() => fetchAchievements(true)}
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
                        Yeni Başarım
                    </Button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <Trophy className="w-6 h-6 dark:text-blue-200 text-blue-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam</div>
                            <div className="text-2xl font-semibold dark:text-white">{achievements.length}</div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <Crown className="w-6 h-6 dark:text-violet-200 text-violet-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Destansı+</div>
                            <div className="text-2xl font-semibold dark:text-white">{rarityCounts.EPIC + rarityCounts.LEGENDARY}</div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <Users className="w-6 h-6 dark:text-green-200 text-green-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Kazanılan</div>
                            <div className="text-2xl font-semibold dark:text-white">{totalUsers}</div>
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
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Gizli</div>
                            <div className="text-2xl font-semibold dark:text-white">{achievements.filter(a => a.isHidden).length}</div>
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
                            placeholder="Başarım ara..."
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
                                        <h3 className="font-semibold dark:text-white text-neutral-900">Filtreler</h3>
                                        <button onClick={resetFilters} className="text-sm dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900 flex items-center gap-1 transition-colors">
                                            <X className="w-3.5 h-3.5" /> Sıfırla
                                        </button>
                                    </div>

                                    {/* Category Filter */}
                                    <div className="space-y-2">
                                        <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                            <Compass className="w-4 h-4" /> Kategori
                                        </Label>
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                                                className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-4 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center gap-2"
                                            >
                                                {tempFilters.category ? (
                                                    <>
                                                        {categoryIcons[tempFilters.category]}
                                                        {categoryLabels[tempFilters.category]}
                                                    </>
                                                ) : 'Tüm Kategoriler'}
                                                <ChevronDown className="w-4 h-4 ml-auto dark:text-neutral-400 text-neutral-500" />
                                            </button>
                                            {showCategoryDropdown && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowCategoryDropdown(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                                                        <button
                                                            onClick={() => { setTempFilters(prev => ({ ...prev, category: '' })); setShowCategoryDropdown(false); }}
                                                            className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${!tempFilters.category ? 'dark:bg-white/10 bg-black/10' : ''}`}
                                                        >
                                                            <span className="dark:text-white text-neutral-900">Tüm Kategoriler</span>
                                                        </button>
                                                        {Object.entries(categoryLabels).map(([key, label]) => (
                                                            <button
                                                                key={key}
                                                                onClick={() => { setTempFilters(prev => ({ ...prev, category: key })); setShowCategoryDropdown(false); }}
                                                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.category === key ? 'dark:bg-white/10 bg-black/10' : ''}`}
                                                            >
                                                                <div className={`w-7 h-7 rounded-full flex items-center justify-center ${categoryColors[key]}`}>
                                                                    {categoryIcons[key]}
                                                                </div>
                                                                <span className="dark:text-white text-neutral-900">{label}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Rarity Filter */}
                                    <div className="space-y-2">
                                        <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                            <Gem className="w-4 h-4" /> Nadirlik
                                        </Label>
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() => setShowRarityDropdown(!showRarityDropdown)}
                                                className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-4 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center gap-2"
                                            >
                                                {tempFilters.rarity ? (
                                                    <>
                                                        {rarityIcons[tempFilters.rarity]}
                                                        {rarityLabels[tempFilters.rarity]}
                                                    </>
                                                ) : 'Tüm Nadirlikler'}
                                                <ChevronDown className="w-4 h-4 ml-auto dark:text-neutral-400 text-neutral-500" />
                                            </button>
                                            {showRarityDropdown && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowRarityDropdown(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                                                        <button
                                                            onClick={() => { setTempFilters(prev => ({ ...prev, rarity: '' })); setShowRarityDropdown(false); }}
                                                            className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${!tempFilters.rarity ? 'dark:bg-white/10 bg-black/10' : ''}`}
                                                        >
                                                            <span className="dark:text-white text-neutral-900">Tüm Nadirlikler</span>
                                                        </button>
                                                        {Object.entries(rarityLabels).map(([key, label]) => (
                                                            <button
                                                                key={key}
                                                                onClick={() => { setTempFilters(prev => ({ ...prev, rarity: key })); setShowRarityDropdown(false); }}
                                                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.rarity === key ? 'dark:bg-white/10 bg-black/10' : ''}`}
                                                            >
                                                                <div className={`w-7 h-7 rounded-full flex items-center justify-center ${rarityColors[key]}`}>
                                                                    {rarityIcons[key]}
                                                                </div>
                                                                <span className="dark:text-white text-neutral-900">{label}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Sort */}
                                    <div className="space-y-2">
                                        <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                            <ArrowUpDown className="w-4 h-4" /> Sıralama
                                        </Label>
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() => setShowSortDropdown(!showSortDropdown)}
                                                className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-4 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center gap-2"
                                            >
                                                {sortLabels[tempFilters.sort] || 'A-Z'}
                                                <ChevronDown className="w-4 h-4 ml-auto dark:text-neutral-400 text-neutral-500" />
                                            </button>
                                            {showSortDropdown && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowSortDropdown(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                                                        {Object.entries(sortLabels).map(([key, label]) => (
                                                            <button
                                                                key={key}
                                                                onClick={() => { setTempFilters(prev => ({ ...prev, sort: key })); setShowSortDropdown(false); }}
                                                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.sort === key ? 'dark:bg-white/10 bg-black/10' : ''}`}
                                                            >
                                                                <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                                                                    <ArrowUpDown className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" />
                                                                </div>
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
                {(activeFilterCount > 0 || filters.sort !== 'name-asc') && (
                    <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t dark:border-white/5 border-black/5">
                        {filters.category && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                                {categoryIcons[filters.category]}
                                {categoryLabels[filters.category]}
                                <button onClick={() => { setFilters(prev => ({ ...prev, category: '' })); setTempFilters(prev => ({ ...prev, category: '' })); }} className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                        {filters.rarity && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                                {rarityIcons[filters.rarity]}
                                {rarityLabels[filters.rarity]}
                                <button onClick={() => { setFilters(prev => ({ ...prev, rarity: '' })); setTempFilters(prev => ({ ...prev, rarity: '' })); }} className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                        {filters.sort !== 'name-asc' && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                                <ArrowUpDown className="w-3 h-3" />
                                {sortLabels[filters.sort]}
                                <button onClick={() => { setFilters(prev => ({ ...prev, sort: 'name-asc' })); setTempFilters(prev => ({ ...prev, sort: 'name-asc' })); }} className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* Achievement List */}
            <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                        <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
                            <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
                        </div>
                        <p className="dark:text-neutral-400 text-neutral-500 text-sm">Başarımlar yükleniyor...</p>
                    </div>
                ) : filteredAchievements.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                        <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
                            <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
                        </div>
                        <div className="text-center">
                            <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">Başarım bulunamadı</p>
                            <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">Filtrelerinizi değiştirerek tekrar deneyin</p>
                        </div>
                    </div>
                ) : (
                    <>
                        <ScrollArea className="h-[600px] w-full">
                            <div className="p-2 space-y-1 min-w-[600px]">
                            {paginatedAchievements.map((achievement) => (
                                <div
                                    key={achievement.id}
                                    className={`flex items-center gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 ${achievement.selected ? 'dark:bg-blue-500/10 bg-blue-50' : ''
                                        }`}
                                >
                                    {/* Checkbox */}
                                    <button
                                        onClick={() => handleSelectAchievement(achievement.id)}
                                        className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${achievement.selected
                                            ? 'bg-blue-600 border-blue-600'
                                            : 'dark:border-neutral-600 border-neutral-300 hover:dark:border-neutral-400 hover:border-neutral-400'
                                            }`}
                                    >
                                        {achievement.selected && (
                                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                            </svg>
                                        )}
                                    </button>

                                    {/* Icon */}
                                    <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${rarityColors[achievement.rarity]}`}>
                                        <DynamicIcon name={achievement.icon} className="w-5 h-5" />
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-medium dark:text-white text-neutral-900">{achievement.name}</span>
                                            {achievement.isHidden && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700">
                                                    <EyeOff className="w-3 h-3" />
                                                    Gizli
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${categoryColors[achievement.category]}`}>
                                                {categoryIcons[achievement.category]}
                                                {categoryLabels[achievement.category]}
                                            </span>
                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${rarityColors[achievement.rarity]}`}>
                                                {rarityIcons[achievement.rarity]}
                                                {rarityLabels[achievement.rarity]}
                                            </span>
                                            <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                                                <Star className="w-3 h-3" />
                                                {achievement.points} puan
                                            </span>
                                            <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                                                <Users className="w-3 h-3" />
                                                {achievement._count.userAchievements} kullanıcı
                                            </span>
                                        </div>
                                    </div>

                                    {/* Edit */}
                                    <Button
                                        variant="default"
                                        size="sm"
                                        onClick={() => openEditModal(achievement)}
                                        className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5"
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
                        totalCount={filteredAchievements.length}
                        itemsPerPage={ITEMS_PER_PAGE}
                        unitName="başarım"
                    />
                </>
            )}
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeModal} />
                    <div className="relative w-full max-w-lg mx-auto dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
                        <form onSubmit={handleSubmitAchievement} className="flex flex-col max-h-[90vh] overflow-hidden">
                            {/* Modal Header */}
                            <div className="flex items-center justify-between p-6 pb-0 flex-shrink-0">
                                <h2 className="text-lg font-semibold dark:text-white text-neutral-900 flex items-center gap-2">
                                    <Trophy className="w-5 h-5 dark:text-blue-400 text-blue-600" />
                                    {editingId ? 'Başarım Düzenle' : 'Yeni Başarım'}
                                </h2>
                                <button type="button" onClick={closeModal} className="dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="p-6 space-y-4 flex-1 overflow-y-auto min-h-0">
                                {/* Preview */}
                                <div className="flex items-center gap-3 p-3 rounded-2xl dark:bg-white/5 bg-black/5">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${rarityColors[modalForm.rarity]}`}>
                                        <DynamicIcon name={modalForm.icon} className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="font-medium dark:text-white text-neutral-900">{modalForm.name || 'Başarım Adı'}</p>
                                        <p className="text-xs dark:text-neutral-400 text-neutral-500">{modalForm.description || 'Açıklama'}</p>
                                    </div>
                                </div>

                                {/* Name */}
                                <div className="space-y-2">
                                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Ad *</Label>
                                    <Input
                                        value={modalForm.name}
                                        onChange={(e) => setModalForm(prev => ({ ...prev, name: e.target.value }))}
                                        placeholder="Başarım adı"
                                        required
                                        className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                                    />
                                </div>

                                {/* Description */}
                                <div className="space-y-2">
                                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Açıklama *</Label>
                                    <Input
                                        value={modalForm.description}
                                        onChange={(e) => setModalForm(prev => ({ ...prev, description: e.target.value }))}
                                        placeholder="Başarım açıklaması"
                                        required
                                        className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                                    />
                                </div>

                                {/* Icon */}
                                <div className="space-y-2">
                                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm">İkon (Lucide)</Label>
                                    <Input
                                        value={modalForm.icon}
                                        onChange={(e) => setModalForm(prev => ({ ...prev, icon: e.target.value }))}
                                        placeholder="Trophy, Star, Compass..."
                                        className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                                    />
                                    <div className="flex flex-wrap gap-1.5">
                                        {Object.keys(iconMap).map(name => (
                                            <button
                                                key={name}
                                                type="button"
                                                onClick={() => setModalForm(prev => ({ ...prev, icon: name }))}
                                                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${modalForm.icon === name
                                                    ? 'dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-700 scale-110'
                                                    : 'dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 hover:dark:bg-white/10 hover:bg-black/10'
                                                    }`}
                                            >
                                                <DynamicIcon name={name} className="w-4 h-4" />
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    {/* Category */}
                                    <div className="space-y-2">
                                        <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Kategori</Label>
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() => { setShowModalCategoryDD(!showModalCategoryDD); setShowModalRarityDD(false); }}
                                                className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-3 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center gap-2"
                                            >
                                                <div className={`w-5 h-5 rounded-md flex items-center justify-center ${categoryColors[modalForm.category]}`}>
                                                    {categoryIcons[modalForm.category]}
                                                </div>
                                                {categoryLabels[modalForm.category]}
                                                <ChevronDown className="w-3.5 h-3.5 ml-auto dark:text-neutral-400 text-neutral-500" />
                                            </button>
                                            {showModalCategoryDD && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowModalCategoryDD(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-800 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-48">
                                                        {Object.entries(categoryLabels).map(([key, label]) => (
                                                            <button
                                                                key={key}
                                                                type="button"
                                                                onClick={() => { setModalForm(prev => ({ ...prev, category: key })); setShowModalCategoryDD(false); }}
                                                                className={`w-full px-3 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2.5 transition-all text-sm ${modalForm.category === key ? 'dark:bg-white/10 bg-black/10' : ''}`}
                                                            >
                                                                <div className={`w-6 h-6 rounded-md flex items-center justify-center ${categoryColors[key]}`}>
                                                                    {categoryIcons[key]}
                                                                </div>
                                                                <span className="dark:text-white text-neutral-900">{label}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Rarity */}
                                    <div className="space-y-2">
                                        <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Nadirlik</Label>
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() => { setShowModalRarityDD(!showModalRarityDD); setShowModalCategoryDD(false); }}
                                                className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-3 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center gap-2"
                                            >
                                                <div className={`w-5 h-5 rounded-md flex items-center justify-center ${rarityColors[modalForm.rarity]}`}>
                                                    {rarityIcons[modalForm.rarity]}
                                                </div>
                                                {rarityLabels[modalForm.rarity]}
                                                <ChevronDown className="w-3.5 h-3.5 ml-auto dark:text-neutral-400 text-neutral-500" />
                                            </button>
                                            {showModalRarityDD && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowModalRarityDD(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-800 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-48">
                                                        {Object.entries(rarityLabels).map(([key, label]) => (
                                                            <button
                                                                key={key}
                                                                type="button"
                                                                onClick={() => { setModalForm(prev => ({ ...prev, rarity: key })); setShowModalRarityDD(false); }}
                                                                className={`w-full px-3 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2.5 transition-all text-sm ${modalForm.rarity === key ? 'dark:bg-white/10 bg-black/10' : ''}`}
                                                            >
                                                                <div className={`w-6 h-6 rounded-md flex items-center justify-center ${rarityColors[key]}`}>
                                                                    {rarityIcons[key]}
                                                                </div>
                                                                <span className="dark:text-white text-neutral-900">{label}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Points */}
                                <div className="space-y-2">
                                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Puan</Label>
                                    <Input
                                        type="number"
                                        min={0}
                                        value={modalForm.points}
                                        onChange={(e) => setModalForm(prev => ({ ...prev, points: parseInt(e.target.value) || 0 }))}
                                        className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                                    />
                                </div>

                                {/* Criteria / Gereksinim */}
                                <div className="space-y-3 p-3 rounded-2xl dark:bg-white/5 bg-black/5">
                                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                        <Target className="w-4 h-4" />
                                        Kazanma Koşulu
                                    </Label>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1.5">
                                            <span className="text-xs dark:text-neutral-400 text-neutral-500">Eylem Tipi</span>
                                            <div className="relative">
                                                <button
                                                    type="button"
                                                    onClick={() => { setShowModalCriteriaDD(!showModalCriteriaDD); setShowModalCategoryDD(false); setShowModalRarityDD(false); }}
                                                    className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-3 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center gap-2"
                                                >
                                                    <Target className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" />
                                                    <span className="truncate">{criteriaTypeLabels[modalForm.criteriaType]}</span>
                                                    <ChevronDown className="w-3.5 h-3.5 ml-auto dark:text-neutral-400 text-neutral-500 flex-shrink-0" />
                                                </button>
                                                {showModalCriteriaDD && (
                                                    <>
                                                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowModalCriteriaDD(false)} />
                                                        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-800 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-48">
                                                            {Object.entries(criteriaTypeLabels).map(([key, label]) => (
                                                                <button
                                                                    key={key}
                                                                    type="button"
                                                                    onClick={() => { setModalForm(prev => ({ ...prev, criteriaType: key })); setShowModalCriteriaDD(false); }}
                                                                    className={`w-full px-3 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2.5 transition-all text-sm ${modalForm.criteriaType === key ? 'dark:bg-white/10 bg-black/10' : ''}`}
                                                                >
                                                                    <Target className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" />
                                                                    <span className="dark:text-white text-neutral-900">{label}</span>
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                        {modalForm.criteriaType !== 'SPECIAL' && (
                                            <div className="space-y-1.5">
                                                <span className="text-xs dark:text-neutral-400 text-neutral-500">Gerekli Sayı</span>
                                                <Input
                                                    type="number"
                                                    min={1}
                                                    value={modalForm.criteriaCount}
                                                    onChange={(e) => setModalForm(prev => ({ ...prev, criteriaCount: parseInt(e.target.value) || 1 }))}
                                                    className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                                                />
                                            </div>
                                        )}
                                        {modalForm.criteriaType === 'SPECIAL' && (
                                            <div className="space-y-1.5">
                                                <span className="text-xs dark:text-neutral-400 text-neutral-500">Özel ID</span>
                                                <Input
                                                    value={modalForm.criteriaSpecialId}
                                                    onChange={(e) => setModalForm(prev => ({ ...prev, criteriaSpecialId: e.target.value.toUpperCase().replace(/\s+/g, '_') }))}
                                                    placeholder="BETA_TESTER"
                                                    className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <p className="text-xs dark:text-neutral-500 text-neutral-400">
                                        {modalForm.criteriaType === 'SPECIAL'
                                            ? 'Bu başarım özel bir koşula bağlı olarak manuel verilir.'
                                            : `Kullanıcı ${modalForm.criteriaCount}x "${criteriaTypeLabels[modalForm.criteriaType]}" eylemini gerçekleştirdiğinde kazanır.`
                                        }
                                    </p>
                                </div>

                                {/* Hidden Toggle */}
                                <div className="flex items-center gap-4 p-3 rounded-2xl dark:bg-white/5 bg-black/5">
                                    <button
                                        type="button"
                                        onClick={() => setModalForm(prev => ({ ...prev, isHidden: !prev.isHidden }))}
                                        className={`relative w-12 h-7 rounded-full transition-all duration-200 ${modalForm.isHidden ? 'bg-amber-500' : 'dark:bg-white/10 bg-black/10'
                                            }`}
                                    >
                                        <div className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-200 ${modalForm.isHidden ? 'left-6' : 'left-1'
                                            }`} />
                                    </button>
                                    <div>
                                        <p className="text-sm font-medium dark:text-white text-neutral-900 flex items-center gap-2">
                                            <EyeOff className="w-3.5 h-3.5" />
                                            {modalForm.isHidden ? 'Gizli Başarım' : 'Görünür Başarım'}
                                        </p>
                                        <p className="text-xs dark:text-neutral-400 text-neutral-500">
                                            {modalForm.isHidden ? 'Kullanıcılar bu başarımı kazanana kadar göremez' : 'Kullanıcılar bu başarımı listede görebilir'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="p-6 pt-4 flex gap-3 flex-shrink-0 border-t dark:border-white/5 border-black/5">
                                <Button type="button" variant="default" onClick={closeModal} className="flex-1 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all">
                                    İptal
                                </Button>
                                <Button type="submit" disabled={modalSaving} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all">
                                    {modalSaving ? (
                                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Kaydediliyor...</>
                                    ) : editingId ? 'Güncelle' : 'Oluştur'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
