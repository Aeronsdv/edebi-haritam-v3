'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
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
  FolderOpen,
  Eye,
  Map as MapIcon,
  Users,
  BookOpen,
  Trash2,
  Pencil,
  AlertCircle,
  ArrowUpDown,
  CheckSquare,
  Info,
  User,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import { useToast } from '@/components/ui/use-toast';

interface Collection {
  id: string;
  title: string;
  description?: string;
  views: number;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  _count: {
    routes: number;
    artists: number;
    books: number;
  };
  selected?: boolean;
}

interface EditModalData {
  id: string;
  title: string;
  description: string;
}

interface FilterState {
  search: string;
  sort: string;
  selectedUser: string;
}

const ITEMS_PER_PAGE = 20;

export default function CollectionList() {
  const { toast } = useToast();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectAll, setSelectAll] = useState(false);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editModalData, setEditModalData] = useState<EditModalData>({ id: '', title: '', description: '' });
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedCollectionDetail, setSelectedCollectionDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [uniqueUsers, setUniqueUsers] = useState<Array<{ name: string; email: string; collectionCount: number }>>([]);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const [filters, setFilters] = useState<FilterState>({
    search: '',
    sort: 'date-desc',
    selectedUser: '',
  });

  const [tempFilters, setTempFilters] = useState<FilterState>(filters);

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => value !== '' && key !== 'search' && key !== 'sort'
  ).length;

  const fetchCollections = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);

      const response = await fetch(`/api/admin/collections?${params.toString()}`);
      if (response.ok) {
        const data: Collection[] = await response.json();
        let collectionsList = data.map((c) => ({ ...c, selected: false }));

        // Benzersiz kullanıcıları çıkar
        const userMap = new Map<string, { name: string; email: string; collectionCount: number }>();
        data.forEach((c) => {
          const key = c.user.email;
          if (userMap.has(key)) {
            userMap.get(key)!.collectionCount++;
          } else {
            userMap.set(key, { name: c.user.name, email: c.user.email, collectionCount: 1 });
          }
        });
        setUniqueUsers(Array.from(userMap.values()).sort((a, b) => b.collectionCount - a.collectionCount));

        // Kullanıcı filtresi
        if (filters.selectedUser) {
          collectionsList = collectionsList.filter((c) => c.user.email === filters.selectedUser);
        }

        // Client-side sort
        collectionsList.sort((a, b) => {
          switch (filters.sort) {
            case 'title-asc':
              return a.title.localeCompare(b.title);
            case 'title-desc':
              return b.title.localeCompare(a.title);
            case 'date-asc':
              return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            case 'views-desc':
              return b.views - a.views;
            case 'views-asc':
              return a.views - b.views;
            default: // date-desc
              return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          }
        });

        setTotalCount(collectionsList.length);

        // Pagination
        const start = (page - 1) * ITEMS_PER_PAGE;
        const end = start + ITEMS_PER_PAGE;
        setCollections(collectionsList.slice(start, end));
      }
    } catch (error) {
      console.error('Koleksiyon verisi alınamadı:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  // Debounce search
  useEffect(() => {
    if (tempFilters.search === filters.search) return;
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: tempFilters.search }));
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [tempFilters.search, filters.search]);

  // Dropdown dışına tıklandığında kapat
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const applyFilters = () => {
    setFilters((prev) => ({
      ...prev,
      sort: tempFilters.sort,
      selectedUser: tempFilters.selectedUser,
    }));
    setPage(1);
    setShowFilters(false);
    setSelectAll(false);
  };

  const resetFilters = () => {
    const empty: FilterState = { search: '', sort: 'date-desc', selectedUser: '' };
    setTempFilters(empty);
    setFilters(empty);
    setUserSearchTerm('');
    setPage(1);
    setSelectAll(false);
  };

  const handleSelectCollection = (id: string) => {
    setCollections((prev) => {
      const updated = prev.map((c) => (c.id === id ? { ...c, selected: !c.selected } : c));
      setSelectAll(updated.every((c) => c.selected));
      return updated;
    });
  };

  const handleSelectAll = () => {
    const next = !selectAll;
    setSelectAll(next);
    setCollections((prev) => prev.map((c) => ({ ...c, selected: next })));
  };

  const handleDeleteSelected = async () => {
    const selectedIds = collections.filter((c) => c.selected).map((c) => c.id);
    if (selectedIds.length === 0) return;
    if (!window.confirm(`${selectedIds.length} koleksiyonu silmek istediğinizden emin misiniz?`)) return;

    setIsDeleteLoading(true);
    try {
      await Promise.all(
        selectedIds.map((id) =>
          fetch(`/api/admin/collections/${id}/delete`, { method: 'DELETE' }).then((res) => {
            if (!res.ok) throw new Error(`Silme hatası: ${id}`);
            return res.json();
          })
        )
      );
      setSelectAll(false);
      toast({
        title: 'Koleksiyonlar silindi',
        description: `${selectedIds.length} koleksiyon başarıyla silindi.`,
      });
      fetchCollections(true);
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

  const handleEdit = (collection: Collection) => {
    setEditModalData({ id: collection.id, title: collection.title, description: collection.description || '' });
    setShowEditModal(true);
  };

  const handleUpdateCollection = async () => {
    try {
      const response = await fetch(`/api/admin/collections/${editModalData.id}/update`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editModalData.title, description: editModalData.description }),
      });
      if (!response.ok) throw new Error('Koleksiyon güncellenemedi');

      setCollections((prev) =>
        prev.map((c) =>
          c.id === editModalData.id ? { ...c, title: editModalData.title, description: editModalData.description } : c
        )
      );
      setShowEditModal(false);
    } catch (error) {
      console.error('Koleksiyon güncelleme hatası:', error);
      alert('Güncelleme sırasında bir hata oluştu.');
    }
  };

  const handleViewDetails = async (collectionId: string) => {
    setDetailLoading(true);
    setShowDetailModal(true);
    try {
      const response = await fetch(`/api/admin/collections/${collectionId}`);
      if (!response.ok) throw new Error('Koleksiyon detayları getirilemedi');
      const data = await response.json();
      setSelectedCollectionDetail(data);
    } catch (error) {
      console.error('Koleksiyon detay getirme hatası:', error);
      setShowDetailModal(false);
      alert('Koleksiyon detayları yüklenirken hata oluştu.');
    } finally {
      setDetailLoading(false);
    }
  };

  // Kullanıcı filtresi handler'ları
  const filteredUsers = uniqueUsers.filter((user) => {
    const s = userSearchTerm.toLowerCase();
    return user.name?.toLowerCase().includes(s) || user.email?.toLowerCase().includes(s);
  });

  const handleUserSelect = (user: { name: string; email: string }) => {
    setTempFilters((prev) => ({ ...prev, selectedUser: user.email }));
    setUserSearchTerm(user.name || user.email);
    setShowUserDropdown(false);
  };

  const clearUserFilter = () => {
    setTempFilters((prev) => ({ ...prev, selectedUser: '' }));
    setUserSearchTerm('');
  };

  const selectedCount = collections.filter((c) => c.selected).length;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const totalViews = collections.reduce((sum, c) => sum + (c.views || 0), 0);
  const totalRoutes = collections.reduce((sum, c) => sum + (c._count?.routes || 0), 0);

  const sortLabels: Record<string, string> = {
    'date-desc': 'Yeni Önce',
    'date-asc': 'Eski Önce',
    'title-asc': 'A-Z',
    'title-desc': 'Z-A',
    'views-desc': 'Çok Görüntülenen',
    'views-asc': 'Az Görüntülenen',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Koleksiyonlar
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Koleksiyonları yönetin, düzenleyin ve takip edin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => fetchCollections(true)}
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
              <FolderOpen className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam</div>
              <div className="text-2xl font-semibold dark:text-white">{totalCount}</div>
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
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Görüntüleme</div>
              <div className="text-2xl font-semibold dark:text-white">{totalViews}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <MapIcon className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Rota</div>
              <div className="text-2xl font-semibold dark:text-white">{totalRoutes}</div>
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
              placeholder="Koleksiyon ara..."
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

                  {/* Kullanıcı Filtresi */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Kullanıcı
                    </Label>
                    <div className="relative" ref={dropdownRef}>
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                      <Input
                        placeholder="Kullanıcı ara ve seç..."
                        value={userSearchTerm}
                        onChange={(e) => {
                          setUserSearchTerm(e.target.value);
                          setShowUserDropdown(true);
                          if (!e.target.value) {
                            setTempFilters((prev) => ({ ...prev, selectedUser: '' }));
                          }
                        }}
                        onFocus={() => setShowUserDropdown(true)}
                        className="pl-10 pr-8 h-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl text-sm"
                      />
                      {tempFilters.selectedUser ? (
                        <button
                          onClick={clearUserFilter}
                          className="absolute right-3 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 z-10"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      ) : (
                        <ChevronDown
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 cursor-pointer"
                          onClick={() => setShowUserDropdown(!showUserDropdown)}
                        />
                      )}
                      {showUserDropdown && (
                        <>
                          <div className="fixed inset-0 z-[9998]" onClick={() => setShowUserDropdown(false)} />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl max-h-48 overflow-y-auto">
                            <button
                              onClick={() => {
                                setTempFilters((prev) => ({ ...prev, selectedUser: '' }));
                                setUserSearchTerm('');
                                setShowUserDropdown(false);
                              }}
                              className={`w-full px-4 py-2.5 text-left dark:text-white text-neutral-900 dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2 border-b dark:border-white/5 border-black/5 transition-all text-sm ${
                                !tempFilters.selectedUser ? 'dark:bg-white/10 bg-black/10' : ''
                              }`}
                            >
                              <Users className="w-4 h-4" />
                              Tüm Kullanıcılar
                            </button>
                            {filteredUsers.length === 0 ? (
                              <div className="px-4 py-3 text-center dark:text-neutral-400 text-neutral-500 text-sm">
                                Kullanıcı bulunamadı
                              </div>
                            ) : (
                              filteredUsers.map((user) => (
                                <button
                                  key={user.email}
                                  onClick={() => handleUserSelect(user)}
                                  className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                                    tempFilters.selectedUser === user.email ? 'dark:bg-white/10 bg-black/10' : ''
                                  }`}
                                >
                                  <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                                    <User className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="dark:text-white text-neutral-900 font-medium truncate">{user.name || user.email}</div>
                                    {user.name && <div className="dark:text-neutral-400 text-neutral-500 text-xs truncate">{user.email}</div>}
                                  </div>
                                  <span className="text-xs dark:text-neutral-400 text-neutral-500 dark:bg-white/10 bg-black/5 px-2 py-0.5 rounded-full flex-shrink-0">
                                    {user.collectionCount}
                                  </span>
                                </button>
                              ))
                            )}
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
                          'date-desc': 'Tarihe Göre (Yeni Önce)',
                          'date-asc': 'Tarihe Göre (Eski Önce)',
                          'title-asc': "A'dan Z'ye",
                          'title-desc': "Z'den A'ya",
                          'views-desc': 'En Çok Görüntülenen',
                          'views-asc': 'En Az Görüntülenen',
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
                              { value: 'views-desc', label: 'En Çok Görüntülenen', icon: <Eye className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                              { value: 'views-asc', label: 'En Az Görüntülenen', icon: <Eye className="w-3.5 h-3.5 dark:text-amber-400 text-amber-600" /> },
                            ].map((option) => (
                              <button
                                key={option.value}
                                onClick={() => {
                                  setTempFilters((prev) => ({ ...prev, sort: option.value }));
                                  setShowSortDropdown(false);
                                }}
                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                                  tempFilters.sort === option.value ? 'dark:bg-white/10 bg-black/10' : ''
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
            {filters.selectedUser && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <User className="w-3 h-3" />
                {uniqueUsers.find((u) => u.email === filters.selectedUser)?.name || filters.selectedUser}
                <button
                  onClick={() => {
                    setFilters((prev) => ({ ...prev, selectedUser: '' }));
                    setTempFilters((prev) => ({ ...prev, selectedUser: '' }));
                    setUserSearchTerm('');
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

      {/* Collection List */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 text-sm">Koleksiyonlar yükleniyor...</p>
          </div>
        ) : collections.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Koleksiyon bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                Filtrelerinizi değiştirerek tekrar deneyin
              </p>
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[600px]">
            <div className="p-2 space-y-1">
              {collections.map((collection) => (
                <div
                  key={collection.id}
                  className={`flex items-center gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 ${
                    collection.selected ? 'dark:bg-blue-500/10 bg-blue-50' : ''
                  }`}
                >
                  {/* Checkbox */}
                  <button
                    onClick={() => handleSelectCollection(collection.id)}
                    className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                      collection.selected
                        ? 'bg-blue-600 border-blue-600'
                        : 'dark:border-neutral-600 border-neutral-300 hover:dark:border-neutral-400 hover:border-neutral-400'
                    }`}
                  >
                    {collection.selected && (
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>

                  {/* Collection Avatar */}
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center">
                    <FolderOpen className="w-5 h-5 dark:text-neutral-300 text-neutral-600" />
                  </div>

                  {/* Collection Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium dark:text-white text-neutral-900">
                        {collection.title}
                      </span>
                    </div>
                    {collection.description && (
                      <p className="text-xs dark:text-neutral-500 text-neutral-400 mt-0.5 line-clamp-1">
                        {collection.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {collection.user.name}
                      </span>
                      <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {collection.views}
                      </span>
                      <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                        <MapIcon className="w-3 h-3" />
                        {collection._count.routes} rota
                      </span>
                      <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {collection._count.artists} sanatçı
                      </span>
                      <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                        <BookOpen className="w-3 h-3" />
                        {collection._count.books} eser
                      </span>
                      <span className="text-xs dark:text-neutral-500 text-neutral-400">
                        {new Date(collection.createdAt).toLocaleDateString('tr-TR')}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => handleViewDetails(collection.id)}
                      className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 transition-all active:rounded-3xl gap-1.5"
                    >
                      <Info className="w-3.5 h-3.5" />
                      Detay
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => handleEdit(collection)}
                      className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Düzenle
                    </Button>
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
                {' koleksiyon'}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </Button>

                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>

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

                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>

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

      {/* Düzenleme Modalı */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setShowEditModal(false)}>
          <div
            className="dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10 p-6 rounded-3xl max-w-md w-full mx-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xl font-semibold dark:text-white text-neutral-900">Koleksiyonu Düzenle</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Başlık</Label>
                <Input
                  value={editModalData.title}
                  onChange={(e) => setEditModalData({ ...editModalData, title: e.target.value })}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Açıklama</Label>
                <textarea
                  value={editModalData.description}
                  onChange={(e) => setEditModalData({ ...editModalData, description: e.target.value })}
                  rows={3}
                  className="w-full dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 p-3 rounded-xl text-sm transition-all focus:ring-2 focus:ring-blue-500/40 outline-none resize-none"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <Button
                onClick={() => setShowEditModal(false)}
                className="flex-1 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white text-neutral-900 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl"
              >
                İptal
              </Button>
              <Button
                onClick={handleUpdateCollection}
                disabled={!editModalData.title}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl disabled:opacity-50"
              >
                Güncelle
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Detay Modalı */}
      {showDetailModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setShowDetailModal(false)}>
          <div
            className="dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10 p-6 rounded-3xl max-w-4xl w-full mx-4 max-h-[80vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {detailLoading ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3">
                <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
                <p className="dark:text-neutral-400 text-neutral-500 text-sm">Detaylar yükleniyor...</p>
              </div>
            ) : selectedCollectionDetail ? (
              <>
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-2xl font-bold dark:text-white text-neutral-900">{selectedCollectionDetail.title}</h3>
                  <button
                    onClick={() => setShowDetailModal(false)}
                    className="dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {selectedCollectionDetail.description && (
                  <p className="dark:text-neutral-300 text-neutral-600 mb-6 text-sm">{selectedCollectionDetail.description}</p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Rotalar */}
                  <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 border dark:border-white/5 border-black/5">
                    <h4 className="text-sm font-semibold mb-3 dark:text-blue-400 text-blue-600 flex items-center gap-2">
                      <MapIcon className="w-4 h-4" />
                      Rotalar ({selectedCollectionDetail.routes?.length || 0})
                    </h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {selectedCollectionDetail.routes?.map((route: any) => (
                        <div key={route.id} className="dark:bg-white/5 bg-black/5 p-3 rounded-xl">
                          <h5 className="font-medium text-sm dark:text-white text-neutral-900">{route.title}</h5>
                          <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">{route._count?.markers || 0} işaretleyici</p>
                          <p className="text-xs dark:text-neutral-500 text-neutral-400">Oluşturan: {route.user?.name}</p>
                        </div>
                      ))}
                      {(!selectedCollectionDetail.routes || selectedCollectionDetail.routes.length === 0) && (
                        <p className="dark:text-neutral-500 text-neutral-400 text-sm">Henüz rota eklenmemiş</p>
                      )}
                    </div>
                  </div>

                  {/* Sanatçılar */}
                  <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 border dark:border-white/5 border-black/5">
                    <h4 className="text-sm font-semibold mb-3 dark:text-green-400 text-green-600 flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Sanatçılar ({selectedCollectionDetail.artists?.length || 0})
                    </h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {selectedCollectionDetail.artists?.map((artist: any) => (
                        <div key={artist.id} className="dark:bg-white/5 bg-black/5 p-3 rounded-xl">
                          <h5 className="font-medium text-sm dark:text-white text-neutral-900">{artist.name}</h5>
                          <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">{artist._count?.books || 0} eser</p>
                        </div>
                      ))}
                      {(!selectedCollectionDetail.artists || selectedCollectionDetail.artists.length === 0) && (
                        <p className="dark:text-neutral-500 text-neutral-400 text-sm">Henüz sanatçı eklenmemiş</p>
                      )}
                    </div>
                  </div>

                  {/* Eserler */}
                  <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 border dark:border-white/5 border-black/5">
                    <h4 className="text-sm font-semibold mb-3 dark:text-violet-400 text-violet-600 flex items-center gap-2">
                      <BookOpen className="w-4 h-4" />
                      Eserler ({selectedCollectionDetail.books?.length || 0})
                    </h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {selectedCollectionDetail.books?.map((book: any) => (
                        <div key={book.id} className="dark:bg-white/5 bg-black/5 p-3 rounded-xl">
                          <h5 className="font-medium text-sm dark:text-white text-neutral-900">{book.name}</h5>
                          <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">Yazar: {book.artist?.name}</p>
                        </div>
                      ))}
                      {(!selectedCollectionDetail.books || selectedCollectionDetail.books.length === 0) && (
                        <p className="dark:text-neutral-500 text-neutral-400 text-sm">Henüz eser eklenmemiş</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t dark:border-white/5 border-black/5">
                  <div className="flex justify-between text-xs dark:text-neutral-400 text-neutral-500">
                    <span>Oluşturan: {selectedCollectionDetail.user?.name} ({selectedCollectionDetail.user?.email})</span>
                    <span>Oluşturulma: {new Date(selectedCollectionDetail.createdAt).toLocaleDateString('tr-TR')}</span>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
