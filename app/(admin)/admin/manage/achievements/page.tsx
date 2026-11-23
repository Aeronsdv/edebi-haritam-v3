'use client';

import { islandConfirm } from "@/lib/island";
import { useState, useEffect, useCallback } from 'react';
import * as kit from '@/components/admin/list-kit';
import { Plus as PlusIcon, Trash2 as Trash2Icon, ArrowUpDown as SortIcon } from 'lucide-react';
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
    Square,
    Check,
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
    MapPin,
    MessageCircle,
    Calendar,
    Hash,
    Send,
    UserCheck,
    HelpCircle,
    MoreVertical,
    BadgeCheck,
    Gift,
    CheckCheck,
    ArrowRight,
    ArrowLeft,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import { useToast } from '@/components/ui/use-toast';
import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';

// Dynamic icon rendering helper
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    Trophy, Star, Compass, Palette, Users, Heart, Sparkles, Crown, Gem, Flame,
    Zap, Shield, Target, Award, Medal, BookOpen, Map, MapPin, MessageCircle, Eye,
    EyeOff, Calendar, Hash, Search, Gift,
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
    criteria: any;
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

const DEFAULT_ACHIEVEMENT_FILTERS: FilterState = {
    search: '',
    category: '',
    rarity: '',
    sort: 'name-asc',
};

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

interface AdminUserItem {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    isAdmin?: boolean;
    verified?: boolean;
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
    CREATION: 'dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700',
    SOCIAL: 'dark:bg-emerald-500/15 bg-emerald-100 dark:text-emerald-400 text-emerald-700',
    LOYALTY: 'bg-black/[0.05] text-neutral-700 dark:bg-white/[0.08] dark:text-neutral-300',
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
    EPIC: 'dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700',
    LEGENDARY: 'dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700',
};

const rarityIcons: Record<string, React.ReactNode> = {
    COMMON: <Star className="w-3 h-3" />,
    RARE: <Gem className="w-3 h-3" />,
    EPIC: <Crown className="w-3 h-3" />,
    LEGENDARY: <Flame className="w-3 h-3" />,
};

const criteriaTypeLabels: Record<string, string> = {
    VIEW_ARTIST: 'Sanatçı / Yazar Görüntüle',
    VIEW_BOOK: 'Eser Görüntüle',
    VIEW_ROUTE: 'Rota Görüntüle',
    VIEW_COLLECTION: 'Koleksiyon Görüntüle',
    CREATE_ROUTE: 'Rota Oluştur',
    CREATE_COLLECTION: 'Koleksiyon Oluştur',
    CREATE_POST: 'Topluluk Gönderisi Paylaş',
    CREATE_COMMENT: 'Yorum Bırak',
    CREATE_CLUB: 'Kulüp Kur',
    JOIN_CLUB: 'Kulübe Katıl',
    JOIN_EVENT: 'Etkinliğe Katıl',
    PUBLISH_LIBRARY_WORK: 'Kütüphanede Eser Yayınla',
    PUBLISH_LIBRARY_ENTRY: 'Kütüphanede Bölüm Yayınla',
    READ_LIBRARY_ENTRY: 'Kütüphane Bölümü Oku',
    CLAIM_CHEST: 'Günlük Sandık Aç',
    QUIZ_COMPLETE: 'Quiz Tamamla',
    QUIZ_PERFECT: 'Quiz Hatasız Bitir (Full Çek)',
    LOGIN_STREAK: 'Günlük Giriş Serisi',
    PROFILE_COMPLETE: 'Profili Tamamla',
    SPECIAL: 'Özel Koşul / Manuel Airdrop',
};

const specialPresets = [
    { id: 'BETA_TESTER', label: 'Beta Öncüsü (Erken Kayıtlı Üyeler)' },
    { id: 'WORLD_POETRY_DAY', label: '21 Mart Dünya Şiir Günü' },
    { id: 'NIGHT_OWL', label: 'Gece Kuşu (00:00 - 05:00 Keşfi)' },
    { id: 'LOST_PAGE_404', label: 'Kayıp Sayfa (404 Easter Egg)' },
    { id: 'THEME_DARK', label: 'Karanlık Mod (Easter Egg)' },
    { id: 'ADMIN_AWARD', label: 'Yönetici Özel Ödülü (Manuel Airdrop)' },
    { id: 'CUSTOM', label: 'Özel / Manuel ID Tanımla' },
];

