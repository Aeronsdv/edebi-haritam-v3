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
  Plus,
  Trash2,
  Pencil,
  AlertCircle,
  ArrowUpDown,
  CheckSquare,
  Eye,
  Calendar,
  Sparkles,
  GraduationCap,
  MessageSquare,
  MessageCircle,
  Heart,
  Compass,
  BookOpen,
  MapPin,
  Trophy,
  Zap,
  Flame,
  Award,
  Pin,
  Target,
  ExternalLink,
  Layers,
  ShieldCheck,
  ShieldOff,
  CheckCircle,
  XCircle,
  HelpCircle,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import { useToast } from '@/components/ui/use-toast';
import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';

interface DailyTaskTemplate {
  id: string;
  taskKey: string;
  title: string;
  description: string;
  category: string;
  actionUrl: string;
  actionLabel: string;
  icon: string;
  target: number;
  points: number;
  isPinned: boolean;
  isActive: boolean;
  order: number;
  createdAt: string;
  _count?: {
    userDailyTasks: number;
  };
  selected?: boolean;
}

interface FilterState {
  search: string;
  category: string;
  isPinned: string;
  isActive: string;
  sort: string;
}

const DEFAULT_DAILY_TASK_FILTERS: FilterState = {
  search: '',
  category: '',
  isPinned: '',
  isActive: '',
  sort: 'order-asc',
};

