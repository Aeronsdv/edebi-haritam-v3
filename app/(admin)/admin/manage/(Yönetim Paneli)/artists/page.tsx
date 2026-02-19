'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
  UserPlus,
  Users,
  BookOpen,
  EyeOff,
  Trash2,
  Pencil,
  AlertCircle,
  ArrowUpDown,
  CheckSquare,
} from 'lucide-react';
import BackButton from '@/components/BackButton';

interface Book {
  id: string;
  name: string;
  artistId: string;
}

interface Artist {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  isPublished: boolean;
  books: Book[];
  selected?: boolean;
}

interface FilterState {
  search: string;
  isPublished: string;
  sort: string;
}

const ITEMS_PER_PAGE = 20;

export default function ArtistList() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectAll, setSelectAll] = useState(false);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const router = useRouter();

  const [filters, setFilters] = useState<FilterState>({
    search: '',
    isPublished: '',
    sort: 'name-asc',
  });

  const [tempFilters, setTempFilters] = useState<FilterState>(filters);

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => value !== '' && key !== 'search' && key !== 'sort'
  ).length;

  const fetchArtists = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('limit', ITEMS_PER_PAGE.toString());

      if (filters.search) params.set('search', filters.search);
      if (filters.isPublished === 'true') params.set('isPublished', 'true');

      const response = await fetch(`/api/artist?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        const artistsList: Artist[] = (data.artists || []).map((a: Artist) => ({
          ...a,
          selected: false,
        }));

        // Client-side sort
        artistsList.sort((a, b) => {
          switch (filters.sort) {
            case 'name-desc':
              return b.name.localeCompare(a.name);
            case 'date-asc':
              return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            case 'date-desc':
              return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            case 'books-desc':
              return (b.books?.length || 0) - (a.books?.length || 0);
            default:
              return a.name.localeCompare(b.name);
          }
        });

        // Client-side unpublished filter
        const filtered = filters.isPublished === 'false'
          ? artistsList.filter(a => !a.isPublished)
          : artistsList;

        setArtists(filtered);
        setTotalCount(
          filters.isPublished === 'false'
            ? filtered.length
            : data.pagination?.total || filtered.length
        );
      }
    } catch (error) {
      console.error('Sanatci verisi alinamadi:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchArtists();
  }, [fetchArtists]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: tempFilters.search }));
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [tempFilters.search]);

  const applyFilters = () => {
    setFilters(prev => ({
      ...prev,
      isPublished: tempFilters.isPublished,
      sort: tempFilters.sort,
    }));
    setPage(1);
    setShowFilters(false);
    setSelectAll(false);
  };

  const resetFilters = () => {
    const empty: FilterState = { search: '', isPublished: '', sort: 'name-asc' };
    setTempFilters(empty);
    setFilters(empty);
    setPage(1);
    setSelectAll(false);
  };

  const handleSelectArtist = (id: string) => {
    setArtists(prev => {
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
    setArtists(prev => prev.map(a => ({ ...a, selected: next })));
  };

  const handleDeleteSelected = async () => {
    const selectedIds = artists.filter(a => a.selected).map(a => a.id);
    if (selectedIds.length === 0) return;

    if (!window.confirm(`${selectedIds.length} sanatciyi ve tum eserlerini silmek istediginizden emin misiniz?`)) return;

    setIsDeleteLoading(true);
    try {
      await Promise.all(
        selectedIds.map(id =>
          fetch(`/api/admin/artist/${id}/delete`, { method: 'DELETE' }).then(res => {
            if (!res.ok) throw new Error(`Silme hatasi: ${id}`);
            return res.json();
          })
        )
      );
      setSelectAll(false);
      fetchArtists(true);
    } catch (error) {
      console.error('Silme hatasi:', error);
      alert('Silme islemi sirasinda bir hata olustu.');
    } finally {
      setIsDeleteLoading(false);
    }
  };

  const selectedCount = artists.filter(a => a.selected).length;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const unpublishedCount = artists.filter(a => !a.isPublished).length;

  const sortLabels: Record<string, string> = {
    'name-asc': 'A-Z',
    'name-desc': 'Z-A',
    'date-asc': 'Eski Once',
    'date-desc': 'Yeni Once',
    'books-desc': 'Eser Sayisi',
  };

  return (
    <div className="pb-24">
      <section className="flex flex-col mx-auto gap-6 items-center justify-center max-w-[98.6rem] max-sm:px-5">
        {/* Header */}
        <div className="w-full">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BackButton />
              <div>
                <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
                  <Users className="w-7 h-7 text-blue-500" />
                  Sanatcilar
                </h1>
                <p className="dark:text-neutral-400 text-neutral-500 mt-1">
                  Sanatcilari yonetin, duzenleyin ve takip edin
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchArtists(true)}
                disabled={refreshing}
                className="dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                Yenile
              </Button>
              {selectedCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDeleteSelected}
                  disabled={isDeleteLoading}
                  className="border-red-500/50 text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  {isDeleteLoading ? 'Siliniyor...' : `Sil (${selectedCount})`}
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => router.push('/admin/add/artists')}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Yeni Sanatci
              </Button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
          <Card className="dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg dark:bg-blue-500/20 bg-blue-100">
                <Users className="w-5 h-5 dark:text-blue-400 text-blue-600" />
              </div>
              <div>
                <p className="text-sm dark:text-neutral-400 text-neutral-500">Toplam</p>
                <p className="text-xl font-bold dark:text-white text-neutral-900">{totalCount}</p>
              </div>
            </div>
          </Card>
          <Card className="dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg dark:bg-green-500/20 bg-green-100">
                <BookOpen className="w-5 h-5 dark:text-green-400 text-green-600" />
              </div>
              <div>
                <p className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Eser</p>
                <p className="text-xl font-bold dark:text-white text-neutral-900">
                  {artists.reduce((sum, a) => sum + (a.books?.length || 0), 0)}
                </p>
              </div>
            </div>
          </Card>
          <Card className="dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg dark:bg-amber-500/20 bg-amber-100">
                <EyeOff className="w-5 h-5 dark:text-amber-400 text-amber-600" />
              </div>
              <div>
                <p className="text-sm dark:text-neutral-400 text-neutral-500">Yayinda Degil</p>
                <p className="text-xl font-bold dark:text-white text-neutral-900">{unpublishedCount}</p>
              </div>
            </div>
          </Card>
          <Card className="dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg dark:bg-violet-500/20 bg-violet-100">
                <CheckSquare className="w-5 h-5 dark:text-violet-400 text-violet-600" />
              </div>
              <div>
                <p className="text-sm dark:text-neutral-400 text-neutral-500">Secili</p>
                <p className="text-xl font-bold dark:text-white text-neutral-900">{selectedCount}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row gap-4 w-full">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
            <Input
              placeholder="Sanatci ara..."
              value={tempFilters.search}
              onChange={(e) => setTempFilters(prev => ({ ...prev, search: e.target.value }))}
              className="pl-10 dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-300 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400"
            />
            {tempFilters.search && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                onClick={() => setTempFilters(prev => ({ ...prev, search: '' }))}
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* Select All Toggle */}
          <Button
            variant="outline"
            size="default"
            onClick={handleSelectAll}
            className={`gap-2 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 ${
              selectAll ? 'dark:border-blue-500 border-blue-500' : ''
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            {selectAll ? 'Secimi Kaldir' : 'Tumunu Sec'}
          </Button>

          {/* Filter Button */}
          <Popover open={showFilters} onOpenChange={setShowFilters}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={`gap-2 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 ${
                  activeFilterCount > 0 ? 'dark:border-blue-500 border-blue-500' : ''
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filtreler
                {activeFilterCount > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5 dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-600">
                    {activeFilterCount}
                  </Badge>
                )}
                <ChevronDown className="w-4 h-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 p-4" align="end">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold dark:text-white text-neutral-900">Gelismis Filtreler</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={resetFilters}
                    className="text-sm dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Sifirla
                  </Button>
                </div>

                {/* Yayin Durumu */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700">
                    <EyeOff className="w-4 h-4 inline mr-2" />
                    Yayin Durumu
                  </Label>
                  <select
                    value={tempFilters.isPublished}
                    onChange={(e) => setTempFilters(prev => ({ ...prev, isPublished: e.target.value }))}
                    className="w-full h-10 rounded-md dark:bg-neutral-700 bg-neutral-100 dark:border-neutral-600 border-neutral-300 dark:text-white text-neutral-900 px-3 text-sm"
                  >
                    <option value="">Hepsi</option>
                    <option value="true">Sadece Yayinda</option>
                    <option value="false">Sadece Yayinda Degil</option>
                  </select>
                </div>

                {/* Siralama */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700">
                    <ArrowUpDown className="w-4 h-4 inline mr-2" />
                    Siralama
                  </Label>
                  <select
                    value={tempFilters.sort}
                    onChange={(e) => setTempFilters(prev => ({ ...prev, sort: e.target.value }))}
                    className="w-full h-10 rounded-md dark:bg-neutral-700 bg-neutral-100 dark:border-neutral-600 border-neutral-300 dark:text-white text-neutral-900 px-3 text-sm"
                  >
                    <option value="name-asc">A&apos;dan Z&apos;ye</option>
                    <option value="name-desc">Z&apos;den A&apos;ya</option>
                    <option value="date-asc">Tarihe Gore (Eski Once)</option>
                    <option value="date-desc">Tarihe Gore (Yeni Once)</option>
                    <option value="books-desc">Eser Sayisina Gore</option>
                  </select>
                </div>

                <Button onClick={applyFilters} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                  Filtreleri Uygula
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Active Filters */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap gap-2 w-full">
            {filters.isPublished && (
              <Badge variant="secondary" className="dark:bg-neutral-800 bg-neutral-200 dark:text-neutral-300 text-neutral-700 gap-1">
                <EyeOff className="w-3 h-3" />
                {filters.isPublished === 'true' ? 'Yayinda' : 'Yayinda Degil'}
                <button
                  onClick={() => {
                    setFilters(prev => ({ ...prev, isPublished: '' }));
                    setTempFilters(prev => ({ ...prev, isPublished: '' }));
                  }}
                  className="ml-1 hover:dark:text-white hover:text-neutral-900"
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
          </div>
        )}

        {/* Sort indicator */}
        {filters.sort !== 'name-asc' && (
          <div className="flex w-full">
            <Badge variant="secondary" className="dark:bg-neutral-800 bg-neutral-200 dark:text-neutral-300 text-neutral-700 gap-1">
              <ArrowUpDown className="w-3 h-3" />
              {sortLabels[filters.sort]}
              <button
                onClick={() => {
                  setFilters(prev => ({ ...prev, sort: 'name-asc' }));
                  setTempFilters(prev => ({ ...prev, sort: 'name-asc' }));
                }}
                className="ml-1 hover:dark:text-white hover:text-neutral-900"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          </div>
        )}

        {/* Artist List */}
        <Card className="dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 w-full">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin dark:text-neutral-400 text-neutral-500" />
            </div>
          ) : artists.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <AlertCircle className="w-12 h-12 dark:text-neutral-500 text-neutral-400 mb-4" />
              <p className="dark:text-neutral-400 text-neutral-500 text-lg font-medium">
                Sanatci bulunamadi
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                Filtrelerinizi degistirerek tekrar deneyin
              </p>
            </div>
          ) : (
            <ScrollArea className="h-[600px]">
              <div className="divide-y dark:divide-neutral-700 divide-neutral-200">
                {artists.map((artist) => (
                  <div
                    key={artist.id}
                    className={`flex items-center gap-4 p-4 transition-all hover:dark:bg-neutral-700/50 hover:bg-neutral-50 ${
                      artist.selected
                        ? 'dark:bg-blue-500/5 bg-blue-50'
                        : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <button
                      onClick={() => handleSelectArtist(artist.id)}
                      className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                        artist.selected
                          ? 'bg-blue-600 border-blue-600'
                          : 'dark:border-neutral-600 border-neutral-300 hover:dark:border-neutral-400 hover:border-neutral-400'
                      }`}
                    >
                      {artist.selected && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>

                    {/* Artist Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium dark:text-white text-neutral-900">
                          {artist.name}
                        </span>
                        {!artist.isPublished && (
                          <Badge variant="secondary" className="h-5 dark:bg-amber-500/20 bg-amber-100 dark:text-amber-400 text-amber-700 text-xs">
                            <EyeOff className="w-3 h-3 mr-1" />
                            Yayinda Degil
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <BookOpen className="w-3 h-3" />
                          {artist.books?.length || 0} eser
                        </span>
                        <span className="text-xs dark:text-neutral-500 text-neutral-400">
                          {new Date(artist.createdAt).toLocaleDateString('tr-TR')}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <Link
                      href={`/admin/edit/artists/${artist.id}`}
                      className="flex-shrink-0"
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        className="dark:border-neutral-600 dark:text-neutral-300 dark:hover:bg-neutral-700 gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Duzenle
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t dark:border-neutral-700 border-neutral-200">
              <p className="text-sm dark:text-neutral-400 text-neutral-500">
                Toplam {totalCount} sanatci ({page}/{totalPages} sayfa)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 disabled:opacity-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }
                    return (
                      <Button
                        key={pageNum}
                        variant={page === pageNum ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setPage(pageNum)}
                        className={
                          page === pageNum
                            ? 'bg-blue-600 hover:bg-blue-700 text-white'
                            : 'dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
                        }
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 disabled:opacity-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