export default function AchievementsManagePage() {
    const { toast } = useToast();
    const [achievements, setAchievements] = useState<AchievementItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [seeding, setSeeding] = useState(false);
    const [selectAll, setSelectAll] = useState(false);
    const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_achievements_page', 1);
    const [isDeleteLoading, setIsDeleteLoading] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
    const [showRarityDropdown, setShowRarityDropdown] = useState(false);
    const [showSortDropdown, setShowSortDropdown] = useState(false);
    const [showMobileActions, setShowMobileActions] = useState(false);

    // Modal state (Add/Edit)
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [modalSaving, setModalSaving] = useState(false);
    const [showModalCategoryDD, setShowModalCategoryDD] = useState(false);
    const [showModalRarityDD, setShowModalRarityDD] = useState(false);
    const [showModalCriteriaDD, setShowModalCriteriaDD] = useState(false);
    const [showSpecialPresetDD, setShowSpecialPresetDD] = useState(false);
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

    // Bulk Grant Achievement (Airdrop) Modal state
    const [showGrantModal, setShowGrantModal] = useState(false);
    const [grantSaving, setGrantSaving] = useState(false);
    const [selectedGrantAchievementIds, setSelectedGrantAchievementIds] = useState<string[]>([]);
    const [selectedGrantUserIds, setSelectedGrantUserIds] = useState<string[]>([]);
    const [grantStep, setGrantStep] = useState<'achievements' | 'users' | 'message'>('achievements');
    const [grantAchievementSearch, setGrantAchievementSearch] = useState('');
    const [grantAchievementCategory, setGrantAchievementCategory] = useState('');
    const [grantUserSearch, setGrantUserSearch] = useState('');
    const [grantUserRoleFilter, setGrantUserRoleFilter] = useState<'ALL' | 'ADMIN' | 'VERIFIED'>('ALL');
    const [grantCustomMessage, setGrantCustomMessage] = useState('');
    const [usersList, setUsersList] = useState<AdminUserItem[]>([]);
    const [loadingUsers, setLoadingUsers] = useState(false);

    const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
        'admin_manage_achievements_filters',
        DEFAULT_ACHIEVEMENT_FILTERS
    );

    useSkipFirstEffect(() => {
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

    // Fetch users for grant modal
    const fetchUsers = async () => {
        if (usersList.length > 0) return;
        setLoadingUsers(true);
        try {
            const res = await fetch('/api/admin/users');
            if (res.ok) {
                const data = await res.json();
                setUsersList(data.users || []);
            }
        } catch (err) {
            console.error('Failed to fetch users for grant modal:', err);
        } finally {
            setLoadingUsers(false);
        }
    };

    // Debounce search
    useSkipFirstEffect(() => {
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
        resetPersistedFilters();
        setTempFilters(DEFAULT_ACHIEVEMENT_FILTERS);
        setSelectAll(false);
        resetPage();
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
        if (!(await islandConfirm(`${selectedIds.length} başarımı silmek istediğinizden emin misiniz?`))) return;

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

    // Seed preset achievements
    const handleSeedAchievements = async () => {
        if (!(await islandConfirm('Tüm varsayılan ve yaratıcı başarımları sisteme yüklemek/senkronize etmek istiyor musunuz?'))) return;
        setSeeding(true);
        try {
            const res = await fetch('/api/admin/achievements/seed', { method: 'POST' });
            const data = await res.json();
            if (res.ok) {
                toast({
                    title: 'Başarımlar Senkronize Edildi ✨',
                    description: data.message || 'Varsayılan başarımlar sisteme aktarıldı.',
                });
                fetchAchievements(true);
            } else {
                throw new Error(data.error || 'İşlem başarısız');
            }
        } catch (err: any) {
            toast({ title: 'Hata', description: err.message || 'Senkronizasyon sırasında hata oluştu.', variant: 'destructive' });
        } finally {
            setSeeding(false);
        }
    };

    // Modal functions (Create/Edit)
    const openAddModal = () => {
        setEditingId(null);
        setModalForm({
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
        setShowModal(true);
    };

    const openEditModal = (a: AchievementItem) => {
        setEditingId(a.id);
        const crit = a.criteria as { type?: string; count?: number; id?: string } | null;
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
            criteriaSpecialId: crit?.id || '',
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

    // Open Bulk Grant Airdrop Modal
    const openGrantModal = (preselectedAchievementIds?: string | string[]) => {
        const ids = preselectedAchievementIds
            ? Array.isArray(preselectedAchievementIds)
                ? preselectedAchievementIds
                : [preselectedAchievementIds]
            : [];
        if (ids.length > 0) {
            setSelectedGrantAchievementIds(ids);
            setGrantStep('users');
        } else {
            setSelectedGrantAchievementIds(achievements.length > 0 ? [achievements[0].id] : []);
            setGrantStep('achievements');
        }
        setSelectedGrantUserIds([]);
        setGrantCustomMessage('');
        setGrantAchievementSearch('');
        setGrantAchievementCategory('');
        setGrantUserSearch('');
        setGrantUserRoleFilter('ALL');
        setShowGrantModal(true);
        fetchUsers();
    };

    const handleToggleGrantAchievement = (id: string) => {
        setSelectedGrantAchievementIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleToggleSelectAllGrantAchievements = (filteredIds: string[]) => {
        const allSelected = filteredIds.every((id) => selectedGrantAchievementIds.includes(id));
        if (allSelected) {
            setSelectedGrantAchievementIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
        } else {
            setSelectedGrantAchievementIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
        }
    };

    const handleSelectSpecialGrantAchievements = () => {
        const specialIds = achievements
            .filter((a) => a.category === 'SPECIAL' || (a.criteria as any)?.type === 'SPECIAL')
            .map((a) => a.id);
        setSelectedGrantAchievementIds((prev) => Array.from(new Set([...prev, ...specialIds])));
    };

    const handleSelectLegendaryGrantAchievements = () => {
        const highTierIds = achievements
            .filter((a) => a.rarity === 'LEGENDARY' || a.rarity === 'EPIC')
            .map((a) => a.id);
        setSelectedGrantAchievementIds((prev) => Array.from(new Set([...prev, ...highTierIds])));
    };

    const handleToggleGrantUser = (id: string) => {
        setSelectedGrantUserIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleToggleSelectAllGrantUsers = (filteredIds: string[]) => {
        const allSelected = filteredIds.every((id) => selectedGrantUserIds.includes(id));
        if (allSelected) {
            setSelectedGrantUserIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
        } else {
            setSelectedGrantUserIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
        }
    };

    const handleSelectUsersByRole = (role: 'ADMIN' | 'VERIFIED') => {
        let targetUserIds: string[] = [];
        if (role === 'ADMIN') {
            targetUserIds = usersList.filter((u) => u.isAdmin).map((u) => u.id);
        } else if (role === 'VERIFIED') {
            targetUserIds = usersList.filter((u) => u.verified).map((u) => u.id);
        }
        if (targetUserIds.length > 0) {
            setSelectedGrantUserIds((prev) => Array.from(new Set([...prev, ...targetUserIds])));
        }
    };

    const handleBulkGrantSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedGrantAchievementIds.length === 0) {
            toast({
                title: 'Başarım Seçilmedi',
                description: 'Lütfen en az bir başarım seçin.',
                variant: 'destructive',
            });
            setGrantStep('achievements');
            return;
        }

        if (selectedGrantUserIds.length === 0) {
            toast({
                title: 'Kullanıcı Seçilmedi',
                description: 'Lütfen en az bir hedef kullanıcı seçin.',
                variant: 'destructive',
            });
            setGrantStep('users');
            return;
        }

        setGrantSaving(true);
        try {
            const res = await fetch('/api/admin/achievements/bulk-grant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userIds: selectedGrantUserIds,
                    achievementIds: selectedGrantAchievementIds,
                    customMessage: grantCustomMessage.trim() || undefined,
                }),
            });

            const data = await res.json();
            if (res.ok) {
                toast({
                    title: 'Toplu Başarım Tanımlandı! 👑',
                    description: data.message || `${selectedGrantUserIds.length} kullanıcıya başarımlar aktarıldı.`,
                });
                setShowGrantModal(false);
                fetchAchievements(true);
            } else {
                throw new Error(data.error || 'İşlem başarısız');
            }
        } catch (err: any) {
            toast({
                title: 'Hata',
                description: err.message || 'Başarımlar tanımlanırken bir hata oluştu.',
                variant: 'destructive',
            });
        } finally {
            setGrantSaving(false);
        }
    };

    const selectedCount = achievements.filter(a => a.selected).length;
    const totalUsers = achievements.reduce((sum, a) => sum + (a._count?.userAchievements || 0), 0);

    const sortLabels: Record<string, string> = {
        'name-asc': 'A-Z',
        'name-desc': 'Z-A',
        'points-asc': 'Puan (Az-Çok)',
        'points-desc': 'Puan (Çok-Az)',
        'date-desc': 'Yeni Önce',
        'date-asc': 'Eski Önce',
        'users-desc': 'Popülerlik',
    };

    const rarityCounts: Record<string, number> = { COMMON: 0, RARE: 0, EPIC: 0, LEGENDARY: 0 };
    achievements.forEach(a => { if (rarityCounts[a.rarity] !== undefined) rarityCounts[a.rarity]++; });
    const setFilterNow = (patch: Partial<FilterState>) => {
        setFilters((p) => ({ ...p, ...patch }));
        setTempFilters((p) => ({ ...p, ...patch }));
        setPage(1);
    };
    const filtersActive = !!(filters.category || filters.rarity || filters.search) || filters.sort !== 'name-asc';
    const pageAllSelected = paginatedAchievements.length > 0 && paginatedAchievements.every((a) => a.selected);
    const rarityTone: Record<string, 'neutral' | 'accent' | 'warn'> = { COMMON: 'neutral', RARE: 'accent', EPIC: 'accent', LEGENDARY: 'warn' };

    return (
        <div>
            <kit.ListHeader title="Başarımlar" description="Kullanıcıların kazandığı başarımları tanımlayın, koşullarını belirleyin ve elle verin." count={achievements.length} onRefresh={() => fetchAchievements(true)} refreshing={refreshing}>
                {achievements.length === 0 && (
                    <button onClick={handleSeedAchievements} disabled={seeding} className={kit.btn.secondary}>
                        <Sparkles className="size-4" /> {seeding ? 'Yükleniyor…' : 'Varsayılanları yükle'}
                    </button>
                )}
                <button onClick={() => openGrantModal()} className={kit.btn.secondary}><Gift className="size-4" /> Başarım ver</button>
                <button onClick={openAddModal} className={kit.btn.primary}><PlusIcon className="size-4" /> Yeni başarım</button>
            </kit.ListHeader>

            <kit.StatStrip
                items={[
                    { label: 'Toplam', value: achievements.length, icon: Trophy },
                    { label: 'Kazanılma', value: totalUsers, icon: Users },
                    { label: 'Efsanevi', value: rarityCounts.LEGENDARY, icon: Flame },
                    { label: 'Gizli', value: achievements.filter((a) => a.isHidden).length, icon: EyeOff },
                ]}
            />

            <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4">
                <kit.Segmented
                    layoutId="ach-category"
                    value={filters.category}
                    onChange={(v) => setFilterNow({ category: v })}
                    options={[{ value: '', label: 'Tümü' }, ...Object.entries(categoryLabels).map(([k, l]) => ({ value: k, label: l }))]}
                />
            </div>

            <kit.Toolbar>
                <kit.SearchField value={tempFilters.search} onChange={(v) => setTempFilters((p) => ({ ...p, search: v }))} placeholder="Başarım ara…" />
                <div className="flex flex-wrap gap-2">
                    <kit.FilterMenu label="Nadirlik" icon={Gem} value={filters.rarity} onChange={(v) => setFilterNow({ rarity: v })} options={[{ value: '', label: 'Tümü' }, ...Object.entries(rarityLabels).map(([k, l]) => ({ value: k, label: `${l} (${rarityCounts[k] ?? 0})` }))]} />
                    <kit.FilterMenu
                        label="Sıralama"
                        icon={SortIcon}
                        value={filters.sort}
                        defaultValue="name-asc"
                        onChange={(v) => setFilterNow({ sort: v })}
                        options={Object.entries(sortLabels).map(([value, label]) => ({ value, label }))}
                    />
                    {filtersActive && <button onClick={resetFilters} className={kit.btn.ghost}>Sıfırla</button>}
                </div>
            </kit.Toolbar>

            <kit.ListPanel
                header={
                    paginatedAchievements.length > 0 && (
                        <>
                            <kit.Checkbox checked={pageAllSelected} onChange={handleSelectAll} />
                            <span>{filteredAchievements.length} sonuç</span>
                        </>
                    )
                }
                footer={<AdminPagination page={page} setPage={setPage} totalCount={filteredAchievements.length} itemsPerPage={ITEMS_PER_PAGE} unitName="başarım" />}
            >
                {loading ? (
                    <kit.LoadingState text="Başarımlar yükleniyor…" />
                ) : paginatedAchievements.length === 0 ? (
                    <kit.EmptyState
                        icon={Trophy}
                        title="Başarım bulunamadı"
                        text={achievements.length === 0 ? 'Varsayılan başarımları yükleyebilir veya yenisini oluşturabilirsiniz.' : 'Filtreleri değiştirin.'}
                    />
                ) : (
                    paginatedAchievements.map((a) => (
                        <kit.ListRow
                            key={a.id}
                            selected={!!a.selected}
                            onSelect={() => handleSelectAchievement(a.id)}
                            leading={
                                <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${a.rarity === 'LEGENDARY' ? 'bg-[#ff9f0a]/12 text-[#c77700] dark:text-[#ffb340]' : 'bg-black/[0.05] text-neutral-600 dark:bg-white/[0.07] dark:text-neutral-300'}`}>
                                    <DynamicIcon name={a.icon} className="size-5" />
                                </span>
                            }
                            title={<button onClick={() => openEditModal(a)} className="truncate text-left hover:underline">{a.name}</button>}
                            badges={
                                <>
                                    <kit.Pill>{categoryLabels[a.category] ?? a.category}</kit.Pill>
                                    <kit.Pill tone={rarityTone[a.rarity] ?? 'neutral'}>{rarityLabels[a.rarity] ?? a.rarity}</kit.Pill>
                                    {a.isHidden && <kit.Pill icon={EyeOff}>Gizli</kit.Pill>}
                                </>
                            }
                            meta={
                                <>
                                    <span className="max-w-[380px] truncate">{a.description}</span>
                                    <span className="flex items-center gap-1"><Star className="size-3" /> {a.points} puan</span>
                                    <span className="flex items-center gap-1"><Users className="size-3" /> {a._count?.userAchievements || 0}</span>
                                </>
                            }
                            actions={
                                <>
                                    <button onClick={() => openGrantModal(a.id)} className={kit.btn.ghost}><Gift className="size-3.5" /> Ver</button>
                                    <button onClick={() => openEditModal(a)} className={kit.btn.icon} title="Düzenle"><Pencil className="size-4" /></button>
                                </>
                            }
                        />
                    ))
                )}
            </kit.ListPanel>

            <kit.BulkBar count={selectedCount} onClear={() => { setSelectAll(false); setAchievements((p) => p.map((a) => ({ ...a, selected: false }))); }}>
                <button onClick={() => openGrantModal(achievements.filter((a) => a.selected).map((a) => a.id))} className={kit.bulkBtn}><Gift className="size-4" /> Ver</button>
                <button onClick={handleDeleteSelected} disabled={isDeleteLoading} className={`${kit.bulkBtn} text-red-300`}><Trash2Icon className="size-4" /> Sil</button>
            </kit.BulkBar>

            {/* Add / Edit Achievement Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeModal} />
                    <div className="relative w-full max-w-lg mx-auto dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border rounded-[24px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
                        <form onSubmit={handleSubmitAchievement} className="flex flex-col max-h-[90vh] overflow-hidden">
                            {/* Modal Header */}
                            <div className="flex items-center justify-between p-6 pb-0 flex-shrink-0">
                                <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900 flex items-center gap-2">
                                    <Trophy className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
                                    {editingId ? 'Başarım Düzenle' : 'Yeni Başarım Oluştur'}
                                </h2>
                                <button type="button" onClick={closeModal} className="dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="p-6 space-y-4 flex-1 overflow-y-auto min-h-0">
                                {/* Preview Card */}
                                <div className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07]">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${rarityColors[modalForm.rarity]}`}>
                                        <DynamicIcon name={modalForm.icon} className="w-6 h-6" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-semibold dark:text-white text-neutral-900 truncate">{modalForm.name || 'Başarım Adı'}</p>
                                        <p className="text-xs dark:text-neutral-400 text-neutral-500 truncate">{modalForm.description || 'Başarım açıklaması burada yer alır...'}</p>
                                    </div>
                                    <span className="text-xs font-semibold px-2 py-1 rounded-lg bg-amber-500/20 text-amber-500 flex items-center gap-1">
                                        +{modalForm.points} XP
                                    </span>
                                </div>

                                {/* Name */}
                                <div className="space-y-2">
                                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Ad *</Label>
                                    <Input
                                        value={modalForm.name}
                                        onChange={(e) => setModalForm(prev => ({ ...prev, name: e.target.value }))}
                                        placeholder="Örn: İlk Adım, Kitap Kurdu"
                                        required
                                        className="dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                                    />
                                </div>

                                {/* Description */}
                                <div className="space-y-2">
                                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Açıklama *</Label>
                                    <Input
                                        value={modalForm.description}
                                        onChange={(e) => setModalForm(prev => ({ ...prev, description: e.target.value }))}
                                        placeholder="Örn: Kütüphaneden ilk eserini yayınla"
                                        required
                                        className="dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                                    />
                                </div>

                                {/* Icon Picker */}
                                <div className="space-y-2">
                                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm">İkon (Lucide)</Label>
                                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 rounded-xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07]">
                                        {Object.keys(iconMap).map(name => (
                                            <button
                                                key={name}
                                                type="button"
                                                onClick={() => setModalForm(prev => ({ ...prev, icon: name }))}
                                                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${modalForm.icon === name
                                                    ? 'dark:bg-blue-500/30 bg-blue-100 dark:text-blue-400 text-blue-700 scale-110 ring-2 ring-blue-500'
                                                    : 'dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 hover:dark:bg-white/10 hover:bg-black/10'
                                                    }`}
                                                title={name}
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
                                                className="w-full h-10 rounded-xl bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 border dark:text-white text-neutral-900 px-3 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center gap-2"
                                            >
                                                <div className={`w-5 h-5 rounded-md flex items-center justify-center ${categoryColors[modalForm.category]}`}>
                                                    {categoryIcons[modalForm.category]}
                                                </div>
                                                <span className="truncate">{categoryLabels[modalForm.category]}</span>
                                                <ChevronDown className="w-3.5 h-3.5 ml-auto dark:text-neutral-400 text-neutral-500 flex-shrink-0" />
                                            </button>
                                            {showModalCategoryDD && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowModalCategoryDD(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-800 bg-white dark:border-white/10 border-black/10 border rounded-xl shadow-2xl overflow-y-auto max-h-48">
                                                        {Object.entries(categoryLabels).map(([key, label]) => (
                                                            <button
                                                                key={key}
                                                                type="button"
                                                                onClick={() => { setModalForm(prev => ({ ...prev, category: key })); setShowModalCategoryDD(false); }}
                                                                className={`w-full px-3 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2.5 transition-all text-sm ${modalForm.category === key ? 'dark:bg-white/10 bg-black/10 font-semibold' : ''}`}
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
                                                className="w-full h-10 rounded-xl bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 border dark:text-white text-neutral-900 px-3 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center gap-2"
                                            >
                                                <div className={`w-5 h-5 rounded-md flex items-center justify-center ${rarityColors[modalForm.rarity]}`}>
                                                    {rarityIcons[modalForm.rarity]}
                                                </div>
                                                <span className="truncate">{rarityLabels[modalForm.rarity]}</span>
                                                <ChevronDown className="w-3.5 h-3.5 ml-auto dark:text-neutral-400 text-neutral-500 flex-shrink-0" />
                                            </button>
                                            {showModalRarityDD && (
                                                <>
                                                    <div className="fixed inset-0 z-[9998]" onClick={() => setShowModalRarityDD(false)} />
                                                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-800 bg-white dark:border-white/10 border-black/10 border rounded-xl shadow-2xl overflow-y-auto max-h-48">
                                                        {Object.entries(rarityLabels).map(([key, label]) => (
                                                            <button
                                                                key={key}
                                                                type="button"
                                                                onClick={() => { setModalForm(prev => ({ ...prev, rarity: key })); setShowModalRarityDD(false); }}
                                                                className={`w-full px-3 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2.5 transition-all text-sm ${modalForm.rarity === key ? 'dark:bg-white/10 bg-black/10 font-semibold' : ''}`}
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
                                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Kazanılacak XP / Puan</Label>
                                    <Input
                                        type="number"
                                        min={0}
                                        value={modalForm.points}
                                        onChange={(e) => setModalForm(prev => ({ ...prev, points: parseInt(e.target.value) || 0 }))}
                                        className="dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                                    />
                                </div>

                                {/* Criteria / Kazanma Koşulu */}
                                <div className="space-y-3 p-3.5 rounded-2xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07]">
                                    <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                                        <Target className="w-4 h-4 text-blue-500" />
                                        Kazanma Koşulu & Tetikleyici
                                    </Label>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="space-y-1.5">
                                            <span className="text-xs dark:text-neutral-400 text-neutral-500">Eylem Tipi</span>
                                            <div className="relative">
                                                <button
                                                    type="button"
                                                    onClick={() => { setShowModalCriteriaDD(!showModalCriteriaDD); setShowModalCategoryDD(false); setShowModalRarityDD(false); }}
                                                    className="w-full h-10 rounded-xl bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 border dark:text-white text-neutral-900 px-3 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center gap-2"
                                                >
                                                    <Target className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500 flex-shrink-0" />
                                                    <span className="truncate">{criteriaTypeLabels[modalForm.criteriaType]}</span>
                                                    <ChevronDown className="w-3.5 h-3.5 ml-auto dark:text-neutral-400 text-neutral-500 flex-shrink-0" />
                                                </button>
                                                {showModalCriteriaDD && (
                                                    <>
                                                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowModalCriteriaDD(false)} />
                                                        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-800 bg-white dark:border-white/10 border-black/10 border rounded-xl shadow-2xl overflow-y-auto max-h-56">
                                                            {Object.entries(criteriaTypeLabels).map(([key, label]) => (
                                                                <button
                                                                    key={key}
                                                                    type="button"
                                                                    onClick={() => { setModalForm(prev => ({ ...prev, criteriaType: key })); setShowModalCriteriaDD(false); }}
                                                                    className={`w-full px-3 py-2 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2 transition-all text-xs ${modalForm.criteriaType === key ? 'dark:bg-white/10 bg-black/10 font-semibold' : ''}`}
                                                                >
                                                                    <Target className="w-3 h-3 dark:text-neutral-400 text-neutral-500" />
                                                                    <span className="dark:text-white text-neutral-900 truncate">{label}</span>
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        {modalForm.criteriaType !== 'SPECIAL' && modalForm.criteriaType !== 'PROFILE_COMPLETE' && (
                                            <div className="space-y-1.5">
                                                <span className="text-xs dark:text-neutral-400 text-neutral-500">Gerekli Hedef Sayı</span>
                                                <Input
                                                    type="number"
                                                    min={1}
                                                    value={modalForm.criteriaCount}
                                                    onChange={(e) => setModalForm(prev => ({ ...prev, criteriaCount: parseInt(e.target.value) || 1 }))}
                                                    className="dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                                                />
                                            </div>
                                        )}

                                        {modalForm.criteriaType === 'SPECIAL' && (
                                            <div className="space-y-1.5">
                                                <span className="text-xs dark:text-neutral-400 text-neutral-500">Özel Koşul / Preset</span>
                                                <div className="relative">
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowSpecialPresetDD(!showSpecialPresetDD)}
                                                        className="w-full h-10 rounded-xl bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 border dark:text-white text-neutral-900 px-3 text-xs text-left transition-all flex items-center gap-1"
                                                    >
                                                        <Sparkles className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                                                        <span className="truncate">
                                                            {specialPresets.find(p => p.id === modalForm.criteriaSpecialId)?.label || modalForm.criteriaSpecialId || 'Şablon Seç'}
                                                        </span>
                                                        <ChevronDown className="w-3.5 h-3.5 ml-auto text-neutral-400" />
                                                    </button>
                                                    {showSpecialPresetDD && (
                                                        <>
                                                            <div className="fixed inset-0 z-[9998]" onClick={() => setShowSpecialPresetDD(false)} />
                                                            <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-800 bg-white dark:border-white/10 border-black/10 border rounded-xl shadow-2xl overflow-y-auto max-h-56">
                                                                {specialPresets.map(preset => (
                                                                    <button
                                                                        key={preset.id}
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setModalForm(prev => ({ ...prev, criteriaSpecialId: preset.id }));
                                                                            setShowSpecialPresetDD(false);
                                                                        }}
                                                                        className={`w-full px-3 py-2 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2 transition-all text-xs ${modalForm.criteriaSpecialId === preset.id ? 'dark:bg-white/10 bg-black/10 font-semibold' : ''}`}
                                                                    >
                                                                        <Sparkles className="w-3 h-3 text-amber-500" />
                                                                        <span className="dark:text-white text-neutral-900">{preset.label}</span>
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <p className="text-xs dark:text-neutral-500 text-neutral-400">
                                        {modalForm.criteriaType === 'SPECIAL'
                                            ? `Özel ID: "${modalForm.criteriaSpecialId || 'CUSTOM'}" - Zaman/tarih, gizli koşul veya manuel Airdrop ile verilir.`
                                            : `Kullanıcı ${modalForm.criteriaCount}x "${criteriaTypeLabels[modalForm.criteriaType]}" eylemini gerçekleştirdiğinde otomatik kazanır.`
                                        }
                                    </p>
                                </div>

                                {/* Hidden Toggle */}
                                <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07]">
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
                                            {modalForm.isHidden ? <EyeOff className="w-3.5 h-3.5 text-amber-400" /> : <Eye className="w-3.5 h-3.5 text-blue-400" />}
                                            {modalForm.isHidden ? 'Gizli Başarım' : 'Görünür Başarım'}
                                        </p>
                                        <p className="text-xs dark:text-neutral-400 text-neutral-500">
                                            {modalForm.isHidden ? 'Kullanıcılar bu başarımı kazanana kadar koşullarını "???" olarak görür (Easter egg / sürpriz).' : 'Kullanıcılar bu başarımı ve hedefini listede açıkça görebilir.'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="p-6 pt-4 flex gap-3 flex-shrink-0 border-t dark:border-white/5 border-black/5">
                                <Button type="button" variant="default" onClick={closeModal} className="flex-1 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border dark:text-white rounded-full active:scale-[0.98] transition-all">
                                    İptal
                                </Button>
                                <Button type="submit" disabled={modalSaving} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white rounded-full active:scale-[0.98] transition-all">
                                    {modalSaving ? (
                                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Kaydediliyor...</>
                                    ) : editingId ? 'Güncelle' : 'Oluştur'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Bulk Grant / Airdrop Achievement Modal (Multi-Select Achievements & Multi-Select Users) */}
            {showGrantModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !grantSaving && setShowGrantModal(false)} />
                    <div className="relative w-full max-w-2xl mx-auto dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border rounded-[24px] shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
                        <form onSubmit={handleBulkGrantSubmit} className="flex flex-col max-h-[85vh] overflow-hidden">
                            {/* Modal Header */}
                            <div className="p-4 pb-3 border-b dark:border-white/10 border-black/10 dark:bg-neutral-900 bg-white flex-shrink-0">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center flex-shrink-0">
                                            <Crown className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <h2 className="text-sm font-semibold dark:text-white text-neutral-900 flex items-center gap-2">
                                                Toplu Başarım Tanımlama (Airdrop)
                                            </h2>
                                            <p className="text-[10px] dark:text-neutral-400 text-neutral-500">
                                                Birden fazla başarıma birden fazla kullanıcı seçip aynı anda atayın
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowGrantModal(false)}
                                        disabled={grantSaving}
                                        className="dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors p-1 rounded-lg"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Step Navigation Tabs */}
                                <div className="flex items-center gap-1 mt-3 overflow-x-auto scrollbar-none pb-0.5">
                                    <button
                                        type="button"
                                        onClick={() => setGrantStep('achievements')}
                                        className={`px-3 py-1 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1.5 ${
                                            grantStep === 'achievements'
                                                ? 'bg-blue-600 text-white shadow-sm'
                                                : 'dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10'
                                        }`}
                                    >
                                        <Award className="w-3 h-3" />
                                        <span>1. Başarımlar</span>
                                        <span className="px-1.5 py-0.2 rounded-md bg-white/20 text-[9px]">
                                            {selectedGrantAchievementIds.length}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setGrantStep('users')}
                                        className={`px-3 py-1 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1.5 ${
                                            grantStep === 'users'
                                                ? 'bg-blue-600 text-white shadow-sm'
                                                : 'dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10'
                                        }`}
                                    >
                                        <Users className="w-3 h-3" />
                                        <span>2. Kullanıcılar</span>
                                        <span className="px-1.5 py-0.2 rounded-md bg-white/20 text-[9px]">
                                            {selectedGrantUserIds.length}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setGrantStep('message')}
                                        className={`px-3 py-1 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1.5 ${
                                            grantStep === 'message'
                                                ? 'bg-blue-600 text-white shadow-sm'
                                                : 'dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10'
                                        }`}
                                    >
                                        <Send className="w-3 h-3" />
                                        <span>3. Mesaj & Dağıt</span>
                                    </button>
                                </div>
                            </div>

                            {/* Modal Body */}
                            <div className="p-4 overflow-y-auto flex-1 max-h-[55vh]">
                                {/* STEP 1: ACHIEVEMENTS SELECTION */}
                                {grantStep === 'achievements' && (() => {
                                    const filteredGrantAchievements = achievements.filter((a) => {
                                        if (grantAchievementCategory && a.category !== grantAchievementCategory) return false;
                                        if (grantAchievementSearch) {
                                            const q = grantAchievementSearch.toLowerCase();
                                            return a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q);
                                        }
                                        return true;
                                    });
                                    const filteredIds = filteredGrantAchievements.map((a) => a.id);
                                    const isAllSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedGrantAchievementIds.includes(id));
                                    const totalSelectedXP = achievements
                                        .filter((a) => selectedGrantAchievementIds.includes(a.id))
                                        .reduce((sum, a) => sum + a.points, 0);

                                    return (
                                        <div className="space-y-3 flex-1 flex flex-col">
                                            {/* Search & Category filter */}
                                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                                <div className="relative flex-1 min-w-[180px]">
                                                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                                                    <Input
                                                        placeholder="Başarım ara..."
                                                        value={grantAchievementSearch}
                                                        onChange={(e) => setGrantAchievementSearch(e.target.value)}
                                                        className="pl-8 h-7.5 text-xs rounded-xl dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10"
                                                    />
                                                    {grantAchievementSearch && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setGrantAchievementSearch('')}
                                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </button>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-1 flex-wrap">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleToggleSelectAllGrantAchievements(filteredIds)}
                                                        className="rounded-xl text-[11px] h-7.5 px-2.5 gap-1 border-blue-500/30 text-blue-500 hover:bg-blue-500/10 font-semibold"
                                                    >
                                                        {isAllSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                                                        {isAllSelected ? 'Tümünü Bırak' : 'Tümünü Seç'}
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={handleSelectSpecialGrantAchievements}
                                                        className="rounded-xl text-[11px] h-7.5 px-2.5 gap-1 border-amber-500/30 text-amber-500 hover:bg-amber-500/10 font-semibold"
                                                    >
                                                        <Sparkles className="w-3 h-3" />
                                                        Özel/Airdrop
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={handleSelectLegendaryGrantAchievements}
                                                        className="rounded-xl text-[11px] h-7.5 px-2.5 gap-1 border-blue-500/30 text-blue-400 hover:bg-blue-500/10 font-semibold"
                                                    >
                                                        <Crown className="w-3 h-3" />
                                                        Efsanevi/Destansı
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* Categories quick filter pills */}
                                            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setGrantAchievementCategory('')}
                                                    className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all ${
                                                        !grantAchievementCategory
                                                            ? 'bg-blue-600 text-white'
                                                            : 'dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-600'
                                                    }`}
                                                >
                                                    Tüm Kategoriler ({achievements.length})
                                                </button>
                                                {Object.entries(categoryLabels).map(([catKey, catLabel]) => {
                                                    const count = achievements.filter((a) => a.category === catKey).length;
                                                    return (
                                                        <button
                                                            key={catKey}
                                                            type="button"
                                                            onClick={() => setGrantAchievementCategory(grantAchievementCategory === catKey ? '' : catKey)}
                                                            className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all flex items-center gap-1 whitespace-nowrap ${
                                                                grantAchievementCategory === catKey
                                                                    ? 'bg-blue-600 text-white'
                                                                    : 'dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-600'
                                                            }`}
                                                        >
                                                            {categoryIcons[catKey]}
                                                            {catLabel} ({count})
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {/* Selection Counter Bar */}
                                            {selectedGrantAchievementIds.length > 0 && (
                                                <div className="flex items-center justify-between p-2 px-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-semibold text-blue-400">
                                                            {selectedGrantAchievementIds.length} başarım seçildi
                                                        </span>
                                                        <span className="text-[11px] text-amber-400 font-semibold">
                                                            (+{totalSelectedXP} Toplam XP)
                                                        </span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedGrantAchievementIds([])}
                                                        className="text-[11px] text-neutral-400 hover:underline"
                                                    >
                                                        Seçimi Temizle
                                                    </button>
                                                </div>
                                            )}

                                            {/* Achievements List */}
                                            <ScrollArea className="h-[310px] w-full pr-1">
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-1">
                                                    {filteredGrantAchievements.map((achievement) => {
                                                        const isSelected = selectedGrantAchievementIds.includes(achievement.id);
                                                        return (
                                                            <div
                                                                key={achievement.id}
                                                                onClick={() => handleToggleGrantAchievement(achievement.id)}
                                                                className={`p-2.5 rounded-xl border transition-all cursor-pointer select-none flex items-start gap-2.5 ${
                                                                    isSelected
                                                                        ? 'dark:bg-blue-500/15 bg-blue-100/70 border-blue-500 ring-1 ring-blue-500/40'
                                                                        : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 hover:border-blue-500/30'
                                                                }`}
                                                            >
                                                                {/* Checkbox */}
                                                                <div
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleToggleGrantAchievement(achievement.id);
                                                                    }}
                                                                    className={`w-4 h-4 rounded flex items-center justify-center transition-all flex-shrink-0 mt-0.5 ${
                                                                        isSelected
                                                                            ? 'bg-blue-600 text-white'
                                                                            : 'border dark:border-white/30 border-black/30'
                                                                    }`}
                                                                >
                                                                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                                                </div>

                                                                {/* Icon */}
                                                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${rarityColors[achievement.rarity]}`}>
                                                                    <DynamicIcon name={achievement.icon} className="w-3.5 h-3.5" />
                                                                </div>

                                                                {/* Details */}
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex items-center justify-between gap-1">
                                                                        <span className="text-xs font-semibold dark:text-white text-neutral-900 truncate">
                                                                            {achievement.name}
                                                                        </span>
                                                                        <span className="text-[10px] font-semibold text-amber-400 flex-shrink-0">
                                                                            +{achievement.points} XP
                                                                        </span>
                                                                    </div>
                                                                    <p className="text-[10px] dark:text-neutral-400 text-neutral-500 line-clamp-1 mt-0.5">
                                                                        {achievement.description}
                                                                    </p>
                                                                    <div className="flex items-center gap-1.5 mt-1">
                                                                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${categoryColors[achievement.category]}`}>
                                                                            {categoryLabels[achievement.category]}
                                                                        </span>
                                                                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${rarityColors[achievement.rarity]}`}>
                                                                            {rarityLabels[achievement.rarity]}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </ScrollArea>
                                        </div>
                                    );
                                })()}

                                {/* STEP 2: USERS SELECTION */}
                                {grantStep === 'users' && (() => {
                                    const filteredGrantUsers = usersList.filter((u) => {
                                        if (grantUserRoleFilter === 'ADMIN' && !u.isAdmin) return false;
                                        if (grantUserRoleFilter === 'VERIFIED' && !u.verified) return false;
                                        if (grantUserSearch) {
                                            const q = grantUserSearch.toLowerCase();
                                            return (u.name && u.name.toLowerCase().includes(q)) || (u.email && u.email.toLowerCase().includes(q));
                                        }
                                        return true;
                                    });
                                    const filteredUserIds = filteredGrantUsers.map((u) => u.id);
                                    const isAllUsersSelected = filteredUserIds.length > 0 && filteredUserIds.every((id) => selectedGrantUserIds.includes(id));
                                    const adminCount = usersList.filter((u) => u.isAdmin).length;
                                    const verifiedCount = usersList.filter((u) => u.verified).length;

                                    return (
                                        <div className="space-y-3 flex-1 flex flex-col">
                                            {/* Controls */}
                                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                                <div className="relative flex-1 min-w-[180px]">
                                                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                                                    <Input
                                                        placeholder="Kullanıcı adı veya e-posta..."
                                                        value={grantUserSearch}
                                                        onChange={(e) => setGrantUserSearch(e.target.value)}
                                                        className="pl-8 h-7.5 text-xs rounded-xl dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10"
                                                    />
                                                    {grantUserSearch && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setGrantUserSearch('')}
                                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </button>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-1 flex-wrap">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleToggleSelectAllGrantUsers(filteredUserIds)}
                                                        className="rounded-xl text-[11px] h-7.5 px-2.5 gap-1 border-blue-500/30 text-blue-500 hover:bg-blue-500/10 font-semibold"
                                                    >
                                                        {isAllUsersSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                                                        {isAllUsersSelected ? 'Tümünü Bırak' : 'Tümünü Seç'}
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleSelectUsersByRole('ADMIN')}
                                                        className="rounded-xl text-[11px] h-7.5 px-2.5 gap-1 border-amber-500/30 text-amber-500 hover:bg-amber-500/10 font-semibold"
                                                    >
                                                        <Shield className="w-3 h-3" />
                                                        Adminler ({adminCount})
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleSelectUsersByRole('VERIFIED')}
                                                        className="rounded-xl text-[11px] h-7.5 px-2.5 gap-1 border-blue-500/30 text-blue-400 hover:bg-blue-500/10 font-semibold"
                                                    >
                                                        <BadgeCheck className="w-3 h-3" />
                                                        Onaylılar ({verifiedCount})
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* Role Filter Pills */}
                                            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setGrantUserRoleFilter('ALL')}
                                                    className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all ${
                                                        grantUserRoleFilter === 'ALL'
                                                            ? 'bg-blue-600 text-white'
                                                            : 'dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-600'
                                                    }`}
                                                >
                                                    Tüm Kullanıcılar ({usersList.length})
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setGrantUserRoleFilter(grantUserRoleFilter === 'ADMIN' ? 'ALL' : 'ADMIN')}
                                                    className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all flex items-center gap-1 ${
                                                        grantUserRoleFilter === 'ADMIN'
                                                            ? 'bg-blue-600 text-white'
                                                            : 'dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-600'
                                                    }`}
                                                >
                                                    <Shield className="w-2.5 h-2.5 text-amber-400" />
                                                    Adminler ({adminCount})
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setGrantUserRoleFilter(grantUserRoleFilter === 'VERIFIED' ? 'ALL' : 'VERIFIED')}
                                                    className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all flex items-center gap-1 ${
                                                        grantUserRoleFilter === 'VERIFIED'
                                                            ? 'bg-blue-600 text-white'
                                                            : 'dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-600'
                                                    }`}
                                                >
                                                    <BadgeCheck className="w-2.5 h-2.5 text-blue-400" />
                                                    Onaylılar ({verifiedCount})
                                                </button>
                                            </div>

                                            {/* Users Selection Counter Bar */}
                                            {selectedGrantUserIds.length > 0 && (
                                                <div className="flex items-center justify-between p-2 px-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs">
                                                    <span className="font-semibold text-blue-400">
                                                        {selectedGrantUserIds.length} kullanıcı seçildi
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedGrantUserIds([])}
                                                        className="text-[11px] text-neutral-400 hover:underline"
                                                    >
                                                        Seçimi Temizle
                                                    </button>
                                                </div>
                                            )}

                                            {/* Users List */}
                                            <ScrollArea className="h-[310px] w-full pr-1">
                                                {loadingUsers ? (
                                                    <div className="py-12 text-center text-xs text-neutral-400 flex items-center justify-center gap-2">
                                                        <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                                                        Kullanıcılar yükleniyor...
                                                    </div>
                                                ) : filteredGrantUsers.length === 0 ? (
                                                    <div className="py-12 text-center text-xs text-neutral-400">
                                                        Kullanıcı bulunamadı.
                                                    </div>
                                                ) : (
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-1">
                                                        {filteredGrantUsers.map((u) => {
                                                            const isSelected = selectedGrantUserIds.includes(u.id);
                                                            return (
                                                                <div
                                                                    key={u.id}
                                                                    onClick={() => handleToggleGrantUser(u.id)}
                                                                    className={`p-2.5 rounded-xl border transition-all cursor-pointer select-none flex items-center gap-2.5 ${
                                                                        isSelected
                                                                            ? 'dark:bg-blue-500/15 bg-blue-100/70 border-blue-500 ring-1 ring-blue-500/40'
                                                                            : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 hover:border-blue-500/30'
                                                                    }`}
                                                                >
                                                                    {/* Checkbox */}
                                                                    <div
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleToggleGrantUser(u.id);
                                                                        }}
                                                                        className={`w-4 h-4 rounded flex items-center justify-center transition-all flex-shrink-0 ${
                                                                            isSelected
                                                                                ? 'bg-blue-600 text-white'
                                                                                : 'border dark:border-white/30 border-black/30'
                                                                        }`}
                                                                    >
                                                                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                                                    </div>

                                                                    {/* Avatar */}
                                                                    <div className="w-7 h-7 rounded-lg overflow-hidden dark:bg-white/10 bg-black/10 flex items-center justify-center font-semibold text-xs flex-shrink-0">
                                                                        {u.image ? (
                                                                            <img src={u.image} alt={u.name || ''} className="w-full h-full object-cover" />
                                                                        ) : (
                                                                            <span>{u.name?.charAt(0) || u.email?.charAt(0) || 'U'}</span>
                                                                        )}
                                                                    </div>

                                                                    {/* User Info */}
                                                                    <div className="min-w-0 flex-1">
                                                                        <div className="flex items-center gap-1">
                                                                            <span className="text-xs font-semibold dark:text-white text-neutral-900 truncate">
                                                                                {u.name || 'İsimsiz'}
                                                                            </span>
                                                                            {u.isAdmin && (
                                                                                <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-500 font-semibold border border-amber-500/30 flex-shrink-0">
                                                                                    Admin
                                                                                </span>
                                                                            )}
                                                                            {u.verified && (
                                                                                <BadgeCheck className="w-3 h-3 text-blue-500 flex-shrink-0" />
                                                                            )}
                                                                        </div>
                                                                        <p className="text-[10px] text-neutral-400 truncate">
                                                                            {u.email}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </ScrollArea>
                                        </div>
                                    );
                                })()}

                                {/* STEP 3: MESSAGE & SUMMARY */}
                                {grantStep === 'message' && (() => {
                                    const selectedAchievementsList = achievements.filter((a) => selectedGrantAchievementIds.includes(a.id));
                                    const selectedUsersList = usersList.filter((u) => selectedGrantUserIds.includes(u.id));
                                    const totalXPPerUser = selectedAchievementsList.reduce((sum, a) => sum + a.points, 0);

                                    return (
                                        <div className="space-y-3.5 flex-1 flex flex-col">
                                            {/* Live Distribution Summary Card */}
                                            <div className="dark:bg-white/[0.04] bg-black/[0.03] p-3.5 rounded-2xl border dark:border-white/5 border-black/5 space-y-3">
                                                <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-blue-400 block">
                                                    Dağıtım Özeti
                                                </span>

                                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                                    <div className="p-2 rounded-xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07] text-center">
                                                        <span className="text-[10px] text-neutral-400 block">Başarım</span>
                                                        <span className="text-base font-semibold dark:text-white text-neutral-900">
                                                            {selectedGrantAchievementIds.length}
                                                        </span>
                                                    </div>
                                                    <div className="p-2 rounded-xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07] text-center">
                                                        <span className="text-[10px] text-neutral-400 block">Kullanıcı</span>
                                                        <span className="text-base font-semibold dark:text-white text-neutral-900">
                                                            {selectedGrantUserIds.length}
                                                        </span>
                                                    </div>
                                                    <div className="p-2 rounded-xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07] text-center">
                                                        <span className="text-[10px] text-neutral-400 block">Kişi Başı XP</span>
                                                        <span className="text-base font-semibold text-amber-400">
                                                            +{totalXPPerUser} XP
                                                        </span>
                                                    </div>
                                                    <div className="p-2 rounded-xl bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07] text-center">
                                                        <span className="text-[10px] text-neutral-400 block">Toplam Dağıtılacak</span>
                                                        <span className="text-base font-semibold text-emerald-400">
                                                            +{totalXPPerUser * selectedGrantUserIds.length} XP
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Selected Achievements Chips Preview */}
                                                <div>
                                                    <span className="text-[10px] font-semibold text-neutral-400 block mb-1.5">
                                                        Seçili Başarımlar:
                                                    </span>
                                                    <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                                                        {selectedAchievementsList.length === 0 ? (
                                                            <span className="text-xs text-red-400 italic">Henüz başarım seçilmedi (1. Adıma gidin).</span>
                                                        ) : (
                                                            selectedAchievementsList.map((a) => (
                                                                <span
                                                                    key={a.id}
                                                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${rarityColors[a.rarity]}`}
                                                                >
                                                                    <DynamicIcon name={a.icon} className="w-2.5 h-2.5" />
                                                                    {a.name} (+{a.points} XP)
                                                                </span>
                                                            ))
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Selected Users Chips Preview */}
                                                <div>
                                                    <span className="text-[10px] font-semibold text-neutral-400 block mb-1.5">
                                                        Seçili Kullanıcılar:
                                                    </span>
                                                    <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                                                        {selectedUsersList.length === 0 ? (
                                                            <span className="text-xs text-red-400 italic">Henüz kullanıcı seçilmedi (2. Adıma gidin).</span>
                                                        ) : (
                                                            selectedUsersList.map((u) => (
                                                                <span
                                                                    key={u.id}
                                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold dark:bg-white/10 bg-black/10 border dark:border-white/10 border-black/10 dark:text-neutral-200 text-neutral-800"
                                                                >
                                                                    <div className="w-3.5 h-3.5 rounded-full overflow-hidden flex items-center justify-center font-semibold text-[8px] bg-blue-500/30 text-blue-300">
                                                                        {u.image ? (
                                                                            <img src={u.image} alt="" className="w-full h-full object-cover" />
                                                                        ) : (
                                                                            u.name?.[0] || 'U'
                                                                        )}
                                                                    </div>
                                                                    {u.name || u.email}
                                                                </span>
                                                            ))
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Custom Congratulations Message */}
                                            <div className="space-y-1.5">
                                                <Label className="text-xs font-semibold dark:text-neutral-300 text-neutral-700">
                                                    Özel Tebrik / Bildirim Mesajı (İsteğe Bağlı)
                                                </Label>
                                                <Input
                                                    placeholder="Örn: Özel topluluk etkinliği ödülü olarak başarımlar profilinize tanımlandı!"
                                                    value={grantCustomMessage}
                                                    onChange={(e) => setGrantCustomMessage(e.target.value)}
                                                    className="dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl text-xs h-9"
                                                />

                                                {/* Preset suggestions */}
                                                <div className="flex items-center gap-1 flex-wrap pt-1">
                                                    <span className="text-[10px] text-neutral-400">Hızlı Şablonlar:</span>
                                                    {[
                                                        '🎉 Topluluk Yarışması Ödülü',
                                                        '🚀 Erken Dönem Beta Katkısı',
                                                        '👑 Yönetici Özel Takdiri',
                                                        '🏆 Özel Etkinlik Katılımı',
                                                    ].map((tpl) => (
                                                        <button
                                                            key={tpl}
                                                            type="button"
                                                            onClick={() => setGrantCustomMessage(tpl)}
                                                            className="text-[10px] px-2 py-0.5 rounded-md dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 dark:text-neutral-300 text-neutral-700 transition-colors border dark:border-white/5 border-black/5"
                                                        >
                                                            {tpl}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-400 flex items-center gap-2">
                                                <Sparkles className="w-4 h-4 flex-shrink-0" />
                                                <span>
                                                    Kullanıcılar seçili başarımlara zaten sahipse işlem hata vermez ve mükerrer puan verilmeden güvenle atlanır.
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>

                            {/* Modal Footer */}
                            <div className="p-3 px-4 border-t dark:border-white/10 border-black/10 flex items-center justify-between dark:bg-neutral-900 bg-white gap-2 flex-wrap flex-shrink-0">
                                <div className="text-[11px] text-neutral-400">
                                    <span className="font-semibold text-blue-400">{selectedGrantAchievementIds.length} Başarım</span>
                                    <span> × </span>
                                    <span className="font-semibold text-blue-400">{selectedGrantUserIds.length} Kullanıcı</span>
                                </div>

                                <div className="flex items-center gap-2 ml-auto">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setShowGrantModal(false)}
                                        disabled={grantSaving}
                                        className="rounded-xl text-xs h-8 px-3"
                                    >
                                        İptal
                                    </Button>

                                    {grantStep === 'achievements' && (
                                        <Button
                                            type="button"
                                            onClick={() => setGrantStep('users')}
                                            disabled={selectedGrantAchievementIds.length === 0}
                                            className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs h-8 px-3 font-semibold gap-1"
                                        >
                                            <span>Kullanıcıları Seç</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </Button>
                                    )}

                                    {grantStep === 'users' && (
                                        <Button
                                            type="button"
                                            onClick={() => setGrantStep('message')}
                                            disabled={selectedGrantUserIds.length === 0}
                                            className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs h-8 px-3 font-semibold gap-1"
                                        >
                                            <span>Özet & Mesaj</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </Button>
                                    )}

                                    {grantStep === 'message' && (
                                        <Button
                                            type="submit"
                                            disabled={grantSaving || selectedGrantAchievementIds.length === 0 || selectedGrantUserIds.length === 0}
                                            className="bg-blue-600 hover:bg-blue-500 text-white rounded-full text-xs h-8 px-4 font-semibold gap-1.5 shadow-md active:scale-[0.97] transition-all"
                                        >
                                            {grantSaving ? (
                                                <>
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    Atanıyor...
                                                </>
                                            ) : (
                                                <>
                                                    <Crown className="w-3.5 h-3.5" />
                                                    Toplu Başarımları Ata ({selectedGrantAchievementIds.length * selectedGrantUserIds.length})
                                                </>
                                            )}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
