'use client';

import { islandConfirm } from "@/lib/island";
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Award, Plus, Pencil, Trash2, Users, ArrowUpDown, Check, Power } from 'lucide-react';
import AdminPagination from '@/components/admin/AdminPagination';
import { useToast } from '@/components/ui/use-toast';
import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';
import {
  ListHeader,
  StatStrip,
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
  SidePanel,
  Field,
  inputCls,
} from '@/components/admin/list-kit';
import { cn } from '@/lib/utils';

interface BadgeItem {
  id: string;
  name: string;
  description: string;
  color: string;
  textColor: string;
  icon?: string;
  isActive: boolean;
  createdAt: string;
  _count: { userBadges: number };
}

interface FilterState {
  search: string;
  isActive: string;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = { search: '', isActive: '', sort: 'name-asc' };
const PER_PAGE = 20;

/**
 * Rozet renkleri veritabanında Tailwind sınıfı olarak saklanır.
 * Bu liste sınıfların CSS'e derlenmesini de sağlar — silmeyin.
 */
const COLORS = [
  { bg: 'bg-blue-500/15', text: 'text-blue-500', name: 'Mavi' },
  { bg: 'bg-green-500/15', text: 'text-green-500', name: 'Yeşil' },
  { bg: 'bg-red-500/15', text: 'text-red-500', name: 'Kırmızı' },
  { bg: 'bg-yellow-500/15', text: 'text-yellow-500', name: 'Sarı' },
  { bg: 'bg-purple-500/15', text: 'text-purple-500', name: 'Mor' },
  { bg: 'bg-pink-500/15', text: 'text-pink-500', name: 'Pembe' },
  { bg: 'bg-indigo-500/15', text: 'text-indigo-500', name: 'İndigo' },
  { bg: 'bg-gray-500/15', text: 'text-gray-500', name: 'Gri' },
];

const EMPTY_FORM = { name: '', description: '', color: COLORS[0].bg, textColor: COLORS[0].text };

export default function BadgesManagePage() {
  const { toast } = useToast();
  const [badges, setBadges] = useState<BadgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_badges_page', 1);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>('admin_manage_badges_filters', DEFAULT_FILTERS);
  const [search, setSearch] = useState(filters.search);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<BadgeItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useSkipFirstEffect(() => setPage(1), [filters]);

  const fetchBadges = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const res = await fetch('/api/admin/badges');
      if (res.ok) setBadges((await res.json()).badges || []);
    } catch (e) {
      console.error('Rozetler alınamadı:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchBadges();
  }, [fetchBadges]);

  useSkipFirstEffect(() => {
    if (search === filters.search) return;
    const t = setTimeout(() => setFilters((p) => ({ ...p, search })), 300);
    return () => clearTimeout(t);
  }, [search, filters.search]);

  const filtered = useMemo(() => {
    const q = filters.search.toLocaleLowerCase('tr');
    return badges
      .filter((b) => (!q || `${b.name} ${b.description ?? ''}`.toLocaleLowerCase('tr').includes(q)) && (!filters.isActive || String(b.isActive) === filters.isActive))
      .sort((a, b) => {
        switch (filters.sort) {
          case 'name-desc': return b.name.localeCompare(a.name, 'tr');
          case 'date-asc': return +new Date(a.createdAt) - +new Date(b.createdAt);
          case 'date-desc': return +new Date(b.createdAt) - +new Date(a.createdAt);
          case 'users-desc': return (b._count?.userBadges || 0) - (a._count?.userBadges || 0);
          default: return a.name.localeCompare(b.name, 'tr');
        }
      });
  }, [badges, filters]);

  const pageItems = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const allSelected = pageItems.length > 0 && pageItems.every((b) => selected.has(b.id));

