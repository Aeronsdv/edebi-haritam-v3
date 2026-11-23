'use client';

import { islandConfirm } from "@/lib/island";
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Pencil, Trash2, BookOpen, EyeOff, Eye, Feather, ArrowUpDown, ExternalLink, Library } from 'lucide-react';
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

interface Book {
  id: string;
  name: string;
  image?: string | null;
  views?: number;
  book_type?: string | null;
  isPublished: boolean;
  createdAt: string;
  artistId: string;
  artist?: { id: string; name: string } | null;
}

interface FilterState {
  search: string;
  isPublished: string;
  artistId: string;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = { search: '', isPublished: '', artistId: '', sort: 'name-asc' };
const ITEMS_PER_PAGE = 20;

const SORTS = [
  { value: 'name-asc', label: "A'dan Z'ye" },
  { value: 'name-desc', label: "Z'den A'ya" },
  { value: 'date-desc', label: 'En yeni' },
  { value: 'date-asc', label: 'En eski' },
  { value: 'artist-asc', label: 'Sanatçıya göre' },
  { value: 'views-desc', label: 'Görüntülenme' },
];

export default function BookList() {
  const { toast } = useToast();
  const [books, setBooks] = useState<Book[]>([]);
  const [artists, setArtists] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_books_page', 1);
  const [totalCount, setTotalCount] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>('admin_manage_books_filters', DEFAULT_FILTERS);
  const [search, setSearch] = useState(filters.search);

  const fetchBooks = useCallback(
    async (isRefresh = false) => {
      isRefresh ? setRefreshing(true) : setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: String(ITEMS_PER_PAGE), sort: filters.sort });
        if (filters.search) params.set('search', filters.search);
        if (filters.isPublished) params.set('isPublished', filters.isPublished);
        if (filters.artistId) params.set('artistId', filters.artistId);
        const res = await fetch(`/api/book?${params}`);
        if (res.ok) {
          const data = await res.json();
          setBooks(data.books || []);
          setTotalCount(data.pagination?.total ?? 0);
        }
      } catch (error) {
        console.error('Eser verisi alınamadı:', error);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, filters]
  );

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  useEffect(() => {
    fetch('/api/artists/list')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setArtists((Array.isArray(d) ? d : []).map((a: { id: string; name: string }) => ({ id: a.id, name: a.name }))))
      .catch(() => {});
  }, []);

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
  const allSelected = books.length > 0 && books.every((b) => selected.has(b.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(books.map((b) => b.id)));

  const deleteIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    if (!(await islandConfirm(`${ids.length === 1 ? 'Bu eser' : `${ids.length} eser`} silinsin mi? Bu işlem geri alınamaz.`))) return;
    setDeleting(true);
    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/admin/books/${id}`, { method: 'DELETE' }).then((r) => {
            if (!r.ok) throw new Error(id);
          })
        )
      );
      setSelected(new Set());
      toast({ title: 'Eserler silindi', description: `${ids.length} eser kaldırıldı.` });
      fetchBooks(true);
    } catch {
      toast({ variant: 'destructive', title: 'Silme hatası', description: 'Bazı kayıtlar silinemedi.' });
    } finally {
      setDeleting(false);
    }
  };

  const filtersActive = filters.isPublished !== '' || filters.artistId !== '' || filters.sort !== 'name-asc' || !!filters.search;
  const unpublishedOnPage = books.filter((b) => !b.isPublished).length;
  const artistsOnPage = new Set(books.map((b) => b.artistId)).size;

  return (
    <div>
      <ListHeader title="Eserler" description="Roman, şiir ve diğer eserleri yönetin." count={totalCount} onRefresh={() => fetchBooks(true)} refreshing={refreshing}>
        <Link href="/admin/add/books" className={btn.primary}>
          <Plus className="size-4" /> Yeni eser
        </Link>
      </ListHeader>

      <StatStrip
        items={[
          { label: 'Toplam eser', value: totalCount, icon: BookOpen },
          { label: 'Bu sayfadaki sanatçı', value: artistsOnPage, icon: Feather },
          { label: 'Bu sayfada yayında değil', value: unpublishedOnPage, icon: EyeOff, tone: unpublishedOnPage > 0 ? 'warn' : 'default' },
        ]}
      />

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Eser adı, içerik veya sanatçı ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Sanatçı"
            icon={Feather}
            value={filters.artistId}
            onChange={(v) => setFilter('artistId', v)}
            searchable
            options={[{ value: '', label: 'Tüm sanatçılar' }, ...artists.map((a) => ({ value: a.id, label: a.name }))]}
          />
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
          books.length > 0 && (
            <>
              <Checkbox checked={allSelected} onChange={toggleAll} label="Bu sayfadakilerin tümünü seç" />
              <span>{allSelected ? 'Tümü seçildi' : 'Tümünü seç'}</span>
            </>
          )
        }
        footer={<AdminPagination page={page} setPage={setPage} totalCount={totalCount} itemsPerPage={ITEMS_PER_PAGE} unitName="eser" />}
      >
        {loading ? (
          <LoadingState text="Eserler yükleniyor…" />
        ) : books.length === 0 ? (
          <EmptyState
            icon={Library}
            title="Eser bulunamadı"
            text={filtersActive ? 'Filtreleri değiştirerek tekrar deneyin.' : 'İlk eseri ekleyerek başlayın.'}
            action={!filtersActive && <Link href="/admin/add/books" className={btn.primary}><Plus className="size-4" /> Eser ekle</Link>}
          />
        ) : (
          books.map((b) => (
            <ListRow
              key={b.id}
              selected={selected.has(b.id)}
              onSelect={() => toggle(b.id)}
              leading={<Thumb src={b.image} text={b.name} className="h-12 w-9 rounded-md" />}
              title={b.name}
              href={`/admin/edit/books/${b.id}`}
              badges={
                <>
                  {b.book_type && <Pill>{b.book_type}</Pill>}
                  {!b.isPublished && <Pill tone="warn" icon={EyeOff}>Yayında değil</Pill>}
                </>
              }
              meta={
                <>
                  {b.artist && (
                    <button onClick={() => setFilter('artistId', b.artistId)} className="flex items-center gap-1 hover:text-neutral-900 hover:underline dark:hover:text-white" title="Bu sanatçının eserleri">
                      <Feather className="size-3" /> {b.artist.name}
                    </button>
                  )}
                  {typeof b.views === 'number' && <span className="flex items-center gap-1"><Eye className="size-3" /> {b.views.toLocaleString('tr-TR')}</span>}
                  <span>{new Date(b.createdAt).toLocaleDateString('tr-TR')}</span>
                </>
              }
              actions={
                <>
                  <Link href={`/eser/${b.id}`} target="_blank" className={btn.icon} title="Sitede görüntüle"><ExternalLink className="size-4" /></Link>
                  <Link href={`/admin/edit/books/${b.id}`} className={btn.ghost}><Pencil className="size-3.5" /> Düzenle</Link>
                  <button onClick={() => deleteIds([b.id])} className={btn.icon} title="Sil"><Trash2 className="size-4" /></button>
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
