"use client";

import { useState, useEffect, useCallback } from "react";
import * as LucideAll from "lucide-react";
import Link from "next/link";
import * as kit from "@/components/admin/list-kit";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import AdminPagination from "@/components/admin/AdminPagination";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Activity,
  Search,
  Filter,
  Calendar,
  User,
  ChevronDown,
  X,
  RefreshCw,
  Download,
  Shield,
  Users,
  Clock,
  Loader2,
  SlidersHorizontal,
  UserPen,
  BookMarked,
  FolderPlus,
  FolderPen,
  MapPinPlus,
  Send,
  UserPlus,
  UserMinus,
  BookPlus,
  BookX,
  FolderX,
  Route,
  MapPinX,
  MapPin,
  BadgePlus,
  BadgeCheck,
  BadgeX,
  Newspaper,
  FileX,
  Bell,
  BellRing,
  BellOff,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Bookmark,
  UserCheck,
  UserX,
  MessageSquareShare,
} from "lucide-react";
import { ActivityAction, ActivityEntityType } from "@prisma/client";
import {
  activityActionLabels,
  activityActionColors,
  entityTypeLabels,
  getTimeAgo,
} from "@/lib/activity-logger";
import BackButton from "@/components/BackButton";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";

// Activity icon mapping
const activityIcons: Partial<Record<ActivityAction, React.ComponentType<{ className?: string }>>> = {
  USER_ARTIST_EDIT: UserPen,
  USER_BOOK_EDIT: BookMarked,
  USER_COLLECTION_ADD: FolderPlus,
  USER_COLLECTION_EDIT: FolderPen,
  USER_COLLECTION_DELETE: FolderX,
  USER_ROUTE_ADD: MapPinPlus,
  USER_CONTACT_SEND: Send,
  USER_CLUB_REQUEST: FolderPlus,
  USER_CLUB_JOIN: User,
  USER_CLUB_LEAVE: User,
  USER_EVENT_JOIN: Calendar,
  USER_EVENT_LEAVE: Calendar,
  USER_CLUB_EVENT_CREATE: Calendar,
  USER_CLUB_EVENT_EDIT: Calendar,
  USER_CLUB_EVENT_DELETE: Calendar,
  USER_COMMUNITY_EVENT_CREATE: Calendar,
  USER_COMMUNITY_EVENT_EDIT: Calendar,
  USER_COMMUNITY_EVENT_DELETE: Calendar,
  USER_LIBRARY_WORK_CREATE: BookMarked,
  USER_LIBRARY_WORK_EDIT: BookMarked,
  USER_LIBRARY_WORK_DELETE: BookX,
  USER_LIBRARY_ENTRY_CREATE: Newspaper,
  USER_LIBRARY_ENTRY_EDIT: Newspaper,
  USER_LIBRARY_ENTRY_DELETE: FileX,
  USER_FOLLOW: UserPlus,
  USER_UNFOLLOW: UserMinus,
  USER_LIBRARY_FOLLOW: Bookmark,
  USER_CLUB_JOIN_REQUEST: UserCheck,
  USER_CLUB_REQUEST_APPROVE: UserCheck,
  USER_CLUB_REQUEST_REJECT: UserX,
  ADMIN_CONTACT_REPLY: MessageSquareShare,
  ADMIN_ARTIST_ADD: UserPlus,
  ADMIN_ARTIST_EDIT: UserPen,
  ADMIN_ARTIST_DELETE: UserMinus,
  ADMIN_BOOK_ADD: BookPlus,
  ADMIN_BOOK_EDIT: BookMarked,
  ADMIN_BOOK_DELETE: BookX,
  ADMIN_COLLECTION_EDIT: FolderPen,
  ADMIN_COLLECTION_DELETE: FolderX,
  ADMIN_ROUTE_EDIT: Route,
  ADMIN_ROUTE_DELETE: MapPinX,
  ADMIN_MARKER_ADD: MapPinPlus,
  ADMIN_MARKER_EDIT: MapPin,
  ADMIN_MARKER_DELETE: MapPinX,
  ADMIN_BADGE_ADD: BadgePlus,
  ADMIN_BADGE_EDIT: BadgeCheck,
  ADMIN_BADGE_DELETE: BadgeX,
  ADMIN_NEWS_ADD: Newspaper,
  ADMIN_NEWS_EDIT: Newspaper,
  ADMIN_NEWS_DELETE: FileX,
  ADMIN_UPDATE_ADD: Bell,
  ADMIN_UPDATE_EDIT: BellRing,
  ADMIN_UPDATE_DELETE: BellOff,
  ADMIN_ARTIST_EDIT_APPROVE: UserPen,
  ADMIN_ARTIST_EDIT_REJECT: UserMinus,
  ADMIN_BOOK_EDIT_APPROVE: BookMarked,
  ADMIN_BOOK_EDIT_REJECT: BookX,
  ADMIN_CLUB_ADD: FolderPlus,
  ADMIN_CLUB_EDIT: FolderPen,
  ADMIN_CLUB_DELETE: FolderX,
  ADMIN_EVENT_ADD: Calendar,
  ADMIN_EVENT_EDIT: Calendar,
  ADMIN_EVENT_DELETE: Calendar,
  ADMIN_LIBRARY_WORK_EDIT: BookMarked,
  ADMIN_LIBRARY_WORK_DELETE: BookX,
  ADMIN_LIBRARY_ENTRY_EDIT: Newspaper,
  ADMIN_LIBRARY_ENTRY_DELETE: FileX,
  ADMIN_USER_BAN: LucideAll.Ban,
  ADMIN_USER_UNBAN: LucideAll.UserCheck,
  ADMIN_USER_GRANT_ADMIN: LucideAll.ShieldCheck,
  ADMIN_USER_REVOKE_ADMIN: LucideAll.ShieldOff,
  ADMIN_USER_VERIFY: LucideAll.BadgeCheck,
  ADMIN_USER_UNVERIFY: LucideAll.BadgeX,
  ADMIN_USER_BADGE_GRANT: LucideAll.Award,
  ADMIN_USER_BADGE_REVOKE: LucideAll.Award,
  ADMIN_POST_EDIT: LucideAll.MessageSquare,
  ADMIN_POST_DELETE: LucideAll.MessageSquareX,
  ADMIN_COMMENT_DELETE: LucideAll.MessageSquareX,
  ADMIN_REVIEW_DELETE: LucideAll.StarOff,
  ADMIN_TAG_EDIT: LucideAll.Hash,
  ADMIN_TAG_DELETE: LucideAll.Hash,
  ADMIN_MEDIA_DELETE: LucideAll.ImageOff,
  ADMIN_ACHIEVEMENT_ADD: LucideAll.Trophy,
  ADMIN_ACHIEVEMENT_EDIT: LucideAll.Trophy,
  ADMIN_ACHIEVEMENT_DELETE: LucideAll.Trophy,
  ADMIN_ACHIEVEMENT_GRANT: LucideAll.Trophy,
  ADMIN_DAILY_TASK_EDIT: LucideAll.ListChecks,
  ADMIN_NOTIFICATION_SEND: LucideAll.Bell,
  ADMIN_UPLOAD_DELETE: LucideAll.FileX,
  ADMIN_RATE_LIMIT_EDIT: LucideAll.Gauge,
};