  const openEditor = (b?: BadgeItem) => {
    setEditing(b ?? null);
    setForm(b ? { name: b.name, description: b.description || '', color: b.color, textColor: b.textColor } : EMPTY_FORM);
    setEditorOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(editing ? `/api/admin/badges/${editing.id}` : '/api/admin/badges', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error);
      toast({ title: editing ? 'Rozet güncellendi' : 'Rozet oluşturuldu', description: form.name });
      setEditorOpen(false);
      fetchBadges(true);
    } catch (e) {
      toast({ variant: 'destructive', title: 'Kaydedilemedi', description: e instanceof Error ? e.message : undefined });
    } finally {
      setSaving(false);
    }
  };

  const deleteIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    const users = badges.filter((b) => ids.includes(b.id)).reduce((s, b) => s + (b._count?.userBadges || 0), 0);
    if (!(await islandConfirm(`${ids.length} rozet silinsin mi?${users ? ` ${users} kullanıcıdan da kaldırılacak.` : ''}`))) return;
    setDeleting(true);
    try {
      await Promise.all(ids.map((id) => fetch(`/api/admin/badges/${id}`, { method: 'DELETE' }).then((r) => { if (!r.ok) throw new Error(id); })));
      setSelected(new Set());
      toast({ title: 'Rozetler silindi', description: `${ids.length} rozet kaldırıldı.` });
      fetchBadges(true);
    } catch {
      toast({ variant: 'destructive', title: 'Silme hatası' });
    } finally {
      setDeleting(false);
    }
  };

  const activeCount = badges.filter((b) => b.isActive).length;
  const totalAwarded = badges.reduce((s, b) => s + (b._count?.userBadges || 0), 0);
  const filtersActive = !!filters.isActive || filters.sort !== 'name-asc' || !!filters.search;

  return (
    <div>
      <ListHeader title="Rozetler" description="Kullanıcı profillerinde görünen rozetleri tanımlayın. Rozetleri kullanıcılara Kullanıcılar sayfasından verebilirsiniz." count={badges.length} onRefresh={() => fetchBadges(true)} refreshing={refreshing}>
        <button onClick={() => openEditor()} className={btn.primary}><Plus className="size-4" /> Yeni rozet</button>
      </ListHeader>

      <StatStrip
        items={[
          { label: 'Toplam rozet', value: badges.length, icon: Award },
          { label: 'Aktif', value: activeCount, icon: Power, tone: 'good' },
          { label: 'Verilen', value: totalAwarded, icon: Users },
        ]}
      />

      <div className="mb-3">
        <Segmented
          layoutId="badges-status"
          value={filters.isActive}
          onChange={(v) => setFilters((p) => ({ ...p, isActive: v }))}
          options={[
            { value: '', label: 'Tümü' },
            { value: 'true', label: 'Aktif' },
            { value: 'false', label: 'Pasif' },
          ]}
        />
      </div>

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Rozet ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Sıralama"
            icon={ArrowUpDown}
            value={filters.sort}
            defaultValue="name-asc"
            onChange={(v) => setFilters((p) => ({ ...p, sort: v }))}
            options={[
              { value: 'name-asc', label: "A'dan Z'ye" },
              { value: 'name-desc', label: "Z'den A'ya" },
              { value: 'date-desc', label: 'En yeni' },
              { value: 'date-asc', label: 'En eski' },
              { value: 'users-desc', label: 'En çok verilen' },
            ]}
          />
          {filtersActive && (
            <button onClick={() => { resetPersistedFilters(); setSearch(''); resetPage(); }} className={btn.ghost}>Sıfırla</button>
          )}
        </div>
      </Toolbar>

      <ListPanel
        header={
          pageItems.length > 0 && (
            <>
              <Checkbox checked={allSelected} onChange={() => setSelected(allSelected ? new Set() : new Set(pageItems.map((b) => b.id)))} />
              <span>{filtered.length} sonuç</span>
            </>
          )
        }
        footer={<AdminPagination page={page} setPage={setPage} totalCount={filtered.length} itemsPerPage={PER_PAGE} unitName="rozet" />}
      >
        {loading ? (
          <LoadingState text="Rozetler yükleniyor…" />
        ) : pageItems.length === 0 ? (
          <EmptyState icon={Award} title="Rozet bulunamadı" action={!filtersActive && <button onClick={() => openEditor()} className={btn.primary}><Plus className="size-4" /> Rozet oluştur</button>} />
        ) : (
          pageItems.map((b) => (
            <ListRow
              key={b.id}
              selected={selected.has(b.id)}
              onSelect={() => toggle(b.id)}
              leading={
                <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full', b.color)}>
                  <Award className={cn('size-5', b.textColor)} />
                </span>
              }
              title={<span className={cn('rounded-full px-2.5 py-0.5 text-[13px] font-semibold', b.color, b.textColor)}>{b.name}</span>}
              badges={!b.isActive && <Pill tone="warn">Pasif</Pill>}
              meta={
                <>
                  {b.description && <span className="max-w-[420px] truncate">{b.description}</span>}
                  <span className="flex items-center gap-1"><Users className="size-3" /> {b._count?.userBadges || 0} kullanıcı</span>
                </>
              }
              actions={
                <>
                  <button onClick={() => openEditor(b)} className={btn.ghost}><Pencil className="size-3.5" /> Düzenle</button>
                  <button onClick={() => deleteIds([b.id])} className={btn.icon} title="Sil"><Trash2 className="size-4" /></button>
                </>
              }
            />
          ))
        )}
      </ListPanel>

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <button onClick={() => deleteIds([...selected])} disabled={deleting} className={`${bulkBtn} text-red-300`}><Trash2 className="size-4" /> Sil</button>
      </BulkBar>

      <SidePanel
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? 'Rozeti düzenle' : 'Yeni rozet'}
        footer={
          <>
            <button onClick={() => setEditorOpen(false)} className={btn.secondary}>Vazgeç</button>
            <button onClick={save} disabled={saving || !form.name.trim()} className={btn.primary}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
          </>
        }
      >
        <Field label="Ad">
          <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ör. Kitap Kurdu" maxLength={40} />
        </Field>
        <Field label="Açıklama">
          <textarea className={`${inputCls} h-20 py-2.5`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Bu rozet ne için verilir?" />
        </Field>
        <div>
          <p className="mb-2 text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Renk</p>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c.bg}
                type="button"
                onClick={() => setForm({ ...form, color: c.bg, textColor: c.text })}
                className={cn('relative flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium ring-2 transition', c.bg, c.text, form.color === c.bg ? 'ring-blue-600 dark:ring-blue-400' : 'ring-transparent')}
              >
                {form.color === c.bg && <Check className="size-3.5" strokeWidth={3} />}
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-neutral-400">Önizleme</p>
          <div className="flex items-center gap-3 rounded-2xl border border-black/[0.06] bg-neutral-50 p-4 dark:border-white/[0.07] dark:bg-white/[0.03]">
            <span className={cn('flex size-12 items-center justify-center rounded-full', form.color)}>
              <Award className={cn('size-6', form.textColor)} />
            </span>
            <div className="min-w-0">
              <span className={cn('rounded-full px-2.5 py-0.5 text-[13px] font-semibold', form.color, form.textColor)}>{form.name || 'Rozet adı'}</span>
              <p className="mt-1 truncate text-[12.5px] text-neutral-500">{form.description || 'Açıklama burada görünecek'}</p>
            </div>
          </div>
        </div>
      </SidePanel>
    </div>
  );
}
