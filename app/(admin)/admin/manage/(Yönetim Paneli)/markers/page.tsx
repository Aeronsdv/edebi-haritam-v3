"use client";

import { islandConfirm } from "@/lib/island";
import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Pencil,
  ArrowUpDown,
  Home,
  BookOpen,
  GraduationCap,
  Landmark,
  Wand2,
  Plus,
  Trash2,
  Feather,
  Route as RouteIcon,
  ExternalLink,
  AlertCircle,
  type LucideIcon,
} from 'lucide-react';
import AdminPagination from '@/components/admin/AdminPagination';
import { useToast } from '@/components/ui/use-toast';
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

interface Marker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: string;
  image?: string;
  artistId?: string;
  createdAt: string;
  updatedAt: string;
  artist?: { id: string; name: string };
  _count: { routes: number };
}

interface Artist {
  id: string;
  name: string;
}

interface FilterState {
  search: string;
  category: string;
  artist: string;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = { search: '', category: '', artist: '', sort: 'date-desc' };
const ITEMS_PER_PAGE = 20;

const categoryLabels: Record<string, string> = {
  LIVING_PLACE: 'Yaşadığı Yer',
  BURIAL_PLACE: 'Mezar Yeri',
  WORKING_PLACE: 'Çalıştığı Yer',
  EDUCATION_RECEIVED: 'Eğitim Aldığı Yer',
  EDUCATION_GIVEN: 'Eğitim Verdiği Yer',
};

const categoryIcons: Record<string, LucideIcon> = {
  LIVING_PLACE: Home,
  BURIAL_PLACE: Landmark,
  WORKING_PLACE: BookOpen,
  EDUCATION_RECEIVED: GraduationCap,
  EDUCATION_GIVEN: GraduationCap,
};

const SORTS = [
  { value: 'date-desc', label: 'En yeni' },
  { value: 'date-asc', label: 'En eski' },
  { value: 'title-asc', label: "A'dan Z'ye" },
  { value: 'title-desc', label: "Z'den A'ya" },
  { value: 'routes-desc', label: 'Rota sayısı' },
];

export default function MarkersManagePage() {
  const { toast } = useToast();
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Marker | null>(null);
  const [editForm, setEditForm] = useState<Partial<Marker>>({});
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_markers_page', 1);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>('admin_manage_markers_filters', DEFAULT_FILTERS);
  const [search, setSearch] = useState(filters.search);

  const fetchMarkers = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await fetch('/api/admin/markers');
      if (!res.ok) throw new Error('Harita noktaları yüklenemedi');
      setMarkers(await res.json());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Bilinmeyen hata');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMarkers();
    fetch('/api/artists/list')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setArtists(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, [fetchMarkers]);

  useSkipFirstEffect(() => {
    if (search === filters.search) return;
    const t = setTimeout(() => {
      setFilters((p) => ({ ...p, search }));
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search, filters.search]);

  const setFilter = (key: keyof FilterState, value: string) => {
    setFilters((p) => ({ ...p, [key]: value }));
    setPage(1);
    setSelected(new Set());
  };

  const filtered = useMemo(() => {
    const s = filters.search.toLocaleLowerCase('tr');
    return markers
      .filter((m) => {
        const matchesSearch =
          !s ||
          m.title.toLocaleLowerCase('tr').includes(s) ||
          m.description.toLocaleLowerCase('tr').includes(s) ||
          !!m.artist?.name.toLocaleLowerCase('tr').includes(s);
        return matchesSearch && (!filters.category || m.category === filters.category) && (!filters.artist || m.artist?.id === filters.artist);
      })
      .sort((a, b) => {
        switch (filters.sort) {
          case 'title-asc': return a.title.localeCompare(b.title, 'tr');
          case 'title-desc': return b.title.localeCompare(a.title, 'tr');
          case 'date-asc': return +new Date(a.createdAt) - +new Date(b.createdAt);
          case 'routes-desc': return (b._count?.routes || 0) - (a._count?.routes || 0);
          default: return +new Date(b.createdAt) - +new Date(a.createdAt);
        }
      });
  }, [markers, filters]);

  const pageItems = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);
  const categoryCounts = useMemo(
    () => Object.fromEntries(Object.keys(categoryLabels).map((k) => [k, markers.filter((m) => m.category === k).length])),
    [markers]
  );

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const allSelected = pageItems.length > 0 && pageItems.every((m) => selected.has(m.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(pageItems.map((m) => m.id)));

  const deleteIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    if (!(await islandConfirm(`${ids.length === 1 ? 'Bu harita noktası' : `${ids.length} harita noktası`} silinsin mi? Bu işlem geri alınamaz.`))) return;
    setDeleting(true);
    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/admin/markers/${id}`, { method: 'DELETE' }).then((r) => {
            if (!r.ok) throw new Error(id);
          })
        )
      );
      setSelected(new Set());
      toast({ title: 'Harita noktaları silindi', description: `${ids.length} nokta kaldırıldı.` });
      fetchMarkers(true);
    } catch {
      toast({ variant: 'destructive', title: 'Silme hatası', description: 'Bazı noktalar silinemedi.' });
    } finally {
      setDeleting(false);
    }
  };

  const openEdit = (m: Marker) => {
    setEditing(m);
    setEditForm({ ...m, artistId: m.artist?.id || '' });
  };

  const autoTitle = () => {
    const artist = artists.find((a) => a.id === editForm.artistId);
    if (!artist || !editForm.category) return;
    setEditForm((f) => ({ ...f, title: `${artist.name}'ın ${categoryLabels[editForm.category!]}` }));
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/markers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editing.id, ...editForm }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setMarkers((prev) => prev.map((m) => (m.id === editing.id ? { ...m, ...updated } : m)));
      setEditing(null);
      toast({ title: 'Harita noktası güncellendi' });
    } catch {
      toast({ variant: 'destructive', title: 'Güncellenemedi', description: 'Değişiklikler kaydedilirken hata oluştu.' });
    } finally {
      setSaving(false);
    }
  };