interface ActivityUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  isAdmin: boolean;
}

interface ActivityLog {
  id: string;
  userId: string;
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId: string | null;
  entityName: string | null;
  isAdmin: boolean;
  metadata: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  user: ActivityUser;
}

interface FilterState {
  search: string;
  userId: string;
  action: string;
  entityType: string;
  isAdmin: string;
  startDate: string;
  endDate: string;
}

const DEFAULT_ACTIVITY_FILTERS: FilterState = {
  search: "",
  userId: "",
  action: "",
  entityType: "",
  isAdmin: "",
  startDate: "",
  endDate: "",
};

const ITEMS_PER_PAGE = 20;

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>("admin_manage_activity_page", 1);
  const [totalCount, setTotalCount] = useState(0);
  const [users, setUsers] = useState<{ id: string; name: string | null; email: string | null }[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showActionDropdown, setShowActionDropdown] = useState(false);
  const [showEntityDropdown, setShowEntityDropdown] = useState(false);
  const [showSourceDropdown, setShowSourceDropdown] = useState(false);
  const [userSearch, setUserSearch] = useState("");

  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
    "admin_manage_activity_filters",
    DEFAULT_ACTIVITY_FILTERS
  );

  const [tempFilters, setTempFilters] = useState<FilterState>(filters);

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => value !== "" && key !== "search"
  ).length;

  // Kullanıcıları yükle
  useEffect(() => {
    async function fetchUsers() {
      try {
        const res = await fetch("/api/users?limit=100");
        if (res.ok) {
          const data = await res.json();
          setUsers(data.data?.users || []);
        }
      } catch (error) {
        console.error("Error fetching users:", error);
      }
    }
    fetchUsers();
  }, []);

  // Aktiviteleri yükle
  const fetchActivities = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const params = new URLSearchParams();
      params.set("page", page.toString());
      params.set("limit", ITEMS_PER_PAGE.toString());

      if (filters.search) params.set("search", filters.search);
      if (filters.userId) params.set("userId", filters.userId);
      if (filters.action) params.set("action", filters.action);
      if (filters.entityType) params.set("entityType", filters.entityType);
      if (filters.isAdmin) params.set("isAdmin", filters.isAdmin);
      if (filters.startDate) params.set("startDate", filters.startDate);
      if (filters.endDate) params.set("endDate", filters.endDate);

      const res = await fetch(`/api/activity-log?${params.toString()}`);

      if (res.ok) {
        const data = await res.json();
        setActivities(data.activities || []);
        setTotalCount(data.totalCount || 0);
      }
    } catch (error) {
      console.error("Error fetching activities:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const applyFilters = () => {
    setFilters(tempFilters);
    setPage(1);
    setShowFilters(false);
  };

  const resetFilters = () => {
    setFilters(DEFAULT_ACTIVITY_FILTERS);
    setTempFilters(DEFAULT_ACTIVITY_FILTERS);
    resetPersistedFilters();
    resetPage();
  };

  // Debounce search
  useSkipFirstEffect(() => {
    if (tempFilters.search === filters.search) return;
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: tempFilters.search }));
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [tempFilters.search, filters.search]);

  // CSV Export
  const exportToCSV = () => {
    const headers = ["Tarih", "Kullanıcı", "E-posta", "Aksiyon", "Varlık Tipi", "Varlık Adı", "Admin", "IP Adresi"];
    const rows = activities.map(activity => [
      new Date(activity.createdAt).toLocaleString("tr-TR"),
      activity.user.name || "İsimsiz",
      activity.user.email || "-",
      activityActionLabels[activity.action],
      entityTypeLabels[activity.entityType],
      activity.entityName || "-",
      activity.isAdmin ? "Evet" : "Hayır",
      activity.ipAddress || "-"
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(","))
      .join("\n");

    const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `aktiviteler_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const adminCount = activities.filter(a => a.isAdmin).length;
  const userCount = activities.filter(a => !a.isAdmin).length;

  // Filtre seçenekleri log etiketlerinden otomatik üretilir (yeni türler kendiliğinden eklenir)
  const actionEntries = Object.entries(activityActionLabels) as [string, string][];
  const actionGroups = [
    { label: "Kullanıcı Aktiviteleri", items: actionEntries.filter(([k]) => k.startsWith("USER_")).map(([value, label]) => ({ value, label })) },
    { label: "Yönetici: İçerik", items: actionEntries.filter(([k]) => /^ADMIN_(ARTIST|BOOK|COLLECTION|ROUTE|MARKER|NEWS|UPDATE|CONTACT)/.test(k)).map(([value, label]) => ({ value, label })) },
    { label: "Yönetici: Kullanıcılar", items: actionEntries.filter(([k]) => k.startsWith("ADMIN_USER_")).map(([value, label]) => ({ value, label })) },
    { label: "Yönetici: Topluluk", items: actionEntries.filter(([k]) => /^ADMIN_(POST|COMMENT|REVIEW|TAG|MEDIA|CLUB|EVENT|LIBRARY)/.test(k)).map(([value, label]) => ({ value, label })) },
    { label: "Yönetici: Oyunlaştırma", items: actionEntries.filter(([k]) => /^ADMIN_(BADGE|ACHIEVEMENT|DAILY_TASK)/.test(k)).map(([value, label]) => ({ value, label })) },
    { label: "Yönetici: Sistem", items: actionEntries.filter(([k]) => /^ADMIN_(NOTIFICATION|UPLOAD|RATE_LIMIT)/.test(k)).map(([value, label]) => ({ value, label })) },
  ].filter((g) => g.items.length > 0);

  const entityTypes = (Object.entries(entityTypeLabels) as [string, string][]).map(([value, label]) => ({ value, label }));

  const setFilterNow = (patch: Partial<FilterState>) => {
    setFilters((p) => ({ ...p, ...patch }));
    setTempFilters((p) => ({ ...p, ...patch }));
    setPage(1);
  };
  const filtersActive = activeFilterCount > 0 || !!filters.search;

  // Aynı güne ait kayıtları gruplayarak göster
  const groups: { day: string; items: ActivityLog[] }[] = [];
  activities.forEach((a) => {
    const d = new Date(a.createdAt);
    const today = new Date();
    const yest = new Date(Date.now() - 86400000);
    const label =
      d.toDateString() === today.toDateString()
        ? "Bugün"
        : d.toDateString() === yest.toDateString()
          ? "Dün"
          : d.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const g = groups.find((x) => x.day === label);
    if (g) g.items.push(a);
    else groups.push({ day: label, items: [a] });
  });

  return (
    <div>
      <kit.ListHeader title="Aktivite Logları" description="Kullanıcıların ve yöneticilerin yaptığı tüm kayıtlı işlemler." count={totalCount} onRefresh={() => fetchActivities(true)} refreshing={refreshing}>
        <button onClick={exportToCSV} disabled={activities.length === 0} className={kit.btn.secondary}>
          <Download className="size-4" /> Bu sayfayı CSV indir
        </button>
      </kit.ListHeader>

      <div className="mb-3">
        <kit.Segmented
          layoutId="activity-source"
          value={filters.isAdmin}
          onChange={(v) => setFilterNow({ isAdmin: v })}
          options={[
            { value: "", label: "Tümü" },
            { value: "false", label: "Kullanıcılar" },
            { value: "true", label: "Yöneticiler" },
          ]}
        />
      </div>

      <kit.Toolbar>
        <kit.SearchField value={tempFilters.search} onChange={(v) => setTempFilters((p) => ({ ...p, search: v }))} placeholder="İçerik adı ara…" />
        <div className="flex flex-wrap gap-2">
          <kit.FilterMenu
            label="İşlem"
            icon={Activity}
            value={filters.action}
            searchable
            onChange={(v) => setFilterNow({ action: v })}
            options={[{ value: "", label: "Tüm işlemler" }, ...actionGroups.flatMap((g) => g.items.map((i) => ({ ...i, hint: g.label.replace("Yönetici: ", "") })))]}
          />
          <kit.FilterMenu label="Kayıt türü" icon={LucideAll.Tag} value={filters.entityType} onChange={(v) => setFilterNow({ entityType: v })} options={[{ value: "", label: "Tüm türler" }, ...entityTypes]} />
          <kit.FilterMenu
            label="Kişi"
            icon={User}
            value={filters.userId}
            searchable
            onChange={(v) => setFilterNow({ userId: v })}
            options={[{ value: "", label: "Herkes" }, ...users.map((u) => ({ value: u.id, label: u.name || u.email || u.id }))]}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={`press inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-medium ${
                  filters.startDate || filters.endDate
                    ? "border-blue-600/30 bg-blue-600/[0.07] text-blue-700 dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-300"
                    : "border-black/[0.08] bg-white text-neutral-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200"
                }`}
              >
                <Calendar className="size-4 opacity-70" /> Tarih
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64 space-y-2 rounded-2xl p-3" onKeyDown={(e) => e.stopPropagation()}>
              <label className="block text-[12px] text-neutral-500">
                Başlangıç
                <input type="date" className={`${kit.inputCls} mt-1 h-9`} value={filters.startDate} onChange={(e) => setFilterNow({ startDate: e.target.value })} />
              </label>
              <label className="block text-[12px] text-neutral-500">
                Bitiş
                <input type="date" className={`${kit.inputCls} mt-1 h-9`} value={filters.endDate} onChange={(e) => setFilterNow({ endDate: e.target.value })} />
              </label>
            </DropdownMenuContent>
          </DropdownMenu>
          {filtersActive && (
            <button onClick={resetFilters} className={kit.btn.ghost}>Sıfırla</button>
          )}
        </div>
      </kit.Toolbar>

      <kit.ListPanel footer={<AdminPagination page={page} setPage={setPage} totalCount={totalCount} itemsPerPage={ITEMS_PER_PAGE} unitName="kayıt" />}>
        {loading ? (
          <kit.LoadingState text="Kayıtlar yükleniyor…" />
        ) : activities.length === 0 ? (
          <kit.EmptyState icon={Activity} title="Kayıt bulunamadı" text={filtersActive ? "Filtreleri değiştirerek tekrar deneyin." : "Henüz kayıtlı işlem yok."} />
        ) : (
          groups.map((g) => (
            <section key={g.day}>
              <p className="sticky top-0 z-10 border-b border-black/[0.04] bg-white/90 px-4 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-neutral-400 backdrop-blur dark:border-white/[0.05] dark:bg-neutral-900/90">
                {g.day}
              </p>
              {g.items.map((a) => <ActivityRow key={a.id} a={a} onUser={(id) => setFilterNow({ userId: id })} />)}
            </section>
          ))
        )}
      </kit.ListPanel>
    </div>
  );
}

function ActivityRow({ a, onUser }: { a: ActivityLog; onUser: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const Icon = activityIcons[a.action] ?? Activity;
  const time = new Date(a.createdAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  const meta = a.metadata && typeof a.metadata === "object" ? (a.metadata as Record<string, unknown>) : null;
  const isDelete = /DELETE|BAN$|REJECT|REVOKE/.test(a.action);

  return (
    <div className="border-b border-black/[0.04] last:border-b-0 dark:border-white/[0.05]">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.025]">
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${isDelete ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-black/[0.05] text-neutral-500 dark:bg-white/[0.07] dark:text-neutral-300"}`}>
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px]">
            <span className="font-semibold">{a.user.name || a.user.email || "İsimsiz"}</span>{" "}
            <span className="text-neutral-600 dark:text-neutral-400">{(activityActionLabels[a.action] || a.action).toLocaleLowerCase("tr")}</span>
            {a.entityName && <span className="font-medium"> · {a.entityName}</span>}
          </p>
          <p className="text-[12px] text-neutral-500">
            {entityTypeLabels[a.entityType] ?? a.entityType}
            {a.isAdmin && <span className="ml-2 font-medium text-blue-600 dark:text-blue-400">Yönetici</span>}
          </p>
        </div>
        <span className="shrink-0 text-[12px] tabular-nums text-neutral-400">{time}</span>
        <ChevronDown className={`size-4 shrink-0 text-neutral-300 transition-transform dark:text-neutral-600 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mx-4 mb-3 space-y-2 rounded-2xl bg-black/[0.025] p-4 text-[12.5px] dark:bg-white/[0.03]">
          <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            <p><span className="text-neutral-500">Tarih: </span>{new Date(a.createdAt).toLocaleString("tr-TR")}</p>
            <p><span className="text-neutral-500">E-posta: </span>{a.user.email ?? "—"}</p>
            <p><span className="text-neutral-500">IP: </span><span className="font-mono">{a.ipAddress ?? "—"}</span></p>
            <p><span className="text-neutral-500">Kayıt kimliği: </span><span className="font-mono">{a.entityId ?? "—"}</span></p>
          </div>
          {a.userAgent && <p className="truncate text-neutral-500" title={a.userAgent}>{a.userAgent}</p>}
          {meta && Object.keys(meta).length > 0 && (
            <pre className="max-h-48 overflow-auto rounded-xl bg-white p-3 font-mono text-[11.5px] leading-relaxed dark:bg-black/30">{JSON.stringify(meta, null, 2)}</pre>
          )}
          <div className="flex gap-2 pt-1">
            <button onClick={() => onUser(a.user.id)} className={kit.btn.ghost}>Bu kişinin işlemleri</button>
            <Link href={`/admin/manage/users/${a.user.id}`} className={kit.btn.ghost}>Kullanıcı detayı</Link>
          </div>
        </div>
      )}
    </div>
  );
}
