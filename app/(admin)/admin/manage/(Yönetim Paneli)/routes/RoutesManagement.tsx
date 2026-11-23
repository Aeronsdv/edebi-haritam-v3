"use client";

import { islandConfirm } from "@/lib/island";
import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Route as RouteIcon, Pencil, Trash2, ArrowUpDown, UserRound, MapPin, Eye, ExternalLink, Plus } from "lucide-react";
import AdminPagination from "@/components/admin/AdminPagination";
import { useToast } from "@/components/ui/use-toast";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";
import {
  ListHeader,
  StatStrip,
  Toolbar,
  SearchField,
  FilterMenu,
  ListPanel,
  ListRow,
  Checkbox,
  EmptyState,
  BulkBar,
  bulkBtn,
  btn,
  SidePanel,
  Field,
  inputCls,
} from "@/components/admin/list-kit";

interface Route {
  id: string;
  title: string;
  description: string | null;
  createdAt: string | Date;
  user: { name: string | null; email: string | null };
  markers: unknown[];
  _count: { markers: number; routeViews: number };
}

interface FilterState {
  search: string;
  userId: string;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = { search: "", userId: "", sort: "date-desc" };
const ITEMS_PER_PAGE = 20;
const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
/** Sunucu ve istemcide aynı çıktıyı veren tarih biçimi (hidrasyon uyumsuzluğu olmasın). */
const fmtDate = (d: string | Date) => {
  const x = new Date(d);
  return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
};

const SORTS = [
  { value: "date-desc", label: "En yeni" },
  { value: "date-asc", label: "En eski" },
  { value: "title-asc", label: "A'dan Z'ye" },
  { value: "title-desc", label: "Z'den A'ya" },
  { value: "markers-desc", label: "Durak sayısı" },
  { value: "views-desc", label: "Görüntülenme" },
];

export default function RoutesManagement({ routes }: { routes: Route[] }) {
  const { toast } = useToast();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>("admin_manage_routes_page", 1);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>("admin_manage_routes_filters", DEFAULT_FILTERS);
  const [search, setSearch] = useState(filters.search);
  const [editing, setEditing] = useState<Route | null>(null);
  const [editForm, setEditForm] = useState({ title: "", description: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => setRefreshing(false), [routes]);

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

  const users = useMemo(() => {
    const map = new Map<string, { email: string; name: string | null; count: number }>();
    routes.forEach((r) => {
      const key = r.user.email ?? "";
      const cur = map.get(key);
      map.set(key, { email: key, name: r.user.name, count: (cur?.count ?? 0) + 1 });
    });
    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [routes]);

  const filtered = useMemo(() => {
    const s = filters.search.toLocaleLowerCase("tr");
    return routes
      .filter((r) => {
        const matches =
          !s ||
          r.title.toLocaleLowerCase("tr").includes(s) ||
          !!r.description?.toLocaleLowerCase("tr").includes(s) ||
          !!r.user.name?.toLocaleLowerCase("tr").includes(s) ||
          !!r.user.email?.toLocaleLowerCase("tr").includes(s);
        return matches && (!filters.userId || r.user.email === filters.userId);
      })
      .sort((a, b) => {
        switch (filters.sort) {
          case "title-asc": return a.title.localeCompare(b.title, "tr");
          case "title-desc": return b.title.localeCompare(a.title, "tr");
          case "date-asc": return +new Date(a.createdAt) - +new Date(b.createdAt);
          case "markers-desc": return b._count.markers - a._count.markers;
          case "views-desc": return b._count.routeViews - a._count.routeViews;
          default: return +new Date(b.createdAt) - +new Date(a.createdAt);
        }
      });
  }, [routes, filters]);

  const pageItems = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const allSelected = pageItems.length > 0 && pageItems.every((r) => selected.has(r.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(pageItems.map((r) => r.id)));

  const refresh = () => {
    setRefreshing(true);
    router.refresh();
  };

  const deleteIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    if (!(await islandConfirm(`${ids.length === 1 ? "Bu rota" : `${ids.length} rota`} silinsin mi? Bu işlem geri alınamaz.`))) return;
    setDeleting(true);
    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/admin/routes/${id}`, { method: "DELETE" }).then((r) => {
            if (!r.ok) throw new Error(id);
          })
        )
      );
      setSelected(new Set());
      toast({ title: "Rotalar silindi", description: `${ids.length} rota kaldırıldı.` });
      refresh();
    } catch {
      toast({ variant: "destructive", title: "Silme hatası", description: "Bazı rotalar silinemedi." });
    } finally {
      setDeleting(false);
    }
  };

  const openEdit = (r: Route) => {
    setEditing(r);
    setEditForm({ title: r.title, description: r.description || "" });
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/routes/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) throw new Error();
      toast({ title: "Rota güncellendi" });
      setEditing(null);
      refresh();
    } catch {
      toast({ variant: "destructive", title: "Güncellenemedi" });
    } finally {
      setSaving(false);
    }
  };

  const totalMarkers = routes.reduce((s, r) => s + r._count.markers, 0);
  const totalViews = routes.reduce((s, r) => s + r._count.routeViews, 0);
  const filtersActive = !!filters.userId || filters.sort !== "date-desc" || !!filters.search;

  return (
    <div>
      <ListHeader title="Rotalar" description="Kullanıcıların oluşturduğu edebi yürüyüş rotaları." count={routes.length} onRefresh={refresh} refreshing={refreshing}>
        <Link href="/harita/rotalar/olustur" target="_blank" className={btn.primary}>
          <Plus className="size-4" /> Rota oluştur
        </Link>
      </ListHeader>

      <StatStrip
        items={[
          { label: "Toplam rota", value: routes.length, icon: RouteIcon },
          { label: "Toplam durak", value: totalMarkers, icon: MapPin },
          { label: "Görüntülenme", value: totalViews, icon: Eye },
          { label: "Rota oluşturan", value: users.length, icon: UserRound },
        ]}
      />

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Rota, açıklama veya kullanıcı ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Oluşturan"
            icon={UserRound}
            value={filters.userId}
            onChange={(v) => setFilter("userId", v)}
            searchable
            options={[{ value: "", label: "Herkes" }, ...users.map((u) => ({ value: u.email, label: u.name || u.email, hint: String(u.count) }))]}
          />
          <FilterMenu label="Sıralama" icon={ArrowUpDown} value={filters.sort} defaultValue="date-desc" onChange={(v) => setFilter("sort", v)} options={SORTS} />
          {filtersActive && (
            <button
              onClick={() => {
                resetPersistedFilters();
                setSearch("");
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
        footer={<AdminPagination page={page} setPage={setPage} totalCount={filtered.length} itemsPerPage={ITEMS_PER_PAGE} unitName="rota" />}
      >
        {pageItems.length === 0 ? (
          <EmptyState icon={RouteIcon} title="Rota bulunamadı" text={filtersActive ? "Filtreleri değiştirerek tekrar deneyin." : "Henüz rota oluşturulmamış."} />
        ) : (
          pageItems.map((r) => (
            <ListRow
              key={r.id}
              selected={selected.has(r.id)}
              onSelect={() => toggle(r.id)}
              leading={
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-black/[0.05] text-neutral-500 dark:bg-white/[0.07]">
                  <RouteIcon className="size-[18px]" strokeWidth={1.8} />
                </span>
              }
              title={r.title}
              meta={
                <>
                  <button onClick={() => r.user.email && setFilter("userId", r.user.email)} className="flex items-center gap-1 hover:text-neutral-900 hover:underline dark:hover:text-white">
                    <UserRound className="size-3" /> {r.user.name || r.user.email || "Bilinmiyor"}
                  </button>
                  <span className="flex items-center gap-1"><MapPin className="size-3" /> {r._count.markers} durak</span>
                  <span className="flex items-center gap-1"><Eye className="size-3" /> {r._count.routeViews}</span>
                  <span>{fmtDate(r.createdAt)}</span>
                </>
              }
              actions={
                <>
                  <Link href={`/harita/rotalar/${r.id}`} target="_blank" className={btn.icon} title="Sitede görüntüle"><ExternalLink className="size-4" /></Link>
                  <button onClick={() => openEdit(r)} className={btn.ghost}><Pencil className="size-3.5" /> Düzenle</button>
                  <button onClick={() => deleteIds([r.id])} className={btn.icon} title="Sil"><Trash2 className="size-4" /></button>
                </>
              }
            />
          ))
        )}
      </ListPanel>

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <button onClick={() => deleteIds([...selected])} disabled={deleting} className={`${bulkBtn} text-red-300`}>
          <Trash2 className="size-4" /> {deleting ? "Siliniyor…" : "Sil"}
        </button>
      </BulkBar>

      <SidePanel
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Rotayı düzenle"
        description={editing ? `${editing._count.markers} durak · ${editing.user.name ?? editing.user.email ?? ""}` : undefined}
        footer={
          <>
            <button onClick={() => setEditing(null)} className={btn.secondary}>Vazgeç</button>
            <button onClick={save} disabled={saving || !editForm.title.trim()} className={btn.primary}>{saving ? "Kaydediliyor…" : "Kaydet"}</button>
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
    </div>
  );
}
