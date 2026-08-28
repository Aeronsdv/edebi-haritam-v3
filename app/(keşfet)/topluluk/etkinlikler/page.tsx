"use client";

import * as React from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Info,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import StickyBox from "react-sticky-box";
import { AnimatePresence, motion } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import { LoginRequired } from "@/components/community/LoginRequired";
import { CommunityLeftSidebar, CommunityDailyTasks } from "@/components/community/CommunityLeftSidebar";

type EventFilter = "all" | "upcoming" | "completed";

interface UserSummary {
  id: string;
  name: string | null;
  image: string | null;
}

interface CommunityEventItem {
  id: string;
  title: string;
  description?: string | null;
  type: string;
  startsAt: string;
  endsAt?: string | null;
  locationType: "online" | "physical" | string;
  location?: string | null;
  capacity?: number | null;
  participantCount: number;
  isJoined: boolean;
  status: "upcoming" | "ongoing" | "completed";
  createdAt?: string;
  updatedAt?: string;
  creator: UserSummary;
  participantUsers?: Array<UserSummary & { joinedAt?: string }>;
}

const eventTypeOptions = ["Okuma Kulübü", "Şiir Akşamı", "Yazarlık Atölyesi", "Kitap Tartışması", "Yarışma", "Söyleşi"];

const eventStatusLabels: Record<CommunityEventItem["status"], string> = {
  upcoming: "Yaklaşan",
  ongoing: "Şu Anda Partileniyor",
  completed: "Tamamlandı",
};

const eventStatusColors: Record<CommunityEventItem["status"], string> = {
  upcoming: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  ongoing: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/30 font-bold",
  completed: "bg-black/5 text-neutral-500 dark:bg-white/10 dark:text-neutral-400",
};

