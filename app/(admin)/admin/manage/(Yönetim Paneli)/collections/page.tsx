'use client';

import { islandConfirm } from "@/lib/island";
import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { Library, Pencil, Trash2, ArrowUpDown, UserRound, Eye, Route as RouteIcon, Feather, BookOpen, ExternalLink, Info, Loader2 } from 'lucide-react';
import AdminPagination from '@/components/admin/AdminPagination';
import { useToast } from '@/components/ui/use-toast';
import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';
import {
  ListHeader,
  StatStrip,
  Toolbar,
  SearchField,
  FilterMenu,
  ListPanel,
  ListRow,
  Checkbox,
  LoadingState,
  EmptyState,
  BulkBar,
  bulkBtn,
  btn,
  SidePanel,
  Field,
  inputCls,
} from '@/components/admin/list-kit';

interface Collection {
  id: string;
  title: string;
  description: string | null;
  views: number;
  createdAt: string;
  user: { id: string; name: string; email: string };
  _count: { routes: number; artists: number; books: number };
}

interface CollectionDetail {
  id: string;
  title: string;
  description?: string | null;
  createdAt: string;
  user?: { name?: string; email?: string };
  routes?: { id: string; title: string; _count?: { markers?: number }; user?: { name?: string } }[];
  artists?: { id: string; name: string; _count?: { books?: number } }[];
  books?: { id: string; name: string; artist?: { name?: string } }[];
}

interface FilterState {
  search: string;
  sort: string;
  selectedUser: string;
}

const DEFAULT_FILTERS: FilterState = { search: '', sort: 'date-desc', selectedUser: '' };
const ITEMS_PER_PAGE = 20;

const SORTS = [
  { value: 'date-desc', label: 'En yeni' },
  { value: 'date-asc', label: 'En eski' },
  { value: 'title-asc', label: "A'dan Z'ye" },
  { value: 'title-desc', label: "Z'den A'ya" },
  { value: 'views-desc', label: 'En çok görüntülenen' },
  { value: 'views-asc', label: 'En az görüntülenen' },
];

