'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { Users, Shield, BadgeCheck, Ban, ArrowUpDown, Route as RouteIcon, Library, FilePenLine, Crown } from 'lucide-react';
import AdminPagination from '@/components/admin/AdminPagination';
import UserManageActions from '@/components/admin/UserManageActions';
import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';
import {
  ListHeader,
  Toolbar,
  SearchField,
  FilterMenu,
  Segmented,
  ListPanel,
  ListRow,
  Thumb,
  Pill,
  LoadingState,
  EmptyState,
  btn,
} from '@/components/admin/list-kit';

interface BadgeData {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string;
  textColor: string;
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
  userBadges: { id: string; badgeId: string; badge: BadgeData }[];
  _count: { routes: number; collections: number; artistEdits: number; bookEdits: number };
}

interface FilterState {
  role: string;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = { role: '', sort: 'date-desc' };
const ITEMS_PER_PAGE = 25;

const SORTS = [
  { value: 'date-desc', label: 'En yeni üye' },
  { value: 'date-asc', label: 'En eski üye' },
  { value: 'name-asc', label: "A'dan Z'ye" },
  { value: 'name-desc', label: "Z'den A'ya" },
  { value: 'activity-desc', label: 'En çok katkı' },
];

const contribution = (u: UserData) => u._count.routes + u._count.collections + u._count.artistEdits + u._count.bookEdits;

export default function UsersManagePage() {
  const [allUsers, setAllUsers] = useState<UserData[]>([]);
  const [allBadges, setAllBadges] = useState<BadgeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_users_page', 1);
  const [search, setSearch, resetSearch] = usePersistedState<string>('admin_manage_users_search', '');
  const [tempSearch, setTempSearch] = useState(search);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>('admin_manage_users_filters', DEFAULT_FILTERS);

  const fetchData = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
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

  useSkipFirstEffect(() => {
    if (tempSearch === search) return;
    const t = setTimeout(() => {
      setSearch(tempSearch);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [tempSearch, search, setSearch, setPage]);

  const setFilter = (key: keyof FilterState, value: string) => {
    setFilters((p) => ({ ...p, [key]: value }));
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.toLocaleLowerCase('tr');
    return allUsers
      .filter((u) => {
        if (q && !u.name?.toLocaleLowerCase('tr').includes(q) && !u.email?.toLocaleLowerCase('tr').includes(q) && !u.id.includes(q)) return false;
        if (filters.role === 'admin') return u.isAdmin;
        if (filters.role === 'banned') return u.isBanned;
        if (filters.role === 'verified') return u.verified;
        return true;
      })
      .sort((a, b) => {
        switch (filters.sort) {
          case 'name-asc': return (a.name || '').localeCompare(b.name || '', 'tr');
          case 'name-desc': return (b.name || '').localeCompare(a.name || '', 'tr');
          case 'date-asc': return +new Date(a.createdAt) - +new Date(b.createdAt);
          case 'activity-desc': return contribution(b) - contribution(a);
          default: return +new Date(b.createdAt) - +new Date(a.createdAt);
        }
      });
  }, [allUsers, search, filters]);

  const pageItems = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);
  const count = (fn: (u: UserData) => boolean) => allUsers.filter(fn).length;
  const filtersActive = !!filters.role || filters.sort !== 'date-desc' || !!search;

  return (
    <div>
      <ListHeader title="Kullanıcılar" description="Üyeleri görüntüleyin; doğrulayın, rozet verin, yetkilendirin veya yasaklayın." count={allUsers.length} onRefresh={() => fetchData(true)} refreshing={refreshing} />

      <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4">
        <Segmented
          layoutId="users-role"
          value={filters.role}
          onChange={(v) => setFilter('role', v)}
          options={[
            { value: '', label: `Tümü (${allUsers.length})` },
            { value: 'verified', label: `Doğrulanmış (${count((u) => u.verified)})` },
            { value: 'admin', label: `Yönetici (${count((u) => u.isAdmin)})` },
            { value: 'banned', label: `Yasaklı (${count((u) => u.isBanned)})` },
          ]}
        />
      </div>

      <Toolbar>
        <SearchField value={tempSearch} onChange={setTempSearch} placeholder="İsim, e-posta veya kullanıcı kimliği ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu label="Sıralama" icon={ArrowUpDown} value={filters.sort} defaultValue="date-desc" onChange={(v) => setFilter('sort', v)} options={SORTS} />
          {filtersActive && (
            <button
              onClick={() => {
                resetPersistedFilters();
                resetSearch();
                setTempSearch('');
                resetPage();
              }}
              className={btn.ghost}
            >
              Sıfırla
            </button>
          )}
        </div>
      </Toolbar>

      <ListPanel footer={<AdminPagination page={page} setPage={setPage} totalCount={filtered.length} itemsPerPage={ITEMS_PER_PAGE} unitName="kullanıcı" />}>
        {loading ? (
          <LoadingState text="Kullanıcılar yükleniyor…" />
        ) : pageItems.length === 0 ? (
          <EmptyState icon={Users} title="Kullanıcı bulunamadı" text="Aramayı veya filtreyi değiştirin." />
        ) : (
          pageItems.map((u) => (
            <ListRow
              key={u.id}
              leading={
                <span className="relative">
                  <Thumb src={u.image} text={u.name ?? u.email ?? '?'} round />
                  {u.isAdmin && <Crown className="absolute -right-1 -top-1 size-4 rotate-12 fill-amber-400 text-amber-400" />}
                </span>
              }
              title={
                <span className="inline-flex items-center gap-1">
                  {u.name || 'İsimsiz kullanıcı'}
                  {u.verified && <BadgeCheck className="size-4 text-blue-600 dark:text-blue-400" />}
                </span>
              }
              href={`/admin/manage/users/${u.id}`}
              badges={
                <>
                  {u.isAdmin && <Pill tone="accent" icon={Shield}>Yönetici</Pill>}
                  {u.isBanned && <Pill tone="bad" icon={Ban}>Yasaklı</Pill>}
                  {u.userBadges.slice(0, 3).map((ub) => (
                    <span key={ub.id} className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${ub.badge.color} ${ub.badge.textColor}`}>
                      {ub.badge.name}
                    </span>
                  ))}
                  {u.userBadges.length > 3 && <Pill>+{u.userBadges.length - 3}</Pill>}
                </>
              }
              meta={
                <>
                  <span className="truncate">{u.email}</span>
                  <span>{new Date(u.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  {u._count.routes > 0 && <span className="flex items-center gap-1"><RouteIcon className="size-3" /> {u._count.routes}</span>}
                  {u._count.collections > 0 && <span className="flex items-center gap-1"><Library className="size-3" /> {u._count.collections}</span>}
                  {u._count.artistEdits + u._count.bookEdits > 0 && (
                    <span className="flex items-center gap-1"><FilePenLine className="size-3" /> {u._count.artistEdits + u._count.bookEdits}</span>
                  )}
                </>
              }
              actions={
                <>
                  <Link href={`/admin/manage/users/${u.id}`} className={btn.ghost}>Detay</Link>
                  <UserManageActions user={u} allBadges={allBadges} userBadges={u.userBadges} onChanged={() => fetchData(true)} />
                </>
              }
            />
          ))
        )}
      </ListPanel>
    </div>
  );
}