export const TRIGGER_GROUPS = [
  {
    title: '⚡ Temel Günlük Görevler',
    options: [
      {
        key: 'LOGIN',
        label: '⚡ Günlük Giriş Yapma',
        defaultTitle: 'Günlük Giriş Yap',
        defaultDesc: 'Topluluk merkezini ziyaret et ve günün enerjisini topla.',
        category: 'COMMUNITY',
        actionUrl: '/topluluk',
        actionLabel: 'Giriş Yapıldı',
        icon: 'Sparkles',
        defaultTarget: 1,
        defaultPoints: 10,
        isPinned: true,
      },
      {
        key: 'POST',
        label: '💬 Gönderi Paylaşma',
        defaultTitle: 'Toplulukta Gönderi Paylaş',
        defaultDesc: 'Topluluk akışında yeni bir edebi düşünce veya alıntı paylaş.',
        category: 'COMMUNITY',
        actionUrl: '/topluluk',
        actionLabel: 'Gönderi Yaz',
        icon: 'MessageSquare',
        defaultTarget: 1,
        defaultPoints: 25,
        isPinned: true,
      },
      {
        key: 'QUIZ',
        label: '🎓 Günlük Quiz Çözme',
        defaultTitle: 'Günlük Edebi Quiz',
        defaultDesc: 'AI üretimli 5 soruluk edebi quizi çöz ve bilgini sına.',
        category: 'QUIZ',
        actionUrl: '/quiz',
        actionLabel: 'Quize Başla',
        icon: 'GraduationCap',
        defaultTarget: 1,
        defaultPoints: 50,
        isPinned: true,
      },
      {
        key: 'COMMENT',
        label: '✍️ Yorum Yazma',
        defaultTitle: 'Toplulukta Yorum Yap',
        defaultDesc: 'Topluluktaki okurların gönderilerine yapıcı yorumlar bırak.',
        category: 'COMMUNITY',
        actionUrl: '/topluluk',
        actionLabel: 'Yorum Yap',
        icon: 'MessageCircle',
        defaultTarget: 2,
        defaultPoints: 20,
        isPinned: false,
      },
      {
        key: 'LIKE',
        label: '❤️ Gönderi Beğenme',
        defaultTitle: 'Gönderileri Beğen',
        defaultDesc: 'Topluluktaki paylaşımları beğenerek okurlara destek ol.',
        category: 'COMMUNITY',
        actionUrl: '/topluluk',
        actionLabel: 'Akışı İncele',
        icon: 'Heart',
        defaultTarget: 3,
        defaultPoints: 15,
        isPinned: false,
      },
    ],
  },
  {
    title: '🏷️ Özel Paylaşım Türleri',
    options: [
      {
        key: 'POST_QUOTE',
        label: '📜 Alıntı Paylaşımı',
        defaultTitle: 'Günün Alıntısını Paylaş',
        defaultDesc: "Toplulukta 'Alıntı' kategorisinde sevdiğin bir pasaj paylaş.",
        category: 'COMMUNITY',
        actionUrl: '/topluluk',
        actionLabel: 'Alıntı Paylaş',
        icon: 'Sparkles',
        defaultTarget: 1,
        defaultPoints: 25,
        isPinned: false,
      },
      {
        key: 'POST_POEM',
        label: '✒️ Şiir / Deneme Paylaşımı',
        defaultTitle: 'Şiir veya Deneme Paylaş',
        defaultDesc: "Toplulukta 'Şiir' veya 'Deneme' türünde bir edebi metin paylaş.",
        category: 'COMMUNITY',
        actionUrl: '/topluluk',
        actionLabel: 'Şiir Paylaş',
        icon: 'BookOpen',
        defaultTarget: 1,
        defaultPoints: 30,
        isPinned: false,
      },
      {
        key: 'POST_REVIEW',
        label: '📝 Kitap İncelemesi Paylaşımı',
        defaultTitle: 'Kitap İncelemesi Yaz',
        defaultDesc: 'Toplulukta okuduğun bir kitap hakkında inceleme ve değerlendirme paylaş.',
        category: 'COMMUNITY',
        actionUrl: '/topluluk',
        actionLabel: 'İnceleme Yaz',
        icon: 'Award',
        defaultTarget: 1,
        defaultPoints: 35,
        isPinned: false,
      },
      {
        key: 'REPOST',
        label: '⚡ Yeniden Paylaşım (Repost)',
        defaultTitle: 'Gönderi Yeniden Paylaş',
        defaultDesc: 'Topluluktaki değerli bir edebi gönderiyi profiline yeniden paylaş (Repost).',
        category: 'COMMUNITY',
        actionUrl: '/topluluk',
        actionLabel: 'Akışı İncele',
        icon: 'Zap',
        defaultTarget: 1,
        defaultPoints: 15,
        isPinned: false,
      },
    ],
  },
  {
    title: '👥 Topluluk & Kulüp Etkileşimleri',
    options: [
      {
        key: 'CLUB_MESSAGE',
        label: '💬 Kulüp Sohbetine Mesaj Gönderme',
        defaultTitle: 'Kulüp Sohbetine Katıl',
        defaultDesc: 'Üyesi olduğun bir okuma kulübünün sohbet odasında mesaj paylaş.',
        category: 'SOCIAL',
        actionUrl: '/topluluk/kulupler',
        actionLabel: 'Kulüplere Git',
        icon: 'MessageSquare',
        defaultTarget: 1,
        defaultPoints: 20,
        isPinned: false,
      },
      {
        key: 'JOIN_CLUB',
        label: '🏆 Yeni Bir Kulübe Katılma',
        defaultTitle: 'Yeni Bir Kulübe Katıl',
        defaultDesc: 'İlgini çeken bir edebi okuma kulübüne katıl ve topluluğa dahil ol.',
        category: 'SOCIAL',
        actionUrl: '/topluluk/kulupler',
        actionLabel: 'Kulüpleri Keşfet',
        icon: 'Trophy',
        defaultTarget: 1,
        defaultPoints: 30,
        isPinned: false,
      },
      {
        key: 'FOLLOW_USER',
        label: '👥 Yeni Bir Okuru Takip Etme',
        defaultTitle: 'Yeni Bir Okuru Takip Et',
        defaultDesc: 'Edebi zevklerini paylaştığın yeni bir okuru takip et.',
        category: 'SOCIAL',
        actionUrl: '/topluluk',
        actionLabel: 'Okurları Gör',
        icon: 'Heart',
        defaultTarget: 1,
        defaultPoints: 15,
        isPinned: false,
      },
    ],
  },
  {
    title: '🧭 Keşif, Kütüphane & Etkinlik',
    options: [
      {
        key: 'EXPLORE',
        label: '🧭 Yazar / Eser Sayfası İnceleme',
        defaultTitle: 'Eser veya Yazar Keşfet',
        defaultDesc: 'Sistemde yer alan farklı yazar veya kitap sayfalarını incele.',
        category: 'EXPLORATION',
        actionUrl: '/yazarlar',
        actionLabel: 'Yazarları Keşfet',
        icon: 'Compass',
        defaultTarget: 2,
        defaultPoints: 20,
        isPinned: false,
      },
      {
        key: 'READ_ENTRY',
        label: '📖 Kütüphanede Eser Okuma',
        defaultTitle: 'Kütüphanede Eser/Bölüm Oku',
        defaultDesc: 'Topluluk kütüphanesinden bir eser veya bölüm oku.',
        category: 'READING',
        actionUrl: '/topluluk/kutuphane',
        actionLabel: 'Kütüphaneye Git',
        icon: 'BookOpen',
        defaultTarget: 1,
        defaultPoints: 25,
        isPinned: false,
      },
      {
        key: 'MAP_EXPLORE',
        label: '📍 Edebi Harita / Rota İnceleme',
        defaultTitle: 'Edebi Haritayı İncele',
        defaultDesc: 'Harita üzerindeki mekanları veya rotaları incele.',
        category: 'EXPLORATION',
        actionUrl: '/harita',
        actionLabel: 'Haritayı Aç',
        icon: 'MapPin',
        defaultTarget: 1,
        defaultPoints: 20,
        isPinned: false,
      },
      {
        key: 'EVENT',
        label: '📅 Topluluk Etkinliğine Katılma',
        defaultTitle: 'Topluluk Etkinliğine Katıl',
        defaultDesc: 'Yaklaşan bir topluluk etkinliğine katılım kaydı oluştur.',
        category: 'SOCIAL',
        actionUrl: '/topluluk/etkinlikler',
        actionLabel: 'Etkinlikleri Gör',
        icon: 'Calendar',
        defaultTarget: 1,
        defaultPoints: 30,
        isPinned: false,
      },
    ],
  },
  {
    title: '🔥 Kombolar & Özel Zamanlar',
    options: [
      {
        key: 'COMBO_SOCIAL',
        label: '🔥 Sosyal Kelebek Kombosu (4 Etkileşim)',
        defaultTitle: 'Sosyal Kelebek Kombosu',
        defaultDesc: 'Toplulukta 4 farklı etkileşimde bulun (gönderi, yorum, beğeni veya repost).',
        category: 'COMMUNITY',
        actionUrl: '/topluluk',
        actionLabel: 'Topluluğa Git',
        icon: 'Flame',
        defaultTarget: 4,
        defaultPoints: 35,
        isPinned: false,
      },
      {
        key: 'COMBO_EXPLORER',
        label: '🧭 Büyük Edebi Kaşif (3 Keşif)',
        defaultTitle: 'Büyük Edebi Kaşif',
        defaultDesc: 'Harita, yazar profili veya kütüphanede 3 farklı edebi keşif yap.',
        category: 'EXPLORATION',
        actionUrl: '/harita',
        actionLabel: 'Keşfe Çık',
        icon: 'Compass',
        defaultTarget: 3,
        defaultPoints: 35,
        isPinned: false,
      },
      {
        key: 'NIGHT_OWL',
        label: '🌙 Gece Kuşu Okuması (22:00 - 06:00)',
        defaultTitle: 'Gece Kuşu Okuması',
        defaultDesc: 'Gece saatlerinde (22:00 - 06:00) kütüphanede veya toplulukta vakit geçir.',
        category: 'READING',
        actionUrl: '/topluluk/kutuphane',
        actionLabel: 'Gece Okuması',
        icon: 'Sparkles',
        defaultTarget: 1,
        defaultPoints: 25,
        isPinned: false,
      },
      {
        key: 'WEEKEND_WARRIOR',
        label: '🌟 Hafta Sonu Maratonu (Cumartesi-Pazar)',
        defaultTitle: 'Hafta Sonu Edebi Maratonu',
        defaultDesc: 'Hafta sonuna özel 3 edebi görevi tamamla ve ekstra bonus kazan.',
        category: 'EXPLORATION',
        actionUrl: '/topluluk',
        actionLabel: 'Hafta Sonu Görevi',
        icon: 'Flame',
        defaultTarget: 3,
        defaultPoints: 40,
        isPinned: false,
      },
    ],
  },
];

