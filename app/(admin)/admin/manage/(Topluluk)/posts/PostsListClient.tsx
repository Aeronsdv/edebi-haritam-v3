'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import BackButton from '@/components/BackButton';
import AdminPagination from '@/components/admin/AdminPagination';
import { useToast } from '@/components/ui/use-toast';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Search,
  X,
  RefreshCw,
  Trash2,
  Pencil,
  Eye,
  CheckSquare,
  SlidersHorizontal,
  ChevronDown,
  MessageSquare,
  Share2,
  Heart,
  Bookmark,
  Sparkles,
  BarChart3,
  Calendar,
  User,
  Users,
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  Shield,
  BadgeCheck,
  Image as ImageIcon,
  BookOpen,
  Tag,
  Radio,
  Clock,
  MessageCircle,
  Activity,
  Layers,
  ArrowUpDown,
  Filter,
  Check,
} from 'lucide-react';
import { AdminPostItem, AdminPostUser } from './page';
import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';

interface FilterState {
  category: string;
  type: string;
  authorId: string;
  clubId: string;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = {
  category: '',
  type: '',
  authorId: '',
  clubId: '',
  sort: 'date-desc',
};

const ITEMS_PER_PAGE = 20;

const CATEGORY_LABELS: Record<string, { label: string; badge: string; color: string }> = {
  KESFET: {
    label: 'Keşfet',
    badge: 'dark:bg-blue-500/20 bg-blue-100 dark:text-blue-300 text-blue-700 border-blue-300 dark:border-blue-500/30 font-medium',
    color: 'text-blue-500',
  },
  DUYURU: {
    label: 'Duyuru',
    badge: 'dark:bg-amber-500/20 bg-amber-100 dark:text-amber-300 text-amber-700 border-amber-300 dark:border-amber-500/30 font-medium',
    color: 'text-amber-500',
  },
  PROJE: {
    label: 'Proje',
    badge: 'dark:bg-emerald-500/20 bg-emerald-100 dark:text-emerald-300 text-emerald-700 border-emerald-300 dark:border-emerald-500/30 font-medium',
    color: 'text-emerald-500',
  },
};

const SORT_OPTIONS = [
  { value: 'date-desc', label: 'Tarihe Göre (Yeni Önce)', icon: ArrowUpDown },
  { value: 'date-asc', label: 'Tarihe Göre (Eski Önce)', icon: ArrowUpDown },
  { value: 'likes-desc', label: 'En Çok Beğenilen', icon: Heart },
  { value: 'comments-desc', label: 'En Çok Yorum Alan', icon: MessageCircle },
  { value: 'views-desc', label: 'En Çok Görüntülenen', icon: Eye },
  { value: 'reposts-desc', label: 'En Çok Repost Edilen', icon: Share2 },
];

const TYPE_OPTIONS = [
  { value: '', label: 'Tüm İçerik Türleri', icon: Layers },
  { value: 'poll', label: 'Sadece Anketli', icon: Radio },
  { value: 'image', label: 'Sadece Resimli', icon: ImageIcon },
  { value: 'work', label: 'Sadece Eser Ekli', icon: BookOpen },
  { value: 'club', label: 'Sadece Kulüp Bağlantılı', icon: Users },
  { value: 'repost', label: 'Sadece Repostlar', icon: Share2 },
];

export default function PostsListClient({ initialPosts }: { initialPosts: AdminPostItem[] }) {
  const router = useRouter();
  const { toast } = useToast();

  const [posts, setPosts] = useState<AdminPostItem[]>(initialPosts);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Persisted state
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_posts_page', 1);
  const [search, setSearch, resetSearch] = usePersistedState<string>('admin_manage_posts_search', '');
  const [tempSearch, setTempSearch] = useState(search);

  // Filters
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
    'admin_manage_posts_filters',
    DEFAULT_FILTERS
  );
  const [tempFilters, setTempFilters] = useState<FilterState>(filters);
  const [showFilters, setShowFilters] = useState(false);

  // Dropdowns inside filter popover
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [showAuthorDropdown, setShowAuthorDropdown] = useState(false);
  const [showClubDropdown, setShowClubDropdown] = useState(false);
  const [authorSearchQuery, setAuthorSearchQuery] = useState('');

  // Selection
  const [selectAll, setSelectAll] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [showBatchDeleteDialog, setShowBatchDeleteDialog] = useState(false);

  // Modals
  const [viewPost, setViewPost] = useState<AdminPostItem | null>(null);
  const [inspectTab, setInspectTab] = useState<'details' | 'likes' | 'comments' | 'reposts' | 'bookmarks' | 'views'>('details');
  const [userTabSearch, setUserTabSearch] = useState('');

  const [editPost, setEditPost] = useState<AdminPostItem | null>(null);
  const [editForm, setEditForm] = useState({ content: '', category: 'KESFET' });
  const [isEditLoading, setIsEditLoading] = useState(false);

  const [deleteTargetPost, setDeleteTargetPost] = useState<AdminPostItem | null>(null);
  const [isSingleDeleteLoading, setIsSingleDeleteLoading] = useState(false);

