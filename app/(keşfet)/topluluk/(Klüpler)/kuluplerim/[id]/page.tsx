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
  Pencil,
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
  User,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { LoginRequired } from "@/components/community/LoginRequired";
import { AnimatePresence, motion } from "framer-motion";
import { ClubChatRoom } from "@/components/clubs/ClubChatRoom";
import { ClubLibraryPanel, ClubLibrarySidebar, type ClubLibraryWork } from "@/components/clubs/ClubLibraryPanel";
import { useToast } from "@/components/ui/use-toast";

type Role = "PRESIDENT" | "VICE_PRESIDENT" | "MODERATOR" | "MEMBER";
type ActiveTab = "overview" | "chat" | "events" | "members" | "library" | "info" | "announcements" | "leaderboard";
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
  createdAt?: string;
  updatedAt?: string;
  creator: UserSummary;
  participantUsers?: Array<UserSummary & { joinedAt?: string }>;
}

interface ClubAnnouncementItem {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt?: string;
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
  { key: "chat", label: "Sohbet Odası", icon: MessageSquare, enabled: true },
  { key: "events", label: "Etkinlikler", icon: Calendar, enabled: true },
  { key: "members", label: "Üyeler", icon: Users, enabled: true },
  { key: "library", label: "Kütüphane", icon: Library, enabled: true },
  { key: "leaderboard", label: "Liderlik Tablosu", icon: Trophy, enabled: true },
  { key: "info", label: "Kurallar & Bilgi", icon: Info, enabled: true },
] as const;

const eventTypeOptions = ["Okuma Kulübü", "Şiir Akşamı", "Yazarlık Atölyesi", "Kitap Tartışması", "Yarışma"];

const eventStatusLabels: Record<ClubEventItem["status"], string> = {
  upcoming: "Yaklaşan",
  ongoing: "Şu Anda Partileniyor",
  completed: "Tamamlandı",
};

const eventStatusColors: Record<ClubEventItem["status"], string> = {
  upcoming: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  ongoing: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/30 font-bold",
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

function formatPointValue(value?: number | null) {
  return (value || 0).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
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
    <div className="min-w-0 rounded-3xl border-2 border-black/5 bg-black/5 p-4  dark:border-white/5 dark:bg-white/5">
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

function SlidingText({ text, className = "" }: { text: string; className?: string }) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const textRef = React.useRef<HTMLSpanElement>(null);
  const [distance, setDistance] = React.useState(0);

  React.useEffect(() => {
    const container = containerRef.current;
    const textEl = textRef.current;
    if (!container || !textEl) return;

    const checkOverflow = () => {
      const scrollWidth = textEl.scrollWidth;
      const clientWidth = container.clientWidth;
      if (scrollWidth > clientWidth) {
        setDistance(clientWidth - scrollWidth);
      } else {
        setDistance(0);
      }
    };

    const timer = setTimeout(checkOverflow, 50);
    window.addEventListener("resize", checkOverflow);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", checkOverflow);
    };
  }, [text]);

  const shouldAnimate = distance < 0;

  return (
    <div
      ref={containerRef}
      className="overflow-hidden w-full flex items-center"
      style={{
        maskImage: shouldAnimate ? 'linear-gradient(to right, transparent, white 8px, white calc(100% - 8px), transparent)' : undefined,
        WebkitMaskImage: shouldAnimate ? 'linear-gradient(to right, transparent, white 8px, white calc(100% - 8px), transparent)' : undefined,
      }}
    >
      <span
        ref={textRef}
        className={`inline-block whitespace-nowrap ${className}`}
        style={
          shouldAnimate
            ? ({
                transform: 'translateX(0)',
                animation: `slide-back-forth ${Math.max(6, -distance * 0.04)}s linear infinite alternate`,
                "--slide-distance": `${distance}px`,
              } as React.CSSProperties)
            : undefined
        }
      >
        {text}
      </span>
      <style>{`
        @keyframes slide-back-forth {
          0%, 15% {
            transform: translateX(0);
          }
          85%, 100% {
            transform: translateX(var(--slide-distance, 0px));
          }
        }
      `}</style>
    </div>
  );
}

