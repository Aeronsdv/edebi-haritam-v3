"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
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

// Activity icon mapping
const activityIcons: Record<ActivityAction, React.ComponentType<{ className?: string }>> = {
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

const ITEMS_PER_PAGE = 20;

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [users, setUsers] = useState<{ id: string; name: string | null; email: string | null }[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showActionDropdown, setShowActionDropdown] = useState(false);
  const [showEntityDropdown, setShowEntityDropdown] = useState(false);
  const [showSourceDropdown, setShowSourceDropdown] = useState(false);
  const [userSearch, setUserSearch] = useState("");

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    userId: "",
    action: "",
    entityType: "",
    isAdmin: "",
    startDate: "",
    endDate: "",
  });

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
    const emptyFilters: FilterState = {
      search: "",
      userId: "",
      action: "",
      entityType: "",
      isAdmin: "",
      startDate: "",
      endDate: "",
    };
    setTempFilters(emptyFilters);
    setFilters(emptyFilters);
    setPage(1);
  };

  // Debounce search
  useEffect(() => {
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

  // Action groups for dropdown
  const actionGroups = [
    {
      label: "Kullanıcı Aktiviteleri",
      items: [
        { value: "USER_ARTIST_EDIT", label: "Sanatçı Düzenledi" },
        { value: "USER_BOOK_EDIT", label: "Eser Düzenledi" },
        { value: "USER_COLLECTION_ADD", label: "Koleksiyon Ekledi" },
        { value: "USER_COLLECTION_EDIT", label: "Koleksiyon Düzenledi" },
        { value: "USER_COLLECTION_DELETE", label: "Koleksiyon Sildi" },
        { value: "USER_ROUTE_ADD", label: "Rota Ekledi" },
        { value: "USER_CONTACT_SEND", label: "İletişim Gönderdi" },
        { value: "USER_CLUB_REQUEST", label: "Kulüp Talebi Gönderdi" },
        { value: "USER_CLUB_JOIN", label: "Kulübe Katıldı" },
        { value: "USER_CLUB_LEAVE", label: "Kulüpten Ayrıldı" },
        { value: "USER_EVENT_JOIN", label: "Etkinliğe Katıldı" },
        { value: "USER_EVENT_LEAVE", label: "Etkinlik İptal Etti" },
        { value: "USER_CLUB_EVENT_CREATE", label: "Kulüp Etkinliği Oluşturdu" },
        { value: "USER_CLUB_EVENT_EDIT", label: "Kulüp Etkinliği Düzenledi" },
        { value: "USER_CLUB_EVENT_DELETE", label: "Kulüp Etkinliği İptal Etti" },
        { value: "USER_COMMUNITY_EVENT_CREATE", label: "Topluluk Etkinliği Oluşturdu" },
        { value: "USER_COMMUNITY_EVENT_EDIT", label: "Topluluk Etkinliği Düzenledi" },
        { value: "USER_COMMUNITY_EVENT_DELETE", label: "Topluluk Etkinliği İptal Etti" },
        { value: "USER_LIBRARY_WORK_CREATE", label: "Kütüphaneye Eser Ekledi" },
        { value: "USER_LIBRARY_WORK_EDIT", label: "Kütüphane Eseri Düzenledi" },
        { value: "USER_LIBRARY_WORK_DELETE", label: "Kütüphane Eseri Sildi" },
        { value: "USER_LIBRARY_ENTRY_CREATE", label: "Kütüphane Bölümü Ekledi" },
        { value: "USER_LIBRARY_ENTRY_EDIT", label: "Kütüphane Bölümü Düzenledi" },
        { value: "USER_LIBRARY_ENTRY_DELETE", label: "Kütüphane Bölümü Sildi" },
        { value: "USER_FOLLOW", label: "Kullanıcıyı Takip Etti" },
        { value: "USER_UNFOLLOW", label: "Kullanıcıyı Takipten Çıkardı" },
        { value: "USER_LIBRARY_FOLLOW", label: "Kütüphane Eserini Takip Etti" },
        { value: "USER_CLUB_JOIN_REQUEST", label: "Kulübe Katılım İsteği Attı" },
        { value: "USER_CLUB_REQUEST_APPROVE", label: "Kulübe Üyelik İstek Onayladı" },
        { value: "USER_CLUB_REQUEST_REJECT", label: "Kulübe Üyelik İstek Reddetti" },
      ],
    },
    {
      label: "Admin Aktiviteleri",
      items: [
        { value: "ADMIN_ARTIST_ADD", label: "Sanatçı Ekledi" },
        { value: "ADMIN_ARTIST_EDIT", label: "Sanatçı Düzenledi" },
        { value: "ADMIN_ARTIST_DELETE", label: "Sanatçı Sildi" },
        { value: "ADMIN_BOOK_ADD", label: "Eser Ekledi" },
        { value: "ADMIN_BOOK_EDIT", label: "Eser Düzenledi" },
        { value: "ADMIN_BOOK_DELETE", label: "Eser Sildi" },
        { value: "ADMIN_MARKER_ADD", label: "Marker Ekledi" },
        { value: "ADMIN_MARKER_EDIT", label: "Marker Düzenledi" },
        { value: "ADMIN_MARKER_DELETE", label: "Marker Sildi" },
        { value: "ADMIN_NEWS_ADD", label: "Haber Ekledi" },
        { value: "ADMIN_NEWS_EDIT", label: "Haber Düzenledi" },
        { value: "ADMIN_NEWS_DELETE", label: "Haber Sildi" },
        { value: "ADMIN_UPDATE_ADD", label: "Güncelleme Ekledi" },
        { value: "ADMIN_UPDATE_EDIT", label: "Güncelleme Düzenledi" },
        { value: "ADMIN_UPDATE_DELETE", label: "Güncelleme Sildi" },
        { value: "ADMIN_CLUB_ADD", label: "Kulüp Onayladı/Ekledi" },
        { value: "ADMIN_CLUB_EDIT", label: "Kulüp Düzenledi" },
        { value: "ADMIN_CLUB_DELETE", label: "Kulüp Sildi" },
        { value: "ADMIN_EVENT_ADD", label: "Etkinlik Ekledi" },
        { value: "ADMIN_EVENT_EDIT", label: "Etkinlik Düzenledi" },
        { value: "ADMIN_EVENT_DELETE", label: "Etkinlik İptal Etti" },
        { value: "ADMIN_LIBRARY_WORK_EDIT", label: "Kütüphane Eseri Düzenledi" },
        { value: "ADMIN_LIBRARY_WORK_DELETE", label: "Kütüphane Eseri Sildi" },
        { value: "ADMIN_LIBRARY_ENTRY_EDIT", label: "Kütüphane Bölümü Düzenledi" },
        { value: "ADMIN_LIBRARY_ENTRY_DELETE", label: "Kütüphane Bölümü Sildi" },
        { value: "ADMIN_CONTACT_REPLY", label: "Destek Mesajını Yanıtladı" },
      ],
    },
  ];

  const entityTypes = [
    { value: "USER", label: "Kullanıcı" },
    { value: "ARTIST", label: "Sanatçı" },
    { value: "BOOK", label: "Eser" },
    { value: "COLLECTION", label: "Koleksiyon" },
    { value: "ROUTE", label: "Rota" },
    { value: "MARKER", label: "Marker" },
    { value: "BADGE", label: "Rozet" },
    { value: "NEWS", label: "Haber" },
    { value: "UPDATE", label: "Güncelleme" },
    { value: "CONTACT", label: "İletişim" },
    { value: "CLUB", label: "Kulüp" },
    { value: "EVENT", label: "Etkinlik" },
    { value: "LIBRARY_WORK", label: "Kütüphane Eseri" },
    { value: "LIBRARY_ENTRY", label: "Kütüphane Bölümü" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Aktivite Logları
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Tüm sistem aktivitelerini takip edin ve yönetin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => fetchActivities(true)}
            disabled={refreshing}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
            Yenile
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={exportToCSV}
            disabled={activities.length === 0}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            <Download className="w-4 h-4 mr-2" />
            CSV İndir
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Activity className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam</div>
              <div className="text-2xl font-semibold dark:text-white">{totalCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Shield className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Admin</div>
              <div className="text-2xl font-semibold dark:text-white">{adminCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Users className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Kullanıcı</div>
              <div className="text-2xl font-semibold dark:text-white">{userCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Clock className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Sayfa</div>
              <div className="text-2xl font-semibold dark:text-white">{page}/{totalPages || 1}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
            <Input
              placeholder="Kullanıcı, işlem veya varlık ara..."
              value={tempFilters.search}
              onChange={(e) => setTempFilters(prev => ({ ...prev, search: e.target.value }))}
              className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
            />
            {tempFilters.search && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
                onClick={() => setTempFilters(prev => ({ ...prev, search: "" }))}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <Popover open={showFilters} onOpenChange={setShowFilters}>
            <PopoverTrigger asChild>
              <Button
                variant="default"
                className={`gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl ${activeFilterCount > 0 ? "!border-blue-500/50 dark:!bg-blue-500/10 !bg-blue-500/10" : ""
                  }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filtreler
                {activeFilterCount > 0 && (
                  <span className="ml-1 h-5 px-1.5 text-xs rounded-full dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-600 flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
                <ChevronDown className="w-4 h-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-96 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-4 backdrop-blur-xl" align="end">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold dark:text-white text-neutral-900">Gelişmiş Filtreler</h3>
                  <button
                    onClick={resetFilters}
                    className="text-sm dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900 flex items-center gap-1 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    Sıfırla
                  </button>
                </div>

                {/* Kullanıcı */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Kullanıcı
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                    <Input
                      placeholder="Kullanıcı ara..."
                      value={tempFilters.userId ? (users.find(u => u.id === tempFilters.userId)?.name || '') : userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        setTempFilters(prev => ({ ...prev, userId: '' }));
                        setShowUserDropdown(true);
                      }}
                      onFocus={() => setShowUserDropdown(true)}
                      className="pl-10 pr-8 h-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl text-sm"
                    />
                    {(tempFilters.userId || userSearch) ? (
                      <button
                        onClick={() => {
                          setTempFilters(prev => ({ ...prev, userId: '' }));
                          setUserSearch('');
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 z-10"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    ) : (
                      <ChevronDown
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 cursor-pointer"
                        onClick={() => setShowUserDropdown(!showUserDropdown)}
                      />
                    )}
                    {showUserDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => { setShowUserDropdown(false); }} />
                        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl max-h-48 overflow-y-auto">
                          <button
                            onClick={() => { setTempFilters(prev => ({ ...prev, userId: '' })); setUserSearch(''); setShowUserDropdown(false); }}
                            className={`w-full px-4 py-2.5 text-left dark:text-white text-neutral-900 dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2 border-b dark:border-white/5 border-black/5 transition-all text-sm ${!tempFilters.userId ? "dark:bg-white/10 bg-black/10" : ""}`}
                          >
                            <Users className="w-4 h-4" />
                            Tüm Kullanıcılar
                          </button>
                          {users
                            .filter(u => !userSearch || (u.name || '').toLowerCase().includes(userSearch.toLowerCase()) || (u.email || '').toLowerCase().includes(userSearch.toLowerCase()))
                            .length === 0 ? (
                            <div className="px-4 py-3 text-center dark:text-neutral-400 text-neutral-500 text-sm">
                              Kullanıcı bulunamadı
                            </div>
                          ) : (
                            users
                              .filter(u => !userSearch || (u.name || '').toLowerCase().includes(userSearch.toLowerCase()) || (u.email || '').toLowerCase().includes(userSearch.toLowerCase()))
                              .map(user => (
                                <button
                                  key={user.id}
                                  onClick={() => {
                                    setTempFilters(prev => ({ ...prev, userId: user.id }));
                                    setUserSearch('');
                                    setShowUserDropdown(false);
                                  }}
                                  className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.userId === user.id ? "dark:bg-white/10 bg-black/10" : ""}`}
                                >
                                  <div className="w-7 h-7 rounded-full dark:bg-blue-500/20 bg-blue-100 flex items-center justify-center flex-shrink-0">
                                    <span className="text-xs font-medium dark:text-blue-400 text-blue-700">
                                      {(user.name || user.email || "U").charAt(0).toUpperCase()}
                                    </span>
                                  </div>
                                  <span className="dark:text-white text-neutral-900 truncate">{user.name || user.email || "İsimsiz"}</span>
                                </button>
                              ))
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Aktivite Tipi */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                    <Activity className="w-4 h-4" />
                    Aktivite Tipi
                  </Label>
                  <div className="relative">
                    <Activity className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                    <button
                      type="button"
                      onClick={() => setShowActionDropdown(!showActionDropdown)}
                      className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none truncate"
                    >
                      {tempFilters.action
                        ? activityActionLabels[tempFilters.action as ActivityAction]
                        : "Tüm Aktiviteler"}
                    </button>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                    {showActionDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowActionDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-60">
                          <button
                            onClick={() => { setTempFilters(prev => ({ ...prev, action: "" })); setShowActionDropdown(false); }}
                            className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${!tempFilters.action ? "dark:bg-white/10 bg-black/10" : ""}`}
                          >
                            <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                              <Activity className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" />
                            </div>
                            <span className="dark:text-white text-neutral-900">Tüm Aktiviteler</span>
                          </button>
                          {actionGroups.map((group) => (
                            <div key={group.label}>
                              <div className="px-4 py-1.5 text-xs font-medium dark:text-neutral-500 text-neutral-400 uppercase tracking-wider">
                                {group.label}
                              </div>
                              {group.items.map((item) => (
                                <button
                                  key={item.value}
                                  onClick={() => { setTempFilters(prev => ({ ...prev, action: item.value })); setShowActionDropdown(false); }}
                                  className={`w-full px-4 py-2 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.action === item.value ? "dark:bg-white/10 bg-black/10" : ""}`}
                                >
                                  <span className="dark:text-white text-neutral-900">{item.label}</span>
                                </button>
                              ))}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Varlık Tipi */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                    <Filter className="w-4 h-4" />
                    Varlık Tipi
                  </Label>
                  <div className="relative">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                    <button
                      type="button"
                      onClick={() => setShowEntityDropdown(!showEntityDropdown)}
                      className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                    >
                      {tempFilters.entityType
                        ? entityTypes.find(e => e.value === tempFilters.entityType)?.label
                        : "Tüm Varlık Tipleri"}
                    </button>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                    {showEntityDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowEntityDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-48">
                          <button
                            onClick={() => { setTempFilters(prev => ({ ...prev, entityType: "" })); setShowEntityDropdown(false); }}
                            className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${!tempFilters.entityType ? "dark:bg-white/10 bg-black/10" : ""}`}
                          >
                            <span className="dark:text-white text-neutral-900">Tüm Varlık Tipleri</span>
                          </button>
                          {entityTypes.map((et) => (
                            <button
                              key={et.value}
                              onClick={() => { setTempFilters(prev => ({ ...prev, entityType: et.value })); setShowEntityDropdown(false); }}
                              className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.entityType === et.value ? "dark:bg-white/10 bg-black/10" : ""}`}
                            >
                              <span className="dark:text-white text-neutral-900">{et.label}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Kaynak */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Kaynak
                  </Label>
                  <div className="relative">
                    <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                    <button
                      type="button"
                      onClick={() => setShowSourceDropdown(!showSourceDropdown)}
                      className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                    >
                      {tempFilters.isAdmin === "" && "Tümü"}
                      {tempFilters.isAdmin === "true" && "Sadece Admin"}
                      {tempFilters.isAdmin === "false" && "Sadece Kullanıcı"}
                    </button>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                    {showSourceDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowSourceDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                          {[
                            { value: "", label: "Tümü", icon: <Users className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                            { value: "true", label: "Sadece Admin", icon: <Shield className="w-3.5 h-3.5 dark:text-violet-400 text-violet-600" /> },
                            { value: "false", label: "Sadece Kullanıcı", icon: <User className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              onClick={() => { setTempFilters(prev => ({ ...prev, isAdmin: opt.value })); setShowSourceDropdown(false); }}
                              className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.isAdmin === opt.value ? "dark:bg-white/10 bg-black/10" : ""}`}
                            >
                              <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                                {opt.icon}
                              </div>
                              <span className="dark:text-white text-neutral-900">{opt.label}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Tarih Aralığı */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Başlangıç
                    </Label>
                    <Input
                      type="date"
                      value={tempFilters.startDate}
                      onChange={(e) => setTempFilters(prev => ({ ...prev, startDate: e.target.value }))}
                      className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Bitiş
                    </Label>
                    <Input
                      type="date"
                      value={tempFilters.endDate}
                      onChange={(e) => setTempFilters(prev => ({ ...prev, endDate: e.target.value }))}
                      className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                    />
                  </div>
                </div>

                <Button onClick={applyFilters} className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all">
                  Filtreleri Uygula
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Active Filters */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t dark:border-white/5 border-black/5">
            {filters.userId && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <User className="w-3 h-3" />
                {users.find(u => u.id === filters.userId)?.name || "Kullanıcı"}
                <button onClick={() => { setFilters(prev => ({ ...prev, userId: "" })); setTempFilters(prev => ({ ...prev, userId: "" })); }} className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.action && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Activity className="w-3 h-3" />
                {activityActionLabels[filters.action as ActivityAction]}
                <button onClick={() => { setFilters(prev => ({ ...prev, action: "" })); setTempFilters(prev => ({ ...prev, action: "" })); }} className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.entityType && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Filter className="w-3 h-3" />
                {entityTypeLabels[filters.entityType as ActivityEntityType]}
                <button onClick={() => { setFilters(prev => ({ ...prev, entityType: "" })); setTempFilters(prev => ({ ...prev, entityType: "" })); }} className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.isAdmin && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Shield className="w-3 h-3" />
                {filters.isAdmin === "true" ? "Admin" : "Kullanıcı"}
                <button onClick={() => { setFilters(prev => ({ ...prev, isAdmin: "" })); setTempFilters(prev => ({ ...prev, isAdmin: "" })); }} className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {(filters.startDate || filters.endDate) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Calendar className="w-3 h-3" />
                {filters.startDate && new Date(filters.startDate).toLocaleDateString("tr-TR")}
                {filters.startDate && filters.endDate && " - "}
                {filters.endDate && new Date(filters.endDate).toLocaleDateString("tr-TR")}
                <button onClick={() => { setFilters(prev => ({ ...prev, startDate: "", endDate: "" })); setTempFilters(prev => ({ ...prev, startDate: "", endDate: "" })); }} className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Activity List */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 text-sm">Aktiviteler yükleniyor...</p>
          </div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Aktivite bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                Filtrelerinizi değiştirerek tekrar deneyin
              </p>
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[600px]">
            <div className="p-2 space-y-1">
              {activities.map((activity) => {
                const IconComponent = activityIcons[activity.action] || Bell;
                const colors = activityActionColors[activity.action] || {
                  bg: "bg-neutral-500/20",
                  text: "text-neutral-400",
                  icon: "text-neutral-400",
                };
                const label = activityActionLabels[activity.action] || activity.action;
                const createdAt = new Date(activity.createdAt);

                return (
                  <div
                    key={activity.id}
                    className={`flex items-start gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 ${activity.isAdmin
                      ? "dark:bg-violet-500/5 bg-violet-50/50"
                      : ""
                      }`}
                  >
                    {/* User Avatar */}
                    <div className="flex-shrink-0">
                      {activity.user.image ? (
                        <img
                          src={activity.user.image}
                          alt={activity.user.name || "Kullanıcı"}
                          className="w-10 h-10 rounded-xl object-cover"
                        />
                      ) : (
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${activity.isAdmin
                            ? "dark:bg-violet-500/20 bg-violet-200"
                            : "dark:bg-blue-500/20 bg-blue-200"
                            }`}
                        >
                          <span
                            className={`font-medium text-sm ${activity.isAdmin
                              ? "dark:text-violet-400 text-violet-700"
                              : "dark:text-blue-400 text-blue-700"
                              }`}
                          >
                            {activity.user.name?.charAt(0) || "U"}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Activity Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium dark:text-white text-neutral-900">
                          {activity.user.name || "İsimsiz Kullanıcı"}
                        </span>
                        {activity.isAdmin && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700">
                            <Shield className="w-3 h-3" />
                            Admin
                          </span>
                        )}
                        <span className="dark:text-neutral-400 text-neutral-500 text-sm">
                          {label}
                        </span>
                        {activity.entityName && (
                          <span className="font-medium dark:text-white text-neutral-900 truncate max-w-[200px] text-sm">
                            &quot;{activity.entityName}&quot;
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 mt-1.5">
                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${colors.bg}`}>
                          <IconComponent className={`w-3.5 h-3.5 ${colors.icon}`} />
                        </div>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500">
                          {entityTypeLabels[activity.entityType]}
                        </span>
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {getTimeAgo(createdAt)}
                        </span>
                        {activity.ipAddress && (
                          <span className="text-xs dark:text-neutral-600 text-neutral-400 font-mono">
                            {activity.ipAddress}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="border-t dark:border-white/5 border-black/5 p-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="dark:text-neutral-400 text-neutral-500 text-sm">
                <span className="dark:text-white font-medium">{((page - 1) * ITEMS_PER_PAGE) + 1}</span>
                {" - "}
                <span className="dark:text-white font-medium">{Math.min(page * ITEMS_PER_PAGE, totalCount)}</span>
                {" / "}
                <span className="dark:text-white">{totalCount}</span>
                {" aktivite"}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>

                <div className="flex items-center gap-1">
                  {(() => {
                    const pages: (number | string)[] = [];
                    if (totalPages <= 7) {
                      for (let i = 1; i <= totalPages; i++) pages.push(i);
                    } else {
                      pages.push(1);
                      if (page > 3) pages.push("...");
                      for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
                        pages.push(i);
                      }
                      if (page < totalPages - 2) pages.push("...");
                      pages.push(totalPages);
                    }
                    return pages.map((p, index) =>
                      p === "..." ? (
                        <span key={`ellipsis-${index}`} className="dark:text-neutral-600 text-neutral-400 px-2">...</span>
                      ) : (
                        <Button
                          key={p}
                          variant="default"
                          size="sm"
                          onClick={() => setPage(p as number)}
                          className={
                            p === page
                              ? "bg-blue-600 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all w-9 h-9 p-0 rounded-xl"
                              : "dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all w-9 h-9 p-0 rounded-xl"
                          }
                        >
                          {p}
                        </Button>
                      )
                    );
                  })()}
                </div>

                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPage(totalPages)}
                  disabled={page === totalPages}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                >
                  <ChevronsRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
