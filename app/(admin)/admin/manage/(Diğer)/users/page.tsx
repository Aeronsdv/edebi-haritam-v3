'use client';

import { useState, useEffect, useCallback } from 'react';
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
  Users,
  Shield,
  UserX,
  BadgeCheck,
  Ban,
  Mail,
  Calendar,
  Award,
  AlertCircle,
  ArrowUpDown,
  User,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import UserManageActions from '@/components/admin/UserManageActions';
import Image from 'next/image';

interface BadgeData {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string;
  textColor: string;
}

interface UserBadge {
  id: string;
  badgeId: string;
  badge: BadgeData;
}

interface UserData {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  isAdmin: boolean;
  isBanned: boolean;
  verified: boolean;
  createdAt: string;
  userBadges: UserBadge[];
  _count: {
    routes: number;
    collections: number;
    artistEdits: number;
    bookEdits: number;
  };
}

interface FilterState {
  role: string;
  sort: string;
}

const ITEMS_PER_PAGE = 20;

const sortLabels: Record<string, string> = {
  'name-asc': "A'dan Z'ye",
  'name-desc': "Z'den A'ya",
  'date-asc': 'Eski Önce',
  'date-desc': 'Yeni Önce',
};

const roleLabels: Record<string, string> = {
  '': 'Hepsi',
  'admin': 'Adminler',
  'verified': 'Doğrulanmışlar',
  'banned': 'Yasaklılar',
};

