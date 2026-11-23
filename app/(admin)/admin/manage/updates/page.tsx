'use client';

import { islandConfirm } from "@/lib/island";
import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Megaphone,
  Plus,
  Pencil,
  Trash2,
  ArrowUpDown,
  Eye,
  EyeOff,
  Pin,
  PinOff,
  Send,
  Undo2,
  ExternalLink,
  Sparkles,
  Bug,
  Zap,
  Palette,
  Gauge,
  Shield,
  FileText,
  MoreHorizontal,
  Tag,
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
  Pill,
  Checkbox,
  LoadingState,
  EmptyState,
  BulkBar,
  bulkBtn,
  btn,
} from '@/components/admin/list-kit';

interface Update {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  version?: string;
  isPinned?: boolean;
  isPublished: boolean;
  publishedAt: string | null;
  views: number;
  createdAt: string;
  author: { id: string; name: string | null; email: string | null };
}

interface FilterState {
  search: string;
  category: string;
  status: string;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = { search: '', category: '', status: '', sort: 'date-desc' };
const ITEMS_PER_PAGE = 20;

/** Veritabanındaki UpdateCategory değerleriyle birebir eşleşir. */
const CATEGORIES: Record<string, { label: string; icon: LucideIcon }> = {
  FEATURE: { label: 'Yeni özellik', icon: Sparkles },
  IMPROVEMENT: { label: 'İyileştirme', icon: Zap },
  BUGFIX: { label: 'Hata düzeltme', icon: Bug },
  DESIGN: { label: 'Tasarım', icon: Palette },
  PERFORMANCE: { label: 'Performans', icon: Gauge },
  SECURITY: { label: 'Güvenlik', icon: Shield },
  CONTENT: { label: 'İçerik', icon: FileText },
  OTHER: { label: 'Diğer', icon: MoreHorizontal },
};

const SORTS = [
  { value: 'date-desc', label: 'En yeni' },
  { value: 'date-asc', label: 'En eski' },
  { value: 'title-asc', label: "A'dan Z'ye" },
  { value: 'title-desc', label: "Z'den A'ya" },
  { value: 'views-desc', label: 'En çok okunan' },
];

export default function GuncellemeleriYonetPage() {
  const { toast } = useToast();
  const [updates, setUpdates] = useState<Update[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_updates_page', 1);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>('admin_manage_updates_filters', DEFAULT_FILTERS);
  const [search, setSearch] = useState(filters.search);

  const fetchUpdates = useCallback(
    async (isRefresh = false) => {
      isRefresh ? setRefreshing(true) : setLoading(true);
      try {
        const res = await fetch('/api/updates?limit=1000&includeUnpublished=true');
        const data = await res.json();
        setUpdates(data.updates || []);
      } catch {
        toast({ variant: 'destructive', title: 'Güncellemeler yüklenemedi' });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    fetchUpdates();
  }, [fetchUpdates]);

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
    return updates
      .filter(
        (u) =>
          (!q ||
            u.title.toLocaleLowerCase('tr').includes(q) ||
            !!u.excerpt?.toLocaleLowerCase('tr').includes(q) ||
            !!u.version?.toLocaleLowerCase('tr').includes(q) ||
            !!u.author.name?.toLocaleLowerCase('tr').includes(q)) &&
          (!filters.category || u.category === filters.category) &&
          (!filters.status || (filters.status === 'published' ? u.isPublished : !u.isPublished))
      )
      .sort((a, b) => {
        // Sabitlenenler her zaman en üstte
        if (!!b.isPinned !== !!a.isPinned) return b.isPinned ? 1 : -1;
        switch (filters.sort) {
          case 'date-asc': return +new Date(a.createdAt) - +new Date(b.createdAt);
          case 'title-asc': return a.title.localeCompare(b.title, 'tr');
          case 'title-desc': return b.title.localeCompare(a.title, 'tr');
          case 'views-desc': return b.views - a.views;
          default: return +new Date(b.createdAt) - +new Date(a.createdAt);
        }
      });
  }, [updates, filters]);

  const pageItems = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);
  const publishedCount = updates.filter((u) => u.isPublished).length;

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const allSelected = pageItems.length > 0 && pageItems.every((u) => selected.has(u.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(pageItems.map((u) => u.id)));

  const patch = async (items: Update[], body: Partial<Pick<Update, 'isPublished' | 'isPinned'>>, okText: string) => {
    setBusy(true);
    try {
      await Promise.all(
        items.map((u) =>
          fetch(`/api/updates/${encodeURIComponent(u.slug)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }).then((r) => {
            if (!r.ok) throw new Error(u.slug);
          })
        )
      );
      const ids = new Set(items.map((i) => i.id));
      setUpdates((prev) => prev.map((u) => (ids.has(u.id) ? { ...u, ...body } : u)));
      toast({ title: okText, description: `${items.length} güncelleme.` });
    } catch {
      toast({ variant: 'destructive', title: 'İşlem başarısız' });
      fetchUpdates(true);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (items: Update[]) => {
    if (items.length === 0) return;
    if (!(await islandConfirm(`${items.length === 1 ? 'Bu güncelleme' : `${items.length} güncelleme`} silinsin mi? Bu işlem geri alınamaz.`))) return;
    setBusy(true);
    try {
      await Promise.all(
        items.map((u) =>
          fetch(`/api/updates/${encodeURIComponent(u.slug)}`, { method: 'DELETE' }).then((r) => {
            if (!r.ok) throw new Error(u.slug);
          })
        )
      );
      setSelected(new Set());
      toast({ title: 'Güncellemeler silindi', description: `${items.length} kayıt kaldırıldı.` });
      fetchUpdates(true);
    } catch {
      toast({ variant: 'destructive', title: 'Silme hatası' });
    } finally {
      setBusy(false);
    }
  };

  const selectedItems = updates.filter((u) => selected.has(u.id));
  const filtersActive = !!filters.category || !!filters.status || filters.sort !== 'date-desc' || !!filters.search;

  return (
    <div>
      <ListHeader title="Güncellemeler" description="Sürüm notları ve duyurular. Sabitlenenler sitede en üstte görünür." count={updates.length} onRefresh={() => fetchUpdates(true)} refreshing={refreshing}>
        <Link href="/admin/add/updates" className={btn.primary}>
          <Plus className="size-4" /> Yeni güncelleme
        </Link>
      </ListHeader>

      <div className="mb-3">
        <Segmented
          layoutId="updates-status"
          value={filters.status}
          onChange={(v) => setFilter('status', v)}
          options={[
            { value: '', label: `Tümü (${updates.length})` },
            { value: 'published', label: `Yayında (${publishedCount})` },
            { value: 'draft', label: `Taslak (${updates.length - publishedCount})` },
          ]}
        />
      </div>

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Başlık, özet, sürüm veya yazar ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Kategori"
            icon={Tag}
            value={filters.category}
            onChange={(v) => setFilter('category', v)}
            options={[{ value: '', label: 'Tüm kategoriler' }, ...Object.entries(CATEGORIES).map(([k, c]) => ({ value: k, label: c.label }))]}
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
        footer={<AdminPagination page={page} setPage={setPage} totalCount={filtered.length} itemsPerPage={ITEMS_PER_PAGE} unitName="güncelleme" />}
      >
        {loading ? (
          <LoadingState text="Güncellemeler yükleniyor…" />
        ) : pageItems.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="Güncelleme bulunamadı"
            text={filtersActive ? 'Filtreleri değiştirerek tekrar deneyin.' : 'İlk sürüm notunu yazın.'}
            action={!filtersActive && <Link href="/admin/add/updates" className={btn.primary}><Plus className="size-4" /> Güncelleme yaz</Link>}
          />
        ) : (
          pageItems.map((u) => {
            const cat = CATEGORIES[u.category] ?? CATEGORIES.OTHER;
            return (
              <ListRow
                key={u.id}
                selected={selected.has(u.id)}
                onSelect={() => toggle(u.id)}
                leading={
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-black/[0.05] text-neutral-500 dark:bg-white/[0.07]">
                    <cat.icon className="size-[18px]" strokeWidth={1.8} />
                  </span>
                }
                title={u.title}
                href={`/admin/edit/updates/${u.slug}`}
                badges={
                  <>
                    {u.isPinned && <Pill tone="accent" icon={Pin}>Sabit</Pill>}
                    {u.version && <Pill>v{u.version.replace(/^v/i, '')}</Pill>}
                    <Pill>{cat.label}</Pill>
                    {!u.isPublished && <Pill tone="warn" icon={EyeOff}>Taslak</Pill>}
                  </>
                }
                meta={
                  <>
                    <span>{u.author.name || u.author.email || 'Bilinmiyor'}</span>
                    <span>{u.publishedAt ? new Date(u.publishedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Yayınlanmadı'}</span>
                    <span className="flex items-center gap-1"><Eye className="size-3" /> {u.views}</span>
                  </>
                }
                actions={
                  <>
                    {u.isPublished && (
                      <Link href={`/guncellemeler/${u.slug}`} target="_blank" className={btn.icon} title="Sitede görüntüle"><ExternalLink className="size-4" /></Link>
                    )}
                    <button onClick={() => patch([u], { isPinned: !u.isPinned }, u.isPinned ? 'Sabitleme kaldırıldı' : 'Sabitlendi')} disabled={busy} className={btn.icon} title={u.isPinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}>
                      {u.isPinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
                    </button>
                    <button onClick={() => patch([u], { isPublished: !u.isPublished }, u.isPublished ? 'Yayından kaldırıldı' : 'Yayınlandı')} disabled={busy} className={btn.ghost}>
                      {u.isPublished ? <><Undo2 className="size-3.5" /> Kaldır</> : <><Send className="size-3.5" /> Yayınla</>}
                    </button>
                    <Link href={`/admin/edit/updates/${u.slug}`} className={btn.icon} title="Düzenle"><Pencil className="size-4" /></Link>
                    <button onClick={() => remove([u])} className={btn.icon} title="Sil"><Trash2 className="size-4" /></button>
                  </>
                }
              />
            );
          })
        )}
      </ListPanel>

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <button onClick={() => patch(selectedItems, { isPublished: true }, 'Yayınlandı')} disabled={busy} className={bulkBtn}><Send className="size-4" /> Yayınla</button>
        <button onClick={() => patch(selectedItems, { isPublished: false }, 'Yayından kaldırıldı')} disabled={busy} className={bulkBtn}><Undo2 className="size-4" /> Kaldır</button>
        <button onClick={() => remove(selectedItems)} disabled={busy} className={`${bulkBtn} text-red-300`}><Trash2 className="size-4" /> Sil</button>
      </BulkBar>
    </div>
  );
}
