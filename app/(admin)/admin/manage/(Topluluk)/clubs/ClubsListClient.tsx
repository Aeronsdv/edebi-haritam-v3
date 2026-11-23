"use client";

import { islandConfirm } from "@/lib/island";
import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UsersRound, Globe, Lock, Mail, Pencil, Trash2, ExternalLink, Crown, Trophy, Users, Tag, Power, Info, Vote, Copy } from "lucide-react";
import AdminPagination from "@/components/admin/AdminPagination";
import { useToast } from "@/components/ui/use-toast";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";
import {
  ListHeader,
  StatStrip,
  Toolbar,
  SearchField,
  FilterMenu,
  Segmented,
  ListPanel,
  ListRow,
  Thumb,
  Pill,
  Checkbox,
  EmptyState,
  BulkBar,
  bulkBtn,
  btn,
  SidePanel,
} from "@/components/admin/list-kit";
import { ClubItem } from "./page";

const PRIVACY: Record<string, { label: string; icon: typeof Globe }> = {
  acik: { label: "Açık", icon: Globe },
  kapali: { label: "Kapalı", icon: Lock },
  davetli: { label: "Davetli", icon: Mail },
};

const CATEGORY: Record<string, string> = {
  siir: "Şiir",
  roman: "Roman",
  hikaye: "Hikâye",
  deneme: "Deneme",
  elestiri: "Eleştiri",
  genel: "Genel edebiyat",
  ceviri: "Çeviri",
  diger: "Diğer",
};

type FilterState = { status: "all" | "active" | "inactive"; privacy: string; category: string; sort: string };
const DEFAULT_FILTERS: FilterState = { status: "all", privacy: "all", category: "all", sort: "date-desc" };
const ITEMS_PER_PAGE = 20;
const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const fmt = (d: Date | string) => {
  const x = new Date(d);
  return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
};

