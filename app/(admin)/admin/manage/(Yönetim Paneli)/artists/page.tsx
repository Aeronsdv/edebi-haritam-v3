'use client';

import { islandConfirm } from "@/lib/island";
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Pencil, Trash2, BookOpen, EyeOff, Eye, Users, ArrowUpDown, ExternalLink } from 'lucide-react';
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
  Thumb,
  Pill,
  Checkbox,
  LoadingState,
  EmptyState,
  BulkBar,
  bulkBtn,
  btn,
} from '@/components/admin/list-kit';

interface Artist {
  id: string;
  name: string;
  image?: string | null;
  views?: number;
  createdAt: string;
  isPublished: boolean;
  books: { id: string }[];
}

interface FilterState {
  search: string;
  isPublished: string;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = { search: '', isPublished: '', sort: 'name-asc' };
const ITEMS_PER_PAGE = 20;

const SORTS = [
  { value: 'name-asc', label: "A'dan Z'ye" },
  { value: 'name-desc', label: "Z'den A'ya" },
  { value: 'date-desc', label: 'En yeni' },
  { value: 'date-asc', label: 'En eski' },
  { value: 'books-desc', label: 'Eser sayısı' },
  { value: 'views-desc', label: 'Görüntülenme' },
];

export default function ArtistList() {
  const { toast } = useToast();
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_artists_page', 1);
  const [totalCount, setTotalCount] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>('admin_manage_artists_filters', DEFAULT_FILTERS);
  const [search, setSearch] = useState(filters.search);

  const fetchArtists = useCallback(
    async (isRefresh = false) => {
      isRefresh ? setRefreshing(true) : setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: String(ITEMS_PER_PAGE), sort: filters.sort });
        if (filters.search) params.set('search', filters.search);
        if (filters.isPublished) params.set('isPublished', filters.isPublished);
        const res = await fetch(`/api/artists?${params}`);
        if (res.ok) {
          const data = await res.json();
          setArtists(data.artists || []);
          setTotalCount(data.pagination?.total ?? 0);
        }
      } catch (error) {
        console.error('Sanatçı verisi alınamadı:', error);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, filters]
  );

  useEffect(() => {
    fetchArtists();
  }, [fetchArtists]);

  // Arama: yazmayı bırakınca uygula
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

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const allSelected = artists.length > 0 && artists.every((a) => selected.has(a.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(artists.map((a) => a.id)));

  const deleteIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    const msg = ids.length === 1 ? 'Bu sanatçı ve tüm eserleri silinsin mi?' : `${ids.length} sanatçı ve tüm eserleri silinsin mi?`;
    if (!(await islandConfirm(`${msg} Bu işlem geri alınamaz.`))) return;
    setDeleting(true);
    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/admin/artists/${id}`, { method: 'DELETE' }).then((r) => {
            if (!r.ok) throw new Error(id);
          })
        )
      );
      setSelected(new Set());
      toast({ title: 'Sanatçılar silindi', description: `${ids.length} sanatçı kaldırıldı.` });
      fetchArtists(true);
    } catch {
      toast({ variant: 'destructive', title: 'Silme hatası', description: 'Bazı kayıtlar silinemedi.' });
    } finally {
      setDeleting(false);
    }
  };

  const filtersActive = filters.isPublished !== '' || filters.sort !== 'name-asc' || !!filters.search;
  const unpublishedOnPage = artists.filter((a) => !a.isPublished).length;
  const booksOnPage = artists.reduce((s, a) => s + (a.books?.length || 0), 0);

  return (
    <div>
      <ListHeader title="Sanatçılar" description="Sanatçı profillerini ekleyin, düzenleyin ve yayınlayın." count={totalCount} onRefresh={() => fetchArtists(true)} refreshing={refreshing}>
        <Link href="/admin/add/artists" className={btn.primary}>
          <Plus className="size-4" /> Yeni sanatçı
        </Link>
      </ListHeader>

      <StatStrip
        items={[
          { label: 'Toplam sanatçı', value: totalCount, icon: Users },
          { label: 'Bu sayfadaki eser', value: booksOnPage, icon: BookOpen },
          { label: 'Bu sayfada yayında değil', value: unpublishedOnPage, icon: EyeOff, tone: unpublishedOnPage > 0 ? 'warn' : 'default' },
        ]}
      />

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Sanatçı adı veya biyografide ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Durum"
            icon={Eye}
            value={filters.isPublished}
            onChange={(v) => setFilter('isPublished', v)}
            options={[
              { value: '', label: 'Tümü' },
              { value: 'true', label: 'Yayında' },
              { value: 'false', label: 'Yayında değil' },
            ]}
          />
          <FilterMenu label="Sıralama" icon={ArrowUpDown} value={filters.sort} defaultValue="name-asc" onChange={(v) => setFilter('sort', v)} options={SORTS} />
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
          artists.length > 0 && (
            <>
              <Checkbox checked={allSelected} onChange={toggleAll} label="Bu sayfadakilerin tümünü seç" />
              <span>{allSelected ? 'Tümü seçildi' : 'Tümünü seç'}</span>
            </>
          )
        }
        footer={<AdminPagination page={page} setPage={setPage} totalCount={totalCount} itemsPerPage={ITEMS_PER_PAGE} unitName="sanatçı" />}
      >
        {loading ? (
          <LoadingState text="Sanatçılar yükleniyor…" />
        ) : artists.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Sanatçı bulunamadı"
            text={filtersActive ? 'Filtreleri değiştirerek tekrar deneyin.' : 'İlk sanatçıyı ekleyerek başlayın.'}
            action={!filtersActive && <Link href="/admin/add/artists" className={btn.primary}><Plus className="size-4" /> Sanatçı ekle</Link>}
          />
        ) : (
          artists.map((a) => (
            <ListRow
              key={a.id}
              selected={selected.has(a.id)}
              onSelect={() => toggle(a.id)}
              leading={<Thumb src={a.image} text={a.name} round />}
              title={a.name}
              href={`/admin/edit/artists/${a.id}`}
              badges={!a.isPublished && <Pill tone="warn" icon={EyeOff}>Yayında değil</Pill>}
              meta={
                <>
                  <span className="flex items-center gap-1"><BookOpen className="size-3" /> {a.books?.length || 0} eser</span>
                  {typeof a.views === 'number' && <span className="flex items-center gap-1"><Eye className="size-3" /> {a.views.toLocaleString('tr-TR')}</span>}
                  <span>{new Date(a.createdAt).toLocaleDateString('tr-TR')}</span>
                </>
              }
              actions={
                <>
                  <Link href={`/sanatci/${a.id}`} target="_blank" className={btn.icon} title="Sitede görüntüle"><ExternalLink className="size-4" /></Link>
                  <Link href={`/admin/edit/artists/${a.id}`} className={btn.ghost}><Pencil className="size-3.5" /> Düzenle</Link>
                  <button onClick={() => deleteIds([a.id])} className={btn.icon} title="Sil"><Trash2 className="size-4" /></button>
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
    </div>
  );
}
