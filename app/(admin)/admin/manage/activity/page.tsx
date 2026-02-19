"use client";

import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
} from "lucide-react";
import { ActivityAction, ActivityEntityType } from "@prisma/client";
import {
  activityActionLabels,
  activityActionColors,
  entityTypeLabels,
  getTimeAgo,
} from "@/lib/activity-logger";

// Activity icon mapping
const activityIcons: Record<ActivityAction, React.ComponentType<{ className?: string }>> = {
  USER_ARTIST_EDIT: UserPen,
  USER_BOOK_EDIT: BookMarked,
  USER_COLLECTION_ADD: FolderPlus,
  USER_COLLECTION_EDIT: FolderPen,
  USER_COLLECTION_DELETE: FolderX,
  USER_ROUTE_ADD: MapPinPlus,
  USER_CONTACT_SEND: Send,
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
  const [showFilters, setShowFilters] = useState(false);

  // Aktif filtre sayısı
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

  // Filtreleri uygula
  const applyFilters = () => {
    setFilters(tempFilters);
    setPage(1);
    setShowFilters(false);
  };

  // Filtreleri sıfırla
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

  // Arama için debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: tempFilters.search }));
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [tempFilters.search]);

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

  return (
    <div className="dark:bg-neutral-900 bg-neutral-100 rounded-3xl p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
            <Activity className="w-7 h-7 text-blue-500" />
            Aktivite Logları
          </h1>
          <p className="dark:text-neutral-400 text-neutral-500 mt-1">
            Tüm sistem aktivitelerini takip edin ve yönetin
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchActivities(true)}
            disabled={refreshing}
            className="dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
            Yenile
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={exportToCSV}
            disabled={activities.length === 0}
            className="dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <Download className="w-4 h-4 mr-2" />
            CSV İndir
          </Button>
        </div>
      </div>

      {/* İstatistikler */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card className="dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg dark:bg-blue-500/20 bg-blue-100">
              <Activity className="w-5 h-5 dark:text-blue-400 text-blue-600" />
            </div>
            <div>
              <p className="text-sm dark:text-neutral-400 text-neutral-500">Toplam</p>
              <p className="text-xl font-bold dark:text-white text-neutral-900">{totalCount}</p>
            </div>
          </div>
        </Card>
        <Card className="dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg dark:bg-violet-500/20 bg-violet-100">
              <Shield className="w-5 h-5 dark:text-violet-400 text-violet-600" />
            </div>
            <div>
              <p className="text-sm dark:text-neutral-400 text-neutral-500">Admin</p>
              <p className="text-xl font-bold dark:text-white text-neutral-900">
                {activities.filter(a => a.isAdmin).length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg dark:bg-green-500/20 bg-green-100">
              <Users className="w-5 h-5 dark:text-green-400 text-green-600" />
            </div>
            <div>
              <p className="text-sm dark:text-neutral-400 text-neutral-500">Kullanıcı</p>
              <p className="text-xl font-bold dark:text-white text-neutral-900">
                {activities.filter(a => !a.isAdmin).length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg dark:bg-amber-500/20 bg-amber-100">
              <Clock className="w-5 h-5 dark:text-amber-400 text-amber-600" />
            </div>
            <div>
              <p className="text-sm dark:text-neutral-400 text-neutral-500">Sayfa</p>
              <p className="text-xl font-bold dark:text-white text-neutral-900">
                {page}/{totalPages || 1}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Arama ve Filtreler */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        {/* Arama */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
          <Input
            placeholder="Kullanıcı, işlem veya varlık ara..."
            value={tempFilters.search}
            onChange={(e) => setTempFilters(prev => ({ ...prev, search: e.target.value }))}
            className="pl-10 dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-300 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400"
          />
          {tempFilters.search && (
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
              onClick={() => setTempFilters(prev => ({ ...prev, search: "" }))}
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Filtre Butonu */}
        <Popover open={showFilters} onOpenChange={setShowFilters}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={`gap-2 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 ${
                activeFilterCount > 0 ? "dark:border-blue-500 border-blue-500" : ""
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filtreler
              {activeFilterCount > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-600">
                  {activeFilterCount}
                </Badge>
              )}
              <ChevronDown className="w-4 h-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-96 dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 p-4" align="end">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold dark:text-white text-neutral-900">Gelişmiş Filtreler</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="text-sm dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900"
                >
                  <X className="w-4 h-4 mr-1" />
                  Sıfırla
                </Button>
              </div>

              {/* Kullanıcı Filtresi */}
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700">
                  <User className="w-4 h-4 inline mr-2" />
                  Kullanıcı
                </Label>
                <select
                  value={tempFilters.userId}
                  onChange={(e) => setTempFilters(prev => ({ ...prev, userId: e.target.value }))}
                  className="w-full h-10 rounded-md dark:bg-neutral-700 bg-neutral-100 dark:border-neutral-600 border-neutral-300 dark:text-white text-neutral-900 px-3 text-sm"
                >
                  <option value="">Tüm Kullanıcılar</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name || user.email || "İsimsiz Kullanıcı"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Aksiyon Filtresi */}
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700">
                  <Activity className="w-4 h-4 inline mr-2" />
                  Aktivite Tipi
                </Label>
                <select
                  value={tempFilters.action}
                  onChange={(e) => setTempFilters(prev => ({ ...prev, action: e.target.value }))}
                  className="w-full h-10 rounded-md dark:bg-neutral-700 bg-neutral-100 dark:border-neutral-600 border-neutral-300 dark:text-white text-neutral-900 px-3 text-sm"
                >
                  <option value="">Tüm Aktiviteler</option>
                  <optgroup label="Kullanıcı Aktiviteleri">
                    <option value="USER_ARTIST_EDIT">Sanatçı Düzenledi</option>
                    <option value="USER_BOOK_EDIT">Eser Düzenledi</option>
                    <option value="USER_COLLECTION_ADD">Koleksiyon Ekledi</option>
                    <option value="USER_COLLECTION_EDIT">Koleksiyon Düzenledi</option>
                    <option value="USER_COLLECTION_DELETE">Koleksiyon Sildi</option>
                    <option value="USER_ROUTE_ADD">Rota Ekledi</option>
                    <option value="USER_CONTACT_SEND">İletişim Gönderdi</option>
                  </optgroup>
                  <optgroup label="Admin - Sanatçı">
                    <option value="ADMIN_ARTIST_ADD">Sanatçı Ekledi</option>
                    <option value="ADMIN_ARTIST_EDIT">Sanatçı Düzenledi</option>
                    <option value="ADMIN_ARTIST_DELETE">Sanatçı Sildi</option>
                  </optgroup>
                  <optgroup label="Admin - Eser">
                    <option value="ADMIN_BOOK_ADD">Eser Ekledi</option>
                    <option value="ADMIN_BOOK_EDIT">Eser Düzenledi</option>
                    <option value="ADMIN_BOOK_DELETE">Eser Sildi</option>
                  </optgroup>
                  <optgroup label="Admin - Diğer">
                    <option value="ADMIN_COLLECTION_EDIT">Koleksiyon Düzenledi</option>
                    <option value="ADMIN_COLLECTION_DELETE">Koleksiyon Sildi</option>
                    <option value="ADMIN_ROUTE_EDIT">Rota Düzenledi</option>
                    <option value="ADMIN_ROUTE_DELETE">Rota Sildi</option>
                    <option value="ADMIN_MARKER_ADD">Marker Ekledi</option>
                    <option value="ADMIN_MARKER_EDIT">Marker Düzenledi</option>
                    <option value="ADMIN_MARKER_DELETE">Marker Sildi</option>
                    <option value="ADMIN_BADGE_ADD">Rozet Ekledi</option>
                    <option value="ADMIN_BADGE_EDIT">Rozet Düzenledi</option>
                    <option value="ADMIN_BADGE_DELETE">Rozet Sildi</option>
                    <option value="ADMIN_NEWS_ADD">Haber Ekledi</option>
                    <option value="ADMIN_NEWS_EDIT">Haber Düzenledi</option>
                    <option value="ADMIN_NEWS_DELETE">Haber Sildi</option>
                    <option value="ADMIN_UPDATE_ADD">Güncelleme Ekledi</option>
                    <option value="ADMIN_UPDATE_EDIT">Güncelleme Düzenledi</option>
                    <option value="ADMIN_UPDATE_DELETE">Güncelleme Sildi</option>
                  </optgroup>
                </select>
              </div>

              {/* Varlık Tipi Filtresi */}
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700">
                  <Filter className="w-4 h-4 inline mr-2" />
                  Varlık Tipi
                </Label>
                <select
                  value={tempFilters.entityType}
                  onChange={(e) => setTempFilters(prev => ({ ...prev, entityType: e.target.value }))}
                  className="w-full h-10 rounded-md dark:bg-neutral-700 bg-neutral-100 dark:border-neutral-600 border-neutral-300 dark:text-white text-neutral-900 px-3 text-sm"
                >
                  <option value="">Tüm Varlık Tipleri</option>
                  <option value="USER">Kullanıcı</option>
                  <option value="ARTIST">Sanatçı</option>
                  <option value="BOOK">Eser</option>
                  <option value="COLLECTION">Koleksiyon</option>
                  <option value="ROUTE">Rota</option>
                  <option value="MARKER">Marker</option>
                  <option value="BADGE">Rozet</option>
                  <option value="NEWS">Haber</option>
                  <option value="UPDATE">Güncelleme</option>
                  <option value="CONTACT">İletişim</option>
                </select>
              </div>

              {/* Admin/Kullanıcı Filtresi */}
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700">
                  <Shield className="w-4 h-4 inline mr-2" />
                  Kaynak
                </Label>
                <select
                  value={tempFilters.isAdmin}
                  onChange={(e) => setTempFilters(prev => ({ ...prev, isAdmin: e.target.value }))}
                  className="w-full h-10 rounded-md dark:bg-neutral-700 bg-neutral-100 dark:border-neutral-600 border-neutral-300 dark:text-white text-neutral-900 px-3 text-sm"
                >
                  <option value="">Tümü</option>
                  <option value="true">Sadece Admin</option>
                  <option value="false">Sadece Kullanıcı</option>
                </select>
              </div>

              {/* Tarih Aralığı */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700">
                    <Calendar className="w-4 h-4 inline mr-2" />
                    Başlangıç
                  </Label>
                  <Input
                    type="date"
                    value={tempFilters.startDate}
                    onChange={(e) => setTempFilters(prev => ({ ...prev, startDate: e.target.value }))}
                    className="dark:bg-neutral-700 bg-neutral-100 dark:border-neutral-600 border-neutral-300 dark:text-white text-neutral-900"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700">
                    <Calendar className="w-4 h-4 inline mr-2" />
                    Bitiş
                  </Label>
                  <Input
                    type="date"
                    value={tempFilters.endDate}
                    onChange={(e) => setTempFilters(prev => ({ ...prev, endDate: e.target.value }))}
                    className="dark:bg-neutral-700 bg-neutral-100 dark:border-neutral-600 border-neutral-300 dark:text-white text-neutral-900"
                  />
                </div>
              </div>

              {/* Uygula Butonu */}
              <Button onClick={applyFilters} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                Filtreleri Uygula
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Aktif Filtreler */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {filters.userId && (
            <Badge variant="secondary" className="dark:bg-neutral-800 bg-neutral-200 dark:text-neutral-300 text-neutral-700 gap-1">
              <User className="w-3 h-3" />
              {users.find(u => u.id === filters.userId)?.name || "Kullanıcı"}
              <button
                onClick={() => setFilters(prev => ({ ...prev, userId: "" }))}
                className="ml-1 hover:dark:text-white hover:text-neutral-900"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
          {filters.action && (
            <Badge variant="secondary" className="dark:bg-neutral-800 bg-neutral-200 dark:text-neutral-300 text-neutral-700 gap-1">
              <Activity className="w-3 h-3" />
              {activityActionLabels[filters.action as ActivityAction]}
              <button
                onClick={() => setFilters(prev => ({ ...prev, action: "" }))}
                className="ml-1 hover:dark:text-white hover:text-neutral-900"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
          {filters.entityType && (
            <Badge variant="secondary" className="dark:bg-neutral-800 bg-neutral-200 dark:text-neutral-300 text-neutral-700 gap-1">
              <Filter className="w-3 h-3" />
              {entityTypeLabels[filters.entityType as ActivityEntityType]}
              <button
                onClick={() => setFilters(prev => ({ ...prev, entityType: "" }))}
                className="ml-1 hover:dark:text-white hover:text-neutral-900"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
          {filters.isAdmin && (
            <Badge variant="secondary" className="dark:bg-neutral-800 bg-neutral-200 dark:text-neutral-300 text-neutral-700 gap-1">
              <Shield className="w-3 h-3" />
              {filters.isAdmin === "true" ? "Admin" : "Kullanıcı"}
              <button
                onClick={() => setFilters(prev => ({ ...prev, isAdmin: "" }))}
                className="ml-1 hover:dark:text-white hover:text-neutral-900"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
          {(filters.startDate || filters.endDate) && (
            <Badge variant="secondary" className="dark:bg-neutral-800 bg-neutral-200 dark:text-neutral-300 text-neutral-700 gap-1">
              <Calendar className="w-3 h-3" />
              {filters.startDate && new Date(filters.startDate).toLocaleDateString("tr-TR")}
              {filters.startDate && filters.endDate && " - "}
              {filters.endDate && new Date(filters.endDate).toLocaleDateString("tr-TR")}
              <button
                onClick={() => setFilters(prev => ({ ...prev, startDate: "", endDate: "" }))}
                className="ml-1 hover:dark:text-white hover:text-neutral-900"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
        </div>
      )}

      {/* Aktivite Listesi */}
      <Card className="dark:bg-neutral-800 bg-white dark:border-neutral-700 border-neutral-200 border-">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin dark:text-neutral-400 text-neutral-500" />
          </div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <AlertCircle className="w-12 h-12 dark:text-neutral-500 text-neutral-400 mb-4" />
            <p className="dark:text-neutral-400 text-neutral-500 text-lg font-medium">
              Aktivite bulunamadı
            </p>
            <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
              Filtrelerinizi değiştirerek tekrar deneyin
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[600px]">
            <div className="divide-y dark:divide-neutral-700 divide-neutral-200">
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
                    className={`relative flex items-start gap-4 p-4 transition-all hover:dark:bg-neutral-700/50 hover:bg-neutral-50 ${
                      activity.isAdmin
                        ? "dark:bg-gradient-to-r dark:from-violet-500/5 dark:via-transparent dark:to-transparent bg-gradient-to-r from-violet-50 via-transparent to-transparent"
                        : ""
                    }`}
                  >
                    {/* User Avatar */}
                    <div className="flex-shrink-0">
                      {activity.user.image ? (
                        <img
                          src={activity.user.image}
                          alt={activity.user.name || "Kullanıcı"}
                          className="w-10 h-10 rounded-full object-cover ring-2 ring-offset-2 dark:ring-offset-neutral-800 ring-offset-white dark:ring-white/10 ring-black/10"
                        />
                      ) : (
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            activity.isAdmin
                              ? "dark:bg-violet-500/20 bg-violet-200"
                              : "dark:bg-blue-500/20 bg-blue-200"
                          }`}
                        >
                          <span
                            className={`font-medium ${
                              activity.isAdmin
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
                          <Badge variant="secondary" className="h-5 dark:bg-violet-500/20 bg-violet-100 dark:text-violet-400 text-violet-700 text-xs">
                            <Shield className="w-3 h-3 mr-1" />
                            Admin
                          </Badge>
                        )}
                        <span className="dark:text-neutral-400 text-neutral-500">
                          {label}
                        </span>
                        {activity.entityName && (
                          <span className="font-medium dark:text-white text-neutral-900 truncate max-w-[200px]">
                            &quot;{activity.entityName}&quot;
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 mt-2">
                        <div
                          className={`w-6 h-6 rounded flex items-center justify-center ${colors.bg}`}
                        >
                          <IconComponent className={`w-3.5 h-3.5 ${colors.icon}`} />
                        </div>
                        <Badge variant="outline" className="dark:border-neutral-600 border-neutral-300 dark:text-neutral-400 text-neutral-500 text-xs">
                          {entityTypeLabels[activity.entityType]}
                        </Badge>
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {getTimeAgo(createdAt)}
                        </span>
                        <span className="text-xs dark:text-neutral-600 text-neutral-400">
                          {createdAt.toLocaleString("tr-TR")}
                        </span>
                      </div>

                      {/* IP ve User Agent */}
                      {(activity.ipAddress || activity.userAgent) && (
                        <div className="flex items-center gap-2 mt-2 text-xs dark:text-neutral-600 text-neutral-400">
                          {activity.ipAddress && (
                            <span className="font-mono">{activity.ipAddress}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t dark:border-neutral-700 border-neutral-200">
            <p className="text-sm dark:text-neutral-400 text-neutral-500">
              Toplam {totalCount} aktivite ({page}/{totalPages} sayfa)
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 disabled:opacity-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (page <= 3) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = page - 2 + i;
                  }
                  return (
                    <Button
                      key={pageNum}
                      variant={page === pageNum ? "default" : "outline"}
                      size="sm"
                      onClick={() => setPage(pageNum)}
                      className={
                        page === pageNum
                          ? "bg-blue-600 hover:bg-blue-700 text-white"
                          : "dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      }
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 disabled:opacity-50"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
