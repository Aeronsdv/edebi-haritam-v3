"use client";

import { useState, useRef, useEffect, useCallback, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import AdminPagination from "@/components/admin/AdminPagination";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Search,
  X,
  RefreshCw,
  Loader2,
  SlidersHorizontal,
  ChevronDown,
  MapPin,
  Eye,
  Users,
  User,
  Calendar,
  Trash2,
  Pencil,
  AlertCircle,
  ArrowUpDown,
  CheckSquare,
  Route as RouteIcon,
  Save,
} from "lucide-react";
import BackButton from "@/components/BackButton";
import { useToast } from "@/components/ui/use-toast";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";

interface RouteMarker {
  id: string;
  order: number;
  marker: {
    id: string;
    name: string;
    artist: {
      id: string;
      name: string;
    };
  };
}

interface Route {
  id: string;
  title: string;
  description: string | null;
  createdAt: string | Date;
  user: {
    name: string | null;
    email: string | null;
  };
  markers: any[];
  _count: {
    markers: number;
    routeViews: number;
  };
  selected?: boolean;
}

interface FilterState {
  search: string;
  userId: string;
  sort: string;
}

const DEFAULT_ROUTE_FILTERS: FilterState = {
  search: "",
  userId: "",
  sort: "date-desc",
};

export default function RoutesManagement({ routes: initialRoutes }: { routes: Route[] }) {
  const { toast } = useToast();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [routes, setRoutes] = useState<Route[]>(initialRoutes.map(r => ({ ...r, selected: false })));
  const [selectAll, setSelectAll] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>("admin_manage_routes_page", 1);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ title: "", description: "" });
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);


  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
    "admin_manage_routes_filters",
    DEFAULT_ROUTE_FILTERS
  );

  useSkipFirstEffect(() => {
    setPage(1);
  }, [filters]);

  const [tempFilters, setTempFilters] = useState<FilterState>(filters);

  // Unique users from routes
  const uniqueUsers = Array.from(
    new Map(
      initialRoutes.map((route) => [
        route.user.email,
        {
          name: route.user.name,
          email: route.user.email,
          routeCount: initialRoutes.filter(
            (r) => r.user.email === route.user.email
          ).length,
        },
      ])
    ).values()
  ).sort((a, b) => b.routeCount - a.routeCount);

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => value !== "" && key !== "search" && key !== "sort"
  ).length;

  // Apply filters and sort
  const filteredRoutes = routes
    .filter((route) => {
      const matchesSearch =
        !filters.search ||
        route.title.toLowerCase().includes(filters.search.toLowerCase()) ||
        route.description
          ?.toLowerCase()
          .includes(filters.search.toLowerCase()) ||
        route.user.name?.toLowerCase().includes(filters.search.toLowerCase()) ||
        route.user.email?.toLowerCase().includes(filters.search.toLowerCase());

      const matchesUser =
        !filters.userId || route.user.email === filters.userId;

      return matchesSearch && matchesUser;
    })
    .sort((a, b) => {
      switch (filters.sort) {
        case "title-asc":
          return a.title.localeCompare(b.title);
        case "title-desc":
          return b.title.localeCompare(a.title);
        case "date-asc":
          return (
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );
        case "date-desc":
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        case "markers-desc":
          return b._count.markers - a._count.markers;
        case "views-desc":
          return b._count.routeViews - a._count.routeViews;
        default:
          return 0;
      }
    });

  const ITEMS_PER_PAGE = 20;
  const paginatedRoutes = filteredRoutes.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // Debounce search
  useSkipFirstEffect(() => {
    if (tempFilters.search === filters.search) return;
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: tempFilters.search }));
    }, 500);
    return () => clearTimeout(timer);
  }, [tempFilters.search, filters.search]);

  const applyFilters = () => {
    setFilters((prev) => ({
      ...prev,
      userId: tempFilters.userId,
      sort: tempFilters.sort,
    }));
    setShowFilters(false);
    setSelectAll(false);
  };

  const resetFilters = () => {
    setTempFilters(DEFAULT_ROUTE_FILTERS);
    resetPersistedFilters();
    resetPage();
    setSelectAll(false);
  };

  const handleSelectRoute = (id: string) => {
    setRoutes((prev) => {
      const updated = prev.map((r) =>
        r.id === id ? { ...r, selected: !r.selected } : r
      );
      setSelectAll(updated.every((r) => r.selected));
      return updated;
    });
  };

  const handleSelectAll = () => {
    const next = !selectAll;
    setSelectAll(next);
    setRoutes((prev) => prev.map((r) => ({ ...r, selected: next })));
  };

  const handleDeleteSelected = async () => {
    const selectedIds = routes.filter((r) => r.selected).map((r) => r.id);
    if (selectedIds.length === 0) return;

    if (
      !window.confirm(
        `${selectedIds.length} rotayı silmek istediğinizden emin misiniz?`
      )
    )
      return;

    setIsDeleteLoading(true);
    try {
      await Promise.all(
        selectedIds.map((id) =>
          fetch(`/api/admin/routes/${id}`, { method: "DELETE" }).then((res) => {
            if (!res.ok) throw new Error(`Silme hatası: ${id}`);
            return res.json();
          })
        )
      );
      setSelectAll(false);
      toast({
        title: "Rotalar silindi",
        description: `${selectedIds.length} rota başarıyla silindi.`,
      });
      window.location.reload();
    } catch (error) {
      console.error("Silme hatası:", error);
      toast({
        title: "Silme hatası",
        description: "Silme işlemi sırasında bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setIsDeleteLoading(false);
    }
  };



  const handleEdit = (route: Route) => {
    setEditingId(route.id);
    setEditForm({
      title: route.title,
      description: route.description || "",
    });
  };

  const handleSave = async () => {
    if (!editingId) return;

    setEditLoading(true);
    try {
      const response = await fetch(`/api/admin/routes/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });

      if (response.ok) {
        toast({
          title: "Rota güncellendi",
          description: "Değişiklikler başarıyla kaydedildi.",
        });
        window.location.reload();
      } else {
        toast({
          title: "Güncelleme hatası",
          description: "Güncelleme sırasında hata oluştu",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Güncelleme hatası:", error);
      toast({
        title: "Güncelleme hatası",
        description: "Güncelleme sırasında hata oluştu",
        variant: "destructive",
      });
    } finally {
      setEditLoading(false);
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditForm({ title: "", description: "" });
  };

  const selectedCount = routes.filter((r) => r.selected).length;
  const totalMarkers = initialRoutes.reduce(
    (acc, r) => acc + r._count.markers,
    0
  );
  const totalViews = initialRoutes.reduce(
    (acc, r) => acc + r._count.routeViews,
    0
  );
  const uniqueUserCount = uniqueUsers.length;

  const sortLabels: Record<string, string> = {
    "title-asc": "A-Z",
    "title-desc": "Z-A",
    "date-asc": "Eski Önce",
    "date-desc": "Yeni Önce",
    "markers-desc": "Marker Sayısı",
    "views-desc": "Görüntülenme",
  };

  const formatDate = (dateString: string | Date) => {
    if (!mounted) {
      // Return a stable string for SSR to avoid hydration mismatch
      const d = new Date(dateString);
      const months = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
      return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
    }
    return new Date(dateString).toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Rotalar
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Sistemdeki tüm rotaları yönetin ve düzenleyin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => {
              setRefreshing(true);
              router.refresh();
              setTimeout(() => setRefreshing(false), 1000);
            }}
            disabled={refreshing}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Yenile
          </Button>
          {selectedCount > 0 && (
            <Button
              variant="default"
              size="sm"
              onClick={handleDeleteSelected}
              disabled={isDeleteLoading}
              className="dark:bg-red-500/20 border-2 dark:hover:bg-red-500/20 bg-red-200 dark:border-red-500/20 border-red-300 dark:text-red-400 text-red-700 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {isDeleteLoading ? "Siliniyor..." : `Sil (${selectedCount})`}
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100"
            aria-hidden
          />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <RouteIcon className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">
                Toplam Rota
              </div>
              <div className="text-2xl font-semibold dark:text-white">
                {initialRoutes.length}
              </div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100"
            aria-hidden
          />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Users className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">
                Kullanıcı Sayısı
              </div>
              <div className="text-2xl font-semibold dark:text-white">
                {uniqueUserCount}
              </div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100"
            aria-hidden
          />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <MapPin className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">
                Toplam Marker
              </div>
              <div className="text-2xl font-semibold dark:text-white">
                {totalMarkers}
              </div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100"
            aria-hidden
          />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Eye className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">
                Toplam Görüntülenme
              </div>
              <div className="text-2xl font-semibold dark:text-white">
                {totalViews}
              </div>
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
              placeholder="Rota ara..."
              value={tempFilters.search}
              onChange={(e) =>
                setTempFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
            />
            {tempFilters.search && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
                onClick={() =>
                  setTempFilters((prev) => ({ ...prev, search: "" }))
                }
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Select All Toggle */}
            <Button
              variant="default"
              size="default"
              onClick={handleSelectAll}
              className={`gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl ${selectAll
                ? "dark:!border-blue-500/20 dark:!bg-blue-500/20 !bg-blue-200 border-blue-300"
                : ""
                }`}
            >
              <CheckSquare className="w-4 h-4" />
              {selectAll ? "Seçimi Kaldır" : "Tümünü Seç"}
            </Button>

            {/* Filter Button */}
            <Popover
              open={showFilters}
              onOpenChange={(open) => setShowFilters(open)}
            >
              <PopoverTrigger asChild>
                <Button
                  variant="default"
                  className={`gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl ${activeFilterCount > 0
                    ? "!border-blue-500/50 dark:!bg-blue-500/10 !bg-blue-500/10"
                    : ""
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
              <PopoverContent
                className="w-80 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-4 backdrop-blur-xl"
                align="end"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold dark:text-white text-neutral-900">
                      Gelişmiş Filtreler
                    </h3>
                    <button
                      onClick={resetFilters}
                      className="text-sm dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900 flex items-center gap-1 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      Sıfırla
                    </button>
                  </div>

                  {/* Kullanıcı Filtresi */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Kullanıcı
                    </Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                      <Input
                        placeholder="Kullanıcı ara..."
                        value={
                          tempFilters.userId
                            ? uniqueUsers.find(
                              (u) => u.email === tempFilters.userId
                            )?.name || ""
                            : userSearchQuery
                        }
                        onChange={(e) => {
                          setUserSearchQuery(e.target.value);
                          setTempFilters((prev) => ({
                            ...prev,
                            userId: "",
                          }));
                          setShowUserDropdown(true);
                        }}
                        onFocus={() => setShowUserDropdown(true)}
                        className="pl-10 pr-8 h-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl text-sm"
                      />
                      {tempFilters.userId || userSearchQuery ? (
                        <button
                          onClick={() => {
                            setTempFilters((prev) => ({
                              ...prev,
                              userId: "",
                            }));
                            setUserSearchQuery("");
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 z-10"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      ) : (
                        <ChevronDown
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 cursor-pointer"
                          onClick={() =>
                            setShowUserDropdown(!showUserDropdown)
                          }
                        />
                      )}
                      {showUserDropdown && (
                        <>
                          <div
                            className="fixed inset-0 z-[9998]"
                            onClick={() => setShowUserDropdown(false)}
                          />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl max-h-48 overflow-y-auto">
                            <button
                              onClick={() => {
                                setTempFilters((prev) => ({
                                  ...prev,
                                  userId: "",
                                }));
                                setUserSearchQuery("");
                                setShowUserDropdown(false);
                              }}
                              className={`w-full px-4 py-2.5 text-left dark:text-white text-neutral-900 dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2 border-b dark:border-white/5 border-black/5 transition-all text-sm ${!tempFilters.userId
                                ? "dark:bg-white/10 bg-black/10"
                                : ""
                                }`}
                            >
                              <Users className="w-4 h-4" />
                              Tüm Kullanıcılar
                            </button>
                            {uniqueUsers
                              .filter(
                                (u) =>
                                  !userSearchQuery ||
                                  u.name
                                    ?.toLowerCase()
                                    .includes(
                                      userSearchQuery.toLowerCase()
                                    ) ||
                                  u.email
                                    ?.toLowerCase()
                                    .includes(
                                      userSearchQuery.toLowerCase()
                                    )
                              )
                              .length === 0 ? (
                              <div className="px-4 py-3 text-center dark:text-neutral-400 text-neutral-500 text-sm">
                                Kullanıcı bulunamadı
                              </div>
                            ) : (
                              uniqueUsers
                                .filter(
                                  (u) =>
                                    !userSearchQuery ||
                                    u.name
                                      ?.toLowerCase()
                                      .includes(
                                        userSearchQuery.toLowerCase()
                                      ) ||
                                    u.email
                                      ?.toLowerCase()
                                      .includes(
                                        userSearchQuery.toLowerCase()
                                      )
                                )
                                .map((user) => (
                                  <button
                                    key={user.email}
                                    onClick={() => {
                                      setTempFilters((prev) => ({
                                        ...prev,
                                        userId: user.email || "",
                                      }));
                                      setUserSearchQuery("");
                                      setShowUserDropdown(false);
                                    }}
                                    className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.userId === user.email
                                      ? "dark:bg-white/10 bg-black/10"
                                      : ""
                                      }`}
                                  >
                                    <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                                      <User className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <span className="dark:text-white text-neutral-900 truncate block">
                                        {user.name || user.email}
                                      </span>
                                      {user.name && (
                                        <span className="text-xs dark:text-neutral-500 text-neutral-400 truncate block">
                                          {user.email}
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-xs dark:text-neutral-500 text-neutral-400 flex-shrink-0">
                                      {user.routeCount}
                                    </span>
                                  </button>
                                ))
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Sıralama */}
                  <div className="space-y-2">
                    <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                      <ArrowUpDown className="w-4 h-4" />
                      Sıralama
                    </Label>
                    <div className="relative">
                      <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                      <button
                        type="button"
                        onClick={() =>
                          setShowSortDropdown(!showSortDropdown)
                        }
                        className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                      >
                        {
                          {
                            "title-asc": "A'dan Z'ye",
                            "title-desc": "Z'den A'ya",
                            "date-asc": "Tarihe Göre (Eski Önce)",
                            "date-desc": "Tarihe Göre (Yeni Önce)",
                            "markers-desc": "Marker Sayısına Göre",
                            "views-desc": "Görüntülenmeye Göre",
                          }[tempFilters.sort]
                        }
                      </button>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                      {showSortDropdown && (
                        <>
                          <div
                            className="fixed inset-0 z-[9998]"
                            onClick={() => setShowSortDropdown(false)}
                          />
                          <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                            {[
                              {
                                value: "title-asc",
                                label: "A'dan Z'ye",
                                icon: (
                                  <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" />
                                ),
                              },
                              {
                                value: "title-desc",
                                label: "Z'den A'ya",
                                icon: (
                                  <ArrowUpDown className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" />
                                ),
                              },
                              {
                                value: "date-asc",
                                label: "Tarihe Göre (Eski Önce)",
                                icon: (
                                  <Calendar className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" />
                                ),
                              },
                              {
                                value: "date-desc",
                                label: "Tarihe Göre (Yeni Önce)",
                                icon: (
                                  <Calendar className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" />
                                ),
                              },
                              {
                                value: "markers-desc",
                                label: "Marker Sayısına Göre",
                                icon: (
                                  <MapPin className="w-3.5 h-3.5 dark:text-amber-400 text-amber-600" />
                                ),
                              },
                              {
                                value: "views-desc",
                                label: "Görüntülenmeye Göre",
                                icon: (
                                  <Eye className="w-3.5 h-3.5 dark:text-green-400 text-green-600" />
                                ),
                              },
                            ].map((option) => (
                              <button
                                key={option.value}
                                onClick={() => {
                                  setTempFilters((prev) => ({
                                    ...prev,
                                    sort: option.value,
                                  }));
                                  setShowSortDropdown(false);
                                }}
                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${tempFilters.sort === option.value
                                  ? "dark:bg-white/10 bg-black/10"
                                  : ""
                                  }`}
                              >
                                <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                                  {option.icon}
                                </div>
                                <span className="dark:text-white text-neutral-900">
                                  {option.label}
                                </span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <Button
                    onClick={applyFilters}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    Filtreleri Uygula
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Active Filters & Sort indicator */}
        {(activeFilterCount > 0 || filters.sort !== "date-desc") && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t dark:border-white/5 border-black/5">
            {filters.userId && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <User className="w-3 h-3" />
                {uniqueUsers.find((u) => u.email === filters.userId)?.name ||
                  "Kullanıcı"}
                <button
                  onClick={() => {
                    setFilters((prev) => ({ ...prev, userId: "" }));
                    setTempFilters((prev) => ({ ...prev, userId: "" }));
                  }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.sort !== "date-desc" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <ArrowUpDown className="w-3 h-3" />
                {sortLabels[filters.sort]}
                <button
                  onClick={() => {
                    setFilters((prev) => ({ ...prev, sort: "date-desc" }));
                    setTempFilters((prev) => ({
                      ...prev,
                      sort: "date-desc",
                    }));
                  }}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Route List */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {filteredRoutes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Rota bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                {filters.search
                  ? "Arama kriterlerine uygun rota bulunamadı"
                  : "Henüz rota bulunmuyor"}
              </p>
            </div>
          </div>
        ) : (
          <>
            <ScrollArea className="h-[600px] w-full">
              <div className="p-2 space-y-1 min-w-[600px]">
              {paginatedRoutes.map((route) => (
                <div
                  key={route.id}
                  className={`flex items-center gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 ${route.selected
                    ? "dark:bg-blue-500/10 bg-blue-50 "
                    : ""
                    }`}
                >
                  {/* Checkbox */}
                  <button
                    onClick={() => handleSelectRoute(route.id)}
                    className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${route.selected
                      ? "bg-blue-600 border-blue-600"
                      : "dark:border-neutral-600 border-neutral-300 hover:dark:border-neutral-400 hover:border-neutral-400"
                      }`}
                  >
                    {route.selected && (
                      <svg
                        className="w-3 h-3 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={3}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </button>

                  {/* Route Avatar */}
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center">
                    <span className="text-sm font-semibold dark:text-neutral-300 text-neutral-600">
                      {route.title.charAt(0).toUpperCase()}
                    </span>
                  </div>

                  {/* Route Info */}
                  {editingId === route.id ? (
                    <div className="flex-1 min-w-0 space-y-2">
                      <Input
                        value={editForm.title}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            title: e.target.value,
                          })
                        }
                        placeholder="Rota başlığı"
                        className="dark:bg-white/10 bg-black/5 dark:border-white/20 border-black/10 dark:text-white text-neutral-900 rounded-xl text-sm h-9"
                      />
                      <Textarea
                        value={editForm.description}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            description: e.target.value,
                          })
                        }
                        placeholder="Rota açıklaması"
                        className="dark:bg-white/10 bg-black/5 dark:border-white/20 border-black/10 dark:text-white text-neutral-900 rounded-xl text-sm resize-none"
                        rows={2}
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={handleSave}
                          disabled={editLoading}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700 text-white rounded-xl hover:scale-105 active:scale-95 transition-all gap-1.5 text-xs"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {editLoading ? "Kaydediliyor..." : "Kaydet"}
                        </Button>
                        <Button
                          onClick={handleCancel}
                          size="sm"
                          className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 transition-all gap-1.5 text-xs"
                        >
                          <X className="w-3.5 h-3.5" />
                          İptal
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium dark:text-white text-neutral-900">
                          {route.title}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700">
                          <User className="w-3 h-3" />
                          {route.user.name || route.user.email}
                        </span>
                      </div>
                      {route.description && (
                        <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-0.5 line-clamp-1">
                          {route.description}
                        </p>
                      )}
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {route._count.markers} marker
                        </span>
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {route._count.routeViews} görüntülenme
                        </span>
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(route.createdAt)}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  {editingId !== route.id && (
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleEdit(route)}
                        className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Düzenle
                      </Button>

                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
          <AdminPagination
            page={page}
            setPage={setPage}
            totalCount={filteredRoutes.length}
            itemsPerPage={ITEMS_PER_PAGE}
            unitName="rota"
          />
        </>
      )}
      </div>
    </div>
  );
}
