'use client';

import { islandConfirm } from "@/lib/island";
import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { Newspaper, Plus, Pencil, Trash2, ArrowUpDown, Eye, EyeOff, UserRound, ExternalLink, Send, Undo2 } from 'lucide-react';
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
} from '@/components/admin/list-kit';

interface NewsItem {
  id: string;
  title: string;
  description: string;
  image: string;
  slug?: string;
  createdAt: string;
  isPublished: boolean;
  author: { id: string; name: string | null; email: string | null };
}

interface FilterState {
  search: string;
  isPublished: string;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = { search: '', isPublished: '', sort: 'date-desc' };
const ITEMS_PER_PAGE = 20;

const SORTS = [
  { value: 'date-desc', label: 'En yeni' },
  { value: 'date-asc', label: 'En eski' },
  { value: 'title-asc', label: "A'dan Z'ye" },
  { value: 'title-desc', label: "Z'den A'ya" },
];

export default function NewsManagement() {
  const { toast } = useToast();
  const [all, setAll] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_news_page', 1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>('admin_manage_news_filters', DEFAULT_FILTERS);
  const [search, setSearch] = useState(filters.search);

  const fetchNews = useCallback(
    async (isRefresh = false) => {
      isRefresh ? setRefreshing(true) : setLoading(true);
      try {
        const res = await fetch('/api/admin/news');
        if (!res.ok) throw new Error();
        const data = await res.json();
        setAll(data.news || []);
      } catch {
        toast({ variant: 'destructive', title: 'Haberler yüklenemedi' });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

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
    const q = filters.search.toLocaleLowerCase('tr');
    return all
      .filter(
        (n) =>
          (!q ||
            n.title.toLocaleLowerCase('tr').includes(q) ||
            !!n.slug?.toLocaleLowerCase('tr').includes(q) ||
            !!n.author.name?.toLocaleLowerCase('tr').includes(q) ||
            !!n.author.email?.toLocaleLowerCase('tr').includes(q)) &&
          (filters.isPublished === '' || String(n.isPublished) === filters.isPublished)
      )
      .sort((a, b) => {
        switch (filters.sort) {
          case 'title-asc': return a.title.localeCompare(b.title, 'tr');
          case 'title-desc': return b.title.localeCompare(a.title, 'tr');
          case 'date-asc': return +new Date(a.createdAt) - +new Date(b.createdAt);
          default: return +new Date(b.createdAt) - +new Date(a.createdAt);
        }
      });
  }, [all, filters]);

  const pageItems = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);
  const publishedCount = all.filter((n) => n.isPublished).length;

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const allSelected = pageItems.length > 0 && pageItems.every((n) => selected.has(n.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(pageItems.map((n) => n.id)));

  const setPublished = async (ids: string[], value: boolean) => {
    setBusy(true);
    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/admin/news/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isPublished: value }),
          }).then((r) => {
            if (!r.ok) throw new Error(id);
          })
        )
      );
      setAll((prev) => prev.map((n) => (ids.includes(n.id) ? { ...n, isPublished: value } : n)));
      toast({ title: value ? 'Yayınlandı' : 'Yayından kaldırıldı', description: `${ids.length} haber güncellendi.` });
    } catch {
      toast({ variant: 'destructive', title: 'Güncelleme hatası' });
      fetchNews(true);
    } finally {
      setBusy(false);
    }
  };

  const deleteIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    if (!(await islandConfirm(`${ids.length === 1 ? 'Bu haber' : `${ids.length} haber`} silinsin mi? Bu işlem geri alınamaz.`))) return;
    setBusy(true);
    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/admin/news/${id}`, { method: 'DELETE' }).then((r) => {
            if (!r.ok) throw new Error(id);
          })
        )
      );
      setSelected(new Set());
      toast({ title: 'Haberler silindi', description: `${ids.length} haber kaldırıldı.` });
      fetchNews(true);
    } catch {
      toast({ variant: 'destructive', title: 'Silme hatası' });
    } finally {
      setBusy(false);
    }
  };

  const filtersActive = filters.isPublished !== '' || filters.sort !== 'date-desc' || !!filters.search;

  return (
    <div>
      <ListHeader title="Haberler" description="Edebiyat dünyasından haberleri yazın ve yayınlayın." count={all.length} onRefresh={() => fetchNews(true)} refreshing={refreshing}>
        <Link href="/admin/add/news" className={btn.primary}>
          <Plus className="size-4" /> Yeni haber
        </Link>
      </ListHeader>

      <div className="mb-3">
        <Segmented
          layoutId="news-status"
          value={filters.isPublished}
          onChange={(v) => setFilter('isPublished', v)}
          options={[
            { value: '', label: `Tümü (${all.length})` },
            { value: 'true', label: `Yayında (${publishedCount})` },
            { value: 'false', label: `Taslak (${all.length - publishedCount})` },
          ]}
        />
      </div>

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Başlık, bağlantı veya yazar ara…" />
        <div className="flex flex-wrap gap-2">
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
        footer={<AdminPagination page={page} setPage={setPage} totalCount={filtered.length} itemsPerPage={ITEMS_PER_PAGE} unitName="haber" />}
      >
        {loading ? (
          <LoadingState text="Haberler yükleniyor…" />
        ) : pageItems.length === 0 ? (
          <EmptyState
            icon={Newspaper}
            title="Haber bulunamadı"
            text={filtersActive ? 'Filtreleri değiştirerek tekrar deneyin.' : 'İlk haberi yazarak başlayın.'}
            action={!filtersActive && <Link href="/admin/add/news" className={btn.primary}><Plus className="size-4" /> Haber yaz</Link>}
          />
        ) : (
          pageItems.map((n) => (
            <ListRow
              key={n.id}
              selected={selected.has(n.id)}
              onSelect={() => toggle(n.id)}
              leading={<Thumb src={n.image} text={n.title} className="h-11 w-16 rounded-lg" />}
              title={n.title}
              href={`/admin/edit/news/${n.id}`}
              badges={n.isPublished ? <Pill tone="good" icon={Eye}>Yayında</Pill> : <Pill tone="warn" icon={EyeOff}>Taslak</Pill>}
              meta={
                <>
                  <span className="flex items-center gap-1"><UserRound className="size-3" /> {n.author.name || n.author.email || 'Bilinmiyor'}</span>
                  <span>{new Date(n.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  {n.slug && <span className="font-mono text-[11.5px]">/{n.slug}</span>}
                </>
              }
              actions={
                <>
                  {n.slug && n.isPublished && (
                    <Link href={`/haberler/${n.slug}`} target="_blank" className={btn.icon} title="Sitede görüntüle"><ExternalLink className="size-4" /></Link>
                  )}
                  <button onClick={() => setPublished([n.id], !n.isPublished)} disabled={busy} className={btn.ghost}>
                    {n.isPublished ? <><Undo2 className="size-3.5" /> Kaldır</> : <><Send className="size-3.5" /> Yayınla</>}
                  </button>
                  <Link href={`/admin/edit/news/${n.id}`} className={btn.icon} title="Düzenle"><Pencil className="size-4" /></Link>
                  <button onClick={() => deleteIds([n.id])} className={btn.icon} title="Sil"><Trash2 className="size-4" /></button>
                </>
              }
            />
          ))
        )}
      </ListPanel>

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <button onClick={() => setPublished([...selected], true)} disabled={busy} className={bulkBtn}><Send className="size-4" /> Yayınla</button>
        <button onClick={() => setPublished([...selected], false)} disabled={busy} className={bulkBtn}><Undo2 className="size-4" /> Kaldır</button>
        <button onClick={() => deleteIds([...selected])} disabled={busy} className={`${bulkBtn} text-red-300`}><Trash2 className="size-4" /> Sil</button>
      </BulkBar>
    </div>
  );
}