export const ACTION_TRIGGER_OPTIONS = TRIGGER_GROUPS.flatMap((g) => g.options);

const AVAILABLE_ICONS = [
  { name: 'Sparkles', label: 'Işıltı', icon: Sparkles },
  { name: 'GraduationCap', label: 'Quiz', icon: GraduationCap },
  { name: 'MessageSquare', label: 'Gönderi', icon: MessageSquare },
  { name: 'MessageCircle', label: 'Yorum', icon: MessageCircle },
  { name: 'Heart', label: 'Beğeni', icon: Heart },
  { name: 'Compass', label: 'Keşif', icon: Compass },
  { name: 'BookOpen', label: 'Okuma', icon: BookOpen },
  { name: 'MapPin', label: 'Harita', icon: MapPin },
  { name: 'Calendar', label: 'Etkinlik', icon: Calendar },
  { name: 'Trophy', label: 'Kupa', icon: Trophy },
  { name: 'Zap', label: 'Şimşek', icon: Zap },
  { name: 'Flame', label: 'Alev', icon: Flame },
  { name: 'Award', label: 'Ödül', icon: Award },
];

const CATEGORIES = [
  { value: 'COMMUNITY', label: 'Topluluk' },
  { value: 'QUIZ', label: 'Quiz' },
  { value: 'EXPLORATION', label: 'Keşif' },
  { value: 'READING', label: 'Kütüphane' },
  { value: 'SOCIAL', label: 'Sosyal' },
];

const categoryLabels: Record<string, string> = {
  COMMUNITY: 'Topluluk',
  QUIZ: 'Quiz',
  EXPLORATION: 'Keşif',
  READING: 'Kütüphane',
  SOCIAL: 'Sosyal',
};

const iconMap: Record<string, React.ComponentType<{ className?: string; size?: number }>> = {
  Sparkles,
  GraduationCap,
  MessageSquare,
  MessageCircle,
  Heart,
  Compass,
  BookOpen,
  MapPin,
  Calendar,
  Trophy,
  Zap,
  Flame,
  Award,
};

function DynamicTaskIcon({ name, className, size = 18 }: { name: string; className?: string; size?: number }) {
  const IconComponent = iconMap[name] || Sparkles;
  return <IconComponent className={className} size={size} />;
}

const ITEMS_PER_PAGE = 8;

