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
  Loader2,
  Square,
  Copy,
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

  // Moderation items (comment, like, repost, bookmark) delete state
  const [moderationDeleteItem, setModerationDeleteItem] = useState<{
    type: 'comment' | 'like' | 'repost' | 'bookmark';
    id: string;
    userName?: string;
    snippet?: string;
  } | null>(null);
  const [isModerationDeleteLoading, setIsModerationDeleteLoading] = useState(false);

  // Tab-specific multi-selection inside the inspect modal
  const [selectedInspectCommentIds, setSelectedInspectCommentIds] = useState<string[]>([]);
  const [selectedInspectLikeIds, setSelectedInspectLikeIds] = useState<string[]>([]);
  const [selectedInspectRepostIds, setSelectedInspectRepostIds] = useState<string[]>([]);
  const [selectedInspectBookmarkIds, setSelectedInspectBookmarkIds] = useState<string[]>([]);

  // Bulk moderation delete state
  const [bulkModerationTarget, setBulkModerationTarget] = useState<{
    type: 'comment' | 'like' | 'repost' | 'bookmark';
    ids: string[];
  } | null>(null);
  const [isBulkModerationLoading, setIsBulkModerationLoading] = useState(false);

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

  // Helper to parse comment images (single URL or JSON array)
  const parseCommentImages = (imageStr: string | null | undefined): string[] => {
    if (!imageStr) return [];
    if (imageStr.startsWith('[') && imageStr.endsWith(']')) {
      try {
        const parsed = JSON.parse(imageStr);
        if (Array.isArray(parsed)) return parsed.filter((u: any) => typeof u === 'string' && u.length > 0);
      } catch {
        // ignore JSON parse error
      }
    }
    return [imageStr];
  };

  // Moderation Item Delete Handler (Comment, Like, Repost, Bookmark)
  const handleConfirmModerationDelete = async () => {
    if (!moderationDeleteItem || !viewPost) return;
    setIsModerationDeleteLoading(true);
    const { type, id: itemId } = moderationDeleteItem;

    try {
      let endpoint = '';
      if (type === 'comment') {
        endpoint = `/api/admin/posts/${viewPost.id}/comments/${itemId}`;
      } else if (type === 'like') {
        endpoint = `/api/admin/posts/${viewPost.id}/likes/${itemId}`;
      } else if (type === 'repost') {
        endpoint = `/api/admin/posts/${viewPost.id}/reposts/${itemId}`;
      } else if (type === 'bookmark') {
        endpoint = `/api/admin/posts/${viewPost.id}/bookmarks/${itemId}`;
      }

      const res = await fetch(endpoint, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Silme işlemi başarısız oldu.');

      toast({
        title: 'Başarılı',
        description: data.message || 'Öğe başarıyla silindi.',
      });

      // Update viewPost state
      setViewPost((prev) => {
        if (!prev) return null;
        if (type === 'comment') {
          const updatedComments = (prev.comments || []).filter((c) => c.id !== itemId);
          return {
            ...prev,
            comments: updatedComments,
            _count: {
              ...prev._count,
              comments: Math.max(0, (prev._count?.comments || prev.comments?.length || 1) - 1),
            },
          };
        } else if (type === 'like') {
          const updatedLikes = (prev.likes || []).filter((l) => l.id !== itemId);
          return {
            ...prev,
            likes: updatedLikes,
            _count: {
              ...prev._count,
              likes: Math.max(0, (prev._count?.likes || prev.likes?.length || 1) - 1),
            },
          };
        } else if (type === 'repost') {
          const updatedReposts = (prev.reposts || []).filter((r) => r.id !== itemId);
          return {
            ...prev,
            reposts: updatedReposts,
            _count: {
              ...prev._count,
              reposts: Math.max(0, (prev._count?.reposts || prev.reposts?.length || 1) - 1),
            },
          };
        } else if (type === 'bookmark') {
          const updatedBookmarks = (prev.bookmarks || []).filter((b) => b.id !== itemId);
          return {
            ...prev,
            bookmarks: updatedBookmarks,
            _count: {
              ...prev._count,
              bookmarks: Math.max(0, (prev._count?.bookmarks || prev.bookmarks?.length || 1) - 1),
            },
          };
        }
        return prev;
      });

      // Update main posts list state
      setPosts((prevPosts) => {
        return prevPosts
          .filter((p) => (type === 'repost' ? p.id !== itemId : true))
          .map((p) => {
            if (p.id !== viewPost.id) return p;

            if (type === 'comment') {
              return {
                ...p,
                comments: (p.comments || []).filter((c) => c.id !== itemId),
                _count: {
                  ...p._count,
                  comments: Math.max(0, (p._count?.comments || p.comments?.length || 1) - 1),
                },
              };
            } else if (type === 'like') {
              return {
                ...p,
                likes: (p.likes || []).filter((l) => l.id !== itemId),
                _count: {
                  ...p._count,
                  likes: Math.max(0, (p._count?.likes || p.likes?.length || 1) - 1),
                },
              };
            } else if (type === 'repost') {
              return {
                ...p,
                reposts: (p.reposts || []).filter((r) => r.id !== itemId),
                _count: {
                  ...p._count,
                  reposts: Math.max(0, (p._count?.reposts || p.reposts?.length || 1) - 1),
                },
              };
            } else if (type === 'bookmark') {
              return {
                ...p,
                bookmarks: (p.bookmarks || []).filter((b) => b.id !== itemId),
                _count: {
                  ...p._count,
                  bookmarks: Math.max(0, (p._count?.bookmarks || p.bookmarks?.length || 1) - 1),
                },
              };
            }
            return p;
          });
      });

      setModerationDeleteItem(null);
    } catch (err: any) {
      toast({
        title: 'Hata',
        description: err.message || 'Silme işlemi sırasında hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setIsModerationDeleteLoading(false);
    }
  };

  const handleDeleteInspectComment = async (commentId: string) => {
    if (!viewPost) return;
    try {
      const res = await fetch(`/api/admin/posts/${viewPost.id}/comments/${commentId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast({ title: 'Yorum Silindi' });
        setViewPost((prev) => {
          if (!prev) return null;
          const updated = (prev.comments || []).filter((c) => c.id !== commentId);
          return {
            ...prev,
            comments: updated,
            _count: {
              ...prev._count,
              comments: Math.max(0, (prev._count?.comments || prev.comments?.length || 0) - 1),
            },
          };
        });
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id !== viewPost.id) return p;
            return {
              ...p,
              comments: (p.comments || []).filter((c) => c.id !== commentId),
              _count: {
                ...p._count,
                comments: Math.max(0, (p._count?.comments || p.comments?.length || 0) - 1),
              },
            };
          })
        );
        setSelectedInspectCommentIds((prev) => prev.filter((id) => id !== commentId));
      } else {
        const err = await res.json();
        throw new Error(err.error || 'Yorum silinemedi');
      }
    } catch (err: any) {
      toast({ title: 'Hata', description: err.message, variant: 'destructive' });
    }
  };

  const handleDeleteInspectLike = async (likeId: string) => {
    if (!viewPost) return;
    try {
      const res = await fetch(`/api/admin/posts/${viewPost.id}/likes/${likeId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast({ title: 'Beğeni Silindi' });
        setViewPost((prev) => {
          if (!prev) return null;
          const updated = (prev.likes || []).filter((l) => l.id !== likeId);
          return {
            ...prev,
            likes: updated,
            _count: {
              ...prev._count,
              likes: Math.max(0, (prev._count?.likes || prev.likes?.length || 0) - 1),
            },
          };
        });
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id !== viewPost.id) return p;
            return {
              ...p,
              likes: (p.likes || []).filter((l) => l.id !== likeId),
              _count: {
                ...p._count,
                likes: Math.max(0, (p._count?.likes || p.likes?.length || 0) - 1),
              },
            };
          })
        );
        setSelectedInspectLikeIds((prev) => prev.filter((id) => id !== likeId));
      } else {
        const err = await res.json();
        throw new Error(err.error || 'Beğeni silinemedi');
      }
    } catch (err: any) {
      toast({ title: 'Hata', description: err.message, variant: 'destructive' });
    }
  };

  const handleDeleteInspectRepost = async (repostId: string) => {
    if (!viewPost) return;
    try {
      const res = await fetch(`/api/admin/posts/${viewPost.id}/reposts/${repostId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast({ title: 'Repost Silindi' });
        setViewPost((prev) => {
          if (!prev) return null;
          const updated = (prev.reposts || []).filter((r) => r.id !== repostId);
          return {
            ...prev,
            reposts: updated,
            _count: {
              ...prev._count,
              reposts: Math.max(0, (prev._count?.reposts || prev.reposts?.length || 0) - 1),
            },
          };
        });
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id !== viewPost.id) return p;
            return {
              ...p,
              reposts: (p.reposts || []).filter((r) => r.id !== repostId),
              _count: {
                ...p._count,
                reposts: Math.max(0, (p._count?.reposts || p.reposts?.length || 0) - 1),
              },
            };
          })
        );
        setSelectedInspectRepostIds((prev) => prev.filter((id) => id !== repostId));
      } else {
        const err = await res.json();
        throw new Error(err.error || 'Repost silinemedi');
      }
    } catch (err: any) {
      toast({ title: 'Hata', description: err.message, variant: 'destructive' });
    }
  };

  const handleDeleteInspectBookmark = async (bookmarkId: string) => {
    if (!viewPost) return;
    try {
      const res = await fetch(`/api/admin/posts/${viewPost.id}/bookmarks/${bookmarkId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast({ title: 'Kaydetme Silindi' });
        setViewPost((prev) => {
          if (!prev) return null;
          const updated = (prev.bookmarks || []).filter((b) => b.id !== bookmarkId);
          return {
            ...prev,
            bookmarks: updated,
            _count: {
              ...prev._count,
              bookmarks: Math.max(0, (prev._count?.bookmarks || prev.bookmarks?.length || 0) - 1),
            },
          };
        });
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id !== viewPost.id) return p;
            return {
              ...p,
              bookmarks: (p.bookmarks || []).filter((b) => b.id !== bookmarkId),
              _count: {
                ...p._count,
                bookmarks: Math.max(0, (p._count?.bookmarks || p.bookmarks?.length || 0) - 1),
              },
            };
          })
        );
        setSelectedInspectBookmarkIds((prev) => prev.filter((id) => id !== bookmarkId));
      } else {
        const err = await res.json();
        throw new Error(err.error || 'Kaydetme silinemedi');
      }
    } catch (err: any) {
      toast({ title: 'Hata', description: err.message, variant: 'destructive' });
    }
  };

  // Bulk deletion handler in Inspect modal
  const handleConfirmBulkModerationDelete = async () => {
    if (!viewPost || !bulkModerationTarget) return;
    const { type, ids } = bulkModerationTarget;
    if (ids.length === 0) return;

    setIsBulkModerationLoading(true);
    try {
      let endpoint = '';
      let bodyKey = '';
      if (type === 'comment') {
        endpoint = `/api/admin/posts/${viewPost.id}/comments`;
        bodyKey = 'commentIds';
      } else if (type === 'like') {
        endpoint = `/api/admin/posts/${viewPost.id}/likes`;
        bodyKey = 'likeIds';
      } else if (type === 'repost') {
        endpoint = `/api/admin/posts/${viewPost.id}/reposts`;
        bodyKey = 'repostIds';
      } else if (type === 'bookmark') {
        endpoint = `/api/admin/posts/${viewPost.id}/bookmarks`;
        bodyKey = 'bookmarkIds';
      }

      const res = await fetch(endpoint, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [bodyKey]: ids }),
      });
      if (res.ok) {
        toast({ title: 'İşlem Başarılı' });
        // Update viewPost locally
        setViewPost((prev) => {
          if (!prev) return null;
          const updated = (prev[type + 's' as keyof AdminPostItem] as any[] || []).filter((i: any) => !ids.includes(i.id));
          return {
            ...prev,
            [type + 's']: updated,
            _count: {
              ...prev._count,
              [type + 's']: Math.max(0, (prev._count?.[type + 's' as keyof typeof prev._count] || 0) - ids.length),
            },
          };
        });
        // Update main state
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id !== viewPost.id) return p;
            const updated = (p[type + 's' as keyof AdminPostItem] as any[] || []).filter((i: any) => !ids.includes(i.id));
            return {
              ...p,
              [type + 's']: updated,
              _count: {
                ...p._count,
                [type + 's']: Math.max(0, (p._count?.[type + 's' as keyof typeof p._count] || 0) - ids.length),
              },
            };
          })
        );
        if (type === 'comment') setSelectedInspectCommentIds([]);
        if (type === 'like') setSelectedInspectLikeIds([]);
        if (type === 'repost') setSelectedInspectRepostIds([]);
        if (type === 'bookmark') setSelectedInspectBookmarkIds([]);
        setBulkModerationTarget(null);
      } else {
        throw new Error('İşlem başarısız');
      }
    } catch (err: any) {
      toast({ title: 'Hata', description: err.message, variant: 'destructive' });
    } finally {
      setIsBulkModerationLoading(false);
    }
  };

  const handleToggleSelectInspectComment = (id: string) => {
    setSelectedInspectCommentIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };
  const handleSelectAllInspectComments = (allIds: string[]) => {
    if (allIds.every((id) => selectedInspectCommentIds.includes(id))) {
      setSelectedInspectCommentIds((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      setSelectedInspectCommentIds((prev) => Array.from(new Set([...prev, ...allIds])));
    }
  };

  const handleToggleSelectInspectLike = (id: string) => {
    setSelectedInspectLikeIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };
  const handleSelectAllInspectLikes = (allIds: string[]) => {
    if (allIds.every((id) => selectedInspectLikeIds.includes(id))) {
      setSelectedInspectLikeIds((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      setSelectedInspectLikeIds((prev) => Array.from(new Set([...prev, ...allIds])));
    }
  };

  const handleToggleSelectInspectRepost = (id: string) => {
    setSelectedInspectRepostIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };
  const handleSelectAllInspectReposts = (allIds: string[]) => {
    if (allIds.every((id) => selectedInspectRepostIds.includes(id))) {
      setSelectedInspectRepostIds((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      setSelectedInspectRepostIds((prev) => Array.from(new Set([...prev, ...allIds])));
    }
  };

  const handleToggleSelectInspectBookmark = (id: string) => {
    setSelectedInspectBookmarkIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };
  const handleSelectAllInspectBookmarks = (allIds: string[]) => {
    if (allIds.every((id) => selectedInspectBookmarkIds.includes(id))) {
      setSelectedInspectBookmarkIds((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      setSelectedInspectBookmarkIds((prev) => Array.from(new Set([...prev, ...allIds])));
    }
  };

  // Helper for date formatting
  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  // Metrics
  const totalCount = posts.length;
  const totalInteractions = posts.reduce(
    (sum, p) => sum + (p.likes?.length || p._count.likes) + (p.comments?.length || p._count.comments) + (p.reposts?.length || p._count.reposts),
    0
  );
  const totalViews = posts.reduce((sum, p) => sum + (p.views || 0), 0);
  const selectedCount = selectedIds.length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Topluluk Gönderileri
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 text-xs mt-0.5">
              Gönderileri yönetin, filtreleyin ve etkileşimleri inceleyin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="default"
            size="sm"
            onClick={() => fetchPosts(true)}
            disabled={refreshing}
            className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border dark:text-neutral-200 text-neutral-800 hover:dark:bg-white/10 hover:bg-neutral-100 hover:scale-105 active:scale-95 transition-all rounded-xl text-xs h-8 px-3"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${refreshing ? 'animate-spin' : ''}`} />
            Yenile
          </Button>

          {selectedCount > 0 && (
            <Button
              variant="default"
              size="sm"
              onClick={() => setShowBatchDeleteDialog(true)}
              disabled={isDeleteLoading}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs h-8 px-3 font-semibold shadow-sm hover:scale-105 active:scale-95 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              {isDeleteLoading ? 'Siliniyor...' : `Sil (${selectedCount})`}
            </Button>
          )}

          <Link href="/topluluk" target="_blank">
            <Button
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-8 px-3.5 font-semibold gap-1.5 shadow-sm hover:scale-105 active:scale-95 transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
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
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border dark:border-white/10 border-black/10 rounded-2xl p-3">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <Input
              placeholder="Gönderi ara (metin, yazar, e-posta, etiket, kulüp)..."
              value={tempSearch}
              onChange={(e) => setTempSearch(e.target.value)}
              className="pl-9 h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
            />
            {tempSearch && (
              <button
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:dark:text-white hover:text-neutral-900 transition-colors"
                onClick={() => {
                  setTempSearch('');
                  setSearch('');
                }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Select All Toggle */}
            <Button
              variant="default"
              size="sm"
              onClick={handleSelectAll}
              className={`gap-1.5 dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border dark:text-neutral-200 text-neutral-800 hover:dark:bg-white/10 hover:bg-neutral-100 rounded-xl text-xs h-8.5 px-3 ${
                selectAll ? 'border-blue-500 dark:!bg-blue-500/20 !bg-blue-100 dark:text-blue-300 text-blue-700' : ''
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              {selectAll ? 'Seçimi Bırak' : 'Tümünü Seç'}
            </Button>

            {/* Filter Button */}
            <Popover open={showFilters} onOpenChange={setShowFilters}>
              <PopoverTrigger asChild>
                <Button
                  variant="default"
                  size="sm"
                  className={`gap-1.5 dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border dark:text-neutral-200 text-neutral-800 hover:dark:bg-white/10 hover:bg-neutral-100 rounded-xl text-xs h-8.5 px-3 ${
                    activeFilterCount > 0 ? 'border-blue-500 dark:!bg-blue-500/15 !bg-blue-50 text-blue-600 dark:text-blue-400' : ''
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filtreler</span>
                  {activeFilterCount > 0 && (
                    <span className="h-4 px-1 text-[10px] rounded-full bg-blue-600 text-white font-bold flex items-center justify-center">
                      {activeFilterCount}
                    </span>
                  )}
                  <ChevronDown className="w-3 h-3 text-neutral-400" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-80 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-3.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100 space-y-3 shadow-2xl"
                align="end"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-xs dark:text-white text-neutral-900">Gelişmiş Filtreler</h3>
                  <button
                    onClick={resetFilters}
                    className="text-xs dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900 flex items-center gap-1 transition-colors"
                  >
                    <X className="w-3 h-3" />
                    Sıfırla
                  </button>
                </div>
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
                    className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${
                      isSelected
                        ? 'dark:bg-blue-500/15 bg-blue-100/70'
                        : 'bg-transparent dark:hover:bg-white/5 hover:bg-black/5'
                    }`}
                  >
                    {/* Checkbox */}
                    <button
                      type="button"
                      onClick={() => handleSelectPost(post.id)}
                      className={`flex-shrink-0 w-4.5 h-4.5 rounded-md border-2 flex items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'dark:border-neutral-600 border-neutral-300 hover:border-blue-500'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>

                    {/* Author Avatar */}
                    <div className="flex-shrink-0 w-9 h-9 rounded-xl dark:bg-white/10 bg-black/10 flex items-center justify-center overflow-hidden border dark:border-white/10 border-black/10">
                      {post.author?.image ? (
                        <Image
                          src={post.author.image}
                          alt={post.author.name || ''}
                          width={36}
                          height={36}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-bold dark:text-neutral-200 text-neutral-800">
                          {post.author?.name?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      )}
                    </div>

                    {/* Post & Author Details */}
                    <div className="flex-1 min-w-0">
                      {/* Top row */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold dark:text-white text-neutral-900 text-xs">
                          {post.author?.name || 'İsimsiz'}
                        </span>

                        {post.author?.isAdmin && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-md text-[9px] font-bold dark:bg-white/10 bg-black/5 dark:text-neutral-200 text-neutral-800 border dark:border-white/10 border-black/10">
                            <Shield className="w-2.5 h-2.5 text-blue-500" /> Admin
                          </span>
                        )}

                        {post.author?.verified && (
                          <BadgeCheck className="w-3 h-3 text-blue-500 flex-shrink-0" />
                        )}

                        <span className={`inline-flex items-center px-1.5 py-0.2 rounded-md text-[10px] font-semibold border ${categoryConfig.badge}`}>
                          {categoryConfig.label}
                        </span>

                        {/* Attachments Pills (Clean & Compact) */}
                        {post.poll && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-md text-[10px] font-semibold dark:bg-blue-500/10 bg-blue-50 dark:text-blue-400 text-blue-700 border dark:border-blue-500/20 border-blue-200">
                            <Radio className="w-2.5 h-2.5" /> Anket
                          </span>
                        )}

                        {post.image && (() => {
                          const imgs = parseCommentImages(post.image);
                          return (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-md text-[10px] font-semibold dark:bg-white/10 bg-black/5 dark:text-neutral-300 text-neutral-700 border dark:border-white/10 border-black/10">
                              <ImageIcon className="w-2.5 h-2.5" /> {imgs.length > 1 ? `${imgs.length} Görsel` : 'Görsel'}
                            </span>
                          );
                        })()}

                        {post.attachedWork && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-md text-[10px] font-semibold dark:bg-blue-600/15 bg-blue-100 dark:text-blue-300 text-blue-800 border dark:border-blue-500/30 border-blue-300">
                            <BookOpen className="w-2.5 h-2.5" /> Eser
                          </span>
                        )}

                        {post.club && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-md text-[10px] font-semibold dark:bg-white/10 bg-black/5 dark:text-neutral-300 text-neutral-700 border dark:border-white/10 border-black/10">
                            <Users className="w-2.5 h-2.5" /> {post.club.name}
                          </span>
                        )}
                      </div>

                      {/* Content Snippet */}
                      <p className="text-xs dark:text-neutral-300 text-neutral-700 mt-0.5 line-clamp-1">
                        {post.content}
                      </p>

                      {/* Bottom Meta & Metrics (High Contrast) */}
                      <div className="flex items-center gap-3.5 mt-1 text-xs dark:text-neutral-400 text-neutral-500 flex-wrap font-medium">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5 text-neutral-400" />
                          {post.views || 0}
                        </span>

                        <span className="flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5 text-neutral-400" />
                          {post.likes?.length || post._count.likes}
                        </span>

                        <span className="flex items-center gap-1">
                          <MessageCircle className="w-3.5 h-3.5 text-neutral-400" />
                          {post.comments?.length || post._count.comments}
                        </span>

                        <span className="flex items-center gap-1">
                          <Share2 className="w-3.5 h-3.5 text-neutral-400" />
                          {post.reposts?.length || post._count.reposts}
                        </span>

                        <span className="flex items-center gap-1">
                          <Bookmark className="w-3.5 h-3.5 text-neutral-400" />
                          {post.bookmarks?.length || post._count.bookmarks}
                        </span>

                        <span className="ml-auto text-[10px] dark:text-neutral-400 text-neutral-500">
                          {formatDate(post.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons (Blue / White / Black & High Contrast) */}
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          setViewPost(post);
                          setInspectTab('details');
                          setUserTabSearch('');
                        }}
                        className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:opacity-90 active:scale-95 transition-all gap-1.5 h-7.5 px-3 text-xs font-semibold shadow-xs"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        İncele
                      </Button>

                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => setDeleteTargetPost(post)}
                        className="rounded-xl dark:bg-red-500/15 bg-red-50 border dark:border-red-500/20 border-red-200 dark:text-red-400 text-red-700 hover:bg-red-500/25 active:scale-95 transition-all h-7.5 px-2"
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

      {/* INSPECT DETAIL MODAL WITH USER INTERACTION TABS & COMPACT MULTI-SELECT */}
      <Dialog
        open={!!viewPost}
        onOpenChange={(open) => {
          if (!open) {
            setViewPost(null);
            setSelectedInspectCommentIds([]);
            setSelectedInspectLikeIds([]);
            setSelectedInspectRepostIds([]);
            setSelectedInspectBookmarkIds([]);
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] p-0 flex flex-col overflow-hidden dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10 rounded-3xl shadow-2xl">
          {viewPost && (
            <>
              {/* MODAL COMPACT HEADER */}
              <div className="p-4 pb-3 border-b dark:border-white/10 border-black/10 dark:bg-neutral-900 bg-white">
                <div className="flex items-center justify-between gap-3">
                  {/* Author Profile */}
                  <Link
                    href={`/kullanicilar/${viewPost.author?.id}`}
                    target="_blank"
                    className="flex items-center gap-2.5 group hover:opacity-90 transition-opacity min-w-0"
                  >
                    <div className="relative w-8 h-8 rounded-xl dark:bg-white/10 bg-black/10 flex items-center justify-center overflow-hidden border dark:border-white/10 border-black/10 flex-shrink-0 group-hover:ring-2 group-hover:ring-blue-500/40 transition-all">
                      {viewPost.author?.image ? (
                        <Image
                          src={viewPost.author.image}
                          alt={viewPost.author.name || ''}
                          width={32}
                          height={32}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-bold dark:text-white text-neutral-800">
                          {viewPost.author?.name?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold dark:text-white text-neutral-900 group-hover:text-blue-500 transition-colors truncate">
                          {viewPost.author?.name || 'İsimsiz'}
                        </span>
                        {viewPost.author?.isAdmin && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded-md dark:bg-white/10 bg-black/5 dark:text-neutral-200 text-neutral-800 font-bold border dark:border-white/10 border-black/10">
                            Admin
                          </span>
                        )}
                        {viewPost.author?.verified && (
                          <BadgeCheck className="w-3 h-3 text-blue-500 flex-shrink-0" />
                        )}
                      </div>
                      <div className="text-[10px] dark:text-neutral-400 text-neutral-500 truncate flex items-center gap-1">
                        <span>{viewPost.author?.email}</span>
                        <span>•</span>
                        <span>{formatDate(viewPost.createdAt)}</span>
                      </div>
                    </div>
                  </Link>

                  {/* Top Right Actions */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(viewPost.id);
                        toast({ title: 'Kopyalandı', description: 'Gönderi ID panoya kopyalandı.' });
                      }}
                      className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-mono dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-600 border dark:border-white/5 border-black/5 hover:dark:bg-white/10 hover:bg-black/10 transition-colors"
                      title="ID Kopyala"
                    >
                      <Copy className="w-2.5 h-2.5" />
                      #{viewPost.id.slice(-6)}
                    </button>
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${CATEGORY_LABELS[viewPost.category]?.badge || ''}`}>
                      {CATEGORY_LABELS[viewPost.category]?.label || viewPost.category}
                    </span>
                    <Link
                      href={`/topluluk/${viewPost.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-sm"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Toplulukta Aç
                    </Link>
                  </div>
                </div>

                {/* Compact Navigation Tabs (High Contrast Unified Blue Theme) */}
                <div className="flex items-center gap-1 mt-3 overflow-x-auto scrollbar-none pb-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('details');
                      setUserTabSearch('');
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'details'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10'
                    }`}
                  >
                    <Eye className="w-3 h-3 text-current" />
                    Gönderi
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('likes');
                      setUserTabSearch('');
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'likes'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10'
                    }`}
                  >
                    <Heart className="w-3 h-3 text-current" />
                    Beğeni ({viewPost.likes?.length || viewPost._count?.likes || 0})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('comments');
                      setUserTabSearch('');
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'comments'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10'
                    }`}
                  >
                    <MessageCircle className="w-3 h-3 text-current" />
                    Yorum ({viewPost.comments?.length || viewPost._count?.comments || 0})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('reposts');
                      setUserTabSearch('');
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'reposts'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10'
                    }`}
                  >
                    <Share2 className="w-3 h-3 text-current" />
                    Repost ({viewPost.reposts?.length || viewPost._count?.reposts || 0})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('bookmarks');
                      setUserTabSearch('');
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'bookmarks'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10'
                    }`}
                  >
                    <Bookmark className="w-3 h-3 text-current" />
                    Kaydetme ({viewPost.bookmarks?.length || viewPost._count?.bookmarks || 0})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInspectTab('views');
                      setUserTabSearch('');
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      inspectTab === 'views'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10'
                    }`}
                  >
                    <Activity className="w-3 h-3 text-current" />
                    Günlük ({viewPost.communityInteractions?.length || 0})
                  </button>
                </div>
              </div>

              {/* MODAL COMPACT BODY */}
              <div className="p-4 overflow-y-auto flex-1 max-h-[52vh]">
                {/* TAB 1: DETAILS */}
                {inspectTab === 'details' && (
                  <div className="space-y-4">
                    {/* Post Content */}
                    <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-3.5 border dark:border-white/5 border-black/5 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] text-neutral-400">
                        <span className="font-bold uppercase tracking-wider">İçerik</span>
                        <span>{viewPost.content.length} karakter</span>
                      </div>
                      <p className="text-xs dark:text-neutral-100 text-neutral-800 leading-relaxed whitespace-pre-wrap font-normal">
                        {viewPost.content}
                      </p>
                    </div>

                    {/* Image Preview (Single or Multi-Image 1-4 Grid) */}
                    {viewPost.image && (() => {
                      const images = parseCommentImages(viewPost.image);
                      if (images.length === 0) return null;
                      return (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                            {images.length > 1 ? `Görseller (${images.length})` : 'Görsel'}
                          </span>
                          {images.length === 1 ? (
                            <div className="relative rounded-2xl overflow-hidden border dark:border-white/10 border-black/10 bg-neutral-950/40 flex items-center justify-center p-1.5 max-h-56 group">
                              <Image
                                src={images[0]}
                                alt="Gönderi görseli"
                                width={800}
                                height={800}
                                className="w-auto h-auto max-h-52 max-w-full object-contain rounded-xl mx-auto"
                              />
                              <a
                                href={images[0]}
                                target="_blank"
                                rel="noreferrer"
                                className="absolute top-2 right-2 p-1 rounded-lg bg-black/75 text-white opacity-0 group-hover:opacity-100 transition-opacity text-[10px] flex items-center gap-1 shadow"
                              >
                                <ExternalLink className="w-3 h-3" /> Aç
                              </a>
                            </div>
                          ) : (
                            <div className={`grid gap-2 ${images.length === 2 ? 'grid-cols-2' : images.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
                              {images.map((imgUrl, idx) => (
                                <div
                                  key={idx}
                                  className="relative rounded-xl overflow-hidden border dark:border-white/10 border-black/10 bg-neutral-950/40 p-1 flex items-center justify-center max-h-28 group"
                                >
                                  <Image
                                    src={imgUrl}
                                    alt={`Görsel ${idx + 1}`}
                                    width={400}
                                    height={400}
                                    className="w-auto h-auto max-h-24 max-w-full object-contain rounded-lg"
                                  />
                                  <a
                                    href={imgUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="absolute top-1 right-1 p-0.5 rounded bg-black/75 text-white opacity-0 group-hover:opacity-100 transition-opacity text-[9px]"
                                  >
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Attached Poll */}
                    {viewPost.poll && (
                      <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-3.5 border dark:border-white/5 border-black/5 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold dark:text-white text-neutral-900 flex items-center gap-1.5">
                            <Radio className="w-3.5 h-3.5 text-blue-500" />
                            {viewPost.poll.question}
                          </span>
                          {viewPost.poll.expiresAt && (
                            <span className="text-[10px] text-neutral-400">
                              Bitiş: {formatDate(viewPost.poll.expiresAt)}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1.5 pt-0.5">
                          {(() => {
                            const totalVotes = (viewPost.poll.options || []).reduce(
                              (sum, o) => sum + (o.votes?.length || o._count?.votes || 0),
                              0
                            );
                            return (viewPost.poll.options || []).map((opt) => {
                              const voteCount = opt.votes?.length || opt._count?.votes || 0;
                              const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
                              return (
                                <div key={opt.id} className="space-y-1">
                                  <div className="flex justify-between text-[11px] font-medium dark:text-neutral-300 text-neutral-700">
                                    <span>{opt.text}</span>
                                    <span className="text-blue-500 font-bold">%{percentage} ({voteCount})</span>
                                  </div>
                                  <div className="w-full h-1.5 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-blue-600 rounded-full transition-all duration-300"
                                      style={{ width: `${percentage}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            });
                          })()}
                        </div>
                      </div>
                    )}

                    {/* Attached Literary Entities */}
                    {(viewPost.attachedWork || viewPost.attachedEntry || viewPost.club || (viewPost.tags && viewPost.tags.length > 0)) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {viewPost.attachedWork && (
                          <div className="p-2.5 rounded-xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-blue-500 flex-shrink-0" />
                            <div className="min-w-0">
                              <span className="text-[10px] text-blue-500 font-bold block">Eser</span>
                              <span className="font-semibold dark:text-white text-neutral-900 truncate block">
                                {viewPost.attachedWork.title}
                              </span>
                            </div>
                          </div>
                        )}

                        {viewPost.attachedEntry && (
                          <div className="p-2.5 rounded-xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-blue-500 flex-shrink-0" />
                            <div className="min-w-0">
                              <span className="text-[10px] text-blue-500 font-bold block">Alıntı/Bölüm</span>
                              <span className="font-semibold dark:text-white text-neutral-900 truncate block">
                                {viewPost.attachedEntry.title}
                              </span>
                            </div>
                          </div>
                        )}

                        {viewPost.club && (
                          <div className="p-2.5 rounded-xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 flex items-center gap-2">
                            <Users className="w-4 h-4 text-neutral-400 flex-shrink-0" />
                            <div className="min-w-0">
                              <span className="text-[10px] text-neutral-400 font-bold block">Kulüp</span>
                              <span className="font-semibold dark:text-white text-neutral-900 truncate block">
                                {viewPost.club.name}
                              </span>
                            </div>
                          </div>
                        )}

                        {viewPost.tags && viewPost.tags.length > 0 && (
                          <div className="p-2.5 rounded-xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 flex items-center gap-1.5 flex-wrap">
                            <Tag className="w-3 h-3 text-neutral-400 flex-shrink-0" />
                            {viewPost.tags.map((tm) => (
                              <span key={tm.tagId || tm.tag?.id} className="text-[10px] text-blue-500 font-medium">
                                #{tm.tag?.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: LIKES */}
                {inspectTab === 'likes' && (() => {
                  const allLikes = viewPost.likes || [];
                  const filteredLikes = allLikes.filter((like) => {
                    if (!userTabSearch) return true;
                    const q = userTabSearch.toLowerCase();
                    return (
                      like.user?.name?.toLowerCase().includes(q) ||
                      like.user?.email?.toLowerCase().includes(q)
                    );
                  });
                  const filteredIds = filteredLikes.map((l) => l.id);
                  const isAllSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedInspectLikeIds.includes(id));
                  const selectedInThisTabCount = selectedInspectLikeIds.length;

                  return (
                    <div className="space-y-2.5 flex-1 flex flex-col">
                      {/* Compact Controls */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="relative flex-1">
                          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                          <Input
                            placeholder="Beğenenlerde ara..."
                            value={userTabSearch}
                            onChange={(e) => setUserTabSearch(e.target.value)}
                            className="pl-8 h-7.5 text-xs rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10"
                          />
                          {userTabSearch && (
                            <button
                              type="button"
                              onClick={() => setUserTabSearch('')}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {filteredLikes.length > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleSelectAllInspectLikes(filteredIds)}
                            className="rounded-xl text-[11px] h-7.5 px-2.5 gap-1 border-blue-500/30 text-blue-500 hover:bg-blue-500/10 font-semibold flex-shrink-0"
                          >
                            {isAllSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                            {isAllSelected ? 'Bırak' : 'Tümünü Seç'}
                          </Button>
                        )}
                      </div>

                      {/* Compact Bulk Action Bar */}
                      {selectedInThisTabCount > 0 && (
                        <div className="flex items-center justify-between p-2 px-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-blue-500">
                              {selectedInThisTabCount} beğeni seçildi
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedInspectLikeIds([])}
                              className="text-[11px] text-neutral-400 hover:underline"
                            >
                              Temizle
                            </button>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              setBulkModerationTarget({
                                type: 'like',
                                ids: selectedInspectLikeIds,
                              })
                            }
                            className="bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-bold h-6.5 px-2.5 gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            Seçilenleri Kaldır ({selectedInThisTabCount})
                          </Button>
                        </div>
                      )}

                      {filteredLikes.length === 0 ? (
                        <div className="text-center py-10 text-neutral-400 text-xs">
                          <Heart className="w-6 h-6 text-neutral-400 mx-auto mb-1.5 opacity-60" />
                          <p className="font-semibold dark:text-neutral-300 text-neutral-700">
                            {userTabSearch ? 'Beğeni bulunamadı' : 'Henüz Beğeni Yok'}
                          </p>
                        </div>
                      ) : (
                        <ScrollArea className="h-[340px] w-full pr-1">
                          <div className="space-y-1.5 pb-1">
                            {filteredLikes.map((like) => {
                              const isSelected = selectedInspectLikeIds.includes(like.id);
                              return (
                                <div
                                  key={like.id}
                                  onClick={() => handleToggleSelectInspectLike(like.id)}
                                  className={`flex items-center justify-between p-2 px-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                                    isSelected
                                      ? 'dark:bg-blue-500/15 bg-blue-50 border-blue-500 ring-1 ring-blue-500/40'
                                      : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 hover:border-blue-500/30'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    {/* Checkbox */}
                                    <div
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleSelectInspectLike(like.id);
                                      }}
                                      className={`w-4 h-4 rounded flex items-center justify-center transition-all flex-shrink-0 ${
                                        isSelected
                                          ? 'bg-blue-600 text-white'
                                          : 'border dark:border-white/30 border-black/30'
                                      }`}
                                    >
                                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                    </div>

                                    {/* User */}
                                    <Link
                                      href={`/kullanicilar/${like.user?.id || like.userId}`}
                                      target="_blank"
                                      onClick={(e) => e.stopPropagation()}
                                      className="flex items-center gap-2 min-w-0 hover:opacity-90 transition-opacity"
                                    >
                                      {like.user?.image ? (
                                        <Image
                                          src={like.user.image}
                                          alt={like.user.name || ''}
                                          width={28}
                                          height={28}
                                          className="w-7 h-7 rounded-lg object-cover flex-shrink-0"
                                        />
                                      ) : (
                                        <div className="w-7 h-7 rounded-lg dark:bg-white/10 bg-black/10 dark:text-neutral-200 text-neutral-800 font-bold flex items-center justify-center text-[10px] flex-shrink-0">
                                          {like.user?.name?.charAt(0) || 'U'}
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <div className="font-semibold text-xs dark:text-white text-neutral-900 truncate">
                                          {like.user?.name || 'İsimsiz'}
                                        </div>
                                        <div className="text-[10px] text-neutral-400 truncate">
                                          {like.user?.email}
                                        </div>
                                      </div>
                                    </Link>
                                  </div>

                                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                                    <span className="text-[10px] text-neutral-400 hidden xs:inline">
                                      {formatDate(like.createdAt)}
                                    </span>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteInspectLike(like.id);
                                      }}
                                      title="Beğeniyi Kaldır"
                                      className="w-6.5 h-6.5 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-500/10"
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
                    </div>
                  );
                })()}

                {/* TAB 3: COMMENTS */}
                {inspectTab === 'comments' && (() => {
                  const allComments = viewPost.comments || [];
                  const filteredComments = allComments.filter((comment) => {
                    if (!userTabSearch) return true;
                    const q = userTabSearch.toLowerCase();
                    return (
                      comment.content?.toLowerCase().includes(q) ||
                      comment.author?.name?.toLowerCase().includes(q) ||
                      comment.author?.email?.toLowerCase().includes(q)
                    );
                  });
                  const filteredIds = filteredComments.map((c) => c.id);
                  const isAllSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedInspectCommentIds.includes(id));
                  const selectedInThisTabCount = selectedInspectCommentIds.length;

                  return (
                    <div className="space-y-2.5 flex-1 flex flex-col">
                      {/* Compact Controls */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="relative flex-1">
                          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                          <Input
                            placeholder="Yorumlarda ara..."
                            value={userTabSearch}
                            onChange={(e) => setUserTabSearch(e.target.value)}
                            className="pl-8 h-7.5 text-xs rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10"
                          />
                          {userTabSearch && (
                            <button
                              type="button"
                              onClick={() => setUserTabSearch('')}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {filteredComments.length > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleSelectAllInspectComments(filteredIds)}
                            className="rounded-xl text-[11px] h-7.5 px-2.5 gap-1 border-blue-500/30 text-blue-500 hover:bg-blue-500/10 font-semibold flex-shrink-0"
                          >
                            {isAllSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                            {isAllSelected ? 'Bırak' : 'Tümünü Seç'}
                          </Button>
                        )}
                      </div>

                      {/* Compact Bulk Action Bar */}
                      {selectedInThisTabCount > 0 && (
                        <div className="flex items-center justify-between p-2 px-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-blue-500">
                              {selectedInThisTabCount} yorum seçildi
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedInspectCommentIds([])}
                              className="text-[11px] text-neutral-400 hover:underline"
                            >
                              Temizle
                            </button>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              setBulkModerationTarget({
                                type: 'comment',
                                ids: selectedInspectCommentIds,
                              })
                            }
                            className="bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-bold h-6.5 px-2.5 gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            Seçilenleri Sil ({selectedInThisTabCount})
                          </Button>
                        </div>
                      )}

                      {filteredComments.length === 0 ? (
                        <div className="text-center py-10 text-neutral-400 text-xs">
                          <MessageCircle className="w-6 h-6 text-neutral-400 mx-auto mb-1.5 opacity-60" />
                          <p className="font-semibold dark:text-neutral-300 text-neutral-700">
                            {userTabSearch ? 'Yorum bulunamadı' : 'Henüz Yorum Yok'}
                          </p>
                        </div>
                      ) : (
                        <ScrollArea className="h-[340px] w-full pr-1">
                          <div className="space-y-2 pb-1">
                            {filteredComments.map((comment) => {
                              const isSelected = selectedInspectCommentIds.includes(comment.id);
                              const images = parseCommentImages(comment.image);
                              return (
                                <div
                                  key={comment.id}
                                  onClick={() => handleToggleSelectInspectComment(comment.id)}
                                  className={`p-2.5 rounded-xl border transition-all space-y-1.5 cursor-pointer select-none ${
                                    isSelected
                                      ? 'dark:bg-blue-500/15 bg-blue-50 border-blue-500 ring-1 ring-blue-500/40'
                                      : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 hover:border-blue-500/30'
                                  }`}
                                >
                                  {/* Top */}
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <div
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleSelectInspectComment(comment.id);
                                        }}
                                        className={`w-4 h-4 rounded flex items-center justify-center transition-all flex-shrink-0 ${
                                          isSelected
                                            ? 'bg-blue-600 text-white'
                                            : 'border dark:border-white/30 border-black/30'
                                        }`}
                                      >
                                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                      </div>

                                      <Link
                                        href={`/kullanicilar/${comment.author?.id}`}
                                        target="_blank"
                                        onClick={(e) => e.stopPropagation()}
                                        className="flex items-center gap-2 min-w-0 hover:opacity-90"
                                      >
                                        {comment.author?.image ? (
                                          <Image
                                            src={comment.author.image}
                                            alt={comment.author.name || ''}
                                            width={28}
                                            height={28}
                                            className="w-7 h-7 rounded-lg object-cover flex-shrink-0"
                                          />
                                        ) : (
                                          <div className="w-7 h-7 rounded-lg dark:bg-white/10 bg-black/10 dark:text-neutral-200 text-neutral-800 font-bold flex items-center justify-center text-[10px] flex-shrink-0">
                                            {comment.author?.name?.charAt(0) || 'U'}
                                          </div>
                                        )}
                                        <div className="min-w-0">
                                          <span className="font-semibold text-xs dark:text-white text-neutral-900 truncate block">
                                            {comment.author?.name || 'İsimsiz'}
                                          </span>
                                          <span className="text-[10px] text-neutral-400 truncate block">
                                            {comment.author?.email}
                                          </span>
                                        </div>
                                      </Link>
                                    </div>

                                    <div className="flex items-center gap-2 flex-shrink-0">
                                      <span className="text-[10px] text-neutral-400 hidden xs:inline">
                                        {formatDate(comment.createdAt)}
                                      </span>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeleteInspectComment(comment.id);
                                        }}
                                        title="Yorumu Sil"
                                        className="w-6.5 h-6.5 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-500/10"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </Button>
                                    </div>
                                  </div>

                                  {/* Content */}
                                  {comment.content && (
                                    <p className="text-xs dark:text-neutral-200 text-neutral-800 pl-6 leading-relaxed whitespace-pre-wrap">
                                      {comment.content}
                                    </p>
                                  )}

                                  {/* Multi-images */}
                                  {images.length > 0 && (
                                    <div className="pl-6 pt-0.5" onClick={(e) => e.stopPropagation()}>
                                      <div className={`grid gap-1.5 max-w-sm ${images.length === 1 ? 'grid-cols-1 max-w-[140px]' : images.length === 2 ? 'grid-cols-2' : images.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
                                        {images.map((imgUrl, idx) => (
                                          <div
                                            key={idx}
                                            className="relative rounded-lg overflow-hidden border dark:border-white/10 border-black/10 bg-neutral-950/40 p-0.5 flex items-center justify-center max-h-16 group/cimg"
                                          >
                                            <Image
                                              src={imgUrl}
                                              alt={`Görsel ${idx + 1}`}
                                              width={160}
                                              height={160}
                                              className="w-auto h-auto max-h-14 max-w-full object-contain rounded"
                                            />
                                            <a
                                              href={imgUrl}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="absolute inset-0 bg-black/60 opacity-0 group-hover/cimg:opacity-100 flex items-center justify-center text-white text-[9px] transition-opacity"
                                            >
                                              <ExternalLink className="w-2.5 h-2.5" />
                                            </a>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {comment._count && (
                                    <div className="flex items-center gap-2 text-[10px] text-neutral-400 pl-6">
                                      <span>{comment._count.likes || 0} Beğeni</span>
                                      <span>•</span>
                                      <span>{comment._count.replies || 0} Yanıt</span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </ScrollArea>
                      )}
                    </div>
                  );
                })()}

                {/* TAB 4: REPOSTS */}
                {inspectTab === 'reposts' && (() => {
                  const allReposts = viewPost.reposts || [];
                  const filteredReposts = allReposts.filter((repost) => {
                    if (!userTabSearch) return true;
                    const q = userTabSearch.toLowerCase();
                    return (
                      repost.author?.name?.toLowerCase().includes(q) ||
                      repost.author?.email?.toLowerCase().includes(q)
                    );
                  });
                  const filteredIds = filteredReposts.map((r) => r.id);
                  const isAllSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedInspectRepostIds.includes(id));
                  const selectedInThisTabCount = selectedInspectRepostIds.length;

                  return (
                    <div className="space-y-2.5 flex-1 flex flex-col">
                      {/* Compact Controls */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="relative flex-1">
                          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                          <Input
                            placeholder="Repostlarda ara..."
                            value={userTabSearch}
                            onChange={(e) => setUserTabSearch(e.target.value)}
                            className="pl-8 h-7.5 text-xs rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10"
                          />
                          {userTabSearch && (
                            <button
                              type="button"
                              onClick={() => setUserTabSearch('')}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {filteredReposts.length > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleSelectAllInspectReposts(filteredIds)}
                            className="rounded-xl text-[11px] h-7.5 px-2.5 gap-1 border-blue-500/30 text-blue-500 hover:bg-blue-500/10 font-semibold flex-shrink-0"
                          >
                            {isAllSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                            {isAllSelected ? 'Bırak' : 'Tümünü Seç'}
                          </Button>
                        )}
                      </div>

                      {/* Compact Bulk Action Bar */}
                      {selectedInThisTabCount > 0 && (
                        <div className="flex items-center justify-between p-2 px-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-blue-500">
                              {selectedInThisTabCount} repost seçildi
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedInspectRepostIds([])}
                              className="text-[11px] text-neutral-400 hover:underline"
                            >
                              Temizle
                            </button>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              setBulkModerationTarget({
                                type: 'repost',
                                ids: selectedInspectRepostIds,
                              })
                            }
                            className="bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-bold h-6.5 px-2.5 gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            Seçilenleri Sil ({selectedInThisTabCount})
                          </Button>
                        </div>
                      )}

                      {filteredReposts.length === 0 ? (
                        <div className="text-center py-10 text-neutral-400 text-xs">
                          <Share2 className="w-6 h-6 text-neutral-400 mx-auto mb-1.5 opacity-60" />
                          <p className="font-semibold dark:text-neutral-300 text-neutral-700">
                            {userTabSearch ? 'Repost bulunamadı' : 'Henüz Repost Yok'}
                          </p>
                        </div>
                      ) : (
                        <ScrollArea className="h-[340px] w-full pr-1">
                          <div className="space-y-1.5 pb-1">
                            {filteredReposts.map((repost) => {
                              const isSelected = selectedInspectRepostIds.includes(repost.id);
                              return (
                                <div
                                  key={repost.id}
                                  onClick={() => handleToggleSelectInspectRepost(repost.id)}
                                  className={`flex items-center justify-between p-2 px-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                                    isSelected
                                      ? 'dark:bg-blue-500/15 bg-blue-50 border-blue-500 ring-1 ring-blue-500/40'
                                      : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 hover:border-blue-500/30'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleSelectInspectRepost(repost.id);
                                      }}
                                      className={`w-4 h-4 rounded flex items-center justify-center transition-all flex-shrink-0 ${
                                        isSelected
                                          ? 'bg-blue-600 text-white'
                                          : 'border dark:border-white/30 border-black/30'
                                      }`}
                                    >
                                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                    </div>

                                    <Link
                                      href={`/kullanicilar/${repost.author?.id}`}
                                      target="_blank"
                                      onClick={(e) => e.stopPropagation()}
                                      className="flex items-center gap-2 min-w-0 hover:opacity-90"
                                    >
                                      {repost.author?.image ? (
                                        <Image
                                          src={repost.author.image}
                                          alt={repost.author.name || ''}
                                          width={28}
                                          height={28}
                                          className="w-7 h-7 rounded-lg object-cover flex-shrink-0"
                                        />
                                      ) : (
                                        <div className="w-7 h-7 rounded-lg dark:bg-white/10 bg-black/10 dark:text-neutral-200 text-neutral-800 font-bold flex items-center justify-center text-[10px] flex-shrink-0">
                                          {repost.author?.name?.charAt(0) || 'U'}
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <span className="font-semibold text-xs dark:text-white text-neutral-900 truncate block">
                                          {repost.author?.name || 'İsimsiz'}
                                        </span>
                                        <span className="text-[10px] text-neutral-400 truncate block">
                                          {repost.author?.email}
                                        </span>
                                      </div>
                                    </Link>
                                  </div>

                                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                                    <span className="text-[10px] text-neutral-400 hidden xs:inline">
                                      {formatDate(repost.createdAt)}
                                    </span>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteInspectRepost(repost.id);
                                      }}
                                      title="Repostu Kaldır"
                                      className="w-6.5 h-6.5 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-500/10"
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
                    </div>
                  );
                })()}

                {/* TAB 5: BOOKMARKS */}
                {inspectTab === 'bookmarks' && (() => {
                  const allBookmarks = viewPost.bookmarks || [];
                  const filteredBookmarks = allBookmarks.filter((bookmark) => {
                    if (!userTabSearch) return true;
                    const q = userTabSearch.toLowerCase();
                    return (
                      bookmark.user?.name?.toLowerCase().includes(q) ||
                      bookmark.user?.email?.toLowerCase().includes(q)
                    );
                  });
                  const filteredIds = filteredBookmarks.map((b) => b.id);
                  const isAllSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedInspectBookmarkIds.includes(id));
                  const selectedInThisTabCount = selectedInspectBookmarkIds.length;

                  return (
                    <div className="space-y-2.5 flex-1 flex flex-col">
                      {/* Compact Controls */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="relative flex-1">
                          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                          <Input
                            placeholder="Kaydedenlerde ara..."
                            value={userTabSearch}
                            onChange={(e) => setUserTabSearch(e.target.value)}
                            className="pl-8 h-7.5 text-xs rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10"
                          />
                          {userTabSearch && (
                            <button
                              type="button"
                              onClick={() => setUserTabSearch('')}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {filteredBookmarks.length > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleSelectAllInspectBookmarks(filteredIds)}
                            className="rounded-xl text-[11px] h-7.5 px-2.5 gap-1 border-blue-500/30 text-blue-500 hover:bg-blue-500/10 font-semibold flex-shrink-0"
                          >
                            {isAllSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                            {isAllSelected ? 'Bırak' : 'Tümünü Seç'}
                          </Button>
                        )}
                      </div>

                      {/* Compact Bulk Action Bar */}
                      {selectedInThisTabCount > 0 && (
                        <div className="flex items-center justify-between p-2 px-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-blue-500">
                              {selectedInThisTabCount} kaydetme seçildi
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedInspectBookmarkIds([])}
                              className="text-[11px] text-neutral-400 hover:underline"
                            >
                              Temizle
                            </button>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              setBulkModerationTarget({
                                type: 'bookmark',
                                ids: selectedInspectBookmarkIds,
                              })
                            }
                            className="bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-bold h-6.5 px-2.5 gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            Seçilenleri Kaldır ({selectedInThisTabCount})
                          </Button>
                        </div>
                      )}

                      {filteredBookmarks.length === 0 ? (
                        <div className="text-center py-10 text-neutral-400 text-xs">
                          <Bookmark className="w-6 h-6 text-neutral-400 mx-auto mb-1.5 opacity-60" />
                          <p className="font-semibold dark:text-neutral-300 text-neutral-700">
                            {userTabSearch ? 'Kaydetme bulunamadı' : 'Henüz Kaydeden Yok'}
                          </p>
                        </div>
                      ) : (
                        <ScrollArea className="h-[340px] w-full pr-1">
                          <div className="space-y-1.5 pb-1">
                            {filteredBookmarks.map((bookmark) => {
                              const isSelected = selectedInspectBookmarkIds.includes(bookmark.id);
                              return (
                                <div
                                  key={bookmark.id}
                                  onClick={() => handleToggleSelectInspectBookmark(bookmark.id)}
                                  className={`flex items-center justify-between p-2 px-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                                    isSelected
                                      ? 'dark:bg-blue-500/15 bg-blue-50 border-blue-500 ring-1 ring-blue-500/40'
                                      : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 hover:border-blue-500/30'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleSelectInspectBookmark(bookmark.id);
                                      }}
                                      className={`w-4 h-4 rounded flex items-center justify-center transition-all flex-shrink-0 ${
                                        isSelected
                                          ? 'bg-blue-600 text-white'
                                          : 'border dark:border-white/30 border-black/30'
                                      }`}
                                    >
                                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                    </div>

                                    <Link
                                      href={`/kullanicilar/${bookmark.user?.id || bookmark.userId}`}
                                      target="_blank"
                                      onClick={(e) => e.stopPropagation()}
                                      className="flex items-center gap-2 min-w-0 hover:opacity-90"
                                    >
                                      {bookmark.user?.image ? (
                                        <Image
                                          src={bookmark.user.image}
                                          alt={bookmark.user.name || ''}
                                          width={28}
                                          height={28}
                                          className="w-7 h-7 rounded-lg object-cover flex-shrink-0"
                                        />
                                      ) : (
                                        <div className="w-7 h-7 rounded-lg dark:bg-white/10 bg-black/10 dark:text-neutral-200 text-neutral-800 font-bold flex items-center justify-center text-[10px] flex-shrink-0">
                                          {bookmark.user?.name?.charAt(0) || 'U'}
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <span className="font-semibold text-xs dark:text-white text-neutral-900 truncate block">
                                          {bookmark.user?.name || 'İsimsiz'}
                                        </span>
                                        <span className="text-[10px] text-neutral-400 truncate block">
                                          {bookmark.user?.email}
                                        </span>
                                      </div>
                                    </Link>
                                  </div>

                                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                                    <span className="text-[10px] text-neutral-400 hidden xs:inline">
                                      {formatDate(bookmark.createdAt)}
                                    </span>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteInspectBookmark(bookmark.id);
                                      }}
                                      title="Kaydetme Kaydını Kaldır"
                                      className="w-6.5 h-6.5 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-500/10"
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
                    </div>
                  );
                })()}

                {/* TAB 6: ACTIVITY & VIEWS */}
                {inspectTab === 'views' && (
                  <div className="space-y-2 flex-1 flex flex-col">
                    {(!viewPost.communityInteractions || viewPost.communityInteractions.length === 0) ? (
                      <div className="text-center py-10 text-neutral-400 text-xs">
                        <Activity className="w-6 h-6 text-neutral-400 mx-auto mb-1.5 opacity-60" />
                        <p className="font-semibold dark:text-neutral-300 text-neutral-700">Etkileşim Günlüğü Boş</p>
                        <p className="text-[10px] mt-0.5">Toplam Görüntülenme: <strong className="text-blue-500">{viewPost.views || 0}</strong></p>
                      </div>
                    ) : (
                      <ScrollArea className="h-[340px] w-full pr-1">
                        <div className="space-y-1.5 pb-1">
                          {viewPost.communityInteractions.map((interaction) => (
                            <Link
                              key={interaction.id}
                              href={`/kullanicilar/${interaction.user?.id}`}
                              target="_blank"
                              className="flex items-center justify-between p-2 px-2.5 rounded-xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 hover:border-blue-500/40 transition-all group"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {interaction.user?.image ? (
                                  <Image
                                    src={interaction.user.image}
                                    alt={interaction.user.name || ''}
                                    width={26}
                                    height={26}
                                    className="w-6.5 h-6.5 rounded-lg object-cover"
                                  />
                                ) : (
                                  <div className="w-6.5 h-6.5 rounded-lg dark:bg-white/10 bg-black/10 dark:text-neutral-200 text-neutral-800 font-bold flex items-center justify-center text-[10px]">
                                    {interaction.user?.name?.charAt(0) || 'U'}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <span className="font-semibold text-xs dark:text-white text-neutral-900 truncate block">
                                    {interaction.user?.name || 'Kullanıcı'}
                                  </span>
                                  <span className="text-[10px] text-neutral-400 truncate block">
                                    {interaction.user?.email}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-blue-500/15 text-blue-500 border border-blue-500/30">
                                  {interaction.type}
                                </span>
                                <span className="text-[10px] text-neutral-400">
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

              {/* MODAL COMPACT FOOTER */}
              <div className="px-4 py-2.5 border-t dark:border-white/10 border-black/10 flex items-center justify-between dark:bg-neutral-900 bg-white gap-2 flex-wrap">
                {/* Metrics */}
                <div className="flex items-center gap-2.5 text-[11px] text-neutral-400 font-medium">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3 h-3 text-neutral-400" /> {viewPost.views || 0}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="w-3 h-3 text-neutral-400" /> {viewPost.likes?.length || viewPost._count?.likes || 0}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="w-3 h-3 text-neutral-400" /> {viewPost.comments?.length || viewPost._count?.comments || 0}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Share2 className="w-3 h-3 text-neutral-400" /> {viewPost.reposts?.length || viewPost._count?.reposts || 0}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Bookmark className="w-3 h-3 text-neutral-400" /> {viewPost.bookmarks?.length || viewPost._count?.bookmarks || 0}
                  </span>
                </div>

                {/* Buttons (Blue, White, Black, Red) */}
                <div className="flex items-center gap-1.5 ml-auto">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setViewPost(null);
                      setSelectedInspectCommentIds([]);
                      setSelectedInspectLikeIds([]);
                      setSelectedInspectRepostIds([]);
                      setSelectedInspectBookmarkIds([]);
                    }}
                    className="rounded-xl text-xs h-7.5 px-3 border dark:border-white/10 border-neutral-200 dark:text-neutral-300 text-neutral-700"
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
                    className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:opacity-90 text-xs h-7.5 px-3 font-semibold shadow-xs"
                  >
                    <Pencil className="w-3 h-3 mr-1" />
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
                    className="rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs h-7.5 px-3 font-semibold shadow-sm"
                  >
                    <Trash2 className="w-3 h-3 mr-1" />
                    Gönderiyi Sil
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* EDIT POST MODAL */}
      <Dialog open={!!editPost} onOpenChange={(open) => !open && setEditPost(null)}>
        <DialogContent className="max-w-lg dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-5 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold dark:text-white flex items-center gap-2">
              <Pencil className="w-4 h-4 text-blue-500" />
              Gönderiyi Düzenle
            </DialogTitle>
            <DialogDescription className="text-xs dark:text-neutral-400">
              Yazar: {editPost?.author?.name || 'İsimsiz'} ({editPost?.author?.email})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-3.5 my-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold dark:text-neutral-300">Kategori</Label>
              <div className="grid grid-cols-3 gap-2">
                {(['KESFET', 'DUYURU', 'PROJE'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setEditForm((prev) => ({ ...prev, category: cat }))}
                    className={`py-1.5 px-2.5 rounded-xl text-xs font-semibold border-2 transition-all ${
                      editForm.category === cat
                        ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                        : 'border-transparent dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 hover:dark:bg-white/10 hover:bg-black/10'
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
                rows={4}
                value={editForm.content}
                onChange={(e) => setEditForm((prev) => ({ ...prev, content: e.target.value }))}
                placeholder="Gönderi metnini yazın..."
                className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl text-xs"
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditPost(null)}
                className="rounded-xl text-xs h-8 px-3.5"
              >
                İptal
              </Button>
              <Button
                type="submit"
                disabled={isEditLoading}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-8 px-4 font-semibold shadow-sm"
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

      {/* MODERATION ITEM DELETE DIALOG */}
      <Dialog
        open={!!moderationDeleteItem}
        onOpenChange={(open) => !open && !isModerationDeleteLoading && setModerationDeleteItem(null)}
      >
        <DialogContent className="max-w-md dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center mb-2 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <DialogTitle className="text-center font-bold text-lg dark:text-white">
              {moderationDeleteItem?.type === 'comment' && 'Yorumu Silmek İstiyor Musunuz?'}
              {moderationDeleteItem?.type === 'like' && 'Beğeniyi Kaldırmak İstiyor Musunuz?'}
              {moderationDeleteItem?.type === 'repost' && 'Repost Kaydını Silmek İstiyor Musunuz?'}
              {moderationDeleteItem?.type === 'bookmark' && 'Kaydetme Kaydını Kaldırmak İstiyor Musunuz?'}
            </DialogTitle>
            <DialogDescription className="text-center text-xs dark:text-neutral-400">
              {moderationDeleteItem?.type === 'comment' &&
                'Bu işlem geri alınamaz. Seçilen yorum ve altındaki tüm yanıtlar kalıcı olarak silinecektir.'}
              {moderationDeleteItem?.type === 'like' &&
                'Bu kullanıcının gönderiye ait beğenisi kaldırılacaktır.'}
              {moderationDeleteItem?.type === 'repost' &&
                'Bu kullanıcının yaptığı repost yayından kaldırılacak ve silinecektir.'}
              {moderationDeleteItem?.type === 'bookmark' &&
                'Bu kaydetme kaydı kaldırılacaktır.'}
            </DialogDescription>
          </DialogHeader>

          {moderationDeleteItem && (
            <div className="dark:bg-white/5 bg-black/5 p-3.5 rounded-2xl border dark:border-white/5 border-black/5 text-xs space-y-1.5 my-1">
              <div className="font-semibold dark:text-neutral-200 text-neutral-800">
                Kullanıcı: <span className="font-normal">{moderationDeleteItem.userName || 'Bilinmiyor'}</span>
              </div>
              {moderationDeleteItem.snippet && (
                <div className="italic dark:text-neutral-400 text-neutral-600 line-clamp-3 pt-1 border-t dark:border-white/5 border-black/5">
                  "{moderationDeleteItem.snippet}"
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:justify-center pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModerationDeleteItem(null)}
              disabled={isModerationDeleteLoading}
              className="rounded-xl flex-1"
            >
              Vazgeç
            </Button>
            <Button
              type="button"
              disabled={isModerationDeleteLoading}
              onClick={handleConfirmModerationDelete}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl flex-1"
            >
              {isModerationDeleteLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> Siliniyor...
                </>
              ) : (
                'Evet, Sil'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* BULK MODERATION ITEM DELETE DIALOG */}
      <Dialog
        open={!!bulkModerationTarget}
        onOpenChange={(open) => !open && !isBulkModerationLoading && setBulkModerationTarget(null)}
      >
        <DialogContent className="max-w-md dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center mb-2 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <DialogTitle className="text-center font-bold text-lg dark:text-white">
              {bulkModerationTarget?.type === 'comment' &&
                `Seçilen ${bulkModerationTarget.ids.length} Yorumu Silmek İstiyor Musunuz?`}
              {bulkModerationTarget?.type === 'like' &&
                `Seçilen ${bulkModerationTarget.ids.length} Beğeniyi Kaldırmak İstiyor Musunuz?`}
              {bulkModerationTarget?.type === 'repost' &&
                `Seçilen ${bulkModerationTarget.ids.length} Repostu Silmek İstiyor Musunuz?`}
              {bulkModerationTarget?.type === 'bookmark' &&
                `Seçilen ${bulkModerationTarget.ids.length} Kaydetmeyi Kaldırmak İstiyor Musunuz?`}
            </DialogTitle>
            <DialogDescription className="text-center text-xs dark:text-neutral-400">
              {bulkModerationTarget?.type === 'comment' &&
                `Seçtiğiniz ${bulkModerationTarget.ids.length} adet yorum ve varsa alt yanıtları kalıcı olarak silinecektir. Bu işlem geri alınamaz.`}
              {bulkModerationTarget?.type === 'like' &&
                `Seçtiğiniz ${bulkModerationTarget.ids.length} adet kullanıcının bu gönderiye ait beğenisi kaldırılacaktır.`}
              {bulkModerationTarget?.type === 'repost' &&
                `Seçtiğiniz ${bulkModerationTarget.ids.length} adet repost kaydı yayından kaldırılacak ve silinecektir.`}
              {bulkModerationTarget?.type === 'bookmark' &&
                `Seçtiğiniz ${bulkModerationTarget.ids.length} adet kaydetme kaydı kaldırılacaktır.`}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:justify-center pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setBulkModerationTarget(null)}
              disabled={isBulkModerationLoading}
              className="rounded-xl flex-1"
            >
              Vazgeç
            </Button>
            <Button
              type="button"
              disabled={isBulkModerationLoading}
              onClick={handleConfirmBulkModerationDelete}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl flex-1 font-bold shadow-md"
            >
              {isBulkModerationLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> Siliniyor...
                </>
              ) : (
                `Tümünü Sil (${bulkModerationTarget?.ids.length || 0})`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