export default function ClubsListClient({ initialClubs }: { initialClubs: ClubItem[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch, resetSearch] = usePersistedState<string>("admin_manage_clubs_search", "");
  const [tempSearch, setTempSearch] = useState(search);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>("admin_manage_clubs_filters", DEFAULT_FILTERS);
  const [page, setPage, resetPage] = usePersistedState<number>("admin_manage_clubs_page", 1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [viewing, setViewing] = useState<ClubItem | null>(null);

  useEffect(() => setRefreshing(false), [initialClubs]);

  useEffect(() => {
    const t = setTimeout(() => setSearch(tempSearch), 300);
    return () => clearTimeout(t);
  }, [tempSearch, setSearch]);

  useSkipFirstEffect(() => setPage(1), [search, filters]);

  const setFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((p) => ({ ...p, [key]: value }));
    setSelected(new Set());
  };

  const filtered = useMemo(() => {
    const q = search.toLocaleLowerCase("tr");
    return initialClubs
      .filter((c) => {
        if (
          q &&
          ![c.name, c.owner.name, c.vicePresident?.name, c.category, c.description].some((v) => v?.toLocaleLowerCase("tr").includes(q))
        )
          return false;
        if (filters.status === "active" && !c.isActive) return false;
        if (filters.status === "inactive" && c.isActive) return false;
        if (filters.privacy !== "all" && c.privacy !== filters.privacy) return false;
        if (filters.category !== "all" && c.category !== filters.category) return false;
        return true;
      })
      .sort((a, b) => {
        switch (filters.sort) {
          case "members-desc": return b._count.members - a._count.members;
          case "points-desc": return b.points - a.points;
          case "name-asc": return a.name.localeCompare(b.name, "tr");
          case "date-asc": return +new Date(a.createdAt) - +new Date(b.createdAt);
          default: return +new Date(b.createdAt) - +new Date(a.createdAt);
        }
      });
  }, [initialClubs, search, filters]);

  const pageItems = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);
  const activeCount = initialClubs.filter((c) => c.isActive).length;
  const totalMembers = initialClubs.reduce((s, c) => s + c._count.members, 0);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const allSelected = pageItems.length > 0 && pageItems.every((c) => selected.has(c.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(pageItems.map((c) => c.id)));

  const refresh = () => {
    setRefreshing(true);
    router.refresh();
  };

  const deleteIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    if (!(await islandConfirm(`${ids.length === 1 ? "Bu kulüp" : `${ids.length} kulüp`} ve tüm içeriği (üyelikler, etkinlikler, mesajlar) silinsin mi? Bu işlem geri alınamaz.`))) return;
    setDeleting(true);
    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/admin/clubs/${id}`, { method: "DELETE" }).then((r) => {
            if (!r.ok) throw new Error(id);
          })
        )
      );
      setSelected(new Set());
      setViewing(null);
      toast({ title: "Kulüpler silindi", description: `${ids.length} kulüp kaldırıldı.` });
      refresh();
    } catch {
      toast({ variant: "destructive", title: "Silme hatası", description: "Bazı kulüpler silinemedi." });
    } finally {
      setDeleting(false);
    }
  };

  const filtersActive = filters.status !== "all" || filters.privacy !== "all" || filters.category !== "all" || filters.sort !== "date-desc" || !!search;

  return (
    <div>
      <ListHeader title="Kulüpler" description="Kitap kulüplerini görüntüleyin, düzenleyin veya kapatın." count={initialClubs.length} onRefresh={refresh} refreshing={refreshing}>
        <Link href="/admin/manage/clubs/governance" className={btn.secondary}><Vote className="size-4" /> Yönetişim</Link>
        <Link href="/topluluk/kulupler" target="_blank" className={btn.secondary}><ExternalLink className="size-4" /> Sitede gör</Link>
      </ListHeader>

      <StatStrip
        items={[
          { label: "Toplam kulüp", value: initialClubs.length, icon: UsersRound },
          { label: "Aktif", value: activeCount, icon: Power, tone: "good" },
          { label: "Pasif", value: initialClubs.length - activeCount, icon: Power, tone: initialClubs.length - activeCount > 0 ? "warn" : "default" },
          { label: "Toplam üye", value: totalMembers, icon: Users },
        ]}
      />

      <div className="mb-3">
        <Segmented
          layoutId="clubs-status"
          value={filters.status}
          onChange={(v) => setFilter("status", v as FilterState["status"])}
          options={[
            { value: "all", label: "Tümü" },
            { value: "active", label: "Aktif" },
            { value: "inactive", label: "Pasif" },
          ]}
        />
      </div>

      <Toolbar>
        <SearchField value={tempSearch} onChange={setTempSearch} placeholder="Kulüp, başkan, kategori veya açıklama ara…" />
        <div className="flex flex-wrap gap-2">
          <FilterMenu
            label="Gizlilik"
            icon={Lock}
            value={filters.privacy}
            defaultValue="all"
            onChange={(v) => setFilter("privacy", v)}
            options={[{ value: "all", label: "Tümü" }, ...Object.entries(PRIVACY).map(([k, p]) => ({ value: k, label: p.label }))]}
          />
          <FilterMenu
            label="Kategori"
            icon={Tag}
            value={filters.category}
            defaultValue="all"
            onChange={(v) => setFilter("category", v)}
            options={[{ value: "all", label: "Tümü" }, ...Object.entries(CATEGORY).map(([k, l]) => ({ value: k, label: l }))]}
          />
          <FilterMenu
            label="Sıralama"
            value={filters.sort}
            defaultValue="date-desc"
            onChange={(v) => setFilter("sort", v)}
            options={[
              { value: "date-desc", label: "En yeni" },
              { value: "date-asc", label: "En eski" },
              { value: "members-desc", label: "Üye sayısı" },
              { value: "points-desc", label: "Puan" },
              { value: "name-asc", label: "A'dan Z'ye" },
            ]}
          />
          {filtersActive && (
            <button
              onClick={() => {
                resetPersistedFilters();
                resetSearch();
                setTempSearch("");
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
        footer={<AdminPagination page={page} setPage={setPage} totalCount={filtered.length} itemsPerPage={ITEMS_PER_PAGE} unitName="kulüp" />}
      >
        {pageItems.length === 0 ? (
          <EmptyState icon={UsersRound} title="Kulüp bulunamadı" text={filtersActive ? "Filtreleri değiştirerek tekrar deneyin." : "Henüz kulüp açılmamış."} />
        ) : (
          pageItems.map((c) => {
            const pv = PRIVACY[c.privacy];
            const full = c.capacity > 0 && c._count.members >= c.capacity;
            return (
              <ListRow
                key={c.id}
                selected={selected.has(c.id)}
                onSelect={() => toggle(c.id)}
                leading={<Thumb src={c.logo} text={c.name} />}
                title={c.name}
                href={`/admin/edit/clubs/${c.id}`}
                badges={
                  <>
                    {!c.isActive && <Pill tone="warn" icon={Power}>Pasif</Pill>}
                    {pv && <Pill icon={pv.icon}>{pv.label}</Pill>}
                    {c.category && <Pill>{CATEGORY[c.category] ?? c.category}</Pill>}
                  </>
                }
                meta={
                  <>
                    <span className="flex items-center gap-1"><Crown className="size-3" /> {c.owner.name ?? "—"}</span>
                    <span className={`flex items-center gap-1 ${full ? "text-[#b86e00] dark:text-[#ffb340]" : ""}`}>
                      <Users className="size-3" /> {c._count.members}{c.capacity > 0 ? ` / ${c.capacity}` : ""}
                    </span>
                    <span className="flex items-center gap-1"><Trophy className="size-3" /> {c.points.toLocaleString("tr-TR")}</span>
                    <span>{fmt(c.createdAt)}</span>
                  </>
                }
                actions={
                  <>
                    <button onClick={() => setViewing(c)} className={btn.icon} title="Özet"><Info className="size-4" /></button>
                    <Link href={`/admin/edit/clubs/${c.id}`} className={btn.ghost}><Pencil className="size-3.5" /> Düzenle</Link>
                    <button onClick={() => deleteIds([c.id])} className={btn.icon} title="Sil"><Trash2 className="size-4" /></button>
                  </>
                }
              />
            );
          })
        )}
      </ListPanel>

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <button onClick={() => deleteIds([...selected])} disabled={deleting} className={`${bulkBtn} text-red-300`}>
          <Trash2 className="size-4" /> {deleting ? "Siliniyor…" : "Sil"}
        </button>
      </BulkBar>

      <SidePanel
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? ""}
        description={viewing ? `${fmt(viewing.createdAt)} tarihinde açıldı` : undefined}
        footer={
          viewing && (
            <>
              <button onClick={() => deleteIds([viewing.id])} disabled={deleting} className={`${btn.danger} mr-auto`}><Trash2 className="size-4" /> Sil</button>
              <Link href={`/topluluk/kuluplerim/${viewing.id}`} target="_blank" className={btn.secondary}>Sitede aç</Link>
              <Link href={`/admin/edit/clubs/${viewing.id}`} className={btn.primary}>Düzenle</Link>
            </>
          )
        }
      >
        {viewing && (
          <>
            {viewing.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={viewing.logo} alt="" className="size-20 rounded-2xl object-cover" />
            )}
            <p className="whitespace-pre-line text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">{viewing.description}</p>
            <dl className="overflow-hidden rounded-2xl bg-black/[0.03] text-[14px] dark:bg-white/[0.04]">
              {[
                ["Başkan", viewing.owner.name ?? "—"],
                ["Başkan yardımcısı", viewing.vicePresident?.name ?? "—"],
                ["Üye", `${viewing._count.members}${viewing.capacity > 0 ? ` / ${viewing.capacity}` : ""}`],
                ["Puan", viewing.points.toLocaleString("tr-TR")],
                ["Gizlilik", PRIVACY[viewing.privacy]?.label ?? viewing.privacy],
                ["Kategori", viewing.category ? CATEGORY[viewing.category] ?? viewing.category : "—"],
                ["Durum", viewing.isActive ? "Aktif" : "Pasif"],
              ].map(([k, v], i) => (
                <div key={k} className={`flex justify-between gap-4 px-4 py-2.5 ${i > 0 ? "border-t border-black/[0.05] dark:border-white/[0.06]" : ""}`}>
                  <dt className="text-neutral-500">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(viewing.id);
                toast({ title: "Kulüp kimliği kopyalandı" });
              }}
              className={btn.ghost}
            >
              <Copy className="size-3.5" /> Kimliği kopyala
            </button>
          </>
        )}
      </SidePanel>
    </div>
  );
}