function UserStatusPanel({ data, compact = false }: { data: ClubResponse; compact?: boolean }) {
  const rank = getRank(data.userPoints || 0);
  const progress = rank.nextAt ? Math.min(100, Math.round(((data.userPoints || 0) / rank.nextAt) * 100)) : 100;

  return (
    <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4  dark:border-white/5 dark:bg-white/5">
      <div className="mb-4 flex items-center gap-2">
        <UserCircle2 size={20} className="text-blue-500" />
        <h2 className="text-md font-bold">Kişisel Durum</h2>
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
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const clubId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [data, setData] = React.useState<ClubResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<{ message: string; status?: number } | null>(null);
  const [activeTab, setActiveTab] = React.useState<ActiveTab>(() => {
    const tabParam = searchParams.get("tab") as ActiveTab | null;
    const validTabs: ActiveTab[] = ["overview", "chat", "events", "members", "library", "info", "announcements", "leaderboard"];
    return tabParam && validTabs.includes(tabParam) ? tabParam : "overview";
  });

  React.useEffect(() => {
    const tabParam = searchParams.get("tab") as ActiveTab | null;
    const validTabs: ActiveTab[] = ["overview", "chat", "events", "members", "library", "info", "announcements", "leaderboard"];
    if (tabParam && validTabs.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const [memberQuery, setMemberQuery] = React.useState("");
  const [memberFilter, setMemberFilter] = React.useState<MemberFilter>("all");
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  const [leaveModal, setLeaveModal] = React.useState<LeaveModalState | null>(null);
  const [events, setEvents] = React.useState<ClubEventItem[]>([]);
  const [eventsLoading, setEventsLoading] = React.useState(false);
  const [eventsError, setEventsError] = React.useState<string | null>(null);
  const [eventFilter, setEventFilter] = React.useState<EventFilter>("upcoming");
  const [eventSearchTerm, setEventSearchTerm] = React.useState("");
  const [eventActiveSearch, setEventActiveSearch] = React.useState("");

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
  const [eventActionId, setEventActionId] = React.useState<string | null>(null);
  const [createEventOpen, setCreateEventOpen] = React.useState(false);
  const [editingEvent, setEditingEvent] = React.useState<ClubEventItem | null>(null);
  const [selectedEvent, setSelectedEvent] = React.useState<ClubEventItem | null>(null);
  const [creatingEvent, setCreatingEvent] = React.useState(false);
  const [eventFormError, setEventFormError] = React.useState<string | null>(null);
  const [eventForm, setEventForm] = React.useState(getEmptyEventForm);
  const [announcements, setAnnouncements] = React.useState<ClubAnnouncementItem[]>([]);
  const [announcementsLoading, setAnnouncementsLoading] = React.useState(false);
  const [announcementsError, setAnnouncementsError] = React.useState<string | null>(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = React.useState<ClubAnnouncementItem | null>(null);
  const [libraryWorks, setLibraryWorks] = React.useState<ClubLibraryWork[]>([]);
  const [libraryLoading, setLibraryLoading] = React.useState(false);
  const [libraryError, setLibraryError] = React.useState<string | null>(null);

  React.useEffect(() => {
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
        if (!cancelled) {
          const message = err.message || "Bir hata oluştu.";
          setError({ message, status: err.status });
          toast({
            title: "Kulüp yüklenemedi",
            description: message,
            variant: "destructive",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clubId, router, status, toast]);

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
      const message = err instanceof Error ? err.message : "Etkinlikler yüklenemedi.";
      setEventsError(message);
      toast({
        title: "Etkinlikler yüklenemedi",
        description: message,
        variant: "destructive",
      });
    } finally {
      setEventsLoading(false);
    }
  }, [clubId, status, toast]);

  React.useEffect(() => {
    if (data?.club?.id) {
      fetchEvents();
    }
  }, [data?.club?.id, fetchEvents]);

  const fetchAnnouncements = React.useCallback(async () => {
    if (status !== "authenticated" || !clubId) return;

    setAnnouncementsLoading(true);
    setAnnouncementsError(null);

    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(clubId)}/announcements`);
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Duyurular yüklenemedi.");
      }

      setAnnouncements(payload.announcements || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Duyurular yüklenemedi.";
      setAnnouncementsError(message);
      toast({
        title: "Duyurular yüklenemedi",
        description: message,
        variant: "destructive",
      });
    } finally {
      setAnnouncementsLoading(false);
    }
  }, [clubId, status, toast]);

  React.useEffect(() => {
    if (data?.club?.id) {
      fetchAnnouncements();
    }
  }, [data?.club?.id, fetchAnnouncements]);

  const fetchLibrary = React.useCallback(async () => {
    if (status !== "authenticated" || !clubId) return;

    setLibraryLoading(true);
    setLibraryError(null);

    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(clubId)}/library`);
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Kütüphane yüklenemedi.");
      }

      setLibraryWorks(payload.works || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Kütüphane yüklenemedi.";
      setLibraryError(message);
      toast({
        title: "Kütüphane yüklenemedi",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLibraryLoading(false);
    }
  }, [clubId, status, toast]);

  React.useEffect(() => {
    if (data?.club?.id) {
      fetchLibrary();
    }
  }, [data?.club?.id, fetchLibrary]);

  const club = data?.club;
  const isManager = data?.userRole === "PRESIDENT" || data?.userRole === "VICE_PRESIDENT";
  const showLeaveClub = !!data?.userRole;
  const clubRank = getRank(club?.points ?? 0);
  const activeNavLabel = activeTab === "announcements" ? "Duyurular" : navItems.find((item) => item.key === activeTab)?.label || "Kulüp Menüsü";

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

  const leaderboardMembers = React.useMemo(() => {
    if (!club) return [];
    return [...club.members].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime();
    });
  }, [club]);

  const topLeaderboardMembers = leaderboardMembers.slice(0, 3);
  const currentUserId = session?.user?.id;
  const currentUser = React.useMemo(
    () =>
      currentUserId
        ? {
            id: currentUserId,
            name: session?.user?.name ?? null,
            image: session?.user?.image ?? null,
          }
        : null,
    [currentUserId, session?.user?.image, session?.user?.name]
  );
  const currentMemberRank = React.useMemo(() => {
    if (!currentUserId) return null;
    const index = leaderboardMembers.findIndex((member) => member.user.id === currentUserId);
    if (index === -1) return null;
    return { rank: index + 1, member: leaderboardMembers[index] };
  }, [currentUserId, leaderboardMembers]);

  const activeEvents = React.useMemo(() => {
    return events.filter((event) => event.status !== "completed");
  }, [events]);

  const upcomingEvents = React.useMemo(() => {
    return events
      .filter((event) => event.status === "upcoming" || event.status === "ongoing")
      .sort((a, b) => {
        if (a.status === "ongoing" && b.status !== "ongoing") return -1;
        if (b.status === "ongoing" && a.status !== "ongoing") return 1;
        return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
      });
  }, [events]);

  const filteredEvents = React.useMemo(() => {
    const normalized = eventActiveSearch.trim().toLowerCase();
    const matchesSearch = (event: ClubEventItem) => {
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
        return new Date(b.createdAt || b.startsAt).getTime() - new Date(a.createdAt || a.startsAt).getTime();
      });
  }, [eventFilter, events, upcomingEvents, eventActiveSearch]);

  const eventParticipantLeaders = React.useMemo(() => {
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
        label: `${event.title} etkinliği oluşturuldu.`,
        time: event.createdAt,
        user: event.creator,
        icon: Calendar,
      });

      event.participantUsers?.forEach((user) => {
        items.push({
          id: `joined-${event.id}-${user.id}-${user.joinedAt || ""}`,
          label: `${user.name || "Bir üye"} ${event.title} etkinliğine katıldı.`,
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

  const handleLeaveClub = async () => {
    if (!club || leaving) return;

    const isPresident = data?.userRole === "PRESIDENT";

    if (isPresident && !club.vicePresident) {
      setLeaveModal({
        type: "blocked",
        message: "Başkan olarak ayrılmak için önce bir başkan yardımcısı ataman gerekir.",
      });
      toast({
        title: "Kulüpten çıkılamaz",
        description: "Başkan olarak ayrılmak için önce bir başkan yardımcısı ataman gerekir.",
        variant: "destructive",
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

      toast({
        title: "Kulüpten ayrıldın",
        description: `${club.name} üyeliğin kapatıldı.`,
      });
      router.push("/topluluk/kuluplerim");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Kulüpten ayrılırken bir hata oluştu.";
      setLeaveModal({
        type: "error",
        message,
      });
      toast({
        title: "Kulüpten çıkılamadı",
        description: message,
        variant: "destructive",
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

  const openCreateEventModal = () => {
    setEditingEvent(null);
    setEventForm(getEmptyEventForm());
    setEventFormError(null);
    setCreateEventOpen(true);
  };

  const openEditEventModal = (event: ClubEventItem) => {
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

  const handleCreateEvent = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!club || creatingEvent) return;

    setCreatingEvent(true);
    setEventFormError(null);

    try {
      const url = editingEvent
        ? `/api/clubs/${encodeURIComponent(club.id)}/events/${encodeURIComponent(editingEvent.id)}`
        : `/api/clubs/${encodeURIComponent(club.id)}/events`;
      const res = await fetch(url, {
        method: editingEvent ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventForm),
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Etkinlik oluşturulamadı.");
      }

      setEvents((current) => {
        const next = editingEvent
          ? current.map((item) => (item.id === editingEvent.id ? payload.event : item))
          : [...current, payload.event];

        return next.sort((a, b) => new Date(b.createdAt || b.startsAt).getTime() - new Date(a.createdAt || a.startsAt).getTime());
      });
      if (editingEvent && selectedEvent?.id === editingEvent.id) {
        setSelectedEvent(payload.event);
      }
      if (payload.event?.status === "completed") {
        setEventFilter("completed");
      } else if (payload.event?.status === "ongoing") {
        setEventFilter("upcoming");
      }
      setCreateEventOpen(false);
      setEditingEvent(null);
      setEventForm(getEmptyEventForm());
      toast({
        title: editingEvent ? "Etkinlik güncellendi" : "Etkinlik oluşturuldu",
        description: `${payload.event?.title || "Etkinlik"} kulüp takvimine işlendi.`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : editingEvent ? "Etkinlik güncellenemedi." : "Etkinlik oluşturulamadı.";
      setEventFormError(message);
      toast({
        title: editingEvent ? "Etkinlik güncellenemedi" : "Etkinlik oluşturulamadı",
        description: message,
        variant: "destructive",
      });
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
      if (selectedEvent?.id === eventId) {
        setSelectedEvent(payload.event);
      }
      setData((current) => {
        if (!current) return current;

        const userPointsDelta = typeof payload.userPointsDelta === "number" ? payload.userPointsDelta : 0;
        const clubPointsDelta = typeof payload.clubPointsDelta === "number" ? payload.clubPointsDelta : 0;

        return {
          ...current,
          userPoints: current.userPoints + userPointsDelta,
          club: {
            ...current.club,
            points: current.club.points + userPointsDelta + clubPointsDelta,
          },
        };
      });
      const userPointsDelta = typeof payload.userPointsDelta === "number" ? payload.userPointsDelta : 0;
      const clubPointsDelta = typeof payload.clubPointsDelta === "number" ? payload.clubPointsDelta : 0;
      const pointText =
        userPointsDelta || clubPointsDelta
          ? `Senin puanın ${userPointsDelta >= 0 ? "+" : ""}${formatPointValue(userPointsDelta)}, kulüp puanı ${
              clubPointsDelta >= 0 ? "+" : ""
            }${formatPointValue(clubPointsDelta)}.`
          : undefined;
      toast({
        title: action === "join" ? "Etkinliğe katıldın" : "Katılım iptal edildi",
        description: pointText,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Katılım güncellenemedi.";
      setEventsError(message);
      toast({
        title: "Katılım güncellenemedi",
        description: message,
        variant: "destructive",
      });
    } finally {
      setEventActionId(null);
    }
  };

  const handleCancelEvent = async (eventId: string) => {
    if (!club || eventActionId) return;

    setEventActionId(eventId);
    setEventsError(null);

    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/events/${encodeURIComponent(eventId)}`, {
        method: "DELETE",
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Etkinlik iptal edilemedi.");
      }

      setEvents((current) => current.filter((item) => item.id !== eventId));
      if (selectedEvent?.id === eventId) {
        setSelectedEvent(null);
      }
      toast({
        title: "Etkinlik iptal edildi",
        description: "Etkinlik kulüp takviminden kaldırıldı.",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Etkinlik iptal edilemedi.";
      setEventsError(message);
      toast({
        title: "Etkinlik iptal edilemedi",
        description: message,
        variant: "destructive",
      });
    } finally {
      setEventActionId(null);
    }
  };

  const handleStartEvent = async (eventId: string) => {
    if (!club || eventActionId) return;

    setEventActionId(eventId);
    setEventsError(null);

    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/events/${encodeURIComponent(eventId)}`, {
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
        description: `${payload.event?.title || "Etkinlik"} şu anda partileniyor. Kulüp üyelerine bildirim gönderildi!`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Etkinlik başlatılamadı.";
      setEventsError(message);
      toast({
        title: "Etkinlik başlatılamadı",
        description: message,
        variant: "destructive",
      });
    } finally {
      setEventActionId(null);
    }
  };

  const handleFinishEvent = async (eventId: string) => {
    if (!club || eventActionId) return;

    setEventActionId(eventId);
    setEventsError(null);

    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/events/${encodeURIComponent(eventId)}`, {
        method: "PATCH",
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Etkinlik bitirilemedi.");
      }

      setEvents((current) => current.map((item) => (item.id === eventId ? payload.event : item)));
      if (selectedEvent?.id === eventId) {
        setSelectedEvent(payload.event);
      }
      toast({
        title: "Etkinlik tamamlandı",
        description: `${payload.event?.title || "Etkinlik"} tamamlandı olarak işaretlendi.`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Etkinlik bitirilemedi.";
      setEventsError(message);
      toast({
        title: "Etkinlik bitirilemedi",
        description: message,
        variant: "destructive",
      });
    } finally {
      setEventActionId(null);
    }
  };

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <LoginRequired
        title="Kulübe Erişmek İçin Giriş Yapmalısın"
        description="Bu kulübün detaylarına, sohbete, etkinliklere ve kütüphanesine erişmek için bir hesaba ihtiyacın var."
      />
    );
  }

  if (loading) {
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
        <header className="overflow-hidden rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5">
          <div className="p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-900">
                  {club.logo ? <img src={club.logo} alt={club.name} className="h-full w-full object-cover" /> : <Users size={36} />}
                </div>

                <div className="min-w-0">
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
            className="flex w-full items-center justify-between rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm font-bold dark:border-white/5 dark:bg-white/5"
          >
            <span className="flex items-center gap-2">
              {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
              {activeNavLabel}
            </span>
            <ChevronRight size={16} className={`transition-transform ${mobileNavOpen ? "rotate-90" : ""}`} />
          </button>

          {mobileNavOpen && (
            <div className="mt-3 rounded-3xl border-2 border-black/5 bg-black/5 p-3 dark:border-white/5 dark:bg-white/5">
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
                <Link href="/topluluk/kuluplerim" className="flex items-center gap-2 rounded-2xl bg-black/5 px-3 py-3 text-sm font-semibold hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10 transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                  <Users size={17} />
                  Kulüplerime Dön
                </Link>
                <Link href="/topluluk/kulupler" className="flex items-center gap-2 rounded-2xl bg-black/5 px-3 py-3 text-sm font-semibold hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10 transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                  <Compass size={17} />
                  Kulüp Keşfet
                </Link>
                {isManager && (
                  <Link href={`/topluluk/kuluplerim/yonet/${club.id}`} className="flex items-center gap-2 rounded-2xl bg-neutral-900 px-3 py-3 transition-all text-sm font-bold text-white hover:scale-[1.02] active:scale-95 dark:bg-white dark:text-neutral-900">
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
              <nav className="grid gap-2 rounded-3xl border-2 border-black/5 bg-black/5 p-3 dark:border-white/5 dark:bg-white/5 sm:grid-cols-2 lg:grid-cols-1">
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

              <div className="mt-4 hidden rounded-3xl border-2 border-black/5 bg-black/5 p-3 dark:border-white/5 dark:bg-white/5 lg:block">
                <Link href="/topluluk/kuluplerim" className="flex items-center gap-2 mb-2 rounded-2xl px-3 py-3 text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/10 transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                  <Users size={17} />
                  Kulüplerime Dön
                </Link>
                <Link href="/topluluk/kulupler" className="flex items-center gap-2 mb-2 rounded-2xl px-3 py-3 text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/10 transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                  <Compass size={17} />
                  Kulüp Keşfet
                </Link>
                {isManager && (
                  <Link href={`/topluluk/kuluplerim/yonet/${club.id}`} className="flex items-center gap-2 mb-2 rounded-2xl bg-neutral-900 px-3 py-3 transition-all text-sm font-bold text-white hover:scale-[1.02] active:scale-95 dark:bg-white dark:text-neutral-900">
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

          <div className="w-full min-w-0 lg:flex-1 lg:basis-0">
            <div className="lg:hidden max-md:mb-4">
              <UserStatusPanel data={data} compact />
            </div>

            <div className="flex flex-col gap-4 lg:mt-0 lg:gap-6">
              {activeTab === "chat" && currentUser && (
                <ClubChatRoom
                  club={club}
                  currentUser={currentUser}
                  userRole={data.userRole}
                  nextEvent={nextEvent}
                />
              )}

              {activeTab === "overview" && (
                <>
                  <section className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6">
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
                        <button onClick={() => setActiveTab("members")} className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white transition-all hover:bg-blue-700 hover:scale-105 active:scale-95 shadow-xs">
                          <Users size={17} />
                          Üyelere Bak
                        </button>
                        <button onClick={() => setActiveTab("info")} className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-black/5 px-4 py-2.5 text-xs sm:text-sm font-bold text-neutral-700 dark:text-neutral-300 dark:bg-white/5 transition-all hover:scale-105 active:scale-95">
                          <Info size={17} />
                          Bilgi
                        </button>
                      </div>
                    </div>
                  </section>

                  <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard icon={Users} label="Toplam Üye" value={club._count.members.toLocaleString("tr-TR")} tone="bg-violet-500/20 text-violet-700 dark:text-violet-200" />
                    <StatCard icon={Trophy} label="Kulüp Puanı" value={club.points.toLocaleString("tr-TR")} tone="bg-blue-500/20 text-blue-700 dark:text-blue-200" />
                    <StatCard icon={Star} label="Senin Puanın" value={(data.userPoints || 0).toLocaleString("tr-TR")} tone="bg-orange-500/20 text-orange-700 dark:text-orange-200" />
                    <StatCard icon={Calendar} label="Aktif Etkinlik" value={activeEvents.length.toLocaleString("tr-TR")} tone="bg-neutral-500/20 text-neutral-700 dark:text-neutral-200" />
                  </section>

                  <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
                    <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6 overflow-hidden">
                      <h3 className="mb-4 flex items-center gap-2 text-xl font-bold">
                        <Clock size={20} className="text-blue-500" />
                        Son Aktiviteler
                      </h3>
                      <div className="max-h-[26rem] overflow-y-auto pr-2">
                        <div className="flex flex-col gap-3">
                        <div className="rounded-2xl bg-black/5 p-4 text-sm dark:bg-white/5 break-words overflow-hidden">
                          <SlidingText text={`${club.name} kulübü kuruldu.`} className="font-semibold" />
                          <p className="text-xs text-neutral-500 mt-1">{formatDate(club.createdAt, true)}</p>
                        </div>
                        <div className="rounded-2xl bg-black/5 p-4 text-sm dark:bg-white/5 break-words overflow-hidden">
                          <SlidingText text={`${club.owner.name || "Kulüp başkanı"} kulübü yönetiyor.`} className="font-semibold" />
                          <p className="text-xs text-neutral-500 mt-1">Başkan</p>
                        </div>
                        {club.vicePresident && (
                          <div className="rounded-2xl bg-black/5 p-4 text-sm dark:bg-white/5 break-words overflow-hidden">
                            <SlidingText text={`${club.vicePresident.name || "Başkan yardımcısı"} yönetim kadrosunda.`} className="font-semibold" />
                            <p className="text-xs text-neutral-500 mt-1">Başkan Yardımcısı</p>
                          </div>
                        )}
                        {eventActivityFeed.slice(0, 4).map((item) => {
                          const Icon = item.icon;

                          return (
                            <div key={item.id} className="flex min-w-0 items-center gap-3 rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                              {item.user ? (
                                <Avatar user={item.user} className="h-9 w-9 rounded-xl" />
                              ) : (
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                                  <Icon size={17} />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <SlidingText text={item.label} className="text-sm font-semibold" />
                                {item.time && <p className="text-xs text-neutral-500 mt-1">{formatDate(item.time, true)}</p>}
                              </div>
                            </div>
                          );
                        })}
                        {recentMembers.map((member) => (
                          <div key={member.id} className="flex min-w-0 items-center gap-3 rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                            <Avatar user={member.user} className="h-9 w-9 rounded-xl" />
                            <div className="min-w-0 flex-1">
                              <SlidingText text={`${member.user.name || "İsimsiz kullanıcı"} kulübe katıldı.`} className="text-sm font-semibold" />
                              <p className="text-xs text-neutral-500 mt-1">{formatDate(member.joinedAt)}</p>
                            </div>
                          </div>
                        ))}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                      <h3 className="mb-4 flex items-center gap-2 text-xl font-bold">
                        <Calendar size={20} className="text-blue-500" />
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
                        <div className="flex min-h-60 flex-col items-center justify-center rounded-2xl text-center">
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
                <div className="flex flex-col gap-6 w-full">
                  {/* 1. Etkinlikler Başlığı */}
                  <div className="w-full flex items-start justify-between px-1">
                    <div>
                      <h1 className="text-4xl font-bold">Etkinlikler</h1>
                      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{filteredEvents.length} etkinlik listeleniyor</p>
                    </div>
                    {isManager && (
                      <div>
                        <button
                          type="button"
                          onClick={openCreateEventModal}
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition-all hover:scale-105 active:scale-95 hover:bg-blue-700 whitespace-nowrap"
                        >
                          <Plus size={17} />
                          Etkinlik Oluştur
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 2. Filtreleme Kısmı (Ayrı Bir Kart) */}
                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                      <div className="flex flex-col md:flex-row gap-3 flex-1 min-w-0">
                        <div className="flex dark:bg-white/5 bg-black/5 p-2 items-center rounded-xl w-full px-3 py-2 pl-10 relative">
                          <Search className="w-4 h-4 absolute left-3 text-neutral-400" />
                          <input
                            type="text"
                            placeholder="Etkinlik adı, açıklama, tür veya konumda ara..."
                            className="w-full focus:outline-none bg-transparent transition-all rounded-xl dark:text-white text-neutral-900 text-sm"
                            value={eventSearchTerm}
                            onChange={(event) => setEventSearchTerm(event.target.value)}
                            onKeyDown={handleEventKeyPress}
                            disabled={eventsLoading}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleEventSearch}
                          disabled={eventsLoading}
                          className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 font-medium rounded-xl flex items-center justify-center gap-2 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          Gönder
                        </button>
                        {eventActiveSearch && (
                          <button
                            type="button"
                            onClick={clearEventSearch}
                            disabled={eventsLoading}
                            className="px-4 py-2 text-sm dark:bg-white/5 bg-black/5 font-medium dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                          >
                            Temizle
                          </button>
                        )}
                      </div>

                      <div className="flex rounded-xl bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 shrink-0">
                        {[
                          { key: "upcoming", label: "Yaklaşan" },
                          { key: "all", label: "Tümü" },
                          { key: "completed", label: "Tamamlanan" },
                        ].map((filter) => (
                          <button
                            key={filter.key}
                            type="button"
                            onClick={() => setEventFilter(filter.key as EventFilter)}
                            className={`rounded-lg px-5 py-2.5 text-xs font-bold transition-all whitespace-nowrap hover:scale-105 active:scale-95 active:rounded-3xl ${
                              eventFilter === filter.key
                                ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                                : "dark:text-white"
                            }`}
                          >
                            {filter.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {eventActiveSearch && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-neutral-500">Aktif filtreler:</span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                          Arama: {eventActiveSearch}
                          <button type="button" onClick={clearEventSearch} aria-label="Aramayı temizle" className="rounded-full p-0.5 hover:bg-blue-200 dark:hover:bg-blue-500/20">
                            <X size={12} />
                          </button>
                        </span>
                      </div>
                    )}
                  </div>

                  {eventsError && (
                    <div className="w-full px-1">
                      <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                        <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                        <span>{eventsError}</span>
                      </div>
                    </div>
                  )}

                  <div className="w-full px-1">
                    {eventsLoading ? (
                      <div className="flex flex-col gap-4">
                        {[1, 2, 3].map((item) => (
                          <div key={item} className="h-44 animate-pulse rounded-3xl bg-black/5 dark:bg-white/5" />
                        ))}
                      </div>
                    ) : filteredEvents.length > 0 ? (
                      <div className="flex flex-col gap-4">
                        {filteredEvents.map((event) => {
                        const isBusy = eventActionId === event.id;
                        const isFull = !!event.capacity && event.participantCount >= event.capacity && !event.isJoined;
                        const isParticipationOpen = event.status === "upcoming";
                        const canChangeParticipation = isParticipationOpen && !isFull;
                        const canManageEvent = isManager && event.status !== "completed";
                        const canFinishEvent = isManager && event.status === "ongoing";
                        const canCancelEvent = isManager && event.status === "upcoming";
                        const participationPercent = event.capacity ? Math.min(100, Math.round((event.participantCount / event.capacity) * 100)) : 0;

                        return (
                          <article key={event.id} className={`flex flex-col rounded-3xl border-2 p-5 transition-all ${event.status === "ongoing" ? "border-emerald-500/30 bg-emerald-500/5 dark:border-emerald-500/30 dark:bg-emerald-950/15 shadow-md shadow-emerald-500/5" : "border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5"}`}>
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
                              {event.description ? (
                                <p className="mt-2 line-clamp-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{event.description}</p>
                              ) : (
                                <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Açıklama eklenmemiş.</p>
                              )}
                            </div>

                            <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                              <div className="rounded-2xl border-2 border-black/5 bg-white/70 p-3 dark:border-white/5 dark:bg-black/20">
                                <div className="mb-1 flex items-center gap-2 text-xs font-bold text-neutral-500">
                                  <Clock size={14} />
                                  Zaman
                                </div>
                                <p className="font-semibold">{formatDate(event.startsAt, true)}</p>
                                {event.endsAt && <p className="mt-0.5 text-xs text-neutral-500">Bitiş: {formatDate(event.endsAt, true)}</p>}
                              </div>
                              <div className="rounded-2xl border-2 border-black/5 bg-white/70 p-3 dark:border-white/5 dark:bg-black/20">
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
                                <div className="mt-2 flex flex-row gap-1 w-full">
                                  {/* Dolu bar */}
                                  <div
                                    className="h-2 rounded-full bg-blue-500 transition-all"
                                    style={{ width: `${participationPercent}%` }}
                                  />
                                  {/* Boş bar */}
                                  <div
                                    className="h-2 rounded-full bg-black/10 dark:bg-white/10 transition-all"
                                    style={{ width: `${100 - participationPercent}%` }}
                                  />
                                </div>
                              )}
                            </div>

                            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex min-w-0 items-center gap-2 text-xs text-neutral-500">
                                <Avatar user={event.creator} className="h-8 w-8 rounded-lg" />
                                <span className="truncate">{event.creator.name || "Kulüp yöneticisi"} oluşturdu</span>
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
                                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-100 px-4 text-sm font-bold text-blue-700 transition-all hover:scale-105 active:scale-95 active:rounded-3xl hover:bg-blue-200 disabled:cursor-wait disabled:opacity-60 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
                                    >
                                      <Pencil size={16} />
                                      Düzenle
                                    </button>
                                    {canCancelEvent && (
                                      <button
                                        type="button"
                                        onClick={() => handleCancelEvent(event.id)}
                                        disabled={isBusy}
                                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-100 px-4 text-sm font-bold text-red-700 transition-all hover:scale-105 active:scale-95 active:rounded-3xl hover:bg-red-200 disabled:cursor-wait disabled:opacity-60 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25"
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
                                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-black/5 px-4 text-sm font-bold text-neutral-700 transition-all hover:scale-105 active:scale-95 active:rounded-3xl hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                                >
                                  <Info size={16} />
                                  Detay
                                </button>
                                {event.status === "ongoing" ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => setActiveTab("chat")}
                                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:scale-105 hover:bg-emerald-700 active:scale-95 active:rounded-3xl"
                                    >
                                      🎉 Şu Anda Partileniyor
                                    </button>
                                    {canFinishEvent && (
                                      <button
                                        type="button"
                                        onClick={() => handleFinishEvent(event.id)}
                                        disabled={isBusy}
                                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-neutral-800 px-4 text-sm font-bold text-white transition-all hover:scale-105 active:scale-95 active:rounded-3xl hover:bg-neutral-900 disabled:cursor-wait disabled:opacity-60 dark:bg-white/15 dark:hover:bg-white/20"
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
                                    className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-all hover:scale-105 active:scale-95 active:rounded-3xl disabled:cursor-not-allowed disabled:opacity-60 ${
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
                          </article>
                        );
                        })}
                      </div>
                    ) : (
                      <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl text-center">
                        <Calendar size={38} className="text-neutral-400" />
                        <p className="mt-3 font-bold">{eventFilter === "completed" ? "Tamamlanan etkinlik yok" : "Henüz etkinlik yok"}</p>
                        <p className="mt-1 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
                          {isManager ? "Yeni bir etkinlik oluşturarak kulüp takvimini başlatabilirsin." : "Yönetim yeni bir etkinlik oluşturduğunda burada görünecek."}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "library" && (
                <ClubLibraryPanel
                  clubId={club.id}
                  works={libraryWorks}
                  loading={libraryLoading}
                  error={libraryError}
                  currentUserId={currentUserId}
                  isManager={isManager}
                  onRefresh={fetchLibrary}
                />
              )}

              {activeTab === "members" && (
                <>
                  {managers.length > 0 && (
                    <section className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6">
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

                  <section className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6">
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
                        <div className="flex rounded-xl bg-black/5 p-1 dark:bg-white/5 border-2 border-black/5 dark:border-white/5">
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

              {activeTab === "leaderboard" && (
                <section className="flex flex-col gap-5">
                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="flex items-center gap-2 text-2xl font-bold">
                          <Trophy size={23} className="text-blue-500" />
                          Liderlik Tablosu
                        </h2>
                        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                          Kulüp içi puan sıralaması. Etkinlik katılımları ve kulüp görevleri burada görünür.
                        </p>
                      </div>
                      <div className="rounded-2xl bg-blue-100 px-4 py-3 text-sm font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                        {leaderboardMembers.length} üye
                      </div>
                    </div>
                  </div>

                  {topLeaderboardMembers.length > 0 && (
                    <div className="grid gap-3 md:grid-cols-3">
                      {topLeaderboardMembers.map((member, index) => {
                        const rank = index + 1;
                        const rankTone =
                          rank === 1
                            ? "border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-500/20 dark:bg-yellow-500/10 dark:text-yellow-200"
                            : rank === 2
                              ? "border-neutral-200 bg-neutral-50 text-neutral-800 dark:border-white/10 dark:bg-white/10 dark:text-neutral-200"
                              : "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-200";

                        return (
                          <Link key={member.id} href={`/kullanicilar/${member.user.id}`} className={`rounded-3xl border-2 p-5 transition-all hover:scale-[1.02] ${rankTone}`}>
                            <div className="mb-4 flex items-center justify-between">
                              <span className="text-3xl font-black">#{rank}</span>
                              <Trophy size={24} />
                            </div>
                            <div className="flex min-w-0 items-center gap-3">
                              <Avatar user={member.user} className="h-14 w-14 rounded-2xl" />
                              <div className="min-w-0">
                                <p className="truncate text-lg font-bold">{member.user.name || "İsimsiz kullanıcı"}</p>
                                <p className="text-sm font-semibold">{member.points.toLocaleString("tr-TR")} puan</p>
                              </div>
                            </div>
                            <div className="mt-4 flex flex-wrap gap-2">
                              <span className={`rounded-xl bg-white/70 px-3 py-1 text-xs font-bold dark:bg-black/20 ${getRank(member.points).color}`}>
                                {getRank(member.points).label}
                              </span>
                              <span className={`rounded-xl px-3 py-1 text-xs font-bold ${roleColors[member.role]}`}>
                                {roleLabels[member.role]}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                    <h3 className="mb-4 flex items-center gap-2 text-xl font-bold">
                      <Users size={20} className="text-blue-500" />
                      Tüm Sıralama
                    </h3>

                    {leaderboardMembers.length > 0 ? (
                      <div className="max-h-[34rem] overflow-y-auto pr-2">
                        <div className="flex flex-col gap-2">
                          {leaderboardMembers.map((member, index) => {
                            const rank = index + 1;
                            const rankInfo = getRank(member.points);
                            const isCurrentUser = member.user.id === session?.user?.id;

                            return (
                              <Link
                                key={member.id}
                                href={`/kullanicilar/${member.user.id}`}
                                className={`flex min-w-0 items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-black/10 dark:hover:bg-white/10 ${
                                  isCurrentUser ? "bg-blue-100/80 dark:bg-blue-500/15" : "bg-black/5 dark:bg-white/5"
                                }`}
                              >
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/70 text-sm font-black dark:bg-black/20">
                                  #{rank}
                                </div>
                                <Avatar user={member.user} className="h-11 w-11 rounded-xl" />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-bold">{member.user.name || "İsimsiz kullanıcı"}</p>
                                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                                    <span className={`font-bold ${rankInfo.color}`}>{rankInfo.label}</span>
                                    <span className="text-neutral-500">{roleLabels[member.role]}</span>
                                  </div>
                                </div>
                                <div className="shrink-0 text-right">
                                  <p className="font-black text-blue-600 dark:text-blue-300">{member.points.toLocaleString("tr-TR")}</p>
                                  <p className="text-[11px] text-neutral-500">puan</p>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border-2 border-dashed border-black/10 py-12 text-center text-sm text-neutral-500 dark:border-white/10">
                        Henüz sıralanacak üye yok.
                      </div>
                    )}
                  </div>
                </section>
              )}

              {activeTab === "info" && (
                <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
                  <div className="flex flex-col gap-6">
                    <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                      <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
                        <FileText size={20} className="text-blue-500" />
                        Kulüp Açıklaması
                      </h2>
                      <p className="whitespace-pre-wrap text-sm leading-6 text-neutral-700 dark:text-neutral-300">{club.description}</p>
                    </div>

                    <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6">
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

                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6">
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

              {activeTab === "announcements" && (
                <section className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6">
                  <div className="mb-5">
                    <div>
                      <h2 className="flex items-center gap-2 text-2xl font-bold">
                        <MessageSquare size={22} className="text-blue-500" />
                        Duyuru Detayı
                      </h2>
                      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                        Sağ panelden bir duyuru seçtiğinde detayları burada görünür.
                      </p>
                    </div>
                  </div>

                  {announcementsError && (
                    <div className="mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                      <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                      <span>{announcementsError}</span>
                    </div>
                  )}

                  {announcementsLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map((item) => (
                        <div key={item} className="h-28 animate-pulse rounded-2xl bg-black/5 dark:bg-white/5" />
                      ))}
                    </div>
                  ) : selectedAnnouncement ? (
                    <article className="rounded-2xl bg-white/70 p-5 dark:bg-black/20">
                      <div className="mb-4 flex flex-wrap items-center gap-2">
                        {selectedAnnouncement.isPinned && (
                          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                            Sabit
                          </span>
                        )}
                        <span className="text-xs font-semibold text-neutral-500">{formatDate(selectedAnnouncement.createdAt, true)}</span>
                      </div>
                      <h3 className="break-words text-2xl font-bold leading-tight">{selectedAnnouncement.title}</h3>
                      <div className="mt-4 flex min-w-0 items-center gap-2 text-xs text-neutral-500">
                        <Avatar user={selectedAnnouncement.creator} className="h-8 w-8 rounded-lg" />
                        <span className="truncate">{selectedAnnouncement.creator.name || "Kulüp yöneticisi"} yayınladı</span>
                      </div>
                      <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-neutral-700 dark:text-neutral-300">{selectedAnnouncement.content}</p>
                    </article>
                  ) : (
                    <div className="rounded-2xl border-2 border-dashed border-black/10 py-12 text-center dark:border-white/10">
                      <MessageSquare size={34} className="mx-auto text-neutral-400" />
                      <p className="mt-3 font-bold">Duyuru seçilmedi</p>
                      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Sağ paneldeki duyurulardan birinin detayına bas.</p>
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>

          {activeTab !== "chat" && (
          <aside className="hidden min-w-0 shrink-0 lg:block lg:w-72 2xl:w-80">
            <div className="sticky top-6 flex flex-col gap-4">
              {activeTab === "events" ? (
                <>
                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                    <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
                      <Calendar size={18} className="text-blue-500" />
                      Etkinlik Özeti
                    </h2>
                    <div className="grid gap-2 text-sm">
                      <div className="flex items-center justify-between rounded-xl bg-black/5 p-3 dark:bg-white/5">
                        <span className="text-neutral-500">Toplam</span>
                        <span className="font-bold">{events.length}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-black/5 p-3 dark:bg-white/5">
                        <span className="text-neutral-500">Aktif</span>
                        <span className="font-bold">{activeEvents.length}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-black/5 p-3 dark:bg-white/5">
                        <span className="text-neutral-500">Katılımcı kaydı</span>
                        <span className="font-bold">{events.reduce((total, event) => total + event.participantCount, 0)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                    <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
                      <Clock size={18} className="text-blue-500" />
                      Sıradaki Etkinlik
                    </h2>
                    {nextEvent ? (
                      <button
                        type="button"
                        onClick={() => setEventFilter("upcoming")}
                        className="w-full rounded-2xl bg-black/5 p-4 text-left transition-colors hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
                      >
                        <span className={`mb-2 inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${eventStatusColors[nextEvent.status]}`}>
                          {eventStatusLabels[nextEvent.status]}
                        </span>
                        <p className="line-clamp-2 text-sm font-bold">{nextEvent.title}</p>
                        <p className="mt-1 text-xs text-neutral-500">{formatDate(nextEvent.startsAt, true)}</p>
                        <p className="mt-3 text-xs font-semibold text-blue-600 dark:text-blue-300">{nextEvent.participantCount} katılımcı</p>
                      </button>
                    ) : (
                      <div className="rounded-2xl border-2 border-dashed border-black/10 p-4 text-sm dark:border-white/10">
                        <p className="font-bold">Yaklaşan etkinlik yok</p>
                        <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Yeni etkinlik oluşturulduğunda burada görünecek.</p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                    <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
                      <Users size={18} className="text-blue-500" />
                      En Çok Katılanlar
                    </h2>
                    {eventParticipantLeaders.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {eventParticipantLeaders.map((leader) => (
                          <Link key={leader.user.id} href={`/kullanicilar/${leader.user.id}`} className="flex min-w-0 items-center gap-3 rounded-xl bg-black/5 p-3 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10">
                            <Avatar user={leader.user} className="h-10 w-10 rounded-xl" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold">{leader.user.name || "İsimsiz kullanıcı"}</p>
                              <p className="text-xs text-neutral-500">{leader.count} etkinlik</p>
                            </div>
                            <span className="rounded-lg bg-blue-100 px-2 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                              #{leader.count}
                            </span>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border-2 border-dashed border-black/10 p-4 text-sm dark:border-white/10">
                        <p className="font-bold">Henüz katılım yok</p>
                        <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Üyeler etkinliklere katıldıkça burada sıralanacak.</p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                    <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
                      <Sparkles size={18} className="text-blue-500" />
                      Etkinlik Akışı
                    </h2>
                    {eventActivityFeed.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {eventActivityFeed.map((item) => {
                          const Icon = item.icon;

                          return (
                            <div key={item.id} className="flex min-w-0 items-start gap-3 rounded-xl bg-black/5 p-3 dark:bg-white/5">
                              {item.user ? (
                                <Avatar user={item.user} className="h-9 w-9 rounded-xl" />
                              ) : (
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                                  <Icon size={16} />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="line-clamp-2 text-sm font-semibold">{item.label}</p>
                                {item.time && <p className="mt-1 text-xs text-neutral-500">{formatDate(item.time, true)}</p>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-2xl border-2 border-dashed border-black/10 p-4 text-sm dark:border-white/10">
                        <p className="font-bold">Henüz hareket yok</p>
                        <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Etkinlik oluşturma ve katılım hareketleri burada görünecek.</p>
                      </div>
                    )}
                  </div>
                </>
              ) : activeTab === "library" ? (
                <ClubLibrarySidebar works={libraryWorks} loading={libraryLoading} />
              ) : activeTab === "leaderboard" ? (
                <>
                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                    <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
                      <Trophy size={18} className="text-blue-500" />
                      Senin Sıran
                    </h2>
                    {currentMemberRank ? (
                      <div className="rounded-2xl bg-blue-100 p-4 dark:bg-blue-500/15">
                        <div className="flex items-center gap-3">
                          <Avatar user={currentMemberRank.member.user} className="h-11 w-11 rounded-xl" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">{currentMemberRank.member.user.name || "İsimsiz kullanıcı"}</p>
                            <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">#{currentMemberRank.rank} sıradasın</p>
                          </div>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                          <div className="rounded-xl bg-white/70 p-3 dark:bg-black/20">
                            <p className="text-xs text-neutral-500">Puan</p>
                            <p className="font-black">{currentMemberRank.member.points.toLocaleString("tr-TR")}</p>
                          </div>
                          <div className="rounded-xl bg-white/70 p-3 dark:bg-black/20">
                            <p className="text-xs text-neutral-500">Rütbe</p>
                            <p className={`font-black ${getRank(currentMemberRank.member.points).color}`}>{getRank(currentMemberRank.member.points).label}</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border-2 border-dashed border-black/10 p-4 text-sm dark:border-white/10">
                        <p className="font-bold">Sıra yok</p>
                        <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Kulüp üyesi olduğunda sıralaman burada görünür.</p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                    <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
                      <Star size={18} className="text-blue-500" />
                      Puan Kazanma
                    </h2>
                    <div className="flex flex-col gap-2 text-sm">
                      <div className="rounded-xl bg-black/5 p-3 dark:bg-white/5">
                        <p className="font-bold">Etkinliğe katıl</p>
                        <p className="mt-1 text-xs text-neutral-500">Kullanıcıya +5, kulübe +2.5 puan.</p>
                      </div>
                      <div className="rounded-xl bg-black/5 p-3 dark:bg-white/5">
                        <p className="font-bold">Aktif kal</p>
                        <p className="mt-1 text-xs text-neutral-500">Sohbet, görev ve kütüphane puanları sonraki fazda eklenecek.</p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                    <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
                      <Crown size={18} className="text-blue-500" />
                      İlk 5
                    </h2>
                    <div className="flex flex-col gap-2">
                      {leaderboardMembers.slice(0, 5).map((member, index) => (
                        <Link key={member.id} href={`/kullanicilar/${member.user.id}`} className="flex min-w-0 items-center gap-3 rounded-xl bg-black/5 p-3 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10">
                          <span className="w-8 shrink-0 text-sm font-black">#{index + 1}</span>
                          <Avatar user={member.user} className="h-9 w-9 rounded-xl" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold">{member.user.name || "İsimsiz kullanıcı"}</p>
                            <p className="text-xs text-neutral-500">{member.points.toLocaleString("tr-TR")} puan</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <UserStatusPanel data={data} />

                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                    <div className="mb-3 flex items-center gap-2">
                      <h2 className="flex items-center gap-2 text-base font-bold">
                        <MessageSquare size={18} className="text-blue-500" />
                        Duyurular
                      </h2>
                    </div>
                    {announcements.slice(0, 2).length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {announcements.slice(0, 2).map((announcement) => (
                          <button
                            key={announcement.id}
                            type="button"
                            onClick={() => {
                              setSelectedAnnouncement(announcement);
                              setActiveTab("announcements");
                            }}
                            className="rounded-2xl bg-black/5 p-3 text-left text-sm transition-colors hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
                          >
                            <div className="mb-1 flex flex-wrap items-center gap-2">
                              {announcement.isPinned && (
                                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                                  Sabit
                                </span>
                              )}
                              <span className="text-[11px] font-semibold text-neutral-500">{formatDate(announcement.createdAt)}</span>
                            </div>
                            <p className="line-clamp-2 font-bold">{announcement.title}</p>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-black/5 p-3 text-sm dark:bg-white/5">
                        <p className="font-bold">Henüz duyuru yok</p>
                        <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Yönetim duyuruları burada görünecek.</p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                    <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
                        <User size={18} className="text-blue-500" />
                        Öne çıkan Üyeler
                    </h2>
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
                </>
              )}
            </div>
          </aside>
          )}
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
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  setCreateEventOpen(false);
                  setEditingEvent(null);
                }}
                disabled={creatingEvent}
                aria-label="Modalı kapat"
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
                      {editingEvent ? "Etkinliği düzenle" : "Etkinlik oluştur"}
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
                    <span className="mb-2 block text-sm font-bold">Etkinlik adı</span>
                    <input
                      value={eventForm.title}
                      onChange={(event) => setEventForm((current) => ({ ...current, title: event.target.value }))}
                      required
                      maxLength={120}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Etkinlik türü</span>
                    <select
                      value={eventForm.type}
                      onChange={(event) => setEventForm((current) => ({ ...current, type: event.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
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
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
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
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Bitiş</span>
                    <input
                      type="datetime-local"
                      value={eventForm.endsAt}
                      onChange={(event) => setEventForm((current) => ({ ...current, endsAt: event.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Konum / bağlantı</span>
                    <input
                      value={eventForm.location}
                      onChange={(event) => setEventForm((current) => ({ ...current, location: event.target.value }))}
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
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
                      className="w-full rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>

                  <label className="sm:col-span-2">
                    <span className="mb-2 block text-sm font-bold">Açıklama</span>
                    <textarea
                      value={eventForm.description}
                      onChange={(event) => setEventForm((current) => ({ ...current, description: event.target.value }))}
                      rows={4}
                      className="w-full resize-none rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm leading-6 outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setCreateEventOpen(false);
                      setEditingEvent(null);
                    }}
                    disabled={creatingEvent}
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-black/5 px-5 text-sm font-bold text-neutral-700 transition-colors hover:bg-black/10 disabled:opacity-60 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    disabled={creatingEvent}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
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
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Modalı kapat"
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
                        <Link key={`${selectedEvent.id}-${user.id}`} href={`/kullanicilar/${user.id}`} className="flex min-w-0 items-center gap-3 rounded-xl bg-white/70 p-3 hover:bg-white dark:bg-black/20 dark:hover:bg-black/30">
                          <Avatar user={user} className="h-9 w-9 rounded-xl" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">{user.name || "İsimsiz kullanıcı"}</p>
                            {user.joinedAt && <p className="text-xs text-neutral-500">{formatDate(user.joinedAt, true)}</p>}
                          </div>
                        </Link>
                      ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border-2 border-dashed border-black/10 p-4 text-sm text-neutral-500 dark:border-white/10">
                      Henüz katılımcı yok.
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-black/5 px-5 text-sm font-bold text-neutral-700 transition-all hover:scale-105 active:scale-95 active:rounded-3xl hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                  >
                    Kapat
                  </button>
                  {isManager && selectedEvent.status !== "completed" && (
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
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-neutral-800 px-5 text-sm font-bold text-white transition-all hover:scale-105 active:scale-95 active:rounded-3xl hover:bg-neutral-900 disabled:cursor-wait disabled:opacity-60 dark:bg-white/15 dark:hover:bg-white/20"
                        >
                          {eventActionId === selectedEvent.id ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
                          Etkinliği Bitir
                        </button>
                      )}
                    </>
                  )}
                  {selectedEvent.status === "ongoing" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEvent(null);
                        setActiveTab("chat");
                      }}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:scale-105 hover:bg-emerald-700 active:scale-95 active:rounded-3xl"
                    >
                      🎉 Şu Anda Partileniyor (Sohbete Git)
                    </button>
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

      <AnimatePresence>
        {leaveModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!leaving) setLeaveModal(null);
            }}
          >
            <motion.div
              className="w-full max-w-md rounded-3xl border border-black/10 bg-white p-6 shadow-2xl ring-1 ring-black/5 dark:border-white/10 dark:bg-neutral-950 dark:ring-white/10"
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-5 flex items-start gap-4">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                  leaveModal.type === "confirm"
                    ? "bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300 ring-red-50 dark:ring-red-500/5 ring-8"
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
