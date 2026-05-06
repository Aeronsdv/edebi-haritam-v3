"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Crown,
  FileText,
  Info,
  Library,
  Loader2,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  MapPin,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trophy,
  UserCircle2,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";

type Role = "PRESIDENT" | "VICE_PRESIDENT" | "MODERATOR" | "MEMBER";
type ActiveTab = "overview" | "events" | "members" | "info";
type MemberFilter = "all" | "managers" | "members";
type EventFilter = "all" | "upcoming" | "completed";
type LeaveModalState =
  | { type: "confirm"; step: 1 | 2 }
  | { type: "blocked" | "error"; message: string };

interface UserSummary {
  id: string;
  name: string | null;
  image: string | null;
}

interface ClubMember {
  id: string;
  role: Role;
  points: number;
  joinedAt: string;
  user: UserSummary;
}

interface ClubDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  logo?: string | null;
  cover?: string | null;
  category?: string | null;
  rules?: string | null;
  capacity: number;
  privacy: string;
  points: number;
  createdAt: string;
  ownerId: string;
  vicePresidentId?: string | null;
  owner: UserSummary;
  vicePresident?: UserSummary | null;
  members: ClubMember[];
  _count: { members: number };
}

interface ClubResponse {
  club: ClubDetail;
  isMember: boolean;
  userRole: Role | null;
  userPoints: number;
  joinedAt: string | null;
  error?: string;
}

interface ClubEventItem {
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
  creator: UserSummary;
}

const roleLabels: Record<Role, string> = {
  PRESIDENT: "Başkan",
  VICE_PRESIDENT: "Başkan Yardımcısı",
  MODERATOR: "Moderatör",
  MEMBER: "Üye",
};

const roleColors: Record<Role, string> = {
  PRESIDENT: "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
  VICE_PRESIDENT: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  MODERATOR: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
  MEMBER: "bg-black/5 text-neutral-700 dark:bg-white/10 dark:text-neutral-300",
};

const navItems = [
  { key: "overview", label: "Genel Bakış", icon: Sparkles, enabled: true },
  { key: "chat", label: "Sohbet Odası", icon: MessageSquare, enabled: false },
  { key: "events", label: "Etkinlikler", icon: Calendar, enabled: true },
  { key: "members", label: "Üyeler", icon: Users, enabled: true },
  { key: "library", label: "Kütüphane", icon: Library, enabled: false },
  { key: "leaderboard", label: "Liderlik Tablosu", icon: Trophy, enabled: false },
  { key: "info", label: "Kurallar & Bilgi", icon: Info, enabled: true },
] as const;

const eventTypeOptions = ["Okuma Kulübü", "Şiir Akşamı", "Yazarlık Atölyesi", "Kitap Tartışması", "Yarışma"];

const eventStatusLabels: Record<ClubEventItem["status"], string> = {
  upcoming: "Yaklaşan",
  ongoing: "Devam Ediyor",
  completed: "Tamamlandı",
};

const eventStatusColors: Record<ClubEventItem["status"], string> = {
  upcoming: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  ongoing: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  completed: "bg-black/5 text-neutral-500 dark:bg-white/10 dark:text-neutral-400",
};

function getRank(points: number) {
  if (points >= 15000) return { label: "Elmas", color: "text-cyan-500", nextLabel: null, nextAt: null };
  if (points >= 10000) return { label: "Altın", color: "text-yellow-500", nextLabel: "Elmas", nextAt: 15000 };
  if (points >= 5000) return { label: "Gümüş", color: "text-neutral-400", nextLabel: "Altın", nextAt: 10000 };
  if (points >= 2000) return { label: "Bronz", color: "text-orange-500", nextLabel: "Gümüş", nextAt: 5000 };
  return { label: "Başlangıç", color: "text-neutral-500", nextLabel: "Bronz", nextAt: 2000 };
}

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

function getDefaultEventStart() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(20, 0, 0, 0);
  return toDatetimeLocalValue(date);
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

function getPrivacyLabel(privacy: string) {
  if (privacy === "acik") return "Açık";
  if (privacy === "kapali") return "Kapalı";
  if (privacy === "davetli" || privacy === "onayli") return "Onaylı Katılım";
  return privacy;
}

function RoleIcon({ role, size = 14 }: { role: Role; size?: number }) {
  if (role === "PRESIDENT") return <Crown size={size} />;
  if (role === "VICE_PRESIDENT") return <Shield size={size} />;
  if (role === "MODERATOR") return <Star size={size} />;
  return <Users size={size} />;
}

