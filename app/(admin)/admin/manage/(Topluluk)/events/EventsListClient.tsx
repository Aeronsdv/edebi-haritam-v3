"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import BackButton from "@/components/BackButton";
import AdminPagination from "@/components/admin/AdminPagination";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Search,
  Calendar,
  MapPin,
  Users,
  Trash2,
  Edit,
  Eye,
  Globe,
  Clock,
  CheckCircle,
  X,
  AlertCircle,
  AlertTriangle,
  User,
  Shield,
  Layers,
  Map,
  ListFilter,
  ChevronDown,
} from "lucide-react";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";

export type ClientEventItem = {
  id: string;
  clubId?: string;
  creatorId: string;
  title: string;
  description: string | null;
  type: string;
  startsAt: string; // ISO string from server
  endsAt: string | null; // ISO string from server
  locationType: string;
  location: string | null;
  capacity: number | null;
  createdAt: string;
  updatedAt: string;
  source: "club" | "community";
  club: {
    id: string;
    name: string;
    slug: string;
  };
  creator: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  };
  _count: {
    participants: number;
  };
};

export default function EventsListClient({ initialEvents }: { initialEvents: ClientEventItem[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [events, setEvents] = useState<ClientEventItem[]>(initialEvents);
  
  // Search & Filter state
  const [search, setSearch, resetSearch] = usePersistedState<string>("admin_manage_events_search", "");
  const [sourceFilter, setSourceFilter, resetSourceFilter] = usePersistedState<"all" | "club" | "community">("admin_manage_events_source", "all");
  const [locationFilter, setLocationFilter, resetLocationFilter] = usePersistedState<"all" | "online" | "physical">("admin_manage_events_location", "all");
  const [statusFilter, setStatusFilter, resetStatusFilter] = usePersistedState<"all" | "upcoming" | "ongoing" | "completed">("admin_manage_events_status", "all");
  const [page, setPage, resetPage] = usePersistedState<number>("admin_manage_events_page", 1);

  useSkipFirstEffect(() => {
    setPage(1);
  }, [search, sourceFilter, locationFilter, statusFilter]);

  // Dropdown open states
  const [showSourceDropdown, setShowSourceDropdown] = useState(false);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);

  // Modals state
  const [selectedEvent, setSelectedEvent] = useState<ClientEventItem | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  
  // Edit Form state
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    type: "Okuma Kulübü",
    startsAt: "",
    endsAt: "",
    locationType: "online",
    location: "",
    capacity: "",
  });

  const [loading, setLoading] = useState(false);

  // Helper for current event status
  const getStatus = (startsAtStr: string, endsAtStr: string | null) => {
    const now = Date.now();
    const start = new Date(startsAtStr).getTime();
    const end = endsAtStr ? new Date(endsAtStr).getTime() : start + 2 * 60 * 60 * 1000;

    if (now < start) return "upcoming";
    if (now >= end) return "completed";
    return "ongoing";
  };

  const getStatusBadge = (startsAtStr: string, endsAtStr: string | null) => {
    const status = getStatus(startsAtStr, endsAtStr);
    switch (status) {
      case "upcoming":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-800">
            <Clock className="w-3 h-3" /> Gelecek
          </span>
        );
      case "ongoing":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700 animate-pulse">
            <Globe className="w-3 h-3" /> Devam Ediyor
          </span>
        );
      case "completed":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-neutral-500/15 bg-neutral-100 dark:text-neutral-400 text-neutral-600">
            <CheckCircle className="w-3 h-3" /> Tamamlandı
          </span>
        );
    }
  };

  // Filter events
  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      search === "" ||
      event.title.toLowerCase().includes(search.toLowerCase()) ||
      (event.description && event.description.toLowerCase().includes(search.toLowerCase())) ||
      event.club.name.toLowerCase().includes(search.toLowerCase()) ||
      (event.creator.name && event.creator.name.toLowerCase().includes(search.toLowerCase()));

    const matchesSource = sourceFilter === "all" || event.source === sourceFilter;

    const matchesLocation =
      locationFilter === "all" ||
      (locationFilter === "online" && event.locationType === "online") ||
      (locationFilter === "physical" && event.locationType === "physical");

    const status = getStatus(event.startsAt, event.endsAt);
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "upcoming" && status === "upcoming") ||
      (statusFilter === "ongoing" && status === "ongoing") ||
      (statusFilter === "completed" && status === "completed");

    return matchesSearch && matchesSource && matchesLocation && matchesStatus;
  });

  const ITEMS_PER_PAGE = 20;
  const paginatedEvents = filteredEvents.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const handleDeleteClick = (event: ClientEventItem) => {
    setSelectedEvent(event);
    setDeleteOpen(true);
  };

  const handleEditClick = (event: ClientEventItem) => {
    setSelectedEvent(event);
    setEditForm({
      title: event.title,
      description: event.description || "",
      type: event.type,
      startsAt: new Date(event.startsAt).toISOString().slice(0, 16),
      endsAt: event.endsAt ? new Date(event.endsAt).toISOString().slice(0, 16) : "",
      locationType: event.locationType,
      location: event.location || "",
      capacity: event.capacity !== null ? String(event.capacity) : "",
    });
    setEditOpen(true);
  };

  const handleViewClick = (event: ClientEventItem) => {
    setSelectedEvent(event);
    setViewOpen(true);
  };

  // Perform Edit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/admin/events/${selectedEvent.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Güncelleme başarısız.");

      toast({
        title: "Başarılı",
        description: "Etkinlik başarıyla güncellendi.",
      });

      // Update local state
      setEvents((prev) =>
        prev.map((e) =>
          e.id === selectedEvent.id
            ? {
                ...e,
                title: editForm.title,
                description: editForm.description || null,
                type: editForm.type,
                startsAt: new Date(editForm.startsAt).toISOString(),
                endsAt: editForm.endsAt ? new Date(editForm.endsAt).toISOString() : null,
                locationType: editForm.locationType,
                location: editForm.location || null,
                capacity: editForm.capacity ? Number(editForm.capacity) : null,
              }
            : e
        )
      );

      setEditOpen(false);
      router.refresh();
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Perform Delete
  const handleDeleteConfirm = async () => {
    if (!selectedEvent) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/admin/events/${selectedEvent.id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Etkinlik iptal edilemedi.");

      toast({
        title: "Başarılı",
        description: "Etkinlik başarıyla silindi ve katılımcılar bilgilendirildi.",
      });

      setEvents((prev) => prev.filter((e) => e.id !== selectedEvent.id));
      setDeleteOpen(false);
      router.refresh();
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("tr-TR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Statistics calculation
  const totalCount = events.length;
  const clubCount = events.filter((e) => e.source === "club").length;
  const communityCount = events.filter((e) => e.source === "community").length;
  const upcomingCount = events.filter((e) => getStatus(e.startsAt, e.endsAt) === "upcoming").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Etkinlik Yönetimi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Kulüp ve Genel Topluluk etkinliklerini tek bir panelden inceleyin ve yönetin
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Toplam Etkinlik */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <ListFilter className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Etkinlik</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{totalCount}</div>
            </div>
          </div>
        </div>

        {/* Card 2: Kulüp Etkinlikleri */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Users className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Kulüp Etkinlikleri</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{clubCount}</div>
            </div>
          </div>
        </div>

        {/* Card 3: Topluluk Etkinlikleri */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Globe className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Topluluk Etkinlikleri</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{communityCount}</div>
            </div>
          </div>
        </div>

        {/* Card 4: Yaklaşan Etkinlikler */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Clock className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Yaklaşan Etkinlikler</div>
              <div className="text-2xl font-semibold dark:text-white text-neutral-900">{upcomingCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Custom Dropdown Filters */}
      <div className="relative z-30 dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
            <Input
              placeholder="Etkinlik adı, kulüp veya oluşturucu ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl h-10"
            />
            {search && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
                onClick={() => setSearch("")}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            
            {/* Source Custom Dropdown (Matched to artists layout) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowSourceDropdown(!showSourceDropdown);
                  setShowLocationDropdown(false);
                  setShowStatusDropdown(false);
                }}
                className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl pl-4 pr-10 text-sm text-left h-10 min-w-[160px] relative focus:outline-none flex items-center justify-between"
              >
                <span className="truncate">
                  {sourceFilter === "all" ? "Tüm Kaynaklar" : sourceFilter === "club" ? "Sadece Kulüpler" : "Sadece Topluluk"}
                </span>
                <ChevronDown className="w-4 h-4 text-neutral-400 absolute right-3" />
              </button>
              {showSourceDropdown && (
                <>
                  <div className="fixed inset-0 z-[9998]" onClick={() => setShowSourceDropdown(false)} />
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl p-1 space-y-0.5 min-w-[180px] animate-in fade-in slide-in-from-top-1 duration-100">
                    {[
                      { value: "all", label: "Tüm Kaynaklar", icon: <Layers className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                      { value: "club", label: "Sadece Kulüpler", icon: <Users className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                      { value: "community", label: "Sadece Topluluk", icon: <Globe className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setSourceFilter(option.value as any);
                          setShowSourceDropdown(false);
                        }}
                        className={`w-full px-4 py-2.5 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                          sourceFilter === option.value ? "dark:bg-white/10 bg-black/10 font-semibold" : ""
                        }`}
                      >
                        <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                          {option.icon}
                        </div>
                        <span className="dark:text-white text-neutral-900 flex-1">{option.label}</span>
                        {sourceFilter === option.value && <CheckCircle className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 ml-auto" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Location Custom Dropdown (Matched to artists layout) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowLocationDropdown(!showLocationDropdown);
                  setShowSourceDropdown(false);
                  setShowStatusDropdown(false);
                }}
                className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl pl-4 pr-10 text-sm text-left h-10 min-w-[160px] relative focus:outline-none flex items-center justify-between"
              >
                <span className="truncate">
                  {locationFilter === "all" ? "Tüm Konumlar" : locationFilter === "online" ? "Çevrimiçi" : "Fiziksel"}
                </span>
                <ChevronDown className="w-4 h-4 text-neutral-400 absolute right-3" />
              </button>
              {showLocationDropdown && (
                <>
                  <div className="fixed inset-0 z-[9998]" onClick={() => setShowLocationDropdown(false)} />
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl p-1 space-y-0.5 min-w-[180px] animate-in fade-in slide-in-from-top-1 duration-100">
                    {[
                      { value: "all", label: "Tüm Konumlar", icon: <Map className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                      { value: "online", label: "Çevrimiçi", icon: <Globe className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                      { value: "physical", label: "Fiziksel", icon: <MapPin className="w-3.5 h-3.5 dark:text-amber-400 text-amber-600" /> },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setLocationFilter(option.value as any);
                          setShowLocationDropdown(false);
                        }}
                        className={`w-full px-4 py-2.5 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                          locationFilter === option.value ? "dark:bg-white/10 bg-black/10 font-semibold" : ""
                        }`}
                      >
                        <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                          {option.icon}
                        </div>
                        <span className="dark:text-white text-neutral-900 flex-1">{option.label}</span>
                        {locationFilter === option.value && <CheckCircle className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 ml-auto" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Status Custom Dropdown (Matched to artists layout) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowStatusDropdown(!showStatusDropdown);
                  setShowSourceDropdown(false);
                  setShowLocationDropdown(false);
                }}
                className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl pl-4 pr-10 text-sm text-left h-10 min-w-[160px] relative focus:outline-none flex items-center justify-between"
              >
                <span className="truncate">
                  {statusFilter === "all" ? "Tüm Durumlar" : statusFilter === "upcoming" ? "Gelecek" : statusFilter === "ongoing" ? "Devam Eden" : "Tamamlanmış"}
                </span>
                <ChevronDown className="w-4 h-4 text-neutral-400 absolute right-3" />
              </button>
              {showStatusDropdown && (
                <>
                  <div className="fixed inset-0 z-[9998]" onClick={() => setShowStatusDropdown(false)} />
                  <div className="absolute right-0 top-full mt-1.5 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl p-1 space-y-0.5 min-w-[180px] animate-in fade-in slide-in-from-top-1 duration-100">
                    {[
                      { value: "all", label: "Tüm Durumlar", icon: <Calendar className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                      { value: "upcoming", label: "Gelecek", icon: <Clock className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                      { value: "ongoing", label: "Devam Eden", icon: <Globe className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                      { value: "completed", label: "Tamamlanmış", icon: <CheckCircle className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setStatusFilter(option.value as any);
                          setShowStatusDropdown(false);
                        }}
                        className={`w-full px-4 py-2.5 text-left rounded-lg dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                          statusFilter === option.value ? "dark:bg-white/10 bg-black/10 font-semibold" : ""
                        }`}
                      >
                        <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                          {option.icon}
                        </div>
                        <span className="dark:text-white text-neutral-900 flex-1">{option.label}</span>
                        {statusFilter === option.value && <CheckCircle className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 ml-auto" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* Unified List View (Clubs Design Style) */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {filteredEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Etkinlik bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                Filtrelerinizi değiştirerek tekrar deneyin veya henüz etkinlik planlanmamış.
              </p>
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[600px] w-full">
            <div className="p-2 space-y-1 min-w-[600px]">
              {paginatedEvents.map((event) => {
                return (
                  <div
                    key={event.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      {/* Event Calendar Icon */}
                      <div className="flex-shrink-0 w-14 h-14 rounded-2xl dark:bg-white/5 bg-black/5 flex items-center justify-center border-2 dark:border-white/10 border-black/10">
                        <Calendar className="w-6 h-6 dark:text-neutral-400 text-neutral-500" />
                      </div>

                      {/* Event Info Details */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold dark:text-white text-neutral-900 text-base truncate">
                            {event.title}
                          </span>

                          {/* Status Badge */}
                          {getStatusBadge(event.startsAt, event.endsAt)}

                          {/* Source Badge */}
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                            event.source === "club"
                              ? "dark:bg-violet-500/15 dark:text-violet-400 dark:border-violet-500/20 bg-violet-100 text-violet-700 border-violet-200"
                              : "dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/20 bg-emerald-100 text-emerald-700 border-emerald-200"
                          }`}>
                            {event.source === "club" ? "Kulüp" : "Topluluk"}
                          </span>

                          {/* Location Type Badge */}
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                            event.locationType === "online"
                              ? "dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/20 bg-blue-100 text-blue-700 border-blue-200"
                              : "dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/20 bg-amber-100 text-amber-700 border-amber-200"
                          }`}>
                            {event.locationType === "online" ? "Çevrimiçi" : "Fiziksel"}
                          </span>
                        </div>

                        {/* Meta info row */}
                        <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs dark:text-neutral-500 text-neutral-400">
                          {/* Club/Source Name */}
                          <span className="flex items-center gap-1 font-medium dark:text-neutral-300 text-neutral-700">
                            <Layers className="w-3.5 h-3.5" />
                            {event.source === "club" ? event.club.name : "Genel Topluluk"}
                          </span>

                          {/* Creator */}
                          <span className="flex items-center gap-1">
                            <User className="w-3.5 h-3.5" />
                            {event.creator.name || "Bilinmeyen"}
                          </span>

                          {/* Type */}
                          <span className="flex items-center gap-1">
                            <Shield className="w-3.5 h-3.5" />
                            {event.type}
                          </span>
                          {(() => {
                            const status = getStatus(event.startsAt, event.endsAt);
                            if (status === "upcoming") {
                              return (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-yellow-500/10 text-yellow-500">
                                  Gelecek
                                </span>
                              );
                            } else if (status === "ongoing") {
                              return (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-500">
                                  Yayında
                                </span>
                              );
                            } else {
                              return (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-neutral-500/10 text-neutral-500">
                                  Tamamlandı
                                </span>
                              );
                            }
                          })()}
                        </div>

                        {/* Event Meta info */}
                        <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs text-neutral-500 dark:text-neutral-400">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDate(event.startsAt)}
                          </span>

                          <span className="flex items-center gap-1 truncate max-w-[200px]">
                            <MapPin className="w-3 h-3" />
                            {event.location || "Konum Belirtilmemiş"}
                          </span>

                          {event.source === "club" && (
                            <span className="flex items-center gap-1 truncate max-w-[150px]">
                              <Shield className="w-3 h-3 text-green-500" />
                              {event.club.name}
                            </span>
                          )}

                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3 text-neutral-400" />
                            {event.creator.name || "Bilinmeyen"}
                          </span>

                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3 text-neutral-400" />
                            {event._count.participants} / {event.capacity || "∞"} Katılımcı
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                      <Button
                        variant="default"
                        size="sm"
                        className="rounded-xl h-9 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border dark:text-white hover:scale-105 active:scale-95 transition-all text-xs gap-1.5"
                        onClick={() => handleViewClick(event)}
                      >
                        <Eye className="w-3.5 h-3.5" /> Detaylar
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        className="rounded-xl h-9 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border text-blue-500 hover:scale-105 active:scale-95 transition-all text-xs gap-1.5"
                        onClick={() => handleEditClick(event)}
                      >
                        <Edit className="w-3.5 h-3.5" /> Düzenle
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        className="rounded-xl h-9 dark:bg-red-500/10 hover:bg-red-500/20 text-red-500 hover:scale-105 active:scale-95 transition-all text-xs gap-1.5 border-none"
                        onClick={() => handleDeleteClick(event)}
                      >
                        <Trash2 className="w-3.5 h-3.5" /> İptal
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
        <AdminPagination
          page={page}
          setPage={setPage}
          totalCount={filteredEvents.length}
          itemsPerPage={ITEMS_PER_PAGE}
          unitName="etkinlik"
        />
      </div>

      {/* VIEW EVENT MODAL */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-md dark:bg-neutral-900 dark:border-white/10 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold dark:text-white">Etkinlik Detayları</DialogTitle>
            <DialogDescription className="dark:text-neutral-400">
              Etkinliğe ait tüm operasyonel bilgiler aşağıda listelenmiştir.
            </DialogDescription>
          </DialogHeader>

          {selectedEvent && (
            <div className="space-y-4 my-2 text-sm">
              <div className="p-4 rounded-2xl dark:bg-white/5 bg-neutral-100 space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Etkinlik Adı</h4>
                    <p className="font-bold dark:text-white text-neutral-900 mt-0.5 text-base">{selectedEvent.title}</p>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                    selectedEvent.source === "club"
                      ? "dark:bg-violet-500/10 dark:text-violet-400 bg-violet-100 text-violet-800"
                      : "dark:bg-emerald-500/10 dark:text-emerald-400 bg-emerald-100 text-emerald-800"
                  }`}>
                    {selectedEvent.source === "club" ? "Kulüp" : "Topluluk"}
                  </span>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Tür</h4>
                  <span className="inline-block text-xs font-medium px-2 py-0.5 mt-1 rounded dark:bg-white/10 bg-neutral-200 dark:text-neutral-300 text-neutral-800">
                    {selectedEvent.type}
                  </span>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Açıklama</h4>
                  <p className="dark:text-neutral-300 text-neutral-700 mt-1 leading-relaxed whitespace-pre-wrap">
                    {selectedEvent.description || "Açıklama girilmemiş."}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl dark:bg-white/5 bg-neutral-100">
                  <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Kaynak</h4>
                  <p className="font-semibold dark:text-white text-neutral-900 mt-0.5">
                    {selectedEvent.source === "club" ? selectedEvent.club.name : "Genel Topluluk"}
                  </p>
                </div>
                <div className="p-3 rounded-2xl dark:bg-white/5 bg-neutral-100">
                  <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Oluşturan</h4>
                  <p className="font-semibold dark:text-white text-neutral-900 mt-0.5">{selectedEvent.creator.name || "İsimsiz"}</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl dark:bg-white/5 bg-neutral-100 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg dark:bg-white/5 bg-neutral-200 flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-blue-500" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-500">Zamanlama</h4>
                    <p className="text-xs font-medium dark:text-white text-neutral-900">
                      {formatDate(selectedEvent.startsAt)}
                      {selectedEvent.endsAt && ` - ${formatDate(selectedEvent.endsAt)}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg dark:bg-white/5 bg-neutral-200 flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-amber-500" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-500">Konum ({selectedEvent.locationType === "online" ? "Çevrimiçi" : "Fiziksel"})</h4>
                    <p className="text-xs font-medium dark:text-white text-neutral-900">
                      {selectedEvent.location || "Konum bilgisi yok"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg dark:bg-white/5 bg-neutral-200 flex items-center justify-center">
                    <Users className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-500">Katılımcılar</h4>
                    <p className="text-xs font-medium dark:text-white text-neutral-900">
                      {selectedEvent._count.participants} Katılımcı
                      {selectedEvent.capacity ? ` (Kontenjan: ${selectedEvent.capacity})` : " (Sınırsız Kontenjan)"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              className="w-full rounded-xl dark:bg-white dark:text-neutral-900 bg-neutral-900 text-white"
              onClick={() => setViewOpen(false)}
            >
              Kapat
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EDIT EVENT MODAL */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg dark:bg-neutral-900 dark:border-white/10 rounded-3xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold dark:text-white">Etkinliği Düzenle</DialogTitle>
            <DialogDescription className="dark:text-neutral-400">
              Etkinlik parametrelerini değiştirebilirsiniz. Değişiklikler anında yansır.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-4 my-2">
            <div className="space-y-1.5">
              <Label htmlFor="title" className="text-xs font-semibold uppercase text-neutral-500">Etkinlik Başlığı</Label>
              <Input
                id="title"
                value={editForm.title}
                onChange={(e) => setEditForm((prev) => ({ ...prev, title: e.target.value }))}
                required
                className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="type" className="text-xs font-semibold uppercase text-neutral-500">Etkinlik Türü</Label>
                <Input
                  id="type"
                  value={editForm.type}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, type: e.target.value }))}
                  required
                  className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="capacity" className="text-xs font-semibold uppercase text-neutral-500">Kontenjan (Boş = Sınırsız)</Label>
                <Input
                  id="capacity"
                  type="number"
                  placeholder="Sınırsız"
                  value={editForm.capacity}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, capacity: e.target.value }))}
                  className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="startsAt" className="text-xs font-semibold uppercase text-neutral-500">Başlangıç Tarihi</Label>
                <Input
                  id="startsAt"
                  type="datetime-local"
                  value={editForm.startsAt}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, startsAt: e.target.value }))}
                  required
                  className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="endsAt" className="text-xs font-semibold uppercase text-neutral-500">Bitiş Tarihi</Label>
                <Input
                  id="endsAt"
                  type="datetime-local"
                  value={editForm.endsAt}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, endsAt: e.target.value }))}
                  className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="locationType" className="text-xs font-semibold uppercase text-neutral-500">Konum Tipi</Label>
                <select
                  id="locationType"
                  value={editForm.locationType}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, locationType: e.target.value }))}
                  className="w-full p-2.5 dark:bg-neutral-900 bg-white border dark:border-white/10 border-neutral-300 rounded-xl dark:text-white text-neutral-900 text-sm focus:outline-none"
                >
                  <option value="online">Online / Çevrimiçi</option>
                  <option value="physical">Physical / Fiziksel</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="location" className="text-xs font-semibold uppercase text-neutral-500">Konum Linki / Adres</Label>
                <Input
                  id="location"
                  placeholder={editForm.locationType === "online" ? "Zoom linki, Discord..." : "Kütüphane salon 3, Kafe..."}
                  value={editForm.location}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, location: e.target.value }))}
                  className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-semibold uppercase text-neutral-500">Açıklama</Label>
              <Textarea
                id="description"
                value={editForm.description}
                onChange={(e) => setEditForm((prev) => ({ ...prev, description: e.target.value }))}
                rows={3}
                className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-300 dark:text-white"
              />
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl flex-1 dark:bg-neutral-800"
                onClick={() => setEditOpen(false)}
              >
                İptal
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="rounded-xl flex-1 dark:bg-white dark:text-neutral-900 bg-neutral-900 text-white"
              >
                {loading ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE EVENT CONFIRMATION MODAL */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-md dark:bg-neutral-900 dark:border-white/10 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2 text-red-500">
              <AlertTriangle className="w-5.5 h-5.5 text-red-500" /> Etkinliği İptal Et
            </DialogTitle>
            <DialogDescription className="dark:text-neutral-400">
              Bu etkinliği iptal etmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
            </DialogDescription>
          </DialogHeader>

          {selectedEvent && (
            <div className="p-4 rounded-2xl dark:bg-white/5 bg-neutral-100 my-2 text-sm space-y-2">
              <div>
                <span className="font-semibold text-neutral-500">Etkinlik:</span>{" "}
                <span className="font-bold dark:text-white text-neutral-900">{selectedEvent.title}</span>
              </div>
              <div>
                <span className="font-semibold text-neutral-500">Kaynak:</span>{" "}
                <span className="font-medium dark:text-neutral-300 text-neutral-800">
                  {selectedEvent.source === "club" ? selectedEvent.club.name : "Genel Topluluk"}
                </span>
              </div>
              <div className="text-xs text-red-400 dark:text-red-400 font-medium pt-2 border-t dark:border-white/5 border-neutral-200">
                Katılımcılara ({selectedEvent._count.participants} kişi) bildirim gönderilecek ve eğer kazanıldıysa kazanılan puanları geri çekilecektir.
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              className="rounded-xl flex-1 dark:bg-neutral-800"
              onClick={() => setDeleteOpen(false)}
            >
              Vazgeç
            </Button>
            <Button
              variant="destructive"
              disabled={loading}
              className="rounded-xl flex-1 bg-red-600 hover:bg-red-700 text-white"
              onClick={handleDeleteConfirm}
            >
              {loading ? "Siliniyor..." : "Etkinliği İptal Et"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