export default function DailyTasksManagePage() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<DailyTaskTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectAll, setSelectAll] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_daily_tasks_page', 1);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Filters state
  const [showFilters, setShowFilters] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [editingTask, setEditingTask] = useState<DailyTaskTemplate | null>(null);

  const [formData, setFormData] = useState({
    taskKey: 'POST',
    title: 'Toplulukta Gönderi Paylaş',
    description: 'Topluluk akışında yeni bir edebi düşünce veya alıntı paylaş.',
    category: 'COMMUNITY',
    actionUrl: '/topluluk',
    actionLabel: 'Gönderi Yaz',
    icon: 'MessageSquare',
    target: 1,
    points: 25,
    isPinned: true,
    isActive: true,
    order: 0,
  });

  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
    'admin_manage_daily_tasks_filters',
    DEFAULT_DAILY_TASK_FILTERS
  );

  useSkipFirstEffect(() => {
    setPage(1);
  }, [filters]);

  const [tempFilters, setTempFilters] = useState<FilterState>(filters);

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => value !== '' && key !== 'search' && key !== 'sort'
  ).length;

  const fetchTasks = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await fetch('/api/admin/daily-tasks');
      if (response.ok) {
        const data = await response.json();
        const taskList: DailyTaskTemplate[] = (data.templates || []).map((t: DailyTaskTemplate) => ({
          ...t,
          selected: false,
        }));

        setTasks(taskList);
      }
    } catch (error) {
      console.error('Görev verisi alınamadı:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Debounce search
  useSkipFirstEffect(() => {
    if (tempFilters.search === filters.search) return;

    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: tempFilters.search }));
    }, 400);
    return () => clearTimeout(timer);
  }, [tempFilters.search, filters.search]);

  const applyFilters = () => {
    setFilters(prev => ({
      ...prev,
      category: tempFilters.category,
      isPinned: tempFilters.isPinned,
      isActive: tempFilters.isActive,
      sort: tempFilters.sort,
    }));
    setShowFilters(false);
  };

  const resetFilters = () => {
    setTempFilters(DEFAULT_DAILY_TASK_FILTERS);
    resetPersistedFilters();
    resetPage();
    setShowFilters(false);
  };

  // Filter & Sort
  const filteredTasks = tasks
    .filter(t => {
      if (filters.search) {
        const term = filters.search.toLowerCase();
        const matchesTitle = t.title.toLowerCase().includes(term);
        const matchesDesc = t.description?.toLowerCase().includes(term);
        const matchesKey = t.taskKey.toLowerCase().includes(term);
        if (!matchesTitle && !matchesDesc && !matchesKey) return false;
      }
      if (filters.category && t.category !== filters.category) return false;
      if (filters.isPinned !== '') {
        const isPinnedBool = filters.isPinned === 'true';
        if (t.isPinned !== isPinnedBool) return false;
      }
      if (filters.isActive !== '') {
        const isActiveBool = filters.isActive === 'true';
        if (t.isActive !== isActiveBool) return false;
      }
      return true;
    })
    .sort((a, b) => {
      switch (filters.sort) {
        case 'title-asc':
          return a.title.localeCompare(b.title, 'tr');
        case 'title-desc':
          return b.title.localeCompare(a.title, 'tr');
        case 'points-desc':
          return b.points - a.points;
        case 'points-asc':
          return a.points - b.points;
        case 'date-desc':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'date-asc':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'order-asc':
        default:
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          return a.order - b.order;
      }
    });

  const paginatedTasks = filteredTasks.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const handleSelectAll = () => {
    const nextSelectAll = !selectAll;
    setSelectAll(nextSelectAll);
    setTasks(prev => prev.map(t => ({ ...t, selected: nextSelectAll })));
  };

  const handleSelectTask = (id: string) => {
    setTasks(prev => {
      const updated = prev.map(t => (t.id === id ? { ...t, selected: !t.selected } : t));
      setSelectAll(updated.every(t => t.selected));
      return updated;
    });
  };

  const handleDeleteSelected = async () => {
    const selectedIds = tasks.filter(t => t.selected).map(t => t.id);
    if (selectedIds.length === 0) return;

    if (!confirm(`${selectedIds.length} görevi silmek istediğinize emin misiniz?`)) {
      return;
    }

    try {
      setIsDeleteLoading(true);
      for (const id of selectedIds) {
        await fetch(`/api/admin/daily-tasks?id=${id}`, { method: 'DELETE' });
      }
      toast({
        title: 'Başarılı',
        description: `${selectedIds.length} görev silindi.`,
      });
      setSelectAll(false);
      fetchTasks(true);
    } catch (error) {
      console.error('Silme hatası:', error);
      toast({
        title: 'Hata',
        description: 'Silme işlemi sırasında hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setIsDeleteLoading(false);
    }
  };

  const handleTogglePinned = async (t: DailyTaskTemplate) => {
    if (!t.isPinned) {
      const currentPinnedCount = tasks.filter(item => item.isPinned).length;
      if (currentPinnedCount >= 2) {
        toast({
          title: 'Sabitleme Sınırı',
          description: 'En fazla 2 görev sabitleyebilirsiniz (Ana Görev). Lütfen önce mevcut sabit görevlerden birini havuza alın.',
          variant: 'destructive',
        });
        return;
      }
    }

    try {
      const res = await fetch('/api/admin/daily-tasks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: t.id, isPinned: !t.isPinned }),
      });
      if (res.ok) {
        toast({
          title: 'Güncellendi',
          description: !t.isPinned ? `"${t.title}" sabit görev (Ana Görev) olarak ayarlandı.` : `"${t.title}" rastgele havuza alındı.`,
        });
        fetchTasks(true);
      } else {
        const data = await res.json();
        toast({
          title: 'Hata',
          description: data.error || 'İşlem gerçekleştirilemedi.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Toggle error:', error);
    }
  };

  const handleToggleActive = async (t: DailyTaskTemplate) => {
    try {
      const res = await fetch('/api/admin/daily-tasks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: t.id, isActive: !t.isActive }),
      });
      if (res.ok) {
        toast({
          title: 'Güncellendi',
          description: !t.isActive ? `"${t.title}" aktif edildi.` : `"${t.title}" pasife alındı.`,
        });
        fetchTasks(true);
      }
    } catch (error) {
      console.error('Toggle active error:', error);
    }
  };

  const handleSeedDefaults = async () => {
    try {
      setSeeding(true);
      const res = await fetch('/api/admin/daily-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'seed_defaults' }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast({
          title: 'Yüklendi',
          description: 'Varsayılan görev şablonları başarıyla yüklendi ve güncellendi.',
        });
        fetchTasks(true);
      }
    } catch (err) {
      console.error('Seed error:', err);
    } finally {
      setSeeding(false);
    }
  };

  // When changing action trigger in modal, automatically prefill sensible defaults
  const handleActionTriggerChange = (key: string) => {
    const option = ACTION_TRIGGER_OPTIONS.find(o => o.key === key);
    if (option) {
      setFormData(prev => ({
        ...prev,
        taskKey: option.key,
        title: prev.title === '' || ACTION_TRIGGER_OPTIONS.some(o => o.defaultTitle === prev.title) ? option.defaultTitle : prev.title,
        description: prev.description === '' || ACTION_TRIGGER_OPTIONS.some(o => o.defaultDesc === prev.description) ? option.defaultDesc : prev.description,
        category: option.category,
        actionUrl: option.actionUrl,
        actionLabel: option.actionLabel,
        icon: option.icon,
        target: option.defaultTarget,
        points: option.defaultPoints,
        isPinned: option.isPinned,
      }));
    } else {
      setFormData(prev => ({ ...prev, taskKey: key }));
    }
  };

  const openAddModal = () => {
    setEditingTask(null);
    const defaultOption = ACTION_TRIGGER_OPTIONS[0];
    setFormData({
      taskKey: defaultOption.key,
      title: defaultOption.defaultTitle,
      description: defaultOption.defaultDesc,
      category: defaultOption.category,
      actionUrl: defaultOption.actionUrl,
      actionLabel: defaultOption.actionLabel,
      icon: defaultOption.icon,
      target: defaultOption.defaultTarget,
      points: defaultOption.defaultPoints,
      isPinned: defaultOption.isPinned,
      isActive: true,
      order: 0,
    });
    setShowModal(true);
  };

  const openEditModal = (task: DailyTaskTemplate) => {
    setEditingTask(task);
    setFormData({
      taskKey: task.taskKey,
      title: task.title,
      description: task.description || '',
      category: task.category,
      actionUrl: task.actionUrl || '/topluluk',
      actionLabel: task.actionLabel || 'Göreve Git',
      icon: task.icon || 'Sparkles',
      target: task.target,
      points: task.points,
      isPinned: task.isPinned,
      isActive: task.isActive,
      order: task.order,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingTask(null);
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.taskKey.trim() || !formData.title.trim() || !formData.description.trim()) {
      toast({
        title: 'Uyarı',
        description: 'Görev anahtarı, başlık ve açıklama alanları zorunludur.',
        variant: 'destructive',
      });
      return;
    }

    if (formData.isPinned) {
      const currentPinnedCount = tasks.filter(
        item => item.isPinned && item.id !== editingTask?.id
      ).length;
      if (currentPinnedCount >= 2) {
        toast({
          title: 'Sabitleme Sınırı',
          description: 'En fazla 2 görev sabitleyebilirsiniz (Ana Görev). Lütfen önce mevcut sabit görevlerden birini havuza alın.',
          variant: 'destructive',
        });
        return;
      }
    }

    try {
      setModalLoading(true);
      const isEdit = !!editingTask;
      const url = '/api/admin/daily-tasks';
      const method = isEdit ? 'PUT' : 'POST';
      const payload = isEdit ? { id: editingTask.id, ...formData } : formData;

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        closeModal();
        toast({
          title: 'Başarılı',
          description: isEdit
            ? `"${formData.title}" başarıyla güncellendi.`
            : `"${formData.title}" başarıyla oluşturuldu.`,
        });
        fetchTasks(true);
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

  const selectedCount = tasks.filter(t => t.selected).length;
  const totalCount = tasks.length;
  const pinnedCount = tasks.filter(t => t.isPinned).length;
  const poolCount = tasks.filter(t => !t.isPinned).length;
  const activeCount = tasks.filter(t => t.isActive).length;

  const sortLabels: Record<string, string> = {
    'order-asc': 'Sıralama (Sabitler Önce)',
    'title-asc': 'A-Z',
    'title-desc': 'Z-A',
    'points-desc': 'Puan (Yüksek Önce)',
    'points-asc': 'Puan (Düşük Önce)',
    'date-desc': 'Yeni Önce',
    'date-asc': 'Eski Önce',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Günlük Görev Havuzu
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Görevleri yönetin, düzenleyin ve takip edin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => fetchTasks(true)}
            disabled={refreshing}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Yenile
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={handleSeedDefaults}
            disabled={seeding}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            {seeding ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Layers className="w-4 h-4 mr-2" />
            )}
            Varsayılanları Yükle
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
            Yeni Görev
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Toplam Görev */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Target className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Görev</div>
              <div className="text-2xl font-semibold dark:text-white">{totalCount}</div>
            </div>
          </div>
        </div>

        {/* Card 2: Sabit Görevler */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Pin className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Sabit Görevler (Maks 2)</div>
              <div className="text-2xl font-semibold dark:text-white">{pinnedCount} / 2</div>
            </div>
          </div>
        </div>

        {/* Card 3: Rastgele Havuz */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Compass className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Rastgele Havuz (Günde 3)</div>
              <div className="text-2xl font-semibold dark:text-white">{poolCount}</div>
            </div>
          </div>
        </div>

        {/* Card 4: Aktif Görevler */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <CheckCircle className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Aktif Görevler</div>
              <div className="text-2xl font-semibold dark:text-white">{activeCount}</div>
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
              placeholder="Görev ara..."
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

            {/* Filter Popover Button */}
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

                  {/* Kategori Filtresi */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <Layers className="w-4 h-4" />
                      Kategori
                    </Label>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                        className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-3 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center justify-between"
                      >
                        <span>{categoryLabels[tempFilters.category] || 'Tüm Kategoriler'}</span>
                        <ChevronDown className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                      </button>
                      {showCategoryDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowCategoryDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-48 p-1">
                            <button
                              onClick={() => {
                                setTempFilters(prev => ({ ...prev, category: '' }));
                                setShowCategoryDropdown(false);
                              }}
                              className={`w-full px-3 py-2 text-left rounded-lg transition-all text-sm ${
                                tempFilters.category === '' ? 'dark:bg-white/10 bg-black/10 font-bold' : 'hover:bg-black/5 dark:hover:bg-white/5'
                              }`}
                            >
                              Tüm Kategoriler
                            </button>
                            {CATEGORIES.map(c => (
                              <button
                                key={c.value}
                                onClick={() => {
                                  setTempFilters(prev => ({ ...prev, category: c.value }));
                                  setShowCategoryDropdown(false);
                                }}
                                className={`w-full px-3 py-2 text-left rounded-lg transition-all text-sm ${
                                  tempFilters.category === c.value ? 'dark:bg-white/10 bg-black/10 font-bold' : 'hover:bg-black/5 dark:hover:bg-white/5'
                                }`}
                              >
                                {c.label}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Sabit / Havuz Filtresi */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <Pin className="w-4 h-4" />
                      Görev Türü
                    </Label>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowTypeDropdown(!showTypeDropdown)}
                        className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-3 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center justify-between"
                      >
                        <span>
                          {tempFilters.isPinned === ''
                            ? 'Hepsi'
                            : tempFilters.isPinned === 'true'
                            ? 'Sadece Sabit Görevler'
                            : 'Sadece Rastgele Havuz'}
                        </span>
                        <ChevronDown className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                      </button>
                      {showTypeDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowTypeDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto p-1">
                            {[
                              { value: '', label: 'Hepsi' },
                              { value: 'true', label: '📌 Sadece Sabit Görevler' },
                              { value: 'false', label: '🎲 Sadece Rastgele Havuz' },
                            ].map(opt => (
                              <button
                                key={opt.value}
                                onClick={() => {
                                  setTempFilters(prev => ({ ...prev, isPinned: opt.value }));
                                  setShowTypeDropdown(false);
                                }}
                                className={`w-full px-3 py-2 text-left rounded-lg transition-all text-sm ${
                                  tempFilters.isPinned === opt.value ? 'dark:bg-white/10 bg-black/10 font-bold' : 'hover:bg-black/5 dark:hover:bg-white/5'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Durum Filtresi */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <Eye className="w-4 h-4" />
                      Durum
                    </Label>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                        className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-3 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center justify-between"
                      >
                        <span>
                          {tempFilters.isActive === ''
                            ? 'Hepsi'
                            : tempFilters.isActive === 'true'
                            ? 'Sadece Aktif'
                            : 'Sadece Pasif'}
                        </span>
                        <ChevronDown className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                      </button>
                      {showStatusDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowStatusDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto p-1">
                            {[
                              { value: '', label: 'Hepsi', icon: <Eye className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                              { value: 'true', label: 'Sadece Aktif', icon: <ShieldCheck className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                              { value: 'false', label: 'Sadece Pasif', icon: <ShieldOff className="w-3.5 h-3.5 dark:text-amber-400 text-amber-600" /> },
                            ].map(option => (
                              <button
                                key={option.value}
                                onClick={() => {
                                  setTempFilters(prev => ({ ...prev, isActive: option.value }));
                                  setShowStatusDropdown(false);
                                }}
                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                                  tempFilters.isActive === option.value ? 'dark:bg-white/10 bg-black/10' : ''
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
                      <button
                        type="button"
                        onClick={() => setShowSortDropdown(!showSortDropdown)}
                        className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-3 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center justify-between"
                      >
                        <span>{sortLabels[tempFilters.sort] || 'Sıralama'}</span>
                        <ChevronDown className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                      </button>
                      {showSortDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowSortDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto p-1 max-h-48">
                            {Object.entries(sortLabels).map(([key, label]) => (
                              <button
                                key={key}
                                onClick={() => {
                                  setTempFilters(prev => ({ ...prev, sort: key }));
                                  setShowSortDropdown(false);
                                }}
                                className={`w-full px-3 py-2 text-left rounded-lg transition-all text-sm ${
                                  tempFilters.sort === key ? 'dark:bg-white/10 bg-black/10 font-bold' : 'hover:bg-black/5 dark:hover:bg-white/5'
                                }`}
                              >
                                {label}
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
        {(activeFilterCount > 0 || filters.sort !== 'order-asc') && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t dark:border-white/5 border-black/5">
            {filters.category && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Layers className="w-3 h-3" />
                {categoryLabels[filters.category] || filters.category}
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
            {filters.isPinned && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Pin className="w-3 h-3" />
                {filters.isPinned === 'true' ? 'Sabit Görevler' : 'Rastgele Havuz'}
                <button
                  onClick={() => {
                    setFilters(prev => ({ ...prev, isPinned: '' }));
                    setTempFilters(prev => ({ ...prev, isPinned: '' }));
                  }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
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
            {filters.sort !== 'order-asc' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <ArrowUpDown className="w-3 h-3" />
                {sortLabels[filters.sort]}
                <button
                  onClick={() => {
                    setFilters(prev => ({ ...prev, sort: 'order-asc' }));
                    setTempFilters(prev => ({ ...prev, sort: 'order-asc' }));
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

      {/* Task List Container */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 text-sm">Görevler yükleniyor...</p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Görev bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                Filtrelerinizi değiştirerek tekrar deneyin
              </p>
            </div>
          </div>
        ) : (
          <>
            <ScrollArea className="h-[600px] w-full">
              <div className="p-2 space-y-1 min-w-[700px]">
                {paginatedTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`flex items-center gap-4 p-3.5 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 ${
                      task.selected ? 'dark:bg-blue-500/10 bg-blue-50' : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <button
                      onClick={() => handleSelectTask(task.id)}
                      className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                        task.selected
                          ? 'bg-blue-600 border-blue-600'
                          : 'dark:border-neutral-600 border-neutral-300 hover:dark:border-neutral-400 hover:border-neutral-400'
                      }`}
                    >
                      {task.selected && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>

                    {/* Task Icon */}
                    <div
                      className={`flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center ${
                        task.isPinned
                          ? 'dark:bg-blue-500/15 bg-blue-100 text-blue-600 dark:text-blue-400'
                          : 'dark:bg-purple-500/15 bg-purple-100 text-purple-600 dark:text-purple-400'
                      }`}
                    >
                      <DynamicTaskIcon name={task.icon} size={20} />
                    </div>

                    {/* Task Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium dark:text-white text-neutral-900 text-sm">
                          {task.title}
                        </span>
                        <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 text-xs font-bold">
                          +{task.points} XP
                        </Badge>
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded-full dark:bg-white/10 bg-black/5 dark:text-neutral-400 text-neutral-600 font-bold">
                          {task.taskKey}
                        </span>
                        {task.isPinned ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700">
                            <Pin className="w-3 h-3" /> Sabit
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-purple-500/15 bg-purple-100 dark:text-purple-400 text-purple-700">
                            <Compass className="w-3 h-3" /> Havuz
                          </span>
                        )}
                        {!task.isActive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700">
                            <XCircle className="w-3 h-3" /> Pasif
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 mt-1 text-xs dark:text-neutral-400 text-neutral-500 flex-wrap">
                        {task.description && (
                          <span className="truncate max-w-[280px]">
                            {task.description}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Target className="w-3 h-3" /> Hedef: {task.target} kez
                        </span>
                        <span className="flex items-center gap-1">
                          <ExternalLink className="w-3 h-3" /> {task.actionUrl}
                        </span>
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(task.createdAt).toLocaleDateString('tr-TR')}
                        </span>
                      </div>
                    </div>

                    {/* Actions Group */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {/* Toggle Pinned */}
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleTogglePinned(task)}
                        className={`h-8 px-2.5 rounded-xl border-2 text-xs font-semibold transition-all ${
                          task.isPinned
                            ? 'dark:bg-blue-500/15 dark:text-blue-400 bg-blue-100 text-blue-700 border-blue-500/30'
                            : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-neutral-400 text-neutral-600'
                        }`}
                        title={task.isPinned ? 'Sabit görevden çıkar' : 'Sabit görev yap'}
                      >
                        <Pin className="w-3 h-3 mr-1" />
                        {task.isPinned ? 'Sabit' : 'Havuzda'}
                      </Button>

                      {/* Toggle Active */}
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleToggleActive(task)}
                        className={`h-8 px-2.5 rounded-xl border-2 text-xs font-semibold transition-all ${
                          task.isActive
                            ? 'dark:bg-emerald-500/15 dark:text-emerald-400 bg-emerald-100 text-emerald-700 border-emerald-500/30'
                            : 'dark:bg-red-500/15 dark:text-red-400 bg-red-100 text-red-700 border-red-500/30'
                        }`}
                        title={task.isActive ? 'Pasife al' : 'Aktif et'}
                      >
                        {task.isActive ? (
                          <CheckCircle className="w-3 h-3 mr-1" />
                        ) : (
                          <XCircle className="w-3 h-3 mr-1" />
                        )}
                        {task.isActive ? 'Aktif' : 'Pasif'}
                      </Button>

                      {/* Edit Button */}
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => openEditModal(task)}
                        className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5 flex-shrink-0"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Düzenle
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
            <AdminPagination
              page={page}
              setPage={setPage}
              totalCount={filteredTasks.length}
              itemsPerPage={ITEMS_PER_PAGE}
              unitName="görev"
            />
          </>
        )}
      </div>

      {/* Add / Edit Task Modal matching Badges Modal Pattern */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto" onClick={closeModal}>
          <div
            className="dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10 rounded-3xl max-w-lg w-full mx-auto shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header with Gradient */}
            <div className={`relative p-6 pb-5 flex-shrink-0 ${editingTask ? 'bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent' : 'bg-gradient-to-br from-blue-500/10 via-indigo-500/5 to-transparent'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-2xl ${editingTask ? 'bg-amber-500/20' : 'bg-blue-500/20'} backdrop-blur flex items-center justify-center shadow-inner`}>
                    {editingTask ? (
                      <Pencil className="w-5 h-5 dark:text-amber-300 text-amber-600" />
                    ) : (
                      <Plus className="w-5 h-5 dark:text-blue-300 text-blue-600" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold dark:text-white text-neutral-900">
                      {editingTask ? 'Görevi Düzenle' : 'Yeni Görev'}
                    </h3>
                    <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-0.5">
                      {editingTask ? 'Mevcut görev bilgilerini güncelleyin' : 'Yeni bir günlük görev tanımlayın'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeModal}
                  className="w-9 h-9 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 dark:hover:bg-white/10 hover:bg-black/10 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleModalSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Action Trigger Selector */}
              <div className="space-y-1.5 p-3 rounded-2xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold dark:text-white text-neutral-900 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-blue-500" />
                    Tetikleyici Aksiyon (Ne yapılınca tamamlansın?)
                  </Label>
                  <span className="text-[10px] text-blue-500 font-medium">Otomatik Doldurur</span>
                </div>
                <select
                  value={formData.taskKey}
                  onChange={(e) => handleActionTriggerChange(e.target.value)}
                  disabled={!!editingTask}
                  className="w-full h-10 px-3 rounded-xl dark:bg-neutral-800 bg-white border-2 dark:border-white/10 border-black/10 text-xs font-bold dark:text-white text-neutral-900 outline-none"
                >
                  {TRIGGER_GROUPS.map((group) => (
                    <optgroup
                      key={group.title}
                      label={group.title}
                      className="font-bold text-blue-600 dark:text-blue-400 bg-neutral-100 dark:bg-neutral-800 py-1"
                    >
                      {group.options.map((opt) => (
                        <option
                          key={opt.key}
                          value={opt.key}
                          className="font-medium text-neutral-900 dark:text-neutral-100 bg-white dark:bg-neutral-900 py-1"
                        >
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <p className="text-[11px] dark:text-neutral-400 text-neutral-500">
                  Kullanıcı sitede bu aksiyonu gerçekleştirdiğinde görev otomatik olarak sayılır.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Task Key (ReadOnly representation) */}
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
                    Görev Kodu (Key)
                  </Label>
                  <Input
                    value={formData.taskKey}
                    readOnly
                    className="h-10 rounded-xl font-mono uppercase text-xs dark:bg-white/5 bg-black/5 border-2 dark:border-white/10 border-black/10 opacity-80 cursor-not-allowed font-bold"
                  />
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
                    Kategori *
                  </Label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl dark:bg-neutral-800 bg-neutral-100 border-2 dark:border-white/5 border-black/5 text-xs font-medium dark:text-white text-neutral-900"
                  >
                    {CATEGORIES.map(c => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Title */}
              <div className="space-y-1.5">
                <Label className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
                  Görev Başlığı *
                </Label>
                <Input
                  placeholder="Örn: Toplulukta Gönderi Paylaş"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  required
                  className="h-10 rounded-xl text-sm dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
                  Açıklama *
                </Label>
                <textarea
                  placeholder="Görevin detaylarını yazın..."
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={2}
                  required
                  className="w-full p-3 rounded-xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 text-xs resize-none dark:text-white text-neutral-900"
                />
              </div>

              {/* Points & Target */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
                    Kazanılacak XP *
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    max={500}
                    value={formData.points}
                    onChange={(e) => setFormData(prev => ({ ...prev, points: parseInt(e.target.value, 10) || 10 }))}
                    required
                    className="h-10 rounded-xl text-sm font-bold dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
                    Hedef Sayısı (Kaç kez yapılmalı?) *
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    max={50}
                    value={formData.target}
                    onChange={(e) => setFormData(prev => ({ ...prev, target: parseInt(e.target.value, 10) || 1 }))}
                    required
                    className="h-10 rounded-xl text-sm font-bold dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10"
                  />
                </div>
              </div>

              {/* Action URL & Action Label */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
                    Yönlendirme Linki
                  </Label>
                  <Input
                    placeholder="/topluluk, /quiz, /harita"
                    value={formData.actionUrl}
                    onChange={(e) => setFormData(prev => ({ ...prev, actionUrl: e.target.value }))}
                    className="h-10 rounded-xl text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
                    Buton Metni
                  </Label>
                  <Input
                    placeholder="Quize Başla, Gönderi Yaz"
                    value={formData.actionLabel}
                    onChange={(e) => setFormData(prev => ({ ...prev, actionLabel: e.target.value }))}
                    className="h-10 rounded-xl text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10"
                  />
                </div>
              </div>

              {/* Icon Picker */}
              <div className="space-y-1.5">
                <Label className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
                  İkon Seçimi
                </Label>
                <div className="flex items-center gap-2 flex-wrap">
                  {AVAILABLE_ICONS.map((item) => {
                    const IconComp = item.icon;
                    const isSelected = formData.icon === item.name;
                    return (
                      <button
                        type="button"
                        key={item.name}
                        onClick={() => setFormData(prev => ({ ...prev, icon: item.name }))}
                        className={`p-2 rounded-xl border-2 flex items-center gap-1.5 transition-all text-xs ${
                          isSelected
                            ? 'dark:bg-blue-500/20 bg-blue-100 text-blue-600 dark:text-blue-400 border-blue-500/40 font-bold'
                            : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-neutral-400 text-neutral-600 hover:border-black/10 dark:hover:border-white/10'
                        }`}
                      >
                        <IconComp size={15} />
                        <span className="text-[11px]">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Toggles: isPinned & isActive */}
              <div className="grid grid-cols-2 gap-4 pt-2 border-t dark:border-white/5 border-black/5">
                <label className="flex items-center gap-3 cursor-pointer p-3 rounded-2xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <input
                    type="checkbox"
                    checked={formData.isPinned}
                    onChange={(e) => setFormData(prev => ({ ...prev, isPinned: e.target.checked }))}
                    className="h-4 w-4 rounded text-blue-600"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold flex items-center gap-1 dark:text-white text-neutral-900">
                      <Pin className="w-3 h-3 text-blue-500" />
                      Sabit Görev (Ana Görev)
                    </span>
                    <span className="text-[10px] dark:text-neutral-400 text-neutral-500">
                      Her gün herkese atanır (Maks 2)
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer p-3 rounded-2xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                    className="h-4 w-4 rounded text-blue-600"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold flex items-center gap-1 dark:text-white text-neutral-900">
                      <CheckCircle className="w-3 h-3 text-emerald-500" />
                      Aktif Durum
                    </span>
                    <span className="text-[10px] dark:text-neutral-400 text-neutral-500">
                      Havuzda kullanılabilir
                    </span>
                  </div>
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="default"
                  onClick={closeModal}
                  className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 text-xs"
                >
                  İptal
                </Button>
                <Button
                  type="submit"
                  disabled={modalLoading}
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-medium hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  {modalLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  {editingTask ? 'Kaydet' : 'Oluştur'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