function Avatar({ user, className = "h-11 w-11 rounded-xl" }: { user: UserSummary; className?: string }) {
  return (
    <div className={`${className} flex shrink-0 items-center justify-center overflow-hidden bg-neutral-900 text-sm font-bold text-white dark:bg-white dark:text-neutral-900`}>
      {user.image ? (
        <img src={user.image} alt={user.name || "Kullanıcı"} className="h-full w-full object-cover" />
      ) : (
        <span>{getInitials(user.name)}</span>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone }: { icon: React.ElementType; label: string; value: string; tone: string }) {
  return (
    <div className="min-w-0 rounded-3xl border-2 border-black/5 bg-black/5 p-4 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
          <Icon size={18} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xl font-bold">{value}</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{label}</p>
        </div>
      </div>
    </div>
  );
}

function UserStatusPanel({ data, compact = false }: { data: ClubResponse; compact?: boolean }) {
  const rank = getRank(data.userPoints || 0);
  const progress = rank.nextAt ? Math.min(100, Math.round(((data.userPoints || 0) / rank.nextAt) * 100)) : 100;

  return (
    <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5">
      <div className="mb-4 flex items-center gap-2">
        <UserCircle2 size={20} className="text-blue-500" />
        <h2 className="text-lg font-bold">Kişisel Durum</h2>
      </div>

      {data.isMember || data.userRole ? (
        <div className={compact ? "grid gap-4 sm:grid-cols-2" : "flex flex-col gap-4"}>
          <div>
            <p className="text-3xl font-bold">{data.userPoints.toLocaleString("tr-TR")}</p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">Kulüp puanın</p>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className={`font-bold ${rank.color}`}>{rank.label}</span>
              <span className="text-neutral-500">{rank.nextLabel ? `${rank.nextLabel} için ${rank.nextAt}` : "En üst seviye"}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
              <div className="h-full rounded-full bg-blue-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <div className="rounded-2xl bg-black/5 p-3 text-sm dark:bg-white/5">
            <p className="text-neutral-500">Katılım tarihi</p>
            <p className="font-bold">{formatDate(data.joinedAt)}</p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border-2 border-dashed border-black/10 p-5 text-center dark:border-white/10">
          <Lock size={28} className="mx-auto text-neutral-400" />
          <p className="mt-2 text-sm font-bold">Kulüp üyesi değilsin</p>
          <p className="mt-1 text-xs text-neutral-500">Kişisel puan ve rütbe üyelikten sonra görünür.</p>
        </div>
      )}
    </div>
  );
}

export default function ClubDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { data: session, status } = useSession();
  const clubId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [data, setData] = React.useState<ClubResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<{ message: string; status?: number } | null>(null);
  const [activeTab, setActiveTab] = React.useState<ActiveTab>("overview");
  const [memberQuery, setMemberQuery] = React.useState("");
  const [memberFilter, setMemberFilter] = React.useState<MemberFilter>("all");
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  const [leaveModal, setLeaveModal] = React.useState<LeaveModalState | null>(null);
  const [events, setEvents] = React.useState<ClubEventItem[]>([]);
  const [eventsLoading, setEventsLoading] = React.useState(false);
  const [eventsError, setEventsError] = React.useState<string | null>(null);
  const [eventFilter, setEventFilter] = React.useState<EventFilter>("upcoming");
  const [eventActionId, setEventActionId] = React.useState<string | null>(null);
  const [createEventOpen, setCreateEventOpen] = React.useState(false);
  const [creatingEvent, setCreatingEvent] = React.useState(false);
  const [eventFormError, setEventFormError] = React.useState<string | null>(null);
  const [eventForm, setEventForm] = React.useState({
    title: "",
    description: "",
    type: eventTypeOptions[0],
    startsAt: getDefaultEventStart(),
    endsAt: "",
    locationType: "online",
    location: "",
    capacity: "",
  });

  React.useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/");
      return;
    }

    if (status !== "authenticated" || !clubId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/clubs/${encodeURIComponent(clubId)}`)
      .then(async (res) => {
        const payload = await res.json();
        if (!res.ok) {
          const fetchError = new Error(payload.error || "Kulüp bilgileri yüklenemedi.") as Error & { status?: number };
          fetchError.status = res.status;
          throw fetchError;
        }
        return payload as ClubResponse;
      })
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch((err: Error & { status?: number }) => {
        if (!cancelled) setError({ message: err.message || "Bir hata oluştu.", status: err.status });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clubId, router, status]);

  const fetchEvents = React.useCallback(async () => {
    if (status !== "authenticated" || !clubId) return;

    setEventsLoading(true);
    setEventsError(null);

    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(clubId)}/events`);
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Etkinlikler yüklenemedi.");
      }

      setEvents(payload.events || []);
    } catch (err) {
      setEventsError(err instanceof Error ? err.message : "Etkinlikler yüklenemedi.");
    } finally {
      setEventsLoading(false);
    }
  }, [clubId, status]);

  React.useEffect(() => {
    if (data?.club?.id) {
      fetchEvents();
    }
  }, [data?.club?.id, fetchEvents]);

  const club = data?.club;
  const isManager = data?.userRole === "PRESIDENT" || data?.userRole === "VICE_PRESIDENT";
  const showLeaveClub = !!data?.userRole;
  const clubRank = getRank(club?.points ?? 0);
  const activeNavLabel = navItems.find((item) => item.key === activeTab)?.label || "Kulüp Menüsü";

  const managers = React.useMemo(() => {
    if (!club) return [];
    return club.members.filter((member) => member.role !== "MEMBER");
  }, [club]);

  const filteredMembers = React.useMemo(() => {
    if (!club) return [];
    const query = memberQuery.trim().toLowerCase();

    return club.members.filter((member) => {
      const matchesQuery = !query || member.user.name?.toLowerCase().includes(query);
      const matchesFilter =
        memberFilter === "all" ||
        (memberFilter === "managers" && member.role !== "MEMBER") ||
        (memberFilter === "members" && member.role === "MEMBER");

      return matchesQuery && matchesFilter;
    });
  }, [club, memberFilter, memberQuery]);

  const recentMembers = React.useMemo(() => {
    if (!club) return [];
    return [...club.members]
      .sort((a, b) => new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime())
      .slice(0, 4);
  }, [club]);

  const activeEvents = React.useMemo(() => {
    return events.filter((event) => event.status !== "completed");
  }, [events]);

  const upcomingEvents = React.useMemo(() => {
    return events
      .filter((event) => event.status === "upcoming" || event.status === "ongoing")
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  }, [events]);

  const filteredEvents = React.useMemo(() => {
    if (eventFilter === "upcoming") {
      return upcomingEvents;
    }
    if (eventFilter === "completed") {
      return events.filter((event) => event.status === "completed");
    }
    return events;
  }, [eventFilter, events, upcomingEvents]);

  const handleLeaveClub = async () => {
    if (!club || leaving) return;

    const isPresident = data?.userRole === "PRESIDENT";

    if (isPresident && !club.vicePresident) {
      setLeaveModal({
        type: "blocked",
        message: "Başkan olarak ayrılmak için önce bir başkan yardımcısı ataman gerekir.",
      });
      return;
    }

    setLeaveModal({ type: "confirm", step: 1 });
  };

  const executeLeaveClub = async () => {
    if (!club || leaving) return;

    setLeaving(true);
    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/leave`, {
        method: "POST",
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Kulüpten ayrılırken bir hata oluştu.");
      }

      router.push("/topluluk/kuluplerim");
    } catch (err) {
      setLeaveModal({
        type: "error",
        message: err instanceof Error ? err.message : "Kulüpten ayrılırken bir hata oluştu.",
      });
    } finally {
      setLeaving(false);
    }
  };

  const handleConfirmLeave = () => {
    if (!club || leaveModal?.type !== "confirm") return;

    if (data?.userRole === "PRESIDENT" && leaveModal.step === 1) {
      setLeaveModal({ type: "confirm", step: 2 });
      return;
    }

    executeLeaveClub();
  };

  const handleCreateEvent = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!club || creatingEvent) return;

    setCreatingEvent(true);
    setEventFormError(null);

    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventForm),
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Etkinlik oluşturulamadı.");
      }

      setEvents((current) => [...current, payload.event].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()));
      setCreateEventOpen(false);
      setEventForm({
        title: "",
        description: "",
        type: eventTypeOptions[0],
        startsAt: getDefaultEventStart(),
        endsAt: "",
        locationType: "online",
        location: "",
        capacity: "",
      });
    } catch (err) {
      setEventFormError(err instanceof Error ? err.message : "Etkinlik oluşturulamadı.");
    } finally {
      setCreatingEvent(false);
    }
  };

  const handleEventParticipation = async (eventId: string, action: "join" | "leave") => {
    if (!club || eventActionId) return;

    setEventActionId(eventId);
    setEventsError(null);

    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/events/${encodeURIComponent(eventId)}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Katılım güncellenemedi.");
      }

      setEvents((current) => current.map((item) => (item.id === eventId ? payload.event : item)));
    } catch (err) {
      setEventsError(err instanceof Error ? err.message : "Katılım güncellenemedi.");
    } finally {
      setEventActionId(null);
    }
  };

  if (loading || status === "loading") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 size={34} className="animate-spin text-blue-500" />
        <p className="text-sm text-neutral-500">Kulüp bilgileri yükleniyor...</p>
      </div>
    );
  }

  if (error || !club || !data) {
    const isForbidden = error?.status === 403;

    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-5 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 dark:bg-red-500/15">
          {isForbidden ? <Lock size={30} className="text-red-500" /> : <AlertTriangle size={30} className="text-red-500" />}
        </div>
        <div>
          <h1 className="text-2xl font-bold">{isForbidden ? "Bu kulübe erişimin yok" : "Kulüp açılamadı"}</h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{error?.message || "Kulüp bulunamadı."}</p>
        </div>
        <Link href={isForbidden ? "/topluluk/kulupler" : "/topluluk/kuluplerim"} className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-2.5 font-semibold text-white dark:bg-white dark:text-neutral-900">
          <ArrowLeft size={18} />
          {isForbidden ? "Kulüp Keşfet" : "Kulüplerime Dön"}
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <section className="container mx-auto flex w-full max-w-[98.6rem] flex-col gap-4 px-10 max-sm:px-5 lg:gap-6">
        <header className="overflow-hidden rounded-3xl border-2 border-black/5 bg-black/5 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5">
          <div className="p-4 ">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end">
                <div className="-mt-8 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-neutral-900 text-white shadow-xl dark:bg-white dark:text-neutral-900">
                  {club.logo ? <img src={club.logo} alt={club.name} className="h-full w-full object-cover" /> : <Users size={36} />}
                </div>

                <div className="min-w-0 pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="break-words text-2xl font-bold leading-tight sm:text-3xl">{club.name}</h1>
                    {club.category && (
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                        #{club.category}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap gap-2">
                    {data.userRole ? (
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${roleColors[data.userRole]}`}>
                        <RoleIcon role={data.userRole} />
                        {roleLabels[data.userRole]}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-black/5 px-3 py-1 text-xs font-bold text-neutral-500 dark:bg-white/10">
                        <Lock size={14} />
                        Üye değilsin
                      </span>
                    )}
                    <span className={`inline-flex items-center gap-1.5 rounded-full bg-black/5 px-3 py-1 text-xs font-bold dark:bg-white/10 ${clubRank.color}`}>
                      <Crown size={14} />
                      {clubRank.label}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/5 px-3 py-1 text-xs font-bold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                      <Calendar size={14} />
                      {formatDate(club.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen((value) => !value)}
            aria-expanded={mobileNavOpen}
            className="flex w-full items-center justify-between rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm font-bold shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5"
          >
            <span className="flex items-center gap-2">
              {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
              {activeNavLabel}
            </span>
            <ChevronRight size={16} className={`transition-transform ${mobileNavOpen ? "rotate-90" : ""}`} />
          </button>

          {mobileNavOpen && (
            <div className="mt-3 rounded-3xl border-2 border-black/5 bg-black/5 p-3 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5">
              <nav className="grid gap-2 sm:grid-cols-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.key;

                  if (!item.enabled) {
                    return (
                      <div key={item.key} className="flex min-w-0 items-center justify-between rounded-2xl bg-black/5 px-3 py-3 text-neutral-400 dark:bg-white/5">
                        <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                          <Icon size={17} className="shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span className="rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-bold dark:bg-white/10">Yakında</span>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={item.key}
                      onClick={() => {
                        setActiveTab(item.key as ActiveTab);
                        setMobileNavOpen(false);
                      }}
                      className={`flex min-w-0 items-center justify-between rounded-2xl px-3 py-3 text-left transition-all active:scale-95 ${
                        isActive
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-200"
                          : "bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2 text-sm font-bold">
                        <Icon size={17} className="shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <ChevronRight size={15} className={isActive ? "opacity-100" : "opacity-25"} />
                    </button>
                  );
                })}
              </nav>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Link href="/topluluk/kuluplerim" className="flex items-center gap-2 rounded-2xl bg-black/5 px-3 py-3 text-sm font-semibold hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10">
                  <Users size={17} />
                  Kulüplerime Dön
                </Link>
                <Link href="/topluluk/kulupler" className="flex items-center gap-2 rounded-2xl bg-black/5 px-3 py-3 text-sm font-semibold hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10">
                  <Compass size={17} />
                  Kulüp Keşfet
                </Link>
                {isManager && (
                  <Link href={`/topluluk/kuluplerim/yonet/${club.id}`} className="flex items-center gap-2 rounded-2xl bg-neutral-900 px-3 py-3 text-sm font-bold text-white hover:scale-[1.02] active:scale-95 dark:bg-white dark:text-neutral-900">
                    <Settings size={17} />
                    Yönet
                  </Link>
                )}
                {showLeaveClub && (
                  <button
                    type="button"
                    onClick={handleLeaveClub}
                    disabled={leaving}
                    className="flex items-center gap-2 rounded-2xl bg-red-100 px-3 py-3 text-sm font-bold text-red-700 transition-all hover:scale-[1.02] hover:bg-red-200 active:scale-95 disabled:cursor-wait disabled:opacity-60 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25"
                  >
                    {leaving ? <Loader2 size={17} className="animate-spin" /> : <LogOut size={17} />}
                    Kulüpten Ayrıl
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
          <aside className="hidden min-w-0 shrink-0 lg:block lg:w-60 2xl:w-64">
            <div className="lg:sticky lg:top-6">
              <nav className="grid gap-2 rounded-3xl border-2 border-black/5 bg-black/5 p-3 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5 sm:grid-cols-2 lg:grid-cols-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.key;

                  if (!item.enabled) {
                    return (
                      <div key={item.key} className="flex min-w-0 items-center justify-between rounded-2xl bg-black/5 px-3 py-3 text-neutral-400 dark:bg-white/5">
                        <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                          <Icon size={17} className="shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span className="rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-bold dark:bg-white/10">Yakında</span>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={item.key}
                      onClick={() => setActiveTab(item.key as ActiveTab)}
                      className={`flex min-w-0 items-center justify-between rounded-2xl px-3 py-3 text-left transition-all hover:scale-[1.02] active:scale-95 ${
                        isActive
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-200"
                          : "bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2 text-sm font-bold">
                        <Icon size={17} className="shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <ChevronRight size={15} className={isActive ? "opacity-100" : "opacity-25"} />
                    </button>
                  );
                })}
              </nav>

              <div className="mt-4 hidden rounded-3xl border-2 border-black/5 bg-black/5 p-3 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5 lg:block">
                <Link href="/topluluk/kuluplerim" className="flex items-center gap-2 mb-2 rounded-2xl px-3 py-3 text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/10">
                  <Users size={17} />
                  Kulüplerime Dön
                </Link>
                <Link href="/topluluk/kulupler" className="flex items-center gap-2 mb-2 rounded-2xl px-3 py-3 text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/10">
                  <Compass size={17} />
                  Kulüp Keşfet
                </Link>
                {isManager && (
                  <Link href={`/topluluk/kuluplerim/yonet/${club.id}`} className="flex items-center gap-2 mb-2 rounded-2xl bg-neutral-900 px-3 py-3 text-sm font-bold text-white hover:scale-[1.02] active:scale-95 dark:bg-white dark:text-neutral-900">
                    <Settings size={17} />
                    Yönet
                  </Link>
                )}
                {showLeaveClub && (
                  <button
                    type="button"
                    onClick={handleLeaveClub}
                    disabled={leaving}
                    className="flex w-full items-center gap-2 rounded-2xl bg-red-100 px-3 py-3 text-left text-sm font-bold text-red-700 transition-all hover:scale-[1.02] hover:bg-red-200 active:scale-95 disabled:cursor-wait disabled:opacity-60 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25"
                  >
                    {leaving ? <Loader2 size={17} className="animate-spin" /> : <LogOut size={17} />}
                    Kulüpten Ayrıl
                  </button>
                )}
              </div>
            </div>
          </aside>

          <main className="min-w-0 flex-1 basis-0">
            <div className="lg:hidden">
              <UserStatusPanel data={data} compact />
            </div>

            <div className="flex flex-col gap-4 lg:mt-0 lg:gap-6">
              {activeTab === "overview" && (
                <>
                  <section className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                      <div className="min-w-0">
                        <h2 className="break-words text-2xl font-bold leading-tight">
                          Merhaba {session?.user?.name || "okur"}, {club.name} kulübüne hoş geldin!
                        </h2>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                          {data.isMember || data.userRole
                            ? `${roleLabels[data.userRole || "MEMBER"]} rolüyle kulüpte ${data.userPoints.toLocaleString("tr-TR")} puanın var.`
                            : "Bu kulübün detaylarını görüntülüyorsun, etkileşimli özellikler üyeler için açılır."}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button onClick={() => setActiveTab("members")} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-blue-700">
                          <Users size={17} />
                          Üyelere Bak
                        </button>
                        <button onClick={() => setActiveTab("events")} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-emerald-700">
                          <Calendar size={17} />
                          Etkinlikler
                        </button>
                        <button onClick={() => setActiveTab("info")} className="inline-flex items-center gap-2 rounded-xl bg-black/5 px-4 py-2.5 text-sm font-bold dark:bg-white/10">
                          <Info size={17} />
                          Bilgi
                        </button>
                      </div>
                    </div>
                  </section>

                  <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard icon={Users} label="Toplam Üye" value={club._count.members.toLocaleString("tr-TR")} tone="bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300" />
                    <StatCard icon={Trophy} label="Kulüp Puanı" value={club.points.toLocaleString("tr-TR")} tone="bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300" />
                    <StatCard icon={Star} label="Senin Puanın" value={(data.userPoints || 0).toLocaleString("tr-TR")} tone="bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300" />
                    <StatCard icon={Calendar} label="Aktif Etkinlik" value={activeEvents.length.toLocaleString("tr-TR")} tone="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" />
                  </section>

                  <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
                    <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                      <h3 className="mb-4 flex items-center gap-2 text-xl font-bold">
                        <Clock size={20} className="text-blue-500" />
                        Son Aktiviteler
                      </h3>
                      <div className="flex flex-col gap-3">
                        <div className="rounded-2xl bg-black/5 p-4 text-sm dark:bg-white/5">
                          <p className="font-semibold">{club.name} kulübü kuruldu.</p>
                          <p className="text-xs text-neutral-500">{formatDate(club.createdAt, true)}</p>
                        </div>
                        <div className="rounded-2xl bg-black/5 p-4 text-sm dark:bg-white/5">
                          <p className="font-semibold">{club.owner.name || "Kulüp başkanı"} kulübü yönetiyor.</p>
                          <p className="text-xs text-neutral-500">Başkan</p>
                        </div>
                        {club.vicePresident && (
                          <div className="rounded-2xl bg-black/5 p-4 text-sm dark:bg-white/5">
                            <p className="font-semibold">{club.vicePresident.name || "Başkan yardımcısı"} yönetim kadrosunda.</p>
                            <p className="text-xs text-neutral-500">Başkan Yardımcısı</p>
                          </div>
                        )}
                        {recentMembers.map((member) => (
                          <div key={member.id} className="flex items-center gap-3 rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                            <Avatar user={member.user} className="h-9 w-9 rounded-xl" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{member.user.name || "İsimsiz kullanıcı"} kulübe katıldı.</p>
                              <p className="text-xs text-neutral-500">{formatDate(member.joinedAt)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                      <h3 className="mb-4 flex items-center gap-2 text-xl font-bold">
                        <Calendar size={20} className="text-emerald-500" />
                        Yaklaşan Etkinlikler
                      </h3>
                      {upcomingEvents.length > 0 ? (
                        <div className="flex flex-col gap-3">
                          {upcomingEvents.slice(0, 3).map((event) => (
                            <button
                              key={event.id}
                              type="button"
                              onClick={() => setActiveTab("events")}
                              className="rounded-2xl bg-black/5 p-4 text-left transition-colors hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
                            >
                              <div className="mb-2 flex items-center justify-between gap-3">
                                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${eventStatusColors[event.status]}`}>
                                  {eventStatusLabels[event.status]}
                                </span>
                                <span className="shrink-0 text-xs text-neutral-500">{event.participantCount} katılımcı</span>
                              </div>
                              <p className="line-clamp-2 text-sm font-bold">{event.title}</p>
                              <p className="mt-1 text-xs text-neutral-500">{formatDate(event.startsAt, true)}</p>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="flex min-h-60 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-black/10 px-5 py-10 text-center dark:border-white/10">
                          <Calendar size={34} className="text-neutral-400" />
                          <p className="mt-3 font-bold">Henüz etkinlik yok</p>
                          <p className="mt-1 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">İlk etkinlik oluşturulduğunda burada görünecek.</p>
                        </div>
                      )}
                    </div>
                  </section>
                </>
              )}

              {activeTab === "events" && (
                <section className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                  <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div>
                      <h2 className="flex items-center gap-2 text-xl font-bold">
                        <Calendar size={20} className="text-emerald-500" />
                        Etkinlikler
                      </h2>
                      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{filteredEvents.length} etkinlik listeleniyor</p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <div className="flex rounded-xl bg-black/5 p-1 dark:bg-white/10">
                        {[
                          { key: "upcoming", label: "Yaklaşan" },
                          { key: "all", label: "Tümü" },
                          { key: "completed", label: "Tamamlanan" },
                        ].map((filter) => (
                          <button
                            key={filter.key}
                            type="button"
                            onClick={() => setEventFilter(filter.key as EventFilter)}
                            className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                              eventFilter === filter.key ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "text-neutral-500"
                            }`}
                          >
                            {filter.label}
                          </button>
                        ))}
                      </div>

                      {isManager && (
                        <button
                          type="button"
                          onClick={() => {
                            setEventFormError(null);
                            setCreateEventOpen(true);
                          }}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                        >
                          <Plus size={17} />
                          Etkinlik Oluştur
                        </button>
                      )}
                    </div>
                  </div>

                  {eventsError && (
                    <div className="mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                      <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                      <span>{eventsError}</span>
                    </div>
                  )}

                  {eventsLoading ? (
                    <div className="grid gap-4 xl:grid-cols-2">
                      {[1, 2, 3, 4].map((item) => (
                        <div key={item} className="h-64 animate-pulse rounded-3xl bg-black/5 dark:bg-white/5" />
                      ))}
                    </div>
                  ) : filteredEvents.length > 0 ? (
                    <div className="grid gap-4 xl:grid-cols-2">
                      {filteredEvents.map((event) => {
                        const isBusy = eventActionId === event.id;
                        const isFull = !!event.capacity && event.participantCount >= event.capacity && !event.isJoined;
                        const canChangeParticipation = event.status !== "completed" && !isFull;
                        const participationPercent = event.capacity ? Math.min(100, Math.round((event.participantCount / event.capacity) * 100)) : 0;

                        return (
                          <article key={event.id} className="flex min-h-[17rem] flex-col rounded-3xl border border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5">
                            <div className="mb-3 flex flex-wrap items-center gap-2">
                              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${eventStatusColors[event.status]}`}>
                                {event.status === "ongoing" ? <CheckCircle2 size={13} /> : <Calendar size={13} />}
                                {eventStatusLabels[event.status]}
                              </span>
                              <span className="rounded-full bg-black/5 px-3 py-1 text-xs font-bold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                                {event.type}
                              </span>
                            </div>

                            <div className="min-w-0 flex-1">
                              <h3 className="break-words text-lg font-bold leading-snug">{event.title}</h3>
                              {event.description ? (
                                <p className="mt-2 line-clamp-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{event.description}</p>
                              ) : (
                                <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Açıklama eklenmemiş.</p>
                              )}
                            </div>

                            <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                              <div className="rounded-2xl bg-white/70 p-3 dark:bg-black/20">
                                <div className="mb-1 flex items-center gap-2 text-xs font-bold text-neutral-500">
                                  <Clock size={14} />
                                  Zaman
                                </div>
                                <p className="font-semibold">{formatDate(event.startsAt, true)}</p>
                                {event.endsAt && <p className="mt-0.5 text-xs text-neutral-500">Bitiş: {formatDate(event.endsAt, true)}</p>}
                              </div>
                              <div className="rounded-2xl bg-white/70 p-3 dark:bg-black/20">
                                <div className="mb-1 flex items-center gap-2 text-xs font-bold text-neutral-500">
                                  <MapPin size={14} />
                                  Konum
                                </div>
                                <p className="break-words font-semibold">{event.location || (event.locationType === "physical" ? "Fiziksel" : "Online")}</p>
                              </div>
                            </div>

                            <div className="mt-4">
                              <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                                <span className="flex items-center gap-1.5 font-bold text-neutral-600 dark:text-neutral-300">
                                  <Users size={14} />
                                  {event.participantCount} katılımcı
                                </span>
                                <span className="text-neutral-500">{event.capacity ? `${event.capacity} kontenjan` : "Sınırsız kontenjan"}</span>
                              </div>
                              {event.capacity && (
                                <div className="h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${participationPercent}%` }} />
                                </div>
                              )}
                            </div>

                            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex min-w-0 items-center gap-2 text-xs text-neutral-500">
                                <Avatar user={event.creator} className="h-8 w-8 rounded-lg" />
                                <span className="truncate">{event.creator.name || "Kulüp yöneticisi"} oluşturdu</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleEventParticipation(event.id, event.isJoined ? "leave" : "join")}
                                disabled={isBusy || !canChangeParticipation}
                                className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                                  event.isJoined
                                    ? "bg-black/5 text-neutral-700 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                                }`}
                              >
                                {isBusy ? <Loader2 size={16} className="animate-spin" /> : event.isJoined ? <X size={16} /> : <CheckCircle2 size={16} />}
                                {isFull ? "Kontenjan Dolu" : event.isJoined ? "Katılımı İptal Et" : "Katıl"}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-black/10 px-5 py-12 text-center dark:border-white/10">
                      <Calendar size={38} className="text-neutral-400" />
                      <p className="mt-3 font-bold">{eventFilter === "completed" ? "Tamamlanan etkinlik yok" : "Henüz etkinlik yok"}</p>
                      <p className="mt-1 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
                        {isManager ? "Yeni bir etkinlik oluşturarak kulüp takvimini başlatabilirsin." : "Yönetim yeni bir etkinlik oluşturduğunda burada görünecek."}
                      </p>
                    </div>
                  )}
                </section>
              )}

              {activeTab === "members" && (
                <>
                  {managers.length > 0 && (
                    <section className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                      <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
                        <Crown size={20} className="text-yellow-500" />
                        Yönetim Kadrosu
                      </h2>
                      <div className="grid gap-3 md:grid-cols-2">
                        {managers.map((member) => (
                          <div key={member.id} className="flex min-w-0 items-center gap-4 rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                            <Avatar user={member.user} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-bold">{member.user.name || "İsimsiz kullanıcı"}</p>
                              <span className={`mt-1 inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-xs font-bold ${roleColors[member.role]}`}>
                                <RoleIcon role={member.role} />
                                {roleLabels[member.role]}
                              </span>
                            </div>
                            <span className="text-sm font-bold text-yellow-600 dark:text-yellow-300">{member.points}</span>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  <section className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                    <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                      <div>
                        <h2 className="text-xl font-bold">Üyeler</h2>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">{filteredMembers.length} üye listeleniyor</p>
                      </div>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="relative">
                          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                          <input
                            value={memberQuery}
                            onChange={(event) => setMemberQuery(event.target.value)}
                            placeholder="Üye ara..."
                            className="w-full rounded-xl border-2 border-black/5 bg-black/5 py-2.5 pl-10 pr-3 text-sm outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                          />
                        </div>
                        <div className="flex rounded-xl bg-black/5 p-1 dark:bg-white/10">
                          {[
                            { key: "all", label: "Tümü" },
                            { key: "managers", label: "Yöneticiler" },
                            { key: "members", label: "Üyeler" },
                          ].map((filter) => (
                            <button
                              key={filter.key}
                              onClick={() => setMemberFilter(filter.key as MemberFilter)}
                              className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                                memberFilter === filter.key ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "text-neutral-500"
                              }`}
                            >
                              {filter.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {filteredMembers.length > 0 ? (
                      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {filteredMembers.map((member) => (
                          <Link key={member.id} href={`/kullanicilar/${member.user.id}`} className="rounded-2xl bg-black/5 p-4 transition-all hover:scale-[1.02] hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10">
                            <div className="flex min-w-0 items-center gap-3">
                              <Avatar user={member.user} />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-bold">{member.user.name || "İsimsiz kullanıcı"}</p>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                                  <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-bold ${roleColors[member.role]}`}>
                                    <RoleIcon role={member.role} size={12} />
                                    {roleLabels[member.role]}
                                  </span>
                                  <span>{member.points} puan</span>
                                </div>
                              </div>
                            </div>
                            <p className="mt-3 text-xs text-neutral-500">Katılım: {formatDate(member.joinedAt)}</p>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border-2 border-dashed border-black/10 py-12 text-center text-sm text-neutral-500 dark:border-white/10">
                        Arama kriterlerine uygun üye bulunamadı.
                      </div>
                    )}
                  </section>
                </>
              )}

              {activeTab === "info" && (
                <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
                  <div className="flex flex-col gap-6">
                    <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                      <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
                        <FileText size={20} className="text-blue-500" />
                        Kulüp Açıklaması
                      </h2>
                      <p className="whitespace-pre-wrap text-sm leading-6 text-neutral-700 dark:text-neutral-300">{club.description}</p>
                    </div>

                    <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                      <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
                        <Info size={20} className="text-emerald-500" />
                        Kurallar
                      </h2>
                      {club.rules ? (
                        <div className="whitespace-pre-wrap text-sm leading-6 text-neutral-700 dark:text-neutral-300">{club.rules}</div>
                      ) : (
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">Bu kulüp için henüz kural eklenmemiş.</p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                    <h2 className="mb-4 text-xl font-bold">Kulüp Bilgileri</h2>
                    <div className="flex flex-col gap-3 text-sm">
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-black/5 p-3 dark:bg-white/5">
                        <span className="text-neutral-500">Kuruluş</span>
                        <span className="text-right font-bold">{formatDate(club.createdAt)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-black/5 p-3 dark:bg-white/5">
                        <span className="text-neutral-500">Gizlilik</span>
                        <span className="text-right font-bold">{getPrivacyLabel(club.privacy)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-black/5 p-3 dark:bg-white/5">
                        <span className="text-neutral-500">Kapasite</span>
                        <span className="text-right font-bold">{club.capacity}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-black/5 p-3 dark:bg-white/5">
                        <span className="text-neutral-500">Kategori</span>
                        <span className="text-right font-bold">{club.category || "Genel"}</span>
                      </div>
                    </div>

                    <h3 className="mb-3 mt-6 text-base font-bold">Yönetim</h3>
                    <div className="flex flex-col gap-3">
                      <div className="flex min-w-0 items-center gap-3 rounded-xl bg-black/5 p-3 dark:bg-white/5">
                        <Avatar user={club.owner} className="h-10 w-10 rounded-xl" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{club.owner.name || "İsimsiz kullanıcı"}</p>
                          <p className="text-xs text-yellow-600 dark:text-yellow-300">Başkan</p>
                        </div>
                      </div>
                      {club.vicePresident && (
                        <div className="flex min-w-0 items-center gap-3 rounded-xl bg-black/5 p-3 dark:bg-white/5">
                          <Avatar user={club.vicePresident} className="h-10 w-10 rounded-xl" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">{club.vicePresident.name || "İsimsiz kullanıcı"}</p>
                            <p className="text-xs text-blue-600 dark:text-blue-300">Başkan Yardımcısı</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              )}
            </div>
          </main>

          <aside className="hidden min-w-0 shrink-0 lg:block lg:w-72 2xl:w-80">
            <div className="sticky top-6 flex flex-col gap-4">
              <UserStatusPanel data={data} />

              <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5">
                <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
                  <MessageSquare size={18} className="text-blue-500" />
                  Duyurular
                </h2>
                <div className="rounded-2xl border-2 border-dashed border-black/10 bg-black/5 p-3 text-sm dark:border-white/10 dark:bg-white/5">
                  <p className="font-bold">Henüz duyuru yok</p>
                  <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Yönetim duyuruları burada görünecek.</p>
                </div>
              </div>

              <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 shadow-lg shadow-black/5 dark:border-white/5 dark:bg-white/5">
                <h2 className="mb-3 text-base font-bold">Öne Çıkan Üyeler</h2>
                <div className="flex flex-col gap-2">
                  {club.members.slice(0, 5).map((member) => (
                    <Link key={member.id} href={`/kullanicilar/${member.user.id}`} className="flex min-w-0 items-center gap-3 rounded-xl bg-black/5 p-3 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10">
                      <Avatar user={member.user} className="h-10 w-10 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{member.user.name || "İsimsiz kullanıcı"}</p>
                        <p className="text-xs text-neutral-500">{member.points} puan</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
                <div className="mb-2 flex items-center gap-2 font-bold">
                  <Award size={18} />
                  Kulüp Rozeti
                </div>
                <p>{clubRank.label} seviye kulüp rozeti ana sayfada sergilenir.</p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <AnimatePresence>
        {createEventOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!creatingEvent) setCreateEventOpen(false);
            }}
          >
            <motion.form
              onSubmit={handleCreateEvent}
              className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-black/10 bg-white shadow-2xl shadow-black/25 dark:border-white/10 dark:bg-neutral-950"
              initial={{ opacity: 0, scale: 0.96, y: 26 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 18 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="h-1.5 bg-emerald-500" />
              <button
                type="button"
                onClick={() => setCreateEventOpen(false)}
                disabled={creatingEvent}
                aria-label="Modalı kapat"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 transition-colors hover:bg-black/10 hover:text-neutral-900 disabled:opacity-50 dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-white/15 dark:hover:text-white"
              >
                <X size={18} />
              </button>

              <div className="px-5 pb-5 pt-6 sm:px-6 sm:pb-6">
                <div className="mb-6 flex items-start gap-4 pr-10">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 ring-8 ring-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/5">
                    <Calendar size={23} />
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Kulüp takvimi</p>
                    <h2 className="text-2xl font-bold leading-tight text-neutral-950 dark:text-white">Etkinlik oluştur</h2>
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
                    <span className="mb-2 block text-sm font-bold">Etkinlik adı</span>
                    <input
                      value={eventForm.title}
                      onChange={(event) => setEventForm((current) => ({ ...current, title: event.target.value }))}
                      required
                      maxLength={120}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-emerald-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Etkinlik türü</span>
                    <select
                      value={eventForm.type}
                      onChange={(event) => setEventForm((current) => ({ ...current, type: event.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-emerald-500/50 dark:border-white/10 dark:bg-black/20"
                    >
                      {eventTypeOptions.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Konum tipi</span>
                    <select
                      value={eventForm.locationType}
                      onChange={(event) => setEventForm((current) => ({ ...current, locationType: event.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-emerald-500/50 dark:border-white/10 dark:bg-black/20"
                    >
                      <option value="online">Online</option>
                      <option value="physical">Fiziksel</option>
                    </select>
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Başlangıç</span>
                    <input
                      type="datetime-local"
                      value={eventForm.startsAt}
                      onChange={(event) => setEventForm((current) => ({ ...current, startsAt: event.target.value }))}
                      required
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-emerald-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Bitiş</span>
                    <input
                      type="datetime-local"
                      value={eventForm.endsAt}
                      onChange={(event) => setEventForm((current) => ({ ...current, endsAt: event.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-emerald-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Konum / bağlantı</span>
                    <input
                      value={eventForm.location}
                      onChange={(event) => setEventForm((current) => ({ ...current, location: event.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-emerald-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Kontenjan</span>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={eventForm.capacity}
                      onChange={(event) => setEventForm((current) => ({ ...current, capacity: event.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-emerald-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label className="sm:col-span-2">
                    <span className="mb-2 block text-sm font-bold">Açıklama</span>
                    <textarea
                      value={eventForm.description}
                      onChange={(event) => setEventForm((current) => ({ ...current, description: event.target.value }))}
                      rows={4}
                      className="w-full resize-none rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm leading-6 outline-none transition-colors focus:border-emerald-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setCreateEventOpen(false)}
                    disabled={creatingEvent}
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-black/5 px-5 text-sm font-bold text-neutral-700 transition-colors hover:bg-black/10 disabled:opacity-60 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    disabled={creatingEvent}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
                  >
                    {creatingEvent && <Loader2 size={17} className="animate-spin" />}
                    Oluştur
                  </button>
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {leaveModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!leaving) setLeaveModal(null);
            }}
          >
            <motion.div
              className="w-full max-w-md rounded-3xl border-2 border-black/10 bg-white/50 dark:bg-black/50 p-6 shadow-2xl shadow-black/20 dark:border-white/10"
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-5 flex items-start gap-4">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                  leaveModal.type === "confirm"
                    ? "bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300"
                    : "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                }`}>
                  {leaveModal.type === "confirm" ? <LogOut size={22} /> : <AlertTriangle size={22} />}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold">
                    {leaveModal.type === "confirm" && leaveModal.step === 1 && "Kulüpten ayrıl"}
                    {leaveModal.type === "confirm" && leaveModal.step === 2 && "Başkanlık devredilecek"}
                    {leaveModal.type === "blocked" && "İşlem yapılamaz"}
                    {leaveModal.type === "error" && "İşlem başarısız"}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                    {leaveModal.type === "confirm" && leaveModal.step === 1 &&
                      `${club.name} kulübünden ayrılmak üzeresin. Ayrıldıktan sonra kulüp detaylarına erişimin kapanır.`}
                    {leaveModal.type === "confirm" && leaveModal.step === 2 &&
                      `${club.vicePresident?.name || "Başkan yardımcısı"} otomatik olarak yeni başkan yapılacak. Bu işlem geri alınamaz.`}
                    {leaveModal.type !== "confirm" && leaveModal.message}
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                {leaveModal.type === "confirm" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setLeaveModal(null)}
                      disabled={leaving}
                      className="rounded-xl bg-black/5 px-4 py-2.5 text-sm font-bold transition-colors hover:bg-black/10 disabled:opacity-60 dark:bg-white/10 dark:hover:bg-white/15"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmLeave}
                      disabled={leaving}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-700 disabled:cursor-wait disabled:opacity-60"
                    >
                      {leaving && <Loader2 size={17} className="animate-spin" />}
                      {data.userRole === "PRESIDENT" && leaveModal.step === 1 ? "Devam Et" : "Onayla ve Ayrıl"}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setLeaveModal(null)}
                    className="rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                  >
                    Tamam
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