function formatDate(value?: string | null, withTime = false) {
  if (!value) return "Bilinmiyor";
  return new Date(value).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

function toDatetimeLocalValue(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

function toDatetimeLocalInput(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return toDatetimeLocalValue(date);
}

function getDefaultEventStart() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(20, 0, 0, 0);
  return toDatetimeLocalValue(date);
}

function getEmptyEventForm() {
  return {
    title: "",
    description: "",
    type: eventTypeOptions[0],
    startsAt: getDefaultEventStart(),
    endsAt: "",
    locationType: "online",
    location: "",
    capacity: "",
  };
}

function getInitials(name?: string | null) {
  if (!name) return "EH";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function Avatar({ user, className = "h-11 w-11 rounded-xl" }: { user: UserSummary; className?: string }) {
  return (
    <div className={`${className} flex shrink-0 items-center justify-center overflow-hidden bg-neutral-900 text-xs font-bold text-white dark:bg-white dark:text-neutral-900`}>
      {user.image ? (
        <img src={user.image} alt={user.name || "Kullanıcı"} className="h-full w-full object-cover" />
      ) : (
        <span>{getInitials(user.name)}</span>
      )}
    </div>
  );
}

export default function CommunityEventsPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { toast } = useToast();

  const [events, setEvents] = React.useState<CommunityEventItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [eventFilter, setEventFilter] = React.useState<EventFilter>("upcoming");
  const [eventSearchTerm, setEventSearchTerm] = React.useState("");
  const [eventActiveSearch, setEventActiveSearch] = React.useState("");

  const [eventActionId, setEventActionId] = React.useState<string | null>(null);
  const [createEventOpen, setCreateEventOpen] = React.useState(false);
  const [editingEvent, setEditingEvent] = React.useState<CommunityEventItem | null>(null);
  const [selectedEvent, setSelectedEvent] = React.useState<CommunityEventItem | null>(null);
  const [creatingEvent, setCreatingEvent] = React.useState(false);
  const [eventFormError, setEventFormError] = React.useState<string | null>(null);
  const [eventForm, setEventForm] = React.useState(getEmptyEventForm);

  const fetchEvents = React.useCallback(async () => {
    if (status !== "authenticated") return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/community/events");
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Etkinlikler yüklenemedi.");
      }

      setEvents(payload.events || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Etkinlikler yüklenemedi.";
      setError(message);
      toast({
        title: "Etkinlikler yüklenemedi",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [status, toast]);

  React.useEffect(() => {
    if (status === "authenticated") {
      fetchEvents();
    }
  }, [status, fetchEvents]);

  const handleEventSearch = () => {
    setEventActiveSearch(eventSearchTerm);
  };

  const handleEventKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleEventSearch();
    }
  };

  const clearEventSearch = () => {
    setEventSearchTerm("");
    setEventActiveSearch("");
  };

  const openCreateEventModal = () => {
    setEditingEvent(null);
    setEventForm(getEmptyEventForm());
    setEventFormError(null);
    setCreateEventOpen(true);
  };

  const openEditEventModal = (event: CommunityEventItem) => {
    setEditingEvent(event);
    setSelectedEvent(null);
    setEventForm({
      title: event.title,
      description: event.description || "",
      type: event.type || eventTypeOptions[0],
      startsAt: toDatetimeLocalInput(event.startsAt) || getDefaultEventStart(),
      endsAt: toDatetimeLocalInput(event.endsAt),
      locationType: event.locationType || "online",
      location: event.location || "",
      capacity: event.capacity ? String(event.capacity) : "",
    });
    setEventFormError(null);
    setCreateEventOpen(true);
  };

  const handleCreateEvent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (creatingEvent) return;

    setCreatingEvent(true);
    setEventFormError(null);

    try {
      const url = editingEvent
        ? `/api/community/events/${encodeURIComponent(editingEvent.id)}`
        : `/api/community/events`;
      const res = await fetch(url, {
        method: editingEvent ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventForm),
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Etkinlik kaydedilemedi.");
      }

      setEvents((current) => {
        const next = editingEvent
          ? current.map((item) => (item.id === editingEvent.id ? payload.event : item))
          : [...current, payload.event];

        return next.sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
      });

      if (editingEvent && selectedEvent?.id === editingEvent.id) {
        setSelectedEvent(payload.event);
      }

      setCreateEventOpen(false);
      setEditingEvent(null);
      setEventForm(getEmptyEventForm());
      toast({
        title: editingEvent ? "Etkinlik güncellendi" : "Etkinlik oluşturuldu",
        description: `${payload.event?.title || "Etkinlik"} takvime eklendi.`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Etkinlik kaydedilemedi.";
      setEventFormError(message);
      toast({
        title: "Etkinlik kaydedilemedi",
        description: message,
        variant: "destructive",
      });
    } finally {
      setCreatingEvent(false);
    }
  };

  const handleEventParticipation = async (eventId: string, action: "join" | "leave") => {
    if (eventActionId) return;

    setEventActionId(eventId);

    try {
      const res = await fetch(`/api/community/events/${encodeURIComponent(eventId)}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Katılım durumu güncellenemedi.");
      }

      setEvents((current) => current.map((item) => (item.id === eventId ? payload.event : item)));

      if (selectedEvent?.id === eventId) {
        setSelectedEvent(payload.event);
      }

      toast({
        title: action === "join" ? "Etkinliğe katıldın" : "Etkinlik katılımını iptal ettin",
        description: action === "join" ? `+15 topluluk puanı kazandın!` : `15 topluluk puanı düşüldü.`,
      });

      // Rerender sidebar score by refreshing page state or router
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Katılım durumu güncellenemedi.";
      toast({
        title: "İşlem başarısız",
        description: message,
        variant: "destructive",
      });
    } finally {
      setEventActionId(null);
    }
  };

  const handleStartEvent = async (eventId: string) => {
    if (eventActionId) return;
    setEventActionId(eventId);

    try {
      const res = await fetch(`/api/community/events/${encodeURIComponent(eventId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start" }),
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Etkinlik başlatılamadı.");
      }

      setEvents((current) => current.map((item) => (item.id === eventId ? payload.event : item)));

      if (selectedEvent?.id === eventId) {
        setSelectedEvent(payload.event);
      }

      setEventFilter("upcoming");

      toast({
        title: "🎉 Etkinlik Başlatıldı!",
        description: `${payload.event?.title || "Etkinlik"} şu anda partileniyor. Kullanıcılara bildirim gönderildi!`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Etkinlik başlatılamadı.";
      toast({
        title: "İşlem başarısız",
        description: message,
        variant: "destructive",
      });
    } finally {
      setEventActionId(null);
    }
  };

  const handleFinishEvent = async (eventId: string) => {
    if (eventActionId) return;
    setEventActionId(eventId);

    try {
      const res = await fetch(`/api/community/events/${encodeURIComponent(eventId)}`, {
        method: "PATCH",
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Etkinlik sonlandırılamadı.");
      }

      setEvents((current) => current.map((item) => (item.id === eventId ? payload.event : item)));

      if (selectedEvent?.id === eventId) {
        setSelectedEvent(payload.event);
      }

      toast({
        title: "Etkinlik sonlandırıldı",
        description: "Etkinlik tamamlanmış olarak işaretlendi.",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Etkinlik sonlandırılamadı.";
      toast({
        title: "İşlem başarısız",
        description: message,
        variant: "destructive",
      });
    } finally {
      setEventActionId(null);
    }
  };

  const handleCancelEvent = async (eventId: string) => {
    if (eventActionId) return;

    if (!window.confirm("Bu etkinliği iptal etmek istediğinizden emin misiniz? Katılımcıların puanları geri alınacaktır.")) {
      return;
    }

    setEventActionId(eventId);

    try {
      const res = await fetch(`/api/community/events/${encodeURIComponent(eventId)}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const payload = await res.json();
        throw new Error(payload.error || "Etkinlik iptal edilemedi.");
      }

      setEvents((current) => current.filter((item) => item.id !== eventId));
      setSelectedEvent(null);

      toast({
        title: "Etkinlik iptal edildi",
        description: "Etkinlik tamamen kaldırıldı.",
      });
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Etkinlik iptal edilemedi.";
      toast({
        title: "İşlem başarısız",
        description: message,
        variant: "destructive",
      });
    } finally {
      setEventActionId(null);
    }
  };

  // Memoized lists & helpers
  const isAdmin = session?.user?.isAdmin || false;
  const currentUserId = session?.user?.id;

  const upcomingEvents = React.useMemo(() => {
    return events
      .filter((e) => e.status === "upcoming" || e.status === "ongoing")
      .sort((a, b) => {
        if (a.status === "ongoing" && b.status !== "ongoing") return -1;
        if (b.status === "ongoing" && a.status !== "ongoing") return 1;
        return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
      });
  }, [events]);

  const filteredEvents = React.useMemo(() => {
    const normalized = eventActiveSearch.trim().toLowerCase();
    const matchesSearch = (event: CommunityEventItem) => {
      if (!normalized) return true;
      return `${event.title} ${event.description || ""} ${event.type} ${event.location || ""}`.toLowerCase().includes(normalized);
    };

    let baseEvents = events;
    if (eventFilter === "upcoming") {
      baseEvents = upcomingEvents;
      return baseEvents.filter(matchesSearch);
    } else if (eventFilter === "completed") {
      baseEvents = events.filter((event) => event.status === "completed");
      return baseEvents
        .filter(matchesSearch)
        .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
    }

    return baseEvents
      .filter(matchesSearch)
      .sort((a, b) => {
        if (a.status === "ongoing" && b.status !== "ongoing") return -1;
        if (b.status === "ongoing" && a.status !== "ongoing") return 1;
        return new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime();
      });
  }, [eventFilter, events, upcomingEvents, eventActiveSearch]);

  const activeParticipants = React.useMemo(() => {
    const counts = new Map<string, { user: UserSummary; count: number }>();
    events.forEach((event) => {
      event.participantUsers?.forEach((user) => {
        const current = counts.get(user.id);
        counts.set(user.id, {
          user,
          count: (current?.count || 0) + 1,
        });
      });
    });
    return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  }, [events]);

  const nextEvent = upcomingEvents[0] || null;

  const eventActivityFeed = React.useMemo(() => {
    const items: Array<{ id: string; label: string; time?: string | null; user?: UserSummary; icon: React.ElementType }> = [];
    events.forEach((event) => {
      items.push({
        id: `created-${event.id}`,
        label: `“${event.title}” etkinliği oluşturuldu.`,
        time: event.createdAt,
        user: event.creator,
        icon: Calendar,
      });

      event.participantUsers?.forEach((user) => {
        items.push({
          id: `joined-${event.id}-${user.id}`,
          label: `${user.name || "Bir üye"} “${event.title}” etkinliğine katıldı.`,
          time: user.joinedAt,
          user,
          icon: CheckCircle2,
        });
      });
    });
    return items
      .filter((item) => item.time)
      .sort((a, b) => new Date(b.time || 0).getTime() - new Date(a.time || 0).getTime())
      .slice(0, 5);
  }, [events]);

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <LoginRequired
        title="Etkinlikleri Keşfetmek İçin Giriş Yapmalısın"
        description="Topluluk etkinliklerine katılarak puan toplamak, canlı atölyelere yazılmak ve diğer edebiyat severlerle buluşmak için giriş yapmalısın."
      />
    );
  }

  return (
    <div className="pb-24">
      <section className="flex mx-auto items-start justify-between max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
        <div className="flex flex-col lg:flex-row relative gap-6 w-full">
          {/* 1. Left Sidebar (Desktop) */}
          <div className="hidden lg:block lg:w-72 2xl:w-80 shrink-0">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
              <CommunityLeftSidebar showTasks={false} />
            </StickyBox>
          </div>

          {/* Mobil Menü Dropdown */}
          <div className="lg:hidden w-full col-span-full">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex w-full items-center justify-between rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm font-bold dark:border-white/5 dark:bg-white/5"
            >
              <span className="flex items-center gap-2">
                <Calendar size={18} className="text-blue-500" />
                Topluluk Etkinlikleri Menüsü
              </span>
              <ChevronDown size={16} className={`transition-transform duration-200 ${mobileMenuOpen ? "rotate-180" : ""}`} />
            </button>
            {mobileMenuOpen && (
              <div className="mt-3 flex flex-col gap-4">
                <CommunityLeftSidebar showTasks={false} />
                <CommunityDailyTasks />
              </div>
            )}
          </div>

          {/* 2. Middle Content Grid */}
          <div className="w-full lg:flex-1 min-w-0 flex flex-col gap-6 mt-6 lg:mt-0">
            {/* Header */}
            <div className="w-full flex items-start justify-between px-1">
              <div>
                <h1 className="text-4xl font-bold">Topluluk Etkinlikleri</h1>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                  {filteredEvents.length} topluluk etkinliği listeleniyor
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={openCreateEventModal}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition-all hover:scale-105 active:scale-95 hover:bg-blue-700 whitespace-nowrap"
                >
                  <Plus size={17} />
                  Etkinlik Oluştur
                </button>
              )}
            </div>

            {/* Filter Section */}
            <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="flex flex-col md:flex-row gap-3 flex-1 min-w-0">
                  <div className="flex dark:bg-white/5 bg-black/5 p-2 items-center rounded-xl w-full px-3 py-2 pl-10 relative">
                    <Search className="w-4 h-4 absolute left-3 text-neutral-400" />
                    <input
                      type="text"
                      placeholder="Etkinlik ara..."
                      className="w-full focus:outline-none bg-transparent transition-all rounded-xl dark:text-white text-neutral-900 text-sm"
                      value={eventSearchTerm}
                      onChange={(e) => setEventSearchTerm(e.target.value)}
                      onKeyDown={handleEventKeyPress}
                      disabled={loading}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleEventSearch}
                    disabled={loading}
                    className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 font-medium rounded-xl flex items-center justify-center gap-2 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50"
                  >
                    Ara
                  </button>
                  {eventActiveSearch && (
                    <button
                      type="button"
                      onClick={clearEventSearch}
                      disabled={loading}
                      className="px-4 py-2 text-sm dark:bg-white/5 bg-black/5 font-medium rounded-xl hover:scale-105 active:scale-95 transition-all"
                    >
                      Temizle
                    </button>
                  )}
                </div>

                <div className="flex rounded-xl bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 shrink-0 relative p-1 overflow-hidden">
                  {[
                    { key: "upcoming", label: "Yaklaşan" },
                    { key: "all", label: "Tümü" },
                    { key: "completed", label: "Tamamlanan" },
                  ].map((filter) => {
                    const isActive = eventFilter === filter.key;
                    return (
                      <button
                        key={filter.key}
                        type="button"
                        onClick={() => setEventFilter(filter.key as EventFilter)}
                        className={`relative rounded-lg px-5 py-2.5 text-xs font-bold transition-all whitespace-nowrap hover:scale-105 active:scale-95 active:rounded-3xl transition-colors duration-200 ${
                          isActive
                            ? "text-white dark:text-neutral-900"
                            : "dark:text-white text-neutral-600 dark:hover:text-white hover:text-neutral-900"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="activeEventFilter"
                            className="absolute inset-0 bg-neutral-900 dark:bg-white rounded-lg"
                            transition={{ type: "spring", stiffness: 380, damping: 30 }}
                          />
                        )}
                        <span className="relative z-10">{filter.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {eventActiveSearch && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-neutral-500">Aktif arama:</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                    {eventActiveSearch}
                    <button type="button" onClick={clearEventSearch} className="rounded-full p-0.5 hover:bg-blue-200 dark:hover:bg-blue-500/20">
                      <X size={12} />
                    </button>
                  </span>
                </div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Events List */}
            <div>
              {loading ? (
                <div className="flex flex-col gap-4">
                  {[1, 2, 3].map((item) => (
                    <div key={item} className="h-44 animate-pulse rounded-3xl bg-black/5 dark:bg-white/5" />
                  ))}
                </div>
              ) : filteredEvents.length > 0 ? (
                <motion.div layout className="flex flex-col gap-4">
                  <AnimatePresence mode="popLayout">
                    {filteredEvents.map((event) => {
                      const isBusy = eventActionId === event.id;
                      const isFull = !!event.capacity && event.participantCount >= event.capacity && !event.isJoined;
                      const isParticipationOpen = event.status === "upcoming";
                      const canChangeParticipation = isParticipationOpen && !isFull;
                      const canManageEvent = isAdmin && event.status !== "completed";
                      const canFinishEvent = isAdmin && event.status === "ongoing";
                      const canCancelEvent = isAdmin && event.status === "upcoming";
                      const participationPercent = event.capacity ? Math.min(100, Math.round((event.participantCount / event.capacity) * 100)) : 0;

                      return (
                        <motion.article
                          layout
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -15 }}
                          transition={{ duration: 0.2 }}
                          key={event.id}
                          className={`flex flex-col rounded-3xl border-2 p-5 transition-all ${event.status === "ongoing" ? "border-emerald-500/30 bg-emerald-500/5 dark:border-emerald-500/30 dark:bg-emerald-950/15 shadow-md shadow-emerald-500/5 hover:border-emerald-500/40" : "border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 hover:border-black/10 dark:hover:border-white/10"}`}
                        >
                          <div className="mb-3 flex flex-wrap items-center gap-2">
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${eventStatusColors[event.status]}`}>
                              {event.status === "ongoing" ? (
                                <>
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                  </span>
                                  <span>{eventStatusLabels[event.status]}</span>
                                </>
                              ) : (
                                <>
                                  <Calendar size={13} />
                                  <span>{eventStatusLabels[event.status]}</span>
                                </>
                              )}
                            </span>
                            <span className="rounded-full bg-black/5 px-3 py-1 text-xs font-bold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                              {event.type}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="break-words text-lg font-bold leading-snug">{event.title}</h3>
                            <p className="mt-2 line-clamp-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                              {event.description || "Açıklama eklenmemiş."}
                            </p>
                          </div>

                          <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                            <div className="rounded-2xl border-2 border-black/5 bg-white/70 p-3 dark:border-white/5 dark:bg-black/20">
                              <div className="mb-1 flex items-center gap-2 text-xs font-bold text-neutral-500">
                                <Clock size={14} />
                                Zaman
                              </div>
                              <p className="font-semibold">{formatDate(event.startsAt, true)}</p>
                              {event.endsAt && <p className="mt-0.5 text-xs text-neutral-500 font-medium">Bitiş: {formatDate(event.endsAt, true)}</p>}
                            </div>
                            <div className="rounded-2xl border-2 border-black/5 bg-white/70 p-3 dark:border-white/5 dark:bg-black/20">
                              <div className="mb-1 flex items-center gap-2 text-xs font-bold text-neutral-500">
                                <MapPin size={14} />
                                Konum
                              </div>
                              <p className="break-words font-semibold">{event.location || (event.locationType === "physical" ? "Fiziksel" : "Online")}</p>
                            </div>
                          </div>

                          {/* Capacity Progress Bar */}
                          <div className="mt-4">
                            <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                              <span className="flex items-center gap-1.5 font-bold text-neutral-600 dark:text-neutral-300">
                                <Users size={14} />
                                {event.participantCount} katılımcı
                              </span>
                              <span className="text-neutral-500">{event.capacity ? `${event.capacity} kontenjan` : "Sınırsız kontenjan"}</span>
                            </div>
                            {event.capacity && (
                              <div className="mt-2 flex flex-row gap-1 w-full">
                                {/* Dolu bar */}
                                <div
                                  className="h-2 rounded-full bg-blue-500 transition-all duration-300"
                                  style={{ width: `${participationPercent}%` }}
                                />
                                {/* Boş bar */}
                                <div
                                  className="h-2 rounded-full bg-black/10 dark:bg-white/10 transition-all duration-300"
                                  style={{ width: `${100 - participationPercent}%` }}
                                />
                              </div>
                            )}
                          </div>

                          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 items-center gap-2 text-xs text-neutral-500">
                              <Avatar user={event.creator} className="h-8 w-8 rounded-lg" />
                              <span className="truncate">{event.creator.name || "Yönetici"} tarafından oluşturuldu</span>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                              {canManageEvent && (
                                <>
                                  {event.status === "upcoming" && (
                                    <button
                                      type="button"
                                      onClick={() => handleStartEvent(event.id)}
                                      disabled={isBusy}
                                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:scale-105 hover:bg-emerald-700 active:scale-95 active:rounded-3xl disabled:opacity-60"
                                    >
                                      {isBusy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                      Etkinliği Başlat
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => openEditEventModal(event)}
                                    disabled={isBusy}
                                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-100 px-4 text-sm font-bold text-blue-700 hover:bg-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25 transition-all hover:scale-105 active:scale-95 active:rounded-3xl"
                                  >
                                    <Pencil size={16} />
                                    Düzenle
                                  </button>
                                  {canCancelEvent && (
                                    <button
                                      type="button"
                                      onClick={() => handleCancelEvent(event.id)}
                                      disabled={isBusy}
                                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-100 px-4 text-sm font-bold text-red-700 hover:bg-red-200 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25 transition-all hover:scale-105 active:scale-95 active:rounded-3xl"
                                    >
                                      {isBusy ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />}
                                      İptal Et
                                    </button>
                                  )}
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedEvent(event)}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-black/5 px-4 text-sm font-bold text-neutral-700 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15 transition-all hover:scale-105 active:scale-95 active:rounded-3xl"
                              >
                                <Info size={16} />
                                Detay
                              </button>
                              {event.status === "ongoing" ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedEvent(event)}
                                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:scale-105 hover:bg-emerald-700 active:scale-95 active:rounded-3xl"
                                  >
                                    🎉 Şu Anda Partileniyor
                                  </button>
                                  {canFinishEvent && (
                                    <button
                                      type="button"
                                      onClick={() => handleFinishEvent(event.id)}
                                      disabled={isBusy}
                                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-neutral-800 px-4 text-sm font-bold text-white hover:bg-neutral-900 disabled:opacity-60 transition-all hover:scale-105 active:scale-95 active:rounded-3xl dark:bg-white/15 dark:hover:bg-white/20"
                                    >
                                      {isBusy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                                      Bitir
                                    </button>
                                  )}
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleEventParticipation(event.id, event.isJoined ? "leave" : "join")}
                                  disabled={isBusy || !canChangeParticipation}
                                  className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-all disabled:opacity-60 disabled:cursor-not-allowed hover:scale-105 active:scale-95 active:rounded-3xl ${
                                    event.isJoined
                                      ? "bg-black/5 text-neutral-700 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                                      : "bg-blue-600 text-white hover:bg-blue-700"
                                  }`}
                                >
                                  {isBusy ? <Loader2 size={16} className="animate-spin" /> : event.isJoined ? <X size={16} /> : <CheckCircle2 size={16} />}
                                  {!isParticipationOpen ? "Katılım Kapalı" : isFull ? "Kontenjan Dolu" : event.isJoined ? "Katılımı İptal Et" : "Katıl"}
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.article>
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              ) : (
                <div className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-black/10 dark:border-white/10 text-center p-6 bg-black/5 dark:bg-white/5">
                  <Calendar size={42} className="text-neutral-400" />
                  <p className="mt-3 font-bold text-lg">{eventFilter === "completed" ? "Tamamlanan etkinlik yok" : "Henüz etkinlik yok"}</p>
                  <p className="mt-1 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
                    {isAdmin ? "Yeni bir etkinlik oluşturarak topluluk takvimini başlatabilirsin." : "Yöneticiler yeni bir etkinlik oluşturduğunda burada görünecek."}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 3. Right Sidebar Content (Desktop Only) */}
          <div className="hidden lg:block lg:w-72 2xl:w-80 shrink-0">
            <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
              {/* Daily Tasks */}
              <CommunityDailyTasks />

              {/* Event Statistics */}
              <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-6 dark:border-white/5 dark:bg-white/5">
                <h2 className="text-xl font-bold mb-4">Etkinlik Özeti</h2>
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-neutral-500">Toplam Etkinlik</span>
                    <span className="font-bold">{events.length}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-neutral-500">Yaklaşan</span>
                    <span className="font-bold text-blue-500">{upcomingEvents.length}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-neutral-500">Tamamlanan</span>
                    <span className="font-bold text-neutral-400">{events.filter(e => e.status === "completed").length}</span>
                  </div>
                </div>
              </div>

              {/* Next Event Card */}
              {nextEvent && (
                <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-6 dark:border-white/5 dark:bg-white/5">
                  <h2 className="text-xl font-bold mb-4 flex items-center justify-between">
                    <span>{nextEvent.status === "ongoing" ? "Aktif Etkinlik" : "Sıradaki Etkinlik"}</span>
                    {nextEvent.status === "ongoing" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-extrabold">
                        <Sparkles size={10} className="text-yellow-500" />
                        Partileniyor
                      </span>
                    )}
                  </h2>
                  <div className={`flex flex-col gap-3 rounded-2xl p-4 shadow-sm border ${nextEvent.status === "ongoing" ? "bg-emerald-500/5 dark:bg-emerald-950/15 border-emerald-500/20 shadow-md shadow-emerald-500/5" : "bg-white dark:bg-neutral-900 dark:border-white/5"}`}>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-blue-100 dark:bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                        {nextEvent.type}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm line-clamp-2 leading-snug">{nextEvent.title}</h3>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <Clock size={12} />
                      <span>{formatDate(nextEvent.startsAt, true)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedEvent(nextEvent)}
                      className={`mt-2 w-full py-2 text-center text-xs font-bold rounded-xl transition-all ${nextEvent.status === "ongoing" ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20" : "bg-blue-600 text-white hover:bg-blue-700"}`}
                    >
                      {nextEvent.status === "ongoing" ? "🎉 Partiye Katıl" : "İncele"}
                    </button>
                  </div>
                </div>
              )}

              {/* Active Participants */}
              {activeParticipants.length > 0 && (
                <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-6 dark:border-white/5 dark:bg-white/5">
                  <h2 className="text-xl font-bold mb-4">En Aktif Katılımcılar</h2>
                  <div className="flex flex-col gap-3">
                    {activeParticipants.map(({ user, count }) => (
                      <div key={user.id} className="flex items-center gap-3">
                        <Avatar user={user} className="h-8 w-8 rounded-lg" />
                        <div className="flex-1 min-w-0 text-xs">
                          <p className="font-bold truncate">{user.name || "Kullanıcı"}</p>
                          <p className="text-neutral-500">{count} etkinlik katılımı</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Activity Feed */}
              {eventActivityFeed.length > 0 && (
                <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-6 dark:border-white/5 dark:bg-white/5">
                  <h2 className="text-xl font-bold mb-4">Son Hareketler</h2>
                  <div className="flex flex-col gap-4">
                    {eventActivityFeed.map((activity) => {
                      const Icon = activity.icon;
                      return (
                        <div key={activity.id} className="flex gap-3 text-xs leading-normal">
                          <div className="mt-0.5 shrink-0 rounded-lg bg-blue-500/10 p-1.5 text-blue-500">
                            <Icon size={14} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-neutral-700 dark:text-neutral-300 font-medium">
                              {activity.label}
                            </p>
                            <span className="text-[10px] text-neutral-400 mt-0.5 block">{formatDate(activity.time, true)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </StickyBox>
          </div>
        </div>
      </section>

      {/* CREATE/EDIT MODAL */}
      <AnimatePresence>
        {createEventOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!creatingEvent) {
                setCreateEventOpen(false);
                setEditingEvent(null);
              }
            }}
          >
            <motion.form
              onSubmit={handleCreateEvent}
              className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-black/10 bg-white dark:border-white/10 dark:bg-neutral-950"
              initial={{ opacity: 0, scale: 0.96, y: 26 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 18 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  setCreateEventOpen(false);
                  setEditingEvent(null);
                }}
                disabled={creatingEvent}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 transition-colors hover:bg-black/10 hover:text-neutral-900 disabled:opacity-50 dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-white/15 dark:hover:text-white"
              >
                <X size={18} />
              </button>

              <div className="px-5 pb-5 pt-6 sm:px-6 sm:pb-6">
                <div className="mb-6 flex items-center gap-4 pr-10">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 ring-8 ring-blue-50 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/5">
                    <Calendar size={23} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold leading-tight text-neutral-950 dark:text-white">
                      {editingEvent ? "Etkinliği Düzenle" : "Etkinlik Oluştur"}
                    </h2>
                  </div>
                </div>

                {eventFormError && (
                  <div className="mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                    <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                    <span>{eventFormError}</span>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="sm:col-span-2">
                    <span className="mb-2 block text-sm font-bold">Etkinlik Adı</span>
                    <input
                      value={eventForm.title}
                      onChange={(e) => setEventForm((curr) => ({ ...curr, title: e.target.value }))}
                      required
                      maxLength={120}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Etkinlik Türü</span>
                    <select
                      value={eventForm.type}
                      onChange={(e) => setEventForm((curr) => ({ ...curr, type: e.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    >
                      {eventTypeOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Konum Tipi</span>
                    <select
                      value={eventForm.locationType}
                      onChange={(e) => setEventForm((curr) => ({ ...curr, locationType: e.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    >
                      <option value="online">Online</option>
                      <option value="physical">Fiziksel</option>
                    </select>
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Başlangıç Zamanı</span>
                    <input
                      type="datetime-local"
                      value={eventForm.startsAt}
                      onChange={(e) => setEventForm((curr) => ({ ...curr, startsAt: e.target.value }))}
                      required
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Bitiş Zamanı</span>
                    <input
                      type="datetime-local"
                      value={eventForm.endsAt}
                      onChange={(e) => setEventForm((curr) => ({ ...curr, endsAt: e.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Konum / Bağlantı</span>
                    <input
                      value={eventForm.location}
                      onChange={(e) => setEventForm((curr) => ({ ...curr, location: e.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Kontenjan (Boş bırakılırsa sınırsız)</span>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={eventForm.capacity}
                      onChange={(e) => setEventForm((curr) => ({ ...curr, capacity: e.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label className="sm:col-span-2">
                    <span className="mb-2 block text-sm font-bold">Açıklama</span>
                    <textarea
                      value={eventForm.description}
                      onChange={(e) => setEventForm((curr) => ({ ...curr, description: e.target.value }))}
                      rows={4}
                      className="w-full resize-none rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm leading-6 outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end border-t border-black/5 dark:border-white/5 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setCreateEventOpen(false);
                      setEditingEvent(null);
                    }}
                    disabled={creatingEvent}
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-black/5 px-5 text-sm font-bold text-neutral-700 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15 transition-all"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    disabled={creatingEvent}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 transition-all disabled:opacity-60"
                  >
                    {creatingEvent && <Loader2 size={17} className="animate-spin" />}
                    {editingEvent ? "Güncelle" : "Oluştur"}
                  </button>
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EVENT DETAIL MODAL */}
      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedEvent(null)}
          >
            <motion.div
              className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-black/10 bg-white dark:border-white/10 dark:bg-neutral-950"
              initial={{ opacity: 0, scale: 0.96, y: 26 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 18 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 transition-colors hover:bg-black/10 hover:text-neutral-900 dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-white/15 dark:hover:text-white"
              >
                <X size={18} />
              </button>

              <div className="px-5 pb-5 pt-6 sm:px-6 sm:pb-6">
                <div className="mb-5 flex items-start gap-4 pr-10">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 ring-8 ring-blue-50 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/5">
                    <Calendar size={23} />
                  </div>
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap gap-2">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${eventStatusColors[selectedEvent.status]}`}>
                        {eventStatusLabels[selectedEvent.status]}
                      </span>
                      <span className="rounded-full bg-black/5 px-2.5 py-1 text-[11px] font-bold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                        {selectedEvent.type}
                      </span>
                    </div>
                    <h2 className="break-words text-2xl font-bold leading-tight text-neutral-950 dark:text-white">{selectedEvent.title}</h2>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                    <div className="mb-1 flex items-center gap-2 text-xs font-bold text-neutral-500">
                      <Clock size={14} />
                      Zaman
                    </div>
                    <p className="text-sm font-semibold">{formatDate(selectedEvent.startsAt, true)}</p>
                    {selectedEvent.endsAt && <p className="mt-1 text-xs text-neutral-500">Bitiş: {formatDate(selectedEvent.endsAt, true)}</p>}
                  </div>
                  <div className="rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                    <div className="mb-1 flex items-center gap-2 text-xs font-bold text-neutral-500">
                      <MapPin size={14} />
                      Konum
                    </div>
                    <p className="break-words text-sm font-semibold">{selectedEvent.location || (selectedEvent.locationType === "physical" ? "Fiziksel" : "Online")}</p>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                  <h3 className="mb-2 text-sm font-bold">Açıklama</h3>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-neutral-700 dark:text-neutral-300">
                    {selectedEvent.description || "Açıklama eklenmemiş."}
                  </p>
                </div>

                <div className="mt-4 rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 text-sm font-bold">
                      <Users size={16} className="text-blue-500" />
                      Katılımcılar
                    </h3>
                    <span className="text-xs font-semibold text-neutral-500">
                      {selectedEvent.participantCount}{selectedEvent.capacity ? `/${selectedEvent.capacity}` : ""} kişi
                    </span>
                  </div>

                  {selectedEvent.participantUsers && selectedEvent.participantUsers.length > 0 ? (
                    <div className="max-h-72 overflow-y-auto pr-2">
                      <div className="grid gap-2 sm:grid-cols-2">
                        {selectedEvent.participantUsers.map((user) => (
                          <div key={user.id} className="flex min-w-0 items-center gap-3 rounded-xl bg-white dark:bg-neutral-900 p-3 shadow-sm border dark:border-white/5">
                            <Avatar user={user} className="h-9 w-9 rounded-xl" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold">{user.name || "Kullanıcı"}</p>
                              {user.joinedAt && <p className="text-[10px] text-neutral-500">{formatDate(user.joinedAt, true)}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border-2 border-dashed border-black/10 p-4 text-sm text-neutral-500 dark:border-white/10">
                      Henüz katılımcı yok.
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end border-t border-black/5 dark:border-white/5 pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-black/5 px-5 text-sm font-bold text-neutral-700 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15 transition-all hover:scale-105 active:scale-95 active:rounded-3xl"
                  >
                    Kapat
                  </button>
                  {isAdmin && selectedEvent.status !== "completed" && (
                    <>
                      {selectedEvent.status === "upcoming" && (
                        <button
                          type="button"
                          onClick={() => handleStartEvent(selectedEvent.id)}
                          disabled={eventActionId === selectedEvent.id}
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:scale-105 hover:bg-emerald-700 active:scale-95 active:rounded-3xl disabled:opacity-60"
                        >
                          {eventActionId === selectedEvent.id ? <Loader2 size={17} className="animate-spin" /> : <Sparkles size={17} />}
                          Etkinliği Başlat
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditEventModal(selectedEvent)}
                        disabled={eventActionId === selectedEvent.id}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-100 px-5 text-sm font-bold text-blue-700 transition-all hover:scale-105 active:scale-95 active:rounded-3xl hover:bg-blue-200 disabled:cursor-wait disabled:opacity-60 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
                      >
                        <Pencil size={17} />
                        Düzenle
                      </button>
                      {selectedEvent.status === "ongoing" && (
                        <button
                          type="button"
                          onClick={() => handleFinishEvent(selectedEvent.id)}
                          disabled={eventActionId === selectedEvent.id}
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-neutral-800 px-5 text-sm font-bold text-white hover:bg-neutral-900 disabled:opacity-60 transition-all hover:scale-105 active:scale-95 active:rounded-3xl dark:bg-white/15 dark:hover:bg-white/20"
                        >
                          {eventActionId === selectedEvent.id ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
                          Etkinliği Bitir
                        </button>
                      )}
                    </>
                  )}
                  {selectedEvent.status === "ongoing" ? (
                    <div className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-md shadow-emerald-600/20">
                      🎉 Şu Anda Partileniyor
                    </div>
                  ) : selectedEvent.status === "upcoming" ? (
                    <button
                      type="button"
                      onClick={() => handleEventParticipation(selectedEvent.id, selectedEvent.isJoined ? "leave" : "join")}
                      disabled={eventActionId === selectedEvent.id || (selectedEvent.capacity ? selectedEvent.participantCount >= selectedEvent.capacity && !selectedEvent.isJoined : false)}
                      className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition-all hover:scale-105 active:scale-95 active:rounded-3xl disabled:cursor-not-allowed disabled:opacity-60 ${
                        selectedEvent.isJoined
                          ? "bg-black/5 text-neutral-700 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                          : "bg-blue-600 text-white hover:bg-blue-700"
                      }`}
                    >
                      {eventActionId === selectedEvent.id ? <Loader2 size={17} className="animate-spin" /> : selectedEvent.isJoined ? <X size={17} /> : <CheckCircle2 size={17} />}
                      {selectedEvent.isJoined ? "Katılımı İptal Et" : "Etkinliğe Katıl"}
                    </button>
                  ) : null}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