  // Debounce search
  useSkipFirstEffect(() => {
    const timer = setTimeout(() => {
      setSearch(tempSearch);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [tempSearch]);

  // Unique Authors and Clubs
  const uniqueAuthors = useMemo(() => {
    const map = new Map<string, AdminPostUser>();
    posts.forEach((p) => {
      if (p.author && !map.has(p.author.id)) {
        map.set(p.author.id, p.author);
      }
    });
    return Array.from(map.values()).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [posts]);

  const uniqueClubs = useMemo(() => {
    const map = new Map<string, { id: string; name: string; logo: string | null }>();
    posts.forEach((p) => {
      if (p.club && !map.has(p.club.id)) {
        map.set(p.club.id, p.club);
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [posts]);

  // Filter and Sort
  const filteredPosts = useMemo(() => {
    return posts
      .filter((post) => {
        if (search) {
          const q = search.toLowerCase();
          const matchText = post.content.toLowerCase().includes(q);
          const matchAuthor =
            (post.author?.name && post.author.name.toLowerCase().includes(q)) ||
            (post.author?.email && post.author.email.toLowerCase().includes(q));
          const matchTag = post.tags?.some((t) => t.tag.name.toLowerCase().includes(q));
          const matchClub = post.club?.name.toLowerCase().includes(q);
          const matchWork =
            (post.attachedWork?.title && post.attachedWork.title.toLowerCase().includes(q)) ||
            (post.attachedEntry?.title && post.attachedEntry.title.toLowerCase().includes(q));

          if (!matchText && !matchAuthor && !matchTag && !matchClub && !matchWork) {
            return false;
          }
        }

        if (filters.category && post.category !== filters.category) return false;

        if (filters.type === 'poll' && !post.poll) return false;
        if (filters.type === 'image' && !post.image) return false;
        if (filters.type === 'work' && !post.attachedWork && !post.attachedEntry) return false;
        if (filters.type === 'club' && !post.clubId) return false;
        if (filters.type === 'repost' && !post.repostOfId) return false;

        if (filters.authorId && post.authorId !== filters.authorId) return false;
        if (filters.clubId && post.clubId !== filters.clubId) return false;

        return true;
      })
      .sort((a, b) => {
        switch (filters.sort) {
          case 'date-asc':
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          case 'likes-desc':
            return (b.likes?.length || b._count.likes) - (a.likes?.length || a._count.likes);
          case 'comments-desc':
            return (b.comments?.length || b._count.comments) - (a.comments?.length || a._count.comments);
          case 'views-desc':
            return (b.views || 0) - (a.views || 0);
          case 'reposts-desc':
            return (b.reposts?.length || b._count.reposts) - (a.reposts?.length || a._count.reposts);
          case 'date-desc':
          default:
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
      });
  }, [posts, search, filters]);

  const paginatedPosts = useMemo(() => {
    const start = (page - 1) * ITEMS_PER_PAGE;
    return filteredPosts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredPosts, page]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.category) count++;
    if (filters.type) count++;
    if (filters.authorId) count++;
    if (filters.clubId) count++;
    if (filters.sort !== 'date-desc') count++;
    return count;
  }, [filters]);

  // Fetch / Refresh data
  const fetchPosts = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const res = await fetch('/api/admin/posts');
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
        if (isRefresh) {
          toast({
            title: 'Yenilendi',
            description: 'Gönderi listesi başarıyla güncellendi.',
          });
        }
      } else {
        throw new Error('Gönderiler yüklenemedi');
      }
    } catch (err: any) {
      toast({
        title: 'Hata',
        description: err.message || 'Veriler alınırken bir sorun oluştu.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  // Selection handlers
  const handleSelectPost = (id: string) => {
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id];
      setSelectAll(next.length === paginatedPosts.length && paginatedPosts.length > 0);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedIds([]);
      setSelectAll(false);
    } else {
      setSelectedIds(paginatedPosts.map((p) => p.id));
      setSelectAll(true);
    }
  };

  // Filter application
  const applyFilters = () => {
    setFilters({ ...tempFilters });
    setPage(1);
    setShowFilters(false);
    setSelectAll(false);
    setSelectedIds([]);
  };

  const resetFilters = () => {
    setTempFilters(DEFAULT_FILTERS);
    resetPersistedFilters();
    setAuthorSearchQuery('');
    resetPage();
    setSelectAll(false);
    setSelectedIds([]);
  };

  // Single Delete
  const handleDeleteSingle = async () => {
    if (!deleteTargetPost) return;
    setIsSingleDeleteLoading(true);
    try {
      const res = await fetch(`/api/admin/posts/${deleteTargetPost.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gönderi silinemedi.');

      toast({
        title: 'Başarılı',
        description: 'Gönderi başarıyla silindi.',
      });

      setPosts((prev) => prev.filter((p) => p.id !== deleteTargetPost.id));
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTargetPost.id));
      setDeleteTargetPost(null);
      if (viewPost?.id === deleteTargetPost.id) setViewPost(null);
    } catch (err: any) {
      toast({
        title: 'Hata',
        description: err.message || 'Silme işlemi sırasında hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setIsSingleDeleteLoading(false);
    }
  };

  // Bulk Delete
  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setIsDeleteLoading(true);
    try {
      const res = await fetch('/api/admin/posts', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postIds: selectedIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gönderiler silinemedi.');

      toast({
        title: 'Başarılı',
        description: `${selectedIds.length} adet gönderi başarıyla silindi.`,
      });

      setPosts((prev) => prev.filter((p) => !selectedIds.includes(p.id)));
      setSelectedIds([]);
      setSelectAll(false);
      setShowBatchDeleteDialog(false);
    } catch (err: any) {
      toast({
        title: 'Hata',
        description: err.message || 'Toplu silme hatası oluştu.',
        variant: 'destructive',
      });
    } finally {
      setIsDeleteLoading(false);
    }
  };

  // Edit Post
  const handleOpenEdit = (post: AdminPostItem) => {
    setEditPost(post);
    setEditForm({
      content: post.content,
      category: post.category,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPost) return;
    if (!editForm.content.trim()) {
      toast({
        title: 'Uyarı',
        description: 'Gönderi içeriği boş bırakılamaz.',
        variant: 'destructive',
      });
      return;
    }

    setIsEditLoading(true);
    try {
      const res = await fetch(`/api/admin/posts/${editPost.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gönderi güncellenemedi.');

      toast({
        title: 'Başarılı',
        description: 'Gönderi başarıyla güncellendi.',
      });

      setPosts((prev) =>
        prev.map((p) =>
          p.id === editPost.id
            ? {
                ...p,
                content: editForm.content.trim(),
                category: editForm.category,
                updatedAt: new Date().toISOString(),
              }
            : p
        )
      );

      if (viewPost?.id === editPost.id) {
        setViewPost((prev) =>
          prev
            ? {
                ...prev,
                content: editForm.content.trim(),
                category: editForm.category,
                updatedAt: new Date().toISOString(),
              }
            : null
        );
      }

      setEditPost(null);
    } catch (err: any) {
      toast({
        title: 'Hata',
        description: err.message || 'Güncelleme yapılırken hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setIsEditLoading(false);
    }
  };

  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  // Stats
  const totalCount = posts.length;
  const totalInteractions = posts.reduce(
    (sum, p) => sum + (p.likes?.length || p._count.likes) + (p.comments?.length || p._count.comments) + (p.reposts?.length || p._count.reposts),
    0
  );
  const totalViews = posts.reduce((sum, p) => sum + (p.views || 0), 0);
  const selectedCount = selectedIds.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Topluluk Gönderileri
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Gönderileri yönetin, filtreleyin, etkileşimde bulunan kullanıcıları inceleyin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="default"
            size="sm"
            onClick={() => fetchPosts(true)}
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
              onClick={() => setShowBatchDeleteDialog(true)}
              disabled={isDeleteLoading}
              className="dark:bg-red-500/20 border-2 dark:hover:bg-red-500/20 bg-red-200 dark:border-red-500/20 border-red-300 dark:text-red-400 text-red-700 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {isDeleteLoading ? 'Siliniyor...' : `Sil (${selectedCount})`}
            </Button>
          )}

          <Link href="/topluluk" target="_blank">
            <Button
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              Toplulukta Gör
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats 3-Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {/* Toplam Gönderi (Mavi) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <MessageSquare className="w-6 h-6 dark:text-blue-200 text-blue-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Gönderi</div>
                <div className="text-2xl font-semibold dark:text-white">{totalCount}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Toplam Etkileşim (Mor) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-purple-500/20 dark:via-violet-500/10 dark:to-transparent from-purple-200 to-violet-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Heart className="w-6 h-6 dark:text-purple-200 text-purple-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Etkileşim</div>
              <div className="text-2xl font-semibold dark:text-white">{totalInteractions}</div>
            </div>
          </div>
        </div>

        {/* Görüntülenme / Seçili (Turuncu) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-orange-500/20 dark:via-amber-500/10 dark:to-transparent from-orange-200 to-amber-100" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <BarChart3 className="w-6 h-6 dark:text-orange-200 text-orange-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">
                  {selectedCount > 0 ? 'Seçili Gönderi' : 'Okunma'}
                </div>
                <div className="text-2xl font-semibold dark:text-white">
                  {selectedCount > 0 ? selectedCount : totalViews}
                </div>
              </div>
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
              placeholder="Gönderi ara (metin, yazar, e-posta, etiket, kulüp)..."
              value={tempSearch}
              onChange={(e) => setTempSearch(e.target.value)}
              className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
            />
            {tempSearch && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
                onClick={() => {
                  setTempSearch('');
                  setSearch('');
                }}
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
              <PopoverContent
                className="w-84 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-4 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100 space-y-4"
                align="end"
              >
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
                    <Tag className="w-4 h-4" />
                    Kategori
                  </Label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                      className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-3 text-sm text-left flex items-center justify-between transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                    >
                      <span>
                        {tempFilters.category === ''
                          ? 'Tüm Kategoriler'
                          : CATEGORY_LABELS[tempFilters.category]?.label || tempFilters.category}
                      </span>
                      <ChevronDown className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                    </button>
                    {showCategoryDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowCategoryDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1.5 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-60 p-1 space-y-0.5 animate-in fade-in slide-in-from-top-1 duration-100">
                          {[
                            { value: '', label: 'Tüm Kategoriler' },
                            { value: 'KESFET', label: 'Keşfet' },
                            { value: 'DUYURU', label: 'Duyuru' },
                            { value: 'PROJE', label: 'Proje' },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setTempFilters((prev) => ({ ...prev, category: opt.value }));
                                setShowCategoryDropdown(false);
                              }}
                              className={`w-full px-3 py-2 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 flex items-center justify-between text-sm transition-all ${
                                tempFilters.category === opt.value ? 'dark:bg-white/10 bg-black/10 font-semibold' : ''
                              }`}
                            >
                              <span>{opt.label}</span>
                              {tempFilters.category === opt.value && <Check className="w-4 h-4 text-blue-500" />}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Yazar / Kullanıcı Filtresi */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Yazar / Kullanıcı
                  </Label>
                  <div className="relative">
                    <Input
                      placeholder="Kullanıcı ara..."
                      value={
                        tempFilters.authorId
                          ? uniqueAuthors.find((a) => a.id === tempFilters.authorId)?.name || 'Seçili Kullanıcı'
                          : authorSearchQuery
                      }
                      onChange={(e) => {
                        setAuthorSearchQuery(e.target.value);
                        setTempFilters((prev) => ({ ...prev, authorId: '' }));
                        setShowAuthorDropdown(true);
                      }}
                      onFocus={() => setShowAuthorDropdown(true)}
                      className="pr-8 h-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl text-sm"
                    />
                    {tempFilters.authorId || authorSearchQuery ? (
                      <button
                        type="button"
                        onClick={() => {
                          setTempFilters((prev) => ({ ...prev, authorId: '' }));
                          setAuthorSearchQuery('');
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 hover:dark:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <ChevronDown
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 cursor-pointer"
                        onClick={() => setShowAuthorDropdown(!showAuthorDropdown)}
                      />
                    )}

                    {showAuthorDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowAuthorDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1.5 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-52 p-1 space-y-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setTempFilters((prev) => ({ ...prev, authorId: '' }));
                              setAuthorSearchQuery('');
                              setShowAuthorDropdown(false);
                            }}
                            className={`w-full px-3 py-2 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 text-sm ${
                              !tempFilters.authorId ? 'dark:bg-white/10 bg-black/10 font-semibold' : ''
                            }`}
                          >
                            Tüm Kullanıcılar
                          </button>
                          {uniqueAuthors
                            .filter(
                              (a) =>
                                !authorSearchQuery ||
                                a.name?.toLowerCase().includes(authorSearchQuery.toLowerCase()) ||
                                a.email?.toLowerCase().includes(authorSearchQuery.toLowerCase())
                            )
                            .map((author) => (
                              <button
                                key={author.id}
                                type="button"
                                onClick={() => {
                                  setTempFilters((prev) => ({ ...prev, authorId: author.id }));
                                  setAuthorSearchQuery('');
                                  setShowAuthorDropdown(false);
                                }}
                                className={`w-full px-3 py-2 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2 text-sm ${
                                  tempFilters.authorId === author.id ? 'dark:bg-blue-500/20 bg-blue-100 font-semibold' : ''
                                }`}
                              >
                                {author.image ? (
                                  <Image
                                    src={author.image}
                                    alt={author.name || ''}
                                    width={20}
                                    height={20}
                                    className="rounded-full w-5 h-5 object-cover"
                                  />
                                ) : (
                                  <div className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-500 flex items-center justify-center text-[10px] font-bold">
                                    {author.name?.charAt(0) || 'U'}
                                  </div>
                                )}
                                <span className="truncate">{author.name || 'İsimsiz'}</span>
                              </button>
                            ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* İçerik Türü */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    İçerik Türü
                  </Label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowTypeDropdown(!showTypeDropdown)}
                      className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-3 text-sm text-left flex items-center justify-between transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                    >
                      <span>{TYPE_OPTIONS.find((t) => t.value === tempFilters.type)?.label || 'Tüm Türler'}</span>
                      <ChevronDown className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                    </button>
                    {showTypeDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowTypeDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1.5 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-60 p-1 space-y-0.5">
                          {TYPE_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setTempFilters((prev) => ({ ...prev, type: opt.value }));
                                setShowTypeDropdown(false);
                              }}
                              className={`w-full px-3 py-2 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 flex items-center justify-between text-sm ${
                                tempFilters.type === opt.value ? 'dark:bg-white/10 bg-black/10 font-semibold' : ''
                              }`}
                            >
                              <span>{opt.label}</span>
                              {tempFilters.type === opt.value && <Check className="w-4 h-4 text-blue-500" />}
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
                      className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-3 text-sm text-left flex items-center justify-between transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                    >
                      <span>{SORT_OPTIONS.find((s) => s.value === tempFilters.sort)?.label || 'Tarihe Göre (Yeni Önce)'}</span>
                      <ChevronDown className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                    </button>
                    {showSortDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowSortDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1.5 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-60 p-1 space-y-0.5">
                          {SORT_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setTempFilters((prev) => ({ ...prev, sort: opt.value }));
                                setShowSortDropdown(false);
                              }}
                              className={`w-full px-3 py-2 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 flex items-center justify-between text-sm ${
                                tempFilters.sort === opt.value ? 'dark:bg-white/10 bg-black/10 font-semibold' : ''
                              }`}
                            >
                              <span>{opt.label}</span>
                              {tempFilters.sort === opt.value && <Check className="w-4 h-4 text-blue-500" />}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <Button
                  onClick={applyFilters}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  Filtreleri Uygula
                </Button>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Active Filter Pills Bar */}
        {(activeFilterCount > 0 || filters.sort !== 'date-desc') && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t dark:border-white/5 border-black/5">
            {filters.category && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Tag className="w-3 h-3" />
                {CATEGORY_LABELS[filters.category]?.label || filters.category}
                <button
                  onClick={() => {
                    setFilters((prev) => ({ ...prev, category: '' }));
                    setTempFilters((prev) => ({ ...prev, category: '' }));
                  }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {filters.authorId && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <User className="w-3 h-3" />
                {uniqueAuthors.find((a) => a.id === filters.authorId)?.name || 'Kullanıcı'}
                <button
                  onClick={() => {
                    setFilters((prev) => ({ ...prev, authorId: '' }));
                    setTempFilters((prev) => ({ ...prev, authorId: '' }));
                  }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {filters.type && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Sparkles className="w-3 h-3" />
                {TYPE_OPTIONS.find((t) => t.value === filters.type)?.label || filters.type}
                <button
                  onClick={() => {
                    setFilters((prev) => ({ ...prev, type: '' }));
                    setTempFilters((prev) => ({ ...prev, type: '' }));
                  }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {filters.sort !== 'date-desc' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <ArrowUpDown className="w-3 h-3" />
                {SORT_OPTIONS.find((s) => s.value === filters.sort)?.label || filters.sort}
                <button
                  onClick={() => {
                    setFilters((prev) => ({ ...prev, sort: 'date-desc' }));
                    setTempFilters((prev) => ({ ...prev, sort: 'date-desc' }));
                  }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Main Posts List View (Consistent with other admin manage pages) */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <RefreshCw className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 text-sm">Gönderiler yükleniyor...</p>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Gönderi bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                Arama kriterlerinizi veya filtrelerinizi değiştirerek tekrar deneyin.
              </p>
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[650px] w-full">
            <div className="p-3 space-y-1.5 min-w-[700px]">
              {paginatedPosts.map((post) => {
                const isSelected = selectedIds.includes(post.id);
                const categoryConfig = CATEGORY_LABELS[post.category] || CATEGORY_LABELS.KESFET;

                return (
                  <div
                    key={post.id}
                    className={`flex items-center gap-4 p-3.5 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 border border-transparent ${
                      isSelected ? 'dark:bg-blue-500/10 bg-blue-50 !border-blue-500/30' : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <button
                      type="button"
                      onClick={() => handleSelectPost(post.id)}
                      className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'dark:border-neutral-600 border-neutral-300 hover:dark:border-neutral-400 hover:border-neutral-400'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>

                    {/* Author Avatar */}
                    <div className="flex-shrink-0 w-11 h-11 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center overflow-hidden border dark:border-white/10 border-black/10">
                      {post.author?.image ? (
                        <Image
                          src={post.author.image}
                          alt={post.author.name || ''}
                          width={44}
                          height={44}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-semibold dark:text-neutral-300 text-neutral-600">
                          {post.author?.name?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      )}
                    </div>

                    {/* Post & Author Details */}
                    <div className="flex-1 min-w-0">
                      {/* Top row */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium dark:text-white text-neutral-900 text-sm">
                          {post.author?.name || 'İsimsiz Kullanıcı'}
                        </span>

                        {post.author?.isAdmin && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-400">
                            <Shield className="w-2.5 h-2.5" /> Admin
                          </span>
                        )}

                        {post.author?.verified && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/20 text-blue-600 dark:text-blue-400">
                            <BadgeCheck className="w-2.5 h-2.5" /> Onaylı
                          </span>
                        )}

                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${categoryConfig.badge}`}>
                          {categoryConfig.label}
                        </span>

                        {/* Attachments Pills */}
                        {post.poll && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700">
                            <Radio className="w-3 h-3" /> Anket ({post.poll.options?.length || 0})
                          </span>
                        )}

                        {post.image && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium dark:bg-orange-500/15 bg-orange-100 dark:text-orange-400 text-orange-700">
                            <ImageIcon className="w-3 h-3" /> Resim
                          </span>
                        )}

                        {post.attachedWork && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700">
                            <BookOpen className="w-3 h-3" /> Eser
                          </span>
                        )}

                        {post.club && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium dark:bg-emerald-500/15 bg-emerald-100 dark:text-emerald-400 text-emerald-700">
                            <Users className="w-3 h-3" /> {post.club.name}
                          </span>
                        )}
                      </div>

                      {/* Content Snippet */}
                      <p className="text-xs dark:text-neutral-300 text-neutral-700 mt-1 line-clamp-1">
                        {post.content}
                      </p>

                      {/* Bottom Meta & Metrics */}
                      <div className="flex items-center gap-4 mt-1.5 text-xs dark:text-neutral-500 text-neutral-400 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5 text-blue-400" />
                          {post.views || 0}
                        </span>

                        <span className="flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5 text-purple-400" />
                          {post.likes?.length || post._count.likes}
                        </span>

                        <span className="flex items-center gap-1">
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                          {post.comments?.length || post._count.comments}
                        </span>

                        <span className="flex items-center gap-1">
                          <Share2 className="w-3.5 h-3.5 text-amber-400" />
                          {post.reposts?.length || post._count.reposts}
                        </span>

                        <span className="flex items-center gap-1">
                          <Bookmark className="w-3.5 h-3.5 text-orange-400" />
                          {post.bookmarks?.length || post._count.bookmarks}
                        </span>

                        <span className="ml-auto text-[11px] dark:text-neutral-500 text-neutral-400">
                          {formatDate(post.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons (Consistent with other admin pages) */}
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          setViewPost(post);
                          setInspectTab('details');
                          setUserTabSearch('');
                        }}
                        className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5 h-9 px-3.5 text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        İncele
                      </Button>

                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => setDeleteTargetPost(post)}
                        className="rounded-xl dark:bg-red-500/15 bg-red-100 border-2 dark:border-red-500/20 border-red-300 dark:text-red-400 text-red-700 hover:scale-105 active:scale-95 transition-all h-9 px-2.5"
                        title="Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}

        <AdminPagination
          page={page}
          setPage={setPage}
          totalCount={filteredPosts.length}
          itemsPerPage={ITEMS_PER_PAGE}
          unitName="gönderi"
        />
      </div>

      {/* INSPECT DETAIL MODAL WITH USER INTERACTION TABS (PREMIUM REDESIGN) */}
      <Dialog open={!!viewPost} onOpenChange={(open) => !open && setViewPost(null)}>
        <DialogContent className="max-w-4xl max-h-[88vh] p-0 flex flex-col overflow-hidden dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10 rounded-3xl shadow-2xl">
          {viewPost && (
            <>
              {/* Modal Top Banner & Header (Solid Flat Clean Background) */}
              <div className="relative p-6 pb-4 border-b dark:border-white/10 border-black/10 dark:bg-neutral-900 bg-white">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  {/* Author Profile Info (Clickable Link to Profile) */}
                  <Link
                    href={`/kullanicilar/${viewPost.author?.id}`}
                    target="_blank"
                    className="flex items-center gap-3.5 group hover:opacity-90 transition-all"
                  >
                    <div className="relative w-13 h-13 rounded-2xl dark:bg-white/10 bg-black/10 flex items-center justify-center overflow-hidden border-2 dark:border-white/10 border-black/10 shadow-sm flex-shrink-0 group-hover:scale-105 group-hover:ring-2 group-hover:ring-blue-500/40 transition-all">
                      {viewPost.author?.image ? (
                        <Image
                          src={viewPost.author.image}
                          alt={viewPost.author.name || ''}
                          width={52}
                          height={52}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-lg font-bold dark:text-white text-neutral-800">
                          {viewPost.author?.name?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-bold dark:text-white text-neutral-900 group-hover:text-blue-500 transition-colors flex items-center gap-1.5">
                          {viewPost.author?.name || 'İsimsiz Kullanıcı'}
                          <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </h2>
                        {viewPost.author?.isAdmin && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 font-bold border border-amber-500/30">
                            <Shield className="w-2.5 h-2.5" /> Admin
                          </span>
                        )}
                        {viewPost.author?.verified && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500 font-bold border border-blue-500/30">
                            <BadgeCheck className="w-2.5 h-2.5" /> Onaylı
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs dark:text-neutral-400 text-neutral-500">
                        <span>{viewPost.author?.email}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(viewPost.createdAt)}
                        </span>
                      </div>
                    </div>
                  </Link>

                  {/* Header Actions & Category */}
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${CATEGORY_LABELS[viewPost.category]?.badge || ''}`}>
                      {CATEGORY_LABELS[viewPost.category]?.label || viewPost.category}
                    </span>
                    <Link
                      href={`/topluluk/${viewPost.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-sm hover:scale-105 active:scale-95"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Toplulukta Aç
                    </Link>
                  </div>
                </div>

                {/* Subheader Tabs Navigation */}
                <div className="flex items-center gap-1.5 mt-5 overflow-x-auto scrollbar-none pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('details');
                      setUserTabSearch('');
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'details'
                        ? 'dark:bg-white/15 bg-black/10 dark:text-white text-neutral-900 border dark:border-white/10 border-black/10 font-bold shadow-sm'
                        : 'dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-400" />
                    Gönderi & Medya
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('likes');
                      setUserTabSearch('');
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'likes'
                        ? 'dark:bg-purple-500/20 bg-purple-100 text-purple-600 dark:text-purple-300 border border-purple-500/30 font-bold shadow-sm'
                        : 'dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5 text-purple-400" />
                    Beğenenler
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-purple-500/20 text-purple-400 font-bold">
                      {viewPost.likes?.length || 0}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('comments');
                      setUserTabSearch('');
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'comments'
                        ? 'dark:bg-emerald-500/20 bg-emerald-100 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 font-bold shadow-sm'
                        : 'dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                    Yorumlar
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500/20 text-emerald-400 font-bold">
                      {viewPost.comments?.length || 0}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('reposts');
                      setUserTabSearch('');
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'reposts'
                        ? 'dark:bg-amber-500/20 bg-amber-100 text-amber-600 dark:text-amber-300 border border-amber-500/30 font-bold shadow-sm'
                        : 'dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5'
                    }`}
                  >
                    <Share2 className="w-3.5 h-3.5 text-amber-400" />
                    Repostlar
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-400 font-bold">
                      {viewPost.reposts?.length || 0}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('bookmarks');
                      setUserTabSearch('');
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'bookmarks'
                        ? 'dark:bg-orange-500/20 bg-orange-100 text-orange-600 dark:text-orange-300 border border-orange-500/30 font-bold shadow-sm'
                        : 'dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5 text-orange-400" />
                    Kaydedenler
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-orange-500/20 text-orange-400 font-bold">
                      {viewPost.bookmarks?.length || 0}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('views');
                      setUserTabSearch('');
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'views'
                        ? 'dark:bg-blue-500/20 bg-blue-100 text-blue-600 dark:text-blue-300 border border-blue-500/30 font-bold shadow-sm'
                        : 'dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5'
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5 text-blue-400" />
                    Etkileşim Günlüğü
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-blue-500/20 text-blue-400 font-bold">
                      {viewPost.communityInteractions?.length || 0}
                    </span>
                  </button>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="flex-1 p-6 overflow-hidden flex flex-col">
                {/* TAB 1: DETAILS */}
                {inspectTab === 'details' && (
                  <ScrollArea className="h-[460px] w-full pr-3">
                    <div className="space-y-4 pb-2">
                      {/* Repost Header if applicable */}
                      {viewPost.repostOf && (
                        <div className="flex items-center gap-2 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-600 dark:text-amber-400">
                          <Share2 className="w-4 h-4" />
                          <span>
                            Bu gönderi{' '}
                            <Link
                              href={`/kullanicilar/${viewPost.repostOf.author.id}`}
                              target="_blank"
                              className="font-bold underline hover:text-amber-300"
                            >
                              {viewPost.repostOf.author.name || 'Bir kullanıcı'}
                            </Link>{' '}
                            tarafından paylaşılan gönderinin yeniden paylaşımıdır.
                          </span>
                        </div>
                      )}

                      {/* Main Post Text Card */}
                      <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-5 border dark:border-white/5 border-black/5 space-y-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 block">
                          Gönderi Metni
                        </span>
                        <p className="text-sm dark:text-neutral-100 text-neutral-800 leading-relaxed whitespace-pre-wrap font-normal selection:bg-blue-500/30">
                          {viewPost.content}
                        </p>
                      </div>

                      {/* Image Preview (Fitted to all sizes, never cropped) */}
                      {viewPost.image && (
                        <div className="space-y-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 block">
                            Ekli Görsel
                          </span>
                          <div className="relative rounded-2xl overflow-hidden border-2 dark:border-white/10 border-black/10 bg-neutral-950/40 flex items-center justify-center p-2 min-h-[220px] max-h-[520px] group">
                            <Image
                              src={viewPost.image}
                              alt="Gönderi görseli"
                              width={1200}
                              height={1200}
                              className="w-auto h-auto max-h-[480px] max-w-full object-contain rounded-xl mx-auto transition-transform duration-300 group-hover:scale-[1.01]"
                            />
                            <a
                              href={viewPost.image}
                              target="_blank"
                              rel="noreferrer"
                              className="absolute top-3 right-3 p-2 rounded-xl bg-black/70 text-white backdrop-blur-md hover:bg-black/90 transition-all opacity-0 group-hover:opacity-100 text-xs flex items-center gap-1.5 shadow-lg"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> Tam Boyut
                            </a>
                          </div>
                        </div>
                      )}

                      {/* Attached Poll */}
                      {viewPost.poll && (
                        <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-5 border dark:border-white/5 border-black/5 space-y-3.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 font-bold text-sm dark:text-white text-neutral-900">
                              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center">
                                <Radio className="w-4 h-4" />
                              </div>
                              <span>Anket: {viewPost.poll.question}</span>
                            </div>
                            <span className="text-xs dark:text-neutral-400 text-neutral-500">
                              {viewPost.poll.options?.reduce((sum, o) => sum + (o._count?.votes || 0), 0) || 0} toplam oy
                            </span>
                          </div>

                          <div className="space-y-3 pt-1">
                            {viewPost.poll.options?.map((opt) => {
                              const totalVotes =
                                viewPost.poll?.options.reduce((sum, o) => sum + (o._count?.votes || 0), 0) || 1;
                              const votes = opt._count?.votes || 0;
                              const percentage = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;

                              return (
                                <div key={opt.id} className="p-3.5 rounded-xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-2">
                                  <div className="flex justify-between items-center text-xs">
                                    <span className="font-semibold dark:text-white text-neutral-900">{opt.text}</span>
                                    <span className="font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-md">{votes} oy ({percentage}%)</span>
                                  </div>
                                  <div className="w-full bg-black/10 dark:bg-white/10 h-2.5 rounded-full overflow-hidden">
                                    <div
                                      className="bg-gradient-to-r from-amber-500 to-orange-500 h-full rounded-full transition-all duration-500"
                                      style={{ width: `${percentage}%` }}
                                    />
                                  </div>
                                  {opt.votes && opt.votes.length > 0 && (
                                    <div className="flex items-center gap-2 pt-1 text-[11px] dark:text-neutral-400 text-neutral-500">
                                      <span>Oy verenler:</span>
                                      <div className="flex -space-x-1.5 overflow-hidden">
                                        {opt.votes.slice(0, 6).map((v) => (
                                          <Link
                                            key={v.id}
                                            href={`/kullanicilar/${v.user?.id || v.userId}`}
                                            target="_blank"
                                            className="hover:scale-110 transition-transform"
                                            title={v.user?.name || ''}
                                          >
                                            {v.user?.image ? (
                                              <Image
                                                src={v.user.image}
                                                alt={v.user.name || ''}
                                                width={20}
                                                height={20}
                                                className="w-5 h-5 rounded-full object-cover border-2 border-white dark:border-neutral-900"
                                              />
                                            ) : (
                                              <div
                                                className="w-5 h-5 rounded-full bg-blue-500 text-white text-[9px] flex items-center justify-center font-bold border-2 border-white dark:border-neutral-900"
                                              >
                                                {v.user?.name?.charAt(0) || 'U'}
                                              </div>
                                            )}
                                          </Link>
                                        ))}
                                      </div>
                                      {opt.votes.length > 6 && <span>+{opt.votes.length - 6} kişi</span>}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Attached Library Work / Entry */}
                      {(viewPost.attachedWork || viewPost.attachedEntry) && (
                        <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 border dark:border-white/5 border-black/5 flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-500 flex items-center justify-center flex-shrink-0">
                            <BookOpen className="w-5 h-5" />
                          </div>
                          <div className="space-y-1 min-w-0">
                            <div className="text-xs font-semibold uppercase tracking-wider text-blue-500 dark:text-blue-400">
                              Bağlantılı Eser / Bölüm
                            </div>
                            {viewPost.attachedWork && (
                              <div className="text-sm font-bold dark:text-white text-neutral-900">
                                {viewPost.attachedWork.title} <span className="font-normal text-xs dark:text-neutral-400">({viewPost.attachedWork.category})</span>
                              </div>
                            )}
                            {viewPost.attachedEntry && (
                              <div className="text-xs dark:text-neutral-300 text-neutral-700">
                                Bölüm: <strong>{viewPost.attachedEntry.title}</strong>
                                {viewPost.attachedEntry.pageNumber && ` (Sayfa ${viewPost.attachedEntry.pageNumber})`}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Club Card */}
                      {viewPost.club && (
                        <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 border dark:border-white/5 border-black/5 flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center flex-shrink-0">
                            <Users className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-500 dark:text-emerald-400">
                              Bağlı Olduğu Kulüp
                            </div>
                            <div className="text-sm font-bold dark:text-white text-neutral-900">
                              {viewPost.club.name}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Tags */}
                      {viewPost.tags && viewPost.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {viewPost.tags.map((t) => (
                            <span
                              key={t.tagId}
                              className="px-3 py-1 rounded-xl text-xs bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-medium flex items-center gap-1"
                            >
                              <Tag className="w-3 h-3" />
                              #{t.tag.name}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* 5-Column Metrics Strip */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2">
                        <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 text-center">
                          <Eye className="w-4 h-4 text-blue-400 mx-auto mb-1" />
                          <div className="text-xs dark:text-neutral-400 text-neutral-500">Okunma</div>
                          <div className="text-base font-bold dark:text-white mt-0.5">{viewPost.views || 0}</div>
                        </div>

                        <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 text-center">
                          <Heart className="w-4 h-4 text-purple-400 mx-auto mb-1" />
                          <div className="text-xs dark:text-neutral-400 text-neutral-500">Beğeni</div>
                          <div className="text-base font-bold text-purple-400 mt-0.5">{viewPost.likes?.length || viewPost._count.likes}</div>
                        </div>

                        <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 text-center">
                          <MessageCircle className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                          <div className="text-xs dark:text-neutral-400 text-neutral-500">Yorum</div>
                          <div className="text-base font-bold text-emerald-400 mt-0.5">{viewPost.comments?.length || viewPost._count.comments}</div>
                        </div>

                        <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 text-center">
                          <Share2 className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                          <div className="text-xs dark:text-neutral-400 text-neutral-500">Repost</div>
                          <div className="text-base font-bold text-amber-400 mt-0.5">{viewPost.reposts?.length || viewPost._count.reposts}</div>
                        </div>

                        <div className="p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 text-center">
                          <Bookmark className="w-4 h-4 text-orange-400 mx-auto mb-1" />
                          <div className="text-xs dark:text-neutral-400 text-neutral-500">Kaydetme</div>
                          <div className="text-base font-bold text-orange-400 mt-0.5">{viewPost.bookmarks?.length || viewPost._count.bookmarks}</div>
                        </div>
                      </div>
                    </div>
                  </ScrollArea>
                )}

                {/* TAB 2: LIKES */}
                {inspectTab === 'likes' && (
                  <div className="space-y-3 flex-1 flex flex-col">
                    {viewPost.likes && viewPost.likes.length > 4 && (
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" />
                        <Input
                          placeholder="Beğenen kullanıcılar içinde ara..."
                          value={userTabSearch}
                          onChange={(e) => setUserTabSearch(e.target.value)}
                          className="pl-9 h-9 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl"
                        />
                      </div>
                    )}

                    {(!viewPost.likes || viewPost.likes.length === 0) ? (
                      <div className="text-center py-14 dark:text-neutral-500 text-neutral-400">
                        <div className="w-12 h-12 rounded-2xl bg-purple-500/15 text-purple-400 flex items-center justify-center mx-auto mb-3">
                          <Heart className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-semibold dark:text-neutral-300 text-neutral-700">Henüz Beğeni Yok</p>
                        <p className="text-xs mt-1">Bu gönderi henüz topluluk kullanıcıları tarafından beğenilmemiş.</p>
                      </div>
                    ) : (
                      <ScrollArea className="h-[440px] w-full pr-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-2">
                          {viewPost.likes
                            .filter(
                              (l) =>
                                !userTabSearch ||
                                l.user?.name?.toLowerCase().includes(userTabSearch.toLowerCase()) ||
                                l.user?.email?.toLowerCase().includes(userTabSearch.toLowerCase())
                            )
                            .map((like) => (
                              <Link
                                key={like.id}
                                href={`/kullanicilar/${like.user?.id || like.userId}`}
                                target="_blank"
                                className="flex items-center justify-between p-3.5 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 hover:border-purple-500/40 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer group"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {like.user?.image ? (
                                    <Image
                                      src={like.user.image}
                                      alt={like.user.name || ''}
                                      width={38}
                                      height={38}
                                      className="w-9.5 h-9.5 rounded-xl object-cover border dark:border-white/10 group-hover:ring-2 group-hover:ring-purple-500/40 transition-all"
                                    />
                                  ) : (
                                    <div className="w-9.5 h-9.5 rounded-xl bg-purple-500/20 text-purple-400 font-bold flex items-center justify-center text-xs group-hover:ring-2 group-hover:ring-purple-500/40 transition-all">
                                      {like.user?.name?.charAt(0) || 'U'}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-semibold text-xs dark:text-white text-neutral-900 truncate flex items-center gap-1.5 group-hover:text-purple-400 transition-colors">
                                      <span>{like.user?.name || 'İsimsiz'}</span>
                                      {like.user?.isAdmin && (
                                        <span className="text-[9px] bg-amber-500/20 text-amber-500 px-1.5 py-0.2 rounded font-bold">Admin</span>
                                      )}
                                    </div>
                                    <div className="text-[11px] dark:text-neutral-500 text-neutral-400 truncate">
                                      {like.user?.email}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-[10px] dark:text-neutral-500 text-neutral-400 text-right flex-shrink-0">
                                  <span className="flex items-center gap-1 text-purple-400 font-semibold mb-0.5 justify-end">
                                    <Heart className="w-3 h-3 fill-purple-400/20" /> Beğendi
                                  </span>
                                  <span>{formatDate(like.createdAt)}</span>
                                </div>
                              </Link>
                            ))}
                        </div>
                      </ScrollArea>
                    )}
                  </div>
                )}

                {/* TAB 3: COMMENTS */}
                {inspectTab === 'comments' && (
                  <div className="space-y-3 flex-1 flex flex-col">
                    {(!viewPost.comments || viewPost.comments.length === 0) ? (
                      <div className="text-center py-14 dark:text-neutral-500 text-neutral-400">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto mb-3">
                          <MessageCircle className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-semibold dark:text-neutral-300 text-neutral-700">Henüz Yorum Yok</p>
                        <p className="text-xs mt-1">Bu gönderiye henüz kimse yorum yapmamış.</p>
                      </div>
                    ) : (
                      <ScrollArea className="h-[440px] w-full pr-2">
                        <div className="space-y-3 pb-2">
                          {viewPost.comments.map((comment) => (
                            <div
                              key={comment.id}
                              className="p-4 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-2.5"
                            >
                              <div className="flex items-center justify-between">
                                <Link
                                  href={`/kullanicilar/${comment.author?.id}`}
                                  target="_blank"
                                  className="flex items-center gap-2.5 group hover:opacity-90 transition-opacity"
                                >
                                  {comment.author?.image ? (
                                    <Image
                                      src={comment.author.image}
                                      alt={comment.author.name || ''}
                                      width={32}
                                      height={32}
                                      className="w-8 h-8 rounded-xl object-cover group-hover:ring-2 group-hover:ring-emerald-500/40 transition-all"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-xs group-hover:ring-2 group-hover:ring-emerald-500/40 transition-all">
                                      {comment.author?.name?.charAt(0) || 'U'}
                                    </div>
                                  )}
                                  <div>
                                    <span className="font-bold text-xs dark:text-white text-neutral-900 group-hover:text-emerald-400 transition-colors">
                                      {comment.author?.name || 'İsimsiz'}
                                    </span>
                                    <span className="text-[11px] dark:text-neutral-500 text-neutral-400 ml-2">
                                      {comment.author?.email}
                                    </span>
                                  </div>
                                </Link>
                                <span className="text-[11px] dark:text-neutral-500 text-neutral-400">
                                  {formatDate(comment.createdAt)}
                                </span>
                              </div>

                              <p className="text-xs dark:text-neutral-200 text-neutral-800 leading-relaxed whitespace-pre-wrap pl-10.5">
                                {comment.content}
                              </p>

                              {/* Comment Image (fitted properly) */}
                              {comment.image && (
                                <div className="pl-10.5 pt-1">
                                  <div className="relative rounded-xl overflow-hidden border dark:border-white/10 border-black/10 max-h-56 max-w-sm bg-neutral-950/30 flex items-center justify-center p-1.5">
                                    <Image
                                      src={comment.image}
                                      alt="Yorum görseli"
                                      width={600}
                                      height={600}
                                      className="w-auto h-auto max-h-50 max-w-full object-contain rounded-lg"
                                    />
                                  </div>
                                </div>
                              )}

                              {comment._count && (
                                <div className="flex items-center gap-3 text-[11px] dark:text-neutral-500 text-neutral-400 pl-10.5 pt-1">
                                  <span>{comment._count.likes} Beğeni</span>
                                  <span>•</span>
                                  <span>{comment._count.replies} Yanıt</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </div>
                )}

                {/* TAB 4: REPOSTS */}
                {inspectTab === 'reposts' && (
                  <div className="space-y-3 flex-1 flex flex-col">
                    {(!viewPost.reposts || viewPost.reposts.length === 0) ? (
                      <div className="text-center py-14 dark:text-neutral-500 text-neutral-400">
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto mb-3">
                          <Share2 className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-semibold dark:text-neutral-300 text-neutral-700">Henüz Repost Yok</p>
                        <p className="text-xs mt-1">Bu gönderi henüz hiçbir kullanıcı tarafından repost edilmemiş.</p>
                      </div>
                    ) : (
                      <ScrollArea className="h-[440px] w-full pr-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-2">
                          {viewPost.reposts.map((repost) => (
                            <Link
                              key={repost.id}
                              href={`/kullanicilar/${repost.author?.id}`}
                              target="_blank"
                              className="flex items-center justify-between p-3.5 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 hover:border-amber-500/40 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer group"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {repost.author?.image ? (
                                  <Image
                                    src={repost.author.image}
                                    alt={repost.author.name || ''}
                                    width={38}
                                    height={38}
                                    className="w-9.5 h-9.5 rounded-xl object-cover group-hover:ring-2 group-hover:ring-amber-500/40 transition-all"
                                  />
                                ) : (
                                  <div className="w-9.5 h-9.5 rounded-xl bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center text-xs group-hover:ring-2 group-hover:ring-amber-500/40 transition-all">
                                    {repost.author?.name?.charAt(0) || 'U'}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="font-semibold text-xs dark:text-white text-neutral-900 truncate group-hover:text-amber-400 transition-colors">
                                    {repost.author?.name || 'İsimsiz'}
                                  </div>
                                  <div className="text-[11px] dark:text-neutral-500 text-neutral-400 truncate">
                                    {repost.author?.email}
                                  </div>
                                </div>
                              </div>
                              <div className="text-[10px] dark:text-neutral-500 text-neutral-400 text-right flex-shrink-0">
                                <span className="flex items-center gap-1 text-amber-400 font-semibold mb-0.5 justify-end">
                                  <Share2 className="w-3 h-3" /> Repost
                                </span>
                                <span>{formatDate(repost.createdAt)}</span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </div>
                )}

                {/* TAB 5: BOOKMARKS */}
                {inspectTab === 'bookmarks' && (
                  <div className="space-y-3 flex-1 flex flex-col">
                    {(!viewPost.bookmarks || viewPost.bookmarks.length === 0) ? (
                      <div className="text-center py-14 dark:text-neutral-500 text-neutral-400">
                        <div className="w-12 h-12 rounded-2xl bg-orange-500/15 text-orange-400 flex items-center justify-center mx-auto mb-3">
                          <Bookmark className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-semibold dark:text-neutral-300 text-neutral-700">Henüz Kaydeden Yok</p>
                        <p className="text-xs mt-1">Bu gönderi henüz kimse tarafından yer işaretlerine kaydedilmemiş.</p>
                      </div>
                    ) : (
                      <ScrollArea className="h-[440px] w-full pr-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-2">
                          {viewPost.bookmarks.map((bookmark) => (
                            <Link
                              key={bookmark.id}
                              href={`/kullanicilar/${bookmark.user?.id || bookmark.userId}`}
                              target="_blank"
                              className="flex items-center justify-between p-3.5 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 hover:border-orange-500/40 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer group"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {bookmark.user?.image ? (
                                  <Image
                                    src={bookmark.user.image}
                                    alt={bookmark.user.name || ''}
                                    width={38}
                                    height={38}
                                    className="w-9.5 h-9.5 rounded-xl object-cover group-hover:ring-2 group-hover:ring-orange-500/40 transition-all"
                                  />
                                ) : (
                                  <div className="w-9.5 h-9.5 rounded-xl bg-orange-500/20 text-orange-400 font-bold flex items-center justify-center text-xs group-hover:ring-2 group-hover:ring-orange-500/40 transition-all">
                                    {bookmark.user?.name?.charAt(0) || 'U'}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="font-semibold text-xs dark:text-white text-neutral-900 truncate group-hover:text-orange-400 transition-colors">
                                    {bookmark.user?.name || 'İsimsiz'}
                                  </div>
                                  <div className="text-[11px] dark:text-neutral-500 text-neutral-400 truncate">
                                    {bookmark.user?.email}
                                  </div>
                                </div>
                              </div>
                              <div className="text-[10px] dark:text-neutral-500 text-neutral-400 text-right flex-shrink-0">
                                <span className="flex items-center gap-1 text-orange-400 font-semibold mb-0.5 justify-end">
                                  <Bookmark className="w-3 h-3" /> Kaydetti
                                </span>
                                <span>{formatDate(bookmark.createdAt)}</span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </div>
                )}

                {/* TAB 6: VIEWS & INTERACTIONS */}
                {inspectTab === 'views' && (
                  <div className="space-y-3 flex-1 flex flex-col">
                    {(!viewPost.communityInteractions || viewPost.communityInteractions.length === 0) ? (
                      <div className="text-center py-14 dark:text-neutral-500 text-neutral-400">
                        <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-400 flex items-center justify-center mx-auto mb-3">
                          <Activity className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-semibold dark:text-neutral-300 text-neutral-700">Etkileşim Günlüğü Boş</p>
                        <p className="text-xs mt-1">Anonim / Toplam Görüntülenme Sayısı: <strong>{viewPost.views || 0}</strong></p>
                      </div>
                    ) : (
                      <ScrollArea className="h-[440px] w-full pr-2">
                        <div className="space-y-2 pb-2">
                          {viewPost.communityInteractions.map((interaction) => (
                            <Link
                              key={interaction.id}
                              href={`/kullanicilar/${interaction.user?.id}`}
                              target="_blank"
                              className="flex items-center justify-between p-3 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 hover:border-blue-500/40 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer group"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {interaction.user?.image ? (
                                  <Image
                                    src={interaction.user.image}
                                    alt={interaction.user.name || ''}
                                    width={34}
                                    height={34}
                                    className="w-8.5 h-8.5 rounded-xl object-cover group-hover:ring-2 group-hover:ring-blue-500/40 transition-all"
                                  />
                                ) : (
                                  <div className="w-8.5 h-8.5 rounded-xl bg-blue-500/20 text-blue-400 font-bold flex items-center justify-center text-xs group-hover:ring-2 group-hover:ring-blue-500/40 transition-all">
                                    {interaction.user?.name?.charAt(0) || 'U'}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="font-semibold text-xs dark:text-white text-neutral-900 truncate group-hover:text-blue-400 transition-colors">
                                    {interaction.user?.name || 'Kullanıcı'}
                                  </div>
                                  <div className="text-[11px] dark:text-neutral-500 text-neutral-400 truncate">
                                    {interaction.user?.email}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2.5">
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                                  {interaction.type}
                                </span>
                                <span className="text-[11px] dark:text-neutral-500 text-neutral-400">
                                  {formatDate(interaction.createdAt)}
                                </span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Bottom Footer */}
              <div className="px-6 py-4 border-t dark:border-white/10 border-black/10 flex items-center justify-between dark:bg-neutral-900 bg-white gap-3">
                <span className="text-xs dark:text-neutral-500 text-neutral-400 font-mono hidden sm:inline">
                  ID: #{viewPost.id.slice(-8)}
                </span>

                <div className="flex items-center gap-2 ml-auto">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setViewPost(null)}
                    className="rounded-xl text-xs h-9"
                  >
                    Kapat
                  </Button>

                  <Button
                    type="button"
                    variant="default"
                    onClick={() => {
                      const target = viewPost;
                      setViewPost(null);
                      handleOpenEdit(target);
                    }}
                    className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs h-9 font-semibold"
                  >
                    <Pencil className="w-3.5 h-3.5 mr-1.5" />
                    Düzenle
                  </Button>

                  <Button
                    type="button"
                    variant="default"
                    onClick={() => {
                      const target = viewPost;
                      setViewPost(null);
                      setDeleteTargetPost(target);
                    }}
                    className="rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs h-9 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                    Sil
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* EDIT POST MODAL */}
      <Dialog open={!!editPost} onOpenChange={(open) => !open && setEditPost(null)}>
        <DialogContent className="max-w-lg dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold dark:text-white flex items-center gap-2">
              <Pencil className="w-5 h-5 text-amber-500" />
              Gönderiyi Düzenle
            </DialogTitle>
            <DialogDescription className="text-xs dark:text-neutral-400">
              Yazar: {editPost?.author?.name || 'İsimsiz'} ({editPost?.author?.email})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4 my-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold dark:text-neutral-300">Kategori</Label>
              <div className="grid grid-cols-3 gap-2">
                {(['KESFET', 'DUYURU', 'PROJE'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setEditForm((prev) => ({ ...prev, category: cat }))}
                    className={`py-2 px-3 rounded-xl text-xs font-medium border-2 transition-all ${
                      editForm.category === cat
                        ? 'border-blue-500 bg-blue-500/15 text-blue-600 dark:text-blue-400 font-bold'
                        : 'border-transparent dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]?.label || cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold dark:text-neutral-300">Gönderi İçeriği</Label>
              <Textarea
                rows={5}
                value={editForm.content}
                onChange={(e) => setEditForm((prev) => ({ ...prev, content: e.target.value }))}
                placeholder="Gönderi metnini yazın..."
                className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl text-sm"
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditPost(null)}
                className="rounded-xl"
              >
                İptal
              </Button>
              <Button
                type="submit"
                disabled={isEditLoading}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl"
              >
                {isEditLoading ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* SINGLE DELETE DIALOG */}
      <Dialog open={!!deleteTargetPost} onOpenChange={(open) => !open && setDeleteTargetPost(null)}>
        <DialogContent className="max-w-md dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center mb-2 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <DialogTitle className="text-center font-bold text-lg dark:text-white">
              Gönderiyi Silmek İstiyor Musunuz?
            </DialogTitle>
            <DialogDescription className="text-center text-xs dark:text-neutral-400">
              Bu işlem geri alınamaz. Gönderiye ait tüm yorumlar, beğeniler ve anket oyları silinecektir.
            </DialogDescription>
          </DialogHeader>

          {deleteTargetPost && (
            <div className="dark:bg-white/5 bg-black/5 p-3 rounded-xl border dark:border-white/5 border-black/5 text-xs dark:text-neutral-300 text-neutral-700 italic line-clamp-3">
              "{deleteTargetPost.content}"
            </div>
          )}

          <DialogFooter className="gap-2 sm:justify-center pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTargetPost(null)}
              className="rounded-xl flex-1"
            >
              İptal
            </Button>
            <Button
              type="button"
              disabled={isSingleDeleteLoading}
              onClick={handleDeleteSingle}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl flex-1"
            >
              {isSingleDeleteLoading ? 'Siliniyor...' : 'Evet, Sil'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* BULK DELETE DIALOG */}
      <Dialog open={showBatchDeleteDialog} onOpenChange={setShowBatchDeleteDialog}>
        <DialogContent className="max-w-md dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center mb-2 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <DialogTitle className="text-center font-bold text-lg dark:text-white">
              Seçilen {selectedCount} Gönderiyi Sil
            </DialogTitle>
            <DialogDescription className="text-center text-xs dark:text-neutral-400">
              Seçtiğiniz {selectedCount} adet gönderi kalıcı olarak kaldırılacaktır.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:justify-center pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowBatchDeleteDialog(false)}
              className="rounded-xl flex-1"
            >
              Vazgeç
            </Button>
            <Button
              type="button"
              disabled={isDeleteLoading}
              onClick={handleBulkDelete}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl flex-1"
            >
              {isDeleteLoading ? 'Siliniyor...' : `Tümünü Sil (${selectedCount})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