  const filtersActive = !!filters.category || !!filters.artist || filters.sort !== 'date-desc' || !!filters.search;
  const totalRoutes = markers.reduce((s, m) => s + (m._count?.routes || 0), 0);

  return (
    <div>
      <ListHeader
        title="Harita Noktaları"
        description={`Sanatçıların yaşadığı, çalıştığı ve eğitim aldığı yerler · ${totalRoutes} rota bağlantısı`}
        count={markers.length}
        onRefresh={() => fetchMarkers(true)}
        refreshing={refreshing}
      >
        <Link href="/harita" target="_blank" className={btn.secondary}>
          <MapPin className="size-4" /> Haritada gör
        </Link>
        <Link href="/admin/add/markers" className={btn.primary}>
          <Plus className="size-4" /> Yeni nokta
        </Link>
      </ListHeader>

      {/* Kategori seçici: sayılarla birlikte */}
      <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4">
        <Segmented
          layoutId="marker-category"
          value={filters.category}
          onChange={(v) => setFilter('category', v)}
          options={[
            { value: '', label: `Tümü (${markers.length})` },
            ...Object.entries(categoryLabels).map(([k, l]) => ({ value: k, label: `${l} (${categoryCounts[k] ?? 0})` })),
          ]}
        />
      </div>

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Başlık, açıklama veya sanatçı ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Sanatçı"
            icon={Feather}
            value={filters.artist}
            onChange={(v) => setFilter('artist', v)}
            searchable
            options={[{ value: '', label: 'Tüm sanatçılar' }, ...artists.map((a) => ({ value: a.id, label: a.name }))]}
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
        footer={<AdminPagination page={page} setPage={setPage} totalCount={filtered.length} itemsPerPage={ITEMS_PER_PAGE} unitName="nokta" />}
      >
        {loading ? (
          <LoadingState text="Harita noktaları yükleniyor…" />
        ) : error ? (
          <EmptyState icon={AlertCircle} title="Yüklenemedi" text={error} action={<button onClick={() => fetchMarkers()} className={btn.secondary}>Tekrar dene</button>} />
        ) : pageItems.length === 0 ? (
          <EmptyState icon={MapPin} title="Nokta bulunamadı" text={filtersActive ? 'Filtreleri değiştirerek tekrar deneyin.' : 'İlk harita noktasını ekleyin.'} />
        ) : (
          pageItems.map((m) => {
            const CatIcon = categoryIcons[m.category] ?? MapPin;
            return (
              <ListRow
                key={m.id}
                selected={selected.has(m.id)}
                onSelect={() => toggle(m.id)}
                leading={
                  m.image ? (
                    <Thumb src={m.image} text={m.title} />
                  ) : (
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-black/[0.05] text-neutral-500 dark:bg-white/[0.07]">
                      <CatIcon className="size-[18px]" strokeWidth={1.8} />
                    </span>
                  )
                }
                title={m.title}
                badges={<Pill icon={CatIcon}>{categoryLabels[m.category] ?? m.category}</Pill>}
                meta={
                  <>
                    {m.artist && (
                      <button onClick={() => setFilter('artist', m.artist!.id)} className="flex items-center gap-1 hover:text-neutral-900 hover:underline dark:hover:text-white">
                        <Feather className="size-3" /> {m.artist.name}
                      </button>
                    )}
                    <span className="flex items-center gap-1"><RouteIcon className="size-3" /> {m._count?.routes || 0} rota</span>
                    <span className="font-mono text-[11.5px]">{m.lat.toFixed(4)}, {m.lng.toFixed(4)}</span>
                  </>
                }
                actions={
                  <>
                    <a href={`https://www.google.com/maps?q=${m.lat},${m.lng}`} target="_blank" rel="noreferrer" className={btn.icon} title="Google Haritalar'da aç">
                      <ExternalLink className="size-4" />
                    </a>
                    <button onClick={() => openEdit(m)} className={btn.ghost}><Pencil className="size-3.5" /> Hızlı düzenle</button>
                    <button onClick={() => deleteIds([m.id])} className={btn.icon} title="Sil"><Trash2 className="size-4" /></button>
                  </>
                }
              />
            );
          })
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
        title="Harita noktasını düzenle"
        description={editing?.title}
        footer={
          <>
            {editing && (
              <Link href={`/admin/edit/markers/${editing.id}`} className={`${btn.ghost} mr-auto`}>Tam düzenleyici</Link>
            )}
            <button onClick={() => setEditing(null)} className={btn.secondary}>Vazgeç</button>
            <button onClick={saveEdit} disabled={saving} className={btn.primary}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
          </>
        }
      >
        <Field label="Başlık">
          <div className="flex gap-2">
            <input className={inputCls} value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
            {editForm.artistId && editForm.category && (
              <button type="button" onClick={autoTitle} className={btn.secondary} title="Sanatçı ve kategoriden otomatik başlık">
                <Wand2 className="size-4" />
              </button>
            )}
          </div>
        </Field>
        <Field label="Açıklama">
          <textarea className={`${inputCls} h-28 py-2.5`} value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Enlem">
            <input type="number" step="any" className={inputCls} value={editForm.lat ?? ''} onChange={(e) => setEditForm({ ...editForm, lat: parseFloat(e.target.value) })} />
          </Field>
          <Field label="Boylam">
            <input type="number" step="any" className={inputCls} value={editForm.lng ?? ''} onChange={(e) => setEditForm({ ...editForm, lng: parseFloat(e.target.value) })} />
          </Field>
        </div>
        <Field label="Kategori">
          <select className={inputCls} value={editForm.category || ''} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}>
            {Object.entries(categoryLabels).map(([k, l]) => (
              <option key={k} value={k}>{l}</option>
            ))}
          </select>
        </Field>
        <Field label="Sanatçı">
          <select className={inputCls} value={editForm.artistId || ''} onChange={(e) => setEditForm({ ...editForm, artistId: e.target.value || undefined })}>
            <option value="">Sanatçı yok</option>
            {artists.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Görsel URL" hint="Boş bırakılırsa kategori ikonu gösterilir.">
          <input className={inputCls} value={editForm.image || ''} onChange={(e) => setEditForm({ ...editForm, image: e.target.value })} placeholder="https://…" />
        </Field>
        {editForm.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={editForm.image} alt="" className="h-40 w-full rounded-2xl object-cover" />
        )}
      </SidePanel>
    </div>
  );
}