export default function UsersManagePage() {
  const [allUsers, setAllUsers] = useState<UserData[]>([]);
  const [allBadges, setAllBadges] = useState<BadgeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  const [tempSearch, setTempSearch] = useState('');
  const [search, setSearch] = useState('');

  const [filters, setFilters] = useState<FilterState>({ role: '', sort: 'date-desc' });
  const [tempFilters, setTempFilters] = useState<FilterState>({ role: '', sort: 'date-desc' });

  const fetchData = useCallback(async (isRefresh = false) => {
    try {
      isRefresh ? setRefreshing(true) : setLoading(true);
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setAllUsers(data.users || []);
        setAllBadges(data.badges || []);
      }
    } catch (error) {
      console.error('Kullanıcı verisi alınamadı:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Debounce search
  useEffect(() => {
    if (tempSearch === search) return;
    const timer = setTimeout(() => {
      setSearch(tempSearch);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [tempSearch, search]);

  const applyFilters = () => {
    setFilters({ ...tempFilters });
    setPage(1);
    setShowFilters(false);
  };

  const resetFilters = () => {
    const empty: FilterState = { role: '', sort: 'date-desc' };
    setTempFilters(empty);
    setFilters(empty);
    setPage(1);
  };

  // Client-side filtering & sorting
  const filteredUsers = allUsers
    .filter((u) => {
      if (search) {
        const q = search.toLowerCase();
        const nameMatch = u.name?.toLowerCase().includes(q);
        const emailMatch = u.email?.toLowerCase().includes(q);
        if (!nameMatch && !emailMatch) return false;
      }
      if (filters.role === 'admin') return u.isAdmin;
      if (filters.role === 'banned') return u.isBanned;
      if (filters.role === 'verified') return u.verified;
      return true;
    })
    .sort((a, b) => {
      switch (filters.sort) {
        case 'name-asc': return (a.name || '').localeCompare(b.name || '');
        case 'name-desc': return (b.name || '').localeCompare(a.name || '');
        case 'date-asc': return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        default: return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

  const totalCount = filteredUsers.length;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const pagedUsers = filteredUsers.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const adminCount = allUsers.filter((u) => u.isAdmin).length;
  const verifiedCount = allUsers.filter((u) => u.verified).length;
  const bannedCount = allUsers.filter((u) => u.isBanned).length;

  const activeFilterCount = [filters.role].filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold dark:text-white text-neutral-900">
              Kullanıcı Yönetimi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Kullanıcıları yönetin, yetkilendirin ve takip edin
            </p>
          </div>
        </div>

        <Button
          variant="default"
          size="sm"
          onClick={() => fetchData(true)}
          disabled={refreshing}
          className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Yenile
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Users className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam</div>
              <div className="text-2xl font-semibold dark:text-white">{allUsers.length}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Shield className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Admin</div>
              <div className="text-2xl font-semibold dark:text-white">{adminCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-sky-500/20 dark:via-cyan-500/10 dark:to-transparent from-sky-200 to-cyan-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <BadgeCheck className="w-6 h-6 dark:text-sky-200 text-sky-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Doğrulanmış</div>
              <div className="text-2xl font-semibold dark:text-white">{verifiedCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-red-500/20 dark:via-rose-500/10 dark:to-transparent from-red-200 to-rose-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <UserX className="w-6 h-6 dark:text-red-200 text-red-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Yasaklı</div>
              <div className="text-2xl font-semibold dark:text-white">{bannedCount}</div>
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
              placeholder="İsim veya e-posta ile ara..."
              value={tempSearch}
              onChange={(e) => setTempSearch(e.target.value)}
              className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
            />
            {tempSearch && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
                onClick={() => { setTempSearch(''); setSearch(''); setPage(1); }}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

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
              className="w-80 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-4 backdrop-blur-xl"
              align="end"
            >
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

                {/* Rol Filtresi */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Kullanıcı Rolü
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                    <button
                      type="button"
                      onClick={() => setShowRoleDropdown(!showRoleDropdown)}
                      className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                    >
                      {roleLabels[tempFilters.role]}
                    </button>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                    {showRoleDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowRoleDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                          {[
                            { value: '', label: 'Hepsi', icon: <Users className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                            { value: 'admin', label: 'Adminler', icon: <Shield className="w-3.5 h-3.5 dark:text-violet-400 text-violet-600" /> },
                            { value: 'verified', label: 'Doğrulanmışlar', icon: <BadgeCheck className="w-3.5 h-3.5 dark:text-sky-400 text-sky-600" /> },
                            { value: 'banned', label: 'Yasaklılar', icon: <Ban className="w-3.5 h-3.5 dark:text-red-400 text-red-600" /> },
                          ].map((option) => (
                            <button
                              key={option.value}
                              onClick={() => {
                                setTempFilters((prev) => ({ ...prev, role: option.value }));
                                setShowRoleDropdown(false);
                              }}
                              className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                                tempFilters.role === option.value ? 'dark:bg-white/10 bg-black/10' : ''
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
                      {sortLabels[tempFilters.sort]}
                    </button>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                    {showSortDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowSortDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                          {[
                            { value: 'name-asc', label: "A'dan Z'ye", icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                            { value: 'name-desc', label: "Z'den A'ya", icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                            { value: 'date-asc', label: 'Tarihe Göre (Eski Önce)', icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                            { value: 'date-desc', label: 'Tarihe Göre (Yeni Önce)', icon: <ArrowUpDown className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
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

                <Button
                  onClick={applyFilters}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  Filtreleri Uygula
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Active filter chips */}
        {(activeFilterCount > 0 || filters.sort !== 'date-desc') && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t dark:border-white/5 border-black/5">
            {filters.role && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <User className="w-3 h-3" />
                {roleLabels[filters.role]}
                <button
                  onClick={() => {
                    setFilters((prev) => ({ ...prev, role: '' }));
                    setTempFilters((prev) => ({ ...prev, role: '' }));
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

      {/* User List */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 text-sm">Kullanıcılar yükleniyor...</p>
          </div>
        ) : pagedUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">Kullanıcı bulunamadı</p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">Filtrelerinizi değiştirerek tekrar deneyin</p>
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[600px]">
            <div className="p-2 space-y-1">
              {pagedUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5"
                >
                  {/* Avatar */}
                  <div className="flex-shrink-0">
                    {user.image ? (
                      <Image
                        src={user.image}
                        alt={user.name || 'User'}
                        width={40}
                        height={40}
                        className="rounded-xl object-cover w-10 h-10"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center">
                        <span className="text-sm font-semibold dark:text-neutral-300 text-neutral-600">
                          {(user.name || user.email || '?').charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium dark:text-white text-neutral-900">
                        {user.name || 'İsimsiz Kullanıcı'}
                      </span>
                      {user.verified && (
                        <BadgeCheck className="w-4 h-4 fill-blue-500 text-white flex-shrink-0" />
                      )}
                      {user.isAdmin && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700">
                          <Shield className="w-3 h-3" />
                          Admin
                        </span>
                      )}
                      {user.isBanned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-red-500/15 bg-red-100 dark:text-red-400 text-red-700">
                          <Ban className="w-3 h-3" />
                          Yasaklı
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        {user.email}
                      </span>
                      <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(user.createdAt).toLocaleDateString('tr-TR')}
                      </span>
                      <span className="text-xs dark:text-neutral-500 text-neutral-400">
                        {user._count.routes} rota · {user._count.collections} koleksiyon · {user._count.artistEdits + user._count.bookEdits} düzenleme
                      </span>
                    </div>
                    {user.userBadges.length > 0 && (
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        {user.userBadges.map((ub) => (
                          <span
                            key={ub.id}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${ub.badge.color} ${ub.badge.textColor}`}
                          >
                            <Award className="w-3 h-3" />
                            {ub.badge.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex-shrink-0">
                    <UserManageActions
                      user={user}
                      allBadges={allBadges}
                      userBadges={user.userBadges}
                    />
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
                {' – '}
                <span className="dark:text-white font-medium">{Math.min(page * ITEMS_PER_PAGE, totalCount)}</span>
                {' / '}
                <span className="dark:text-white">{totalCount}</span>
                {' kullanıcı'}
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
                      for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
                      if (page < totalPages - 2) pages.push('...');
                      pages.push(totalPages);
                    }
                    return pages.map((p, idx) =>
                      p === '...' ? (
                        <span key={`dots-${idx}`} className="w-9 h-9 flex items-center justify-center dark:text-neutral-500 text-neutral-400 text-sm">…</span>
                      ) : (
                        <button
                          key={p}
                          onClick={() => setPage(p as number)}
                          className={`w-9 h-9 rounded-xl text-sm font-medium transition-all hover:scale-105 active:scale-95 border-2 ${
                            page === p
                              ? 'dark:bg-white/15 bg-black/15 dark:border-white/20 border-black/20 dark:text-white text-neutral-900'
                              : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-neutral-300 text-neutral-600 dark:hover:bg-white/10 hover:bg-black/10'
                          }`}
                        >
                          {p}
                        </button>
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
    </div>
  );
}