export default function CollectionList() {
  const { toast } = useToast();
  const [all, setAll] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_collections_page', 1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>('admin_manage_collections_filters', DEFAULT_FILTERS);
  const [search, setSearch] = useState(filters.search);
  const [editing, setEditing] = useState<Collection | null>(null);
  const [editForm, setEditForm] = useState({ title: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState<CollectionDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const fetchCollections = useCallback(
    async (isRefresh = false) => {
      isRefresh ? setRefreshing(true) : setLoading(true);
      try {
        const params = new URLSearchParams();
        if (filters.search) params.set('search', filters.search);
        const res = await fetch(`/api/admin/collections?${params}`);
        if (res.ok) setAll(await res.json());
      } catch (error) {
        console.error('Koleksiyon verisi alınamadı:', error);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters.search]
  );

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  useSkipFirstEffect(() => {
    if (search === filters.search) return;
    const t = setTimeout(() => {
      setFilters((p) => ({ ...p, search }));
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search, filters.search]);

  const setFilter = (key: keyof FilterState, value: string) => {
    setFilters((p) => ({ ...p, [key]: value }));
    setPage(1);
    setSelected(new Set());
  };

  const users = useMemo(() => {
    const map = new Map<string, { name: string; email: string; count: number }>();
    all.forEach((c) => {
      const cur = map.get(c.user.email);
      map.set(c.user.email, { name: c.user.name, email: c.user.email, count: (cur?.count ?? 0) + 1 });
    });
    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [all]);

  const filtered = useMemo(
    () =>
      all
        .filter((c) => !filters.selectedUser || c.user.email === filters.selectedUser)
        .sort((a, b) => {
          switch (filters.sort) {
            case 'title-asc': return a.title.localeCompare(b.title, 'tr');
            case 'title-desc': return b.title.localeCompare(a.title, 'tr');
            case 'date-asc': return +new Date(a.createdAt) - +new Date(b.createdAt);
            case 'views-desc': return b.views - a.views;
            case 'views-asc': return a.views - b.views;
            default: return +new Date(b.createdAt) - +new Date(a.createdAt);
          }
        }),
    [all, filters.selectedUser, filters.sort]
  );
  const pageItems = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const allSelected = pageItems.length > 0 && pageItems.every((c) => selected.has(c.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(pageItems.map((c) => c.id)));

  const deleteIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    if (!(await islandConfirm(`${ids.length === 1 ? 'Bu koleksiyon' : `${ids.length} koleksiyon`} silinsin mi? Bu işlem geri alınamaz.`))) return;
    setDeleting(true);
    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/admin/collections/${id}`, { method: 'DELETE' }).then((r) => {
            if (!r.ok) throw new Error(id);
          })
        )
      );
      setSelected(new Set());
      toast({ title: 'Koleksiyonlar silindi', description: `${ids.length} koleksiyon kaldırıldı.` });
      fetchCollections(true);
    } catch {
      toast({ variant: 'destructive', title: 'Silme hatası', description: 'Bazı koleksiyonlar silinemedi.' });
    } finally {
      setDeleting(false);
    }
  };

  const openEdit = (c: Collection) => {
    setEditing(c);
    setEditForm({ title: c.title, description: c.description || '' });
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/collections/${editing.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) throw new Error();
      setAll((prev) => prev.map((c) => (c.id === editing.id ? { ...c, ...editForm } : c)));
      setEditing(null);
      toast({ title: 'Koleksiyon güncellendi' });
    } catch {
      toast({ variant: 'destructive', title: 'Güncellenemedi' });
    } finally {
      setSaving(false);
    }
  };

  const openDetail = async (id: string) => {
    setDetail(null);
    setDetailOpen(true);
    try {
      const res = await fetch(`/api/admin/collections/${id}`);
      if (!res.ok) throw new Error();
      setDetail(await res.json());
    } catch {
      setDetailOpen(false);
      toast({ variant: 'destructive', title: 'Detaylar yüklenemedi' });
    }
  };

  const totalViews = all.reduce((s, c) => s + (c.views || 0), 0);
  const filtersActive = !!filters.selectedUser || filters.sort !== 'date-desc' || !!filters.search;

  return (
    <div>
      <ListHeader title="Koleksiyonlar" description="Kullanıcıların oluşturduğu tematik koleksiyonlar." count={all.length} onRefresh={() => fetchCollections(true)} refreshing={refreshing} />

      <StatStrip
        items={[
          { label: 'Toplam koleksiyon', value: all.length, icon: Library },
          { label: 'Görüntülenme', value: totalViews, icon: Eye },
          { label: 'Oluşturan kullanıcı', value: users.length, icon: UserRound },
        ]}
      />

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Koleksiyon ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Oluşturan"
            icon={UserRound}
            value={filters.selectedUser}
            onChange={(v) => setFilter('selectedUser', v)}
            searchable
            options={[{ value: '', label: 'Herkes' }, ...users.map((u) => ({ value: u.email, label: u.name || u.email, hint: String(u.count) }))]}
          />
          <FilterMenu label="Sıralama" icon={ArrowUpDown} value={filters.sort} defaultValue="date-desc" onChange={(v) => setFilter('sort', v)} options={SORTS} />
          {filtersActive && (
            <button
              onClick={() => {
                resetPersistedFilters();
                setSearch('');
                resetPage();
              }}
              className={btn.ghost}
            >
              Sıfırla
            </button>
          )}
        </div>
      </Toolbar>

      <ListPanel
        header={
          pageItems.length > 0 && (
            <>
              <Checkbox checked={allSelected} onChange={toggleAll} label="Bu sayfadakilerin tümünü seç" />
              <span>{filtered.length} sonuç</span>
            </>
          )
        }
        footer={<AdminPagination page={page} setPage={setPage} totalCount={filtered.length} itemsPerPage={ITEMS_PER_PAGE} unitName="koleksiyon" />}
      >
        {loading ? (
          <LoadingState text="Koleksiyonlar yükleniyor…" />
        ) : pageItems.length === 0 ? (
          <EmptyState icon={Library} title="Koleksiyon bulunamadı" text={filtersActive ? 'Filtreleri değiştirerek tekrar deneyin.' : 'Henüz koleksiyon oluşturulmamış.'} />
        ) : (
          pageItems.map((c) => (
            <ListRow
              key={c.id}
              selected={selected.has(c.id)}
              onSelect={() => toggle(c.id)}
              leading={
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-black/[0.05] text-neutral-500 dark:bg-white/[0.07]">
                  <Library className="size-[18px]" strokeWidth={1.8} />
                </span>
              }
              title={c.title}
              meta={
                <>
                  <button onClick={() => setFilter('selectedUser', c.user.email)} className="flex items-center gap-1 hover:text-neutral-900 hover:underline dark:hover:text-white">
                    <UserRound className="size-3" /> {c.user.name || c.user.email}
                  </button>
                  <span className="flex items-center gap-1"><Feather className="size-3" /> {c._count.artists}</span>
                  <span className="flex items-center gap-1"><BookOpen className="size-3" /> {c._count.books}</span>
                  <span className="flex items-center gap-1"><RouteIcon className="size-3" /> {c._count.routes}</span>
                  <span className="flex items-center gap-1"><Eye className="size-3" /> {c.views}</span>
                  <span>{new Date(c.createdAt).toLocaleDateString('tr-TR')}</span>
                </>
              }
              actions={
                <>
                  <Link href={`/koleksiyonlar/${c.id}`} target="_blank" className={btn.icon} title="Sitede görüntüle"><ExternalLink className="size-4" /></Link>
                  <button onClick={() => openDetail(c.id)} className={btn.icon} title="İçeriği gör"><Info className="size-4" /></button>
                  <button onClick={() => openEdit(c)} className={btn.ghost}><Pencil className="size-3.5" /> Düzenle</button>
                  <button onClick={() => deleteIds([c.id])} className={btn.icon} title="Sil"><Trash2 className="size-4" /></button>
                </>
              }
            />
          ))
        )}
      </ListPanel>

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <button onClick={() => deleteIds([...selected])} disabled={deleting} className={`${bulkBtn} text-red-300`}>
          <Trash2 className="size-4" /> {deleting ? 'Siliniyor…' : 'Sil'}
        </button>
      </BulkBar>

      <SidePanel
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Koleksiyonu düzenle"
        description={editing ? `${editing.user.name || editing.user.email} tarafından oluşturuldu` : undefined}
        footer={
          <>
            <button onClick={() => setEditing(null)} className={btn.secondary}>Vazgeç</button>
            <button onClick={save} disabled={saving || !editForm.title.trim()} className={btn.primary}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
          </>
        }
      >
        <Field label="Başlık">
          <input className={inputCls} value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
        </Field>
        <Field label="Açıklama">
          <textarea className={`${inputCls} h-36 py-2.5`} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
        </Field>
      </SidePanel>

      <SidePanel
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detail?.title ?? 'Koleksiyon'}
        description={detail ? `${detail.user?.name ?? ''} · ${new Date(detail.createdAt).toLocaleDateString('tr-TR')}` : 'Yükleniyor…'}
      >
        {!detail ? (
          <div className="flex justify-center py-10"><Loader2 className="size-6 animate-spin text-neutral-400" /></div>
        ) : (
          <>
            {detail.description && <p className="text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">{detail.description}</p>}
            <DetailGroup title="Sanatçılar" icon={Feather} items={(detail.artists ?? []).map((a) => ({ id: a.id, title: a.name, sub: `${a._count?.books ?? 0} eser`, href: `/admin/edit/artists/${a.id}` }))} />
            <DetailGroup title="Eserler" icon={BookOpen} items={(detail.books ?? []).map((b) => ({ id: b.id, title: b.name, sub: b.artist?.name, href: `/admin/edit/books/${b.id}` }))} />
            <DetailGroup title="Rotalar" icon={RouteIcon} items={(detail.routes ?? []).map((r) => ({ id: r.id, title: r.title, sub: `${r._count?.markers ?? 0} durak · ${r.user?.name ?? ''}`, href: `/harita/rotalar/${r.id}` }))} />
          </>
        )}
      </SidePanel>
    </div>
  );
}

function DetailGroup({ title, icon: Icon, items }: { title: string; icon: typeof Feather; items: { id: string; title: string; sub?: string; href: string }[] }) {
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-neutral-400">
        <Icon className="size-3.5" /> {title} ({items.length})
      </h3>
      {items.length === 0 ? (
        <p className="rounded-2xl bg-black/[0.03] px-4 py-3 text-[13px] text-neutral-500 dark:bg-white/[0.04]">Bu koleksiyonda yok.</p>
      ) : (
        <ul className="overflow-hidden rounded-2xl bg-black/[0.03] dark:bg-white/[0.04]">
          {items.map((it, i) => (
            <li key={it.id} className={i > 0 ? 'border-t border-black/[0.05] dark:border-white/[0.06]' : ''}>
              <Link href={it.href} className="block px-4 py-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                <p className="truncate text-[14px] font-medium">{it.title}</p>
                {it.sub && <p className="truncate text-[12px] text-neutral-500">{it.sub}</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
