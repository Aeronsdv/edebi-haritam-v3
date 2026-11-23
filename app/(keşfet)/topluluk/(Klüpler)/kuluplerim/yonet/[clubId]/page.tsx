"use client";

import { islandConfirm } from "@/lib/island";
import * as React from "react";
import {
  Users,
  Crown,
  Shield,
  Settings,
  Trash2,
  UserMinus,
  UserPlus,
  Save,
  Loader2,
  ArrowLeft,
  AlertTriangle,
  FileText,
  Lock,
  Globe,
  ClipboardList,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Clock,
  Sparkles,
  ExternalLink,
  Search,
  Pin,
  PinOff,
  ShieldCheck,
  Star,
  X,
  Coins,
  FileQuestion,
  Link2,
  BookOpen,
  Activity,
  FileSignature,
  Key,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import { CLUB_DESCRIPTION_MAX_LENGTH, CLUB_NAME_MAX_LENGTH } from "@/lib/club-limits";
import { LoginRequired } from "@/components/community/LoginRequired";
import { ClubImageUploader } from "@/components/clubs/ClubImageUploader";
import { PageBreadcrumb } from "@/components/ui/PageBreadcrumb";
import { ClubLedgerTab } from "@/components/clubs/management/ClubLedgerTab";
import { ClubAdmissionTab } from "@/components/clubs/management/ClubAdmissionTab";
import { ClubInvitationsTab } from "@/components/clubs/management/ClubInvitationsTab";
import { ClubSubmissionsTab } from "@/components/clubs/management/ClubSubmissionsTab";
import { ClubGovernanceTab } from "@/components/clubs/management/ClubGovernanceTab";

interface MemberData {
  id: string;
  role: "PRESIDENT" | "VICE_PRESIDENT" | "MODERATOR" | "MEMBER" | string;
  points: number;
  joinedAt: string;
  user: {
    id: string;
    name: string | null;
    image: string | null;
    email: string | null;
  };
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
  privacy: "acik" | "onayli" | "davetli" | "kapali" | string;
  points: number;
  ownerId: string;
  vicePresidentId?: string | null;
  owner: {
    id: string;
    name: string | null;
    image: string | null;
    email: string | null;
  };
  vicePresident?: {
    id: string;
    name: string | null;
    image: string | null;
    email: string | null;
  } | null;
  members: MemberData[];
  _count: { members: number };
}

interface JoinRequestData {
  id: string;
  message?: string | null;
  status: string;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    image: string | null;
    email: string | null;
  };
}

interface AnnouncementData {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
  creator: {
    id: string;
    name: string | null;
    image: string | null;
  };
}

const roleLabels: Record<string, string> = {
  PRESIDENT: "Başkan",
  VICE_PRESIDENT: "Başkan Yrd.",
  MODERATOR: "Moderatör",
  MEMBER: "Üye",
};

const roleBadgeStyles: Record<string, string> = {
  PRESIDENT: "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-400",
  VICE_PRESIDENT: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-400",
  MODERATOR: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-400",
  MEMBER: "bg-neutral-100 text-neutral-700 dark:bg-white/10 dark:text-neutral-300",
};

const categorySuggestions = [
  "Genel Edebiyat",
  "Şiir",
  "Roman & Öykü",
  "Klasik Edebiyat",
  "Felsefe & Düşünce",
  "Dünya Edebiyatı",
  "Fantastik & Bilim Kurgu",
  "Polisiye & Gizem",
  "Yazarlık & Atölye",
  "Tarih & Biyografi",
];

const capacityPresets = [25, 50, 100, 250, 500];

function CharacterCounter({ value, max }: { value: string; max: number }) {
  const remaining = Math.max(0, max - (value?.length || 0));
  const isTight = remaining <= Math.ceil(max * 0.12);

  return (
    <span
      aria-live="polite"
      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
        isTight
          ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
          : "bg-black/5 text-neutral-500 dark:bg-white/10 dark:text-neutral-400"
      }`}
    >
      {remaining} kaldı
    </span>
  );
}

const limitText = (value: string, max: number) => value.slice(0, max);

export default function ClubManagePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const clubId = params.clubId as string;

  const [club, setClub] = React.useState<ClubDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const tabParam = searchParams.get("tab") as any;
  const [activeTab, setActiveTab] = React.useState<
    "settings" | "access" | "members" | "requests" | "announcements" | "ledger" | "admission" | "invitations" | "submissions" | "governance" | "danger"
  >(tabParam && ["settings", "access", "members", "requests", "announcements", "ledger", "admission", "invitations", "submissions", "governance", "danger"].includes(tabParam) ? tabParam : "settings");

  const getInitialGroup = (tab: string) => {
    if (["settings", "access"].includes(tab)) return "settings";
    if (["members", "requests", "invitations", "admission"].includes(tab)) return "community";
    if (["submissions", "announcements"].includes(tab)) return "content";
    return "governance";
  };
  const [activeGroup, setActiveGroup] = React.useState<string>(() => getInitialGroup(activeTab));

  React.useEffect(() => {
    setActiveGroup(getInitialGroup(activeTab));
  }, [activeTab]);

  const [joinRequests, setJoinRequests] = React.useState<JoinRequestData[]>([]);
  const [announcements, setAnnouncements] = React.useState<AnnouncementData[]>([]);
  const [processingReqId, setProcessingReqId] = React.useState<string | null>(null);
  const [creatingAnnouncement, setCreatingAnnouncement] = React.useState(false);
  const [deletingAnnouncementId, setDeletingAnnouncementId] = React.useState<string | null>(null);

  // Search & Filters in Members Tab
  const [memberSearch, setMemberSearch] = React.useState("");
  const [memberRoleFilter, setMemberRoleFilter] = React.useState<"ALL" | "MANAGERS" | "MEMBERS">("ALL");

  // Form State
  const [form, setForm] = React.useState({
    name: "",
    description: "",
    rules: "",
    capacity: "50",
    privacy: "acik",
    category: "",
    logo: "",
    cover: "",
  });

  const [announcementForm, setAnnouncementForm] = React.useState({
    title: "",
    content: "",
    isPinned: false,
  });

  // Track initial state to detect dirty form
  const [initialForm, setInitialForm] = React.useState<typeof form | null>(null);

  // Rejection modal note
  const [rejectingRequestId, setRejectingRequestId] = React.useState<string | null>(null);
  const [rejectNote, setRejectNote] = React.useState("");

  // Remove member modal
  const [removingMember, setRemovingMember] = React.useState<MemberData | null>(null);

  // Delete club confirm modal
  const [showDeleteModal, setShowDeleteModal] = React.useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = React.useState("");

  const showToast = React.useCallback(
    (msg: string, type: "ok" | "err" = "ok", title?: string) => {
      toast({
        title: title || (type === "ok" ? "İşlem Tamamlandı" : "İşlem Başarısız"),
        description: msg,
        variant: type === "err" ? "destructive" : undefined,
      });
    },
    [toast]
  );

  const fetchClub = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/clubs/manage?clubId=${encodeURIComponent(clubId)}`);
      const data = await res.json();
      if (data.club) {
        setClub(data.club);
        setJoinRequests(data.joinRequests || []);
        const loadedForm = {
          name: data.club.name || "",
          description: data.club.description || "",
          rules: data.club.rules || "",
          capacity: String(data.club.capacity || 50),
          privacy: data.club.privacy || (data.club.admissionMode === "APPLICATION" ? "onayli" : data.club.admissionMode === "INVITATION_ONLY" ? "davetli" : data.club.admissionMode === "CLOSED" ? "kapali" : "acik"),
          category: data.club.category || "",
          logo: data.club.logo || "",
          cover: data.club.cover || "",
        };
        setForm(loadedForm);
        setInitialForm(loadedForm);

        const announcementRes = await fetch(`/api/clubs/${encodeURIComponent(data.club.id)}/announcements`);
        const announcementData = await announcementRes.json();
        if (announcementRes.ok) {
          setAnnouncements(announcementData.announcements || []);
        }
      } else {
        showToast(data.error || "Kulüp bulunamadı.", "err", "Kulüp Yüklenemedi");
      }
    } catch {
      showToast("Bağlantı hatası meydana geldi.", "err", "Kulüp Yüklenemedi");
    } finally {
      setLoading(false);
    }
  }, [clubId, showToast]);

  React.useEffect(() => {
    if (status === "authenticated") fetchClub();
  }, [status, fetchClub]);

  const isFormDirty = React.useMemo(() => {
    if (!initialForm) return false;
    return JSON.stringify(form) !== JSON.stringify(initialForm);
  }, [form, initialForm]);

  const handleSave = async () => {
    const trimmedName = form.name.trim();
    const trimmedDescription = form.description.trim();

    if (!trimmedName) {
      showToast("Kulüp adı boş bırakılamaz.", "err", "Eksik Bilgi");
      return;
    }

    if (trimmedName.length > CLUB_NAME_MAX_LENGTH) {
      showToast(`Kulüp adı en fazla ${CLUB_NAME_MAX_LENGTH} karakter olabilir.`, "err", "Karakter Sınırı");
      return;
    }

    if (trimmedDescription.length > CLUB_DESCRIPTION_MAX_LENGTH) {
      showToast(`Açıklama en fazla ${CLUB_DESCRIPTION_MAX_LENGTH} karakter olabilir.`, "err", "Karakter Sınırı");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/clubs/manage", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clubId,
          ...form,
          name: trimmedName,
          description: trimmedDescription,
          capacity: parseInt(form.capacity) || 50,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Kulüp ayarları başarıyla kaydedildi.", "ok", "Ayarlar Kaydedildi");
        setInitialForm(form);
        fetchClub();
      } else {
        showToast(data.error || "Ayarlar kaydedilemedi.", "err", "Kaydetme Hatası");
      }
    } catch {
      showToast("Bağlantı hatası oluştu.", "err", "Kaydetme Hatası");
    } finally {
      setSaving(false);
    }
  };

  const handleMemberAction = async (
    action: string,
    memberId?: string,
    targetUserId?: string,
    role?: string,
    requestId?: string,
    reviewNotes?: string
  ) => {
    try {
      const res = await fetch("/api/clubs/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, clubId, memberId, targetUserId, role, requestId, reviewNotes }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || "İşlem başarıyla gerçekleştirildi.", "ok", "İşlem Tamamlandı");
        fetchClub();
        return true;
      }
      showToast(data.error || "İşlem tamamlanamadı.", "err", "İşlem Başarısız");
      return false;
    } catch {
      showToast("Bağlantı hatası.", "err", "İşlem Başarısız");
      return false;
    }
  };

  const handleCreateAnnouncement = async () => {
    const trimmedTitle = announcementForm.title.trim();
    const trimmedContent = announcementForm.content.trim();

    if (trimmedTitle.length < 3) {
      showToast("Duyuru başlığı en az 3 karakter olmalıdır.", "err", "Geçersiz Başlık");
      return;
    }
    if (trimmedContent.length < 5) {
      showToast("Duyuru metni en az 5 karakter olmalıdır.", "err", "Geçersiz İçerik");
      return;
    }

    setCreatingAnnouncement(true);
    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(clubId)}/announcements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          content: trimmedContent,
          isPinned: announcementForm.isPinned,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Duyuru başarıyla yayınlandı.", "ok", "Duyuru Yayınlandı");
        setAnnouncementForm({ title: "", content: "", isPinned: false });
        fetchClub();
      } else {
        showToast(data.error || "Duyuru oluşturulamadı.", "err", "Duyuru Oluşturulamadı");
      }
    } catch {
      showToast("Bağlantı hatası.", "err", "Duyuru Oluşturulamadı");
    } finally {
      setCreatingAnnouncement(false);
    }
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    if (!(await islandConfirm("Bu duyuruyu silmek istediğinize emin misiniz?"))) return;

    setDeletingAnnouncementId(announcementId);
    try {
      const res = await fetch(
        `/api/clubs/${encodeURIComponent(clubId)}/announcements?announcementId=${encodeURIComponent(announcementId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        showToast("Duyuru silindi.", "ok", "Duyuru Silindi");
        fetchClub();
      } else {
        showToast(data.error || "Duyuru silinemedi.", "err", "Silme Hatası");
      }
    } catch {
      showToast("Bağlantı hatası.", "err", "Silme Hatası");
    } finally {
      setDeletingAnnouncementId(null);
    }
  };

  const handleTogglePinAnnouncement = async (announcement: AnnouncementData) => {
    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(clubId)}/announcements`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          announcementId: announcement.id,
          isPinned: !announcement.isPinned,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(
          !announcement.isPinned ? "Duyuru başa sabitlendi." : "Duyuru sabitlemesi kaldırıldı.",
          "ok",
          "Güncellendi"
        );
        fetchClub();
      } else {
        showToast(data.error || "İşlem başarısız.", "err", "Hata");
      }
    } catch {
      showToast("Bağlantı hatası.", "err", "Hata");
    }
  };

  const handleDeleteClub = async () => {
    if (deleteConfirmText.trim().toLowerCase() !== club?.name.trim().toLowerCase()) {
      showToast("Kulüp adını doğru şekilde yazmalısınız.", "err", "Onay Uyuşmuyor");
      return;
    }
    const deleted = await handleMemberAction("DELETE_CLUB");
    if (deleted) {
      router.push("/topluluk/kuluplerim");
    }
  };

  const isOwner = club?.ownerId === session?.user?.id;
  const isVicePresident = Boolean(club?.vicePresidentId && club.vicePresidentId === session?.user?.id);
  const myMembership = club?.members?.find((m) => m.user?.id === session?.user?.id);
  const isModerator = myMembership?.role === "MODERATOR";
  const isManager = Boolean(isOwner || isVicePresident || isModerator);

  // Filtered members
  const filteredMembers = React.useMemo(() => {
    if (!club?.members) return [];
    return club.members.filter((m) => {
      const matchSearch =
        !memberSearch.trim() ||
        (m.user.name && m.user.name.toLowerCase().includes(memberSearch.toLowerCase())) ||
        (m.user.email && m.user.email.toLowerCase().includes(memberSearch.toLowerCase()));

      if (!matchSearch) return false;

      if (memberRoleFilter === "MANAGERS") {
        return m.role === "PRESIDENT" || m.role === "VICE_PRESIDENT" || m.role === "MODERATOR";
      }
      if (memberRoleFilter === "MEMBERS") {
        return m.role === "MEMBER";
      }
      return true;
    });
  }, [club?.members, memberSearch, memberRoleFilter]);

  if (status === "loading" || loading) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center gap-4">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 dark:bg-blue-500/20">
          <Loader2 size={28} className="animate-spin text-blue-600 dark:text-blue-400" />
        </div>
        <p className="text-sm font-semibold text-neutral-500">Kulüp yönetim paneli yükleniyor...</p>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <LoginRequired
        title="Kulüp Yönetimine Erişmek İçin Giriş Yapmalısın"
        description="Sahibi olduğun veya yönetici rolüne sahip olduğun kulüplerin ayarlarını düzenlemek, üyeleri ve başvuruları yönetmek için giriş yapmalısın."
      />
    );
  }

  if (!club) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-500">
          <AlertTriangle size={28} />
        </div>
        <h2 className="text-lg font-semibold">Kulüp Bulunamadı veya Yetkiniz Yok</h2>
        <p className="max-w-md text-sm text-neutral-500">
          Bu kulübe erişim izniniz bulunmuyor olabilir veya kulüp silinmiş olabilir.
        </p>
        <Link
          href="/topluluk/kuluplerim"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-blue-700 active:scale-[0.97]"
        >
          <ArrowLeft size={14} /> Kulüplerime Dön
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-28 pt-4">
      <div className="mx-auto max-w-[70rem] px-4 sm:px-6">
        {/* Navigation Breadcrumb Bar */}
        <PageBreadcrumb
          backHref="/topluluk/kuluplerim"
          backTitle="Kulüplerim Listesine Dön"
          className="mb-4"
          items={[
            { label: "Kulüplerim", href: "/topluluk/kuluplerim" },
            { label: club.name, isCurrent: true },
          ]}
          actions={
            <>
              <Link
                href={`/topluluk/kuluplerim/${club.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-black/5 dark:bg-white/5 px-3 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-black/10 dark:hover:bg-white/10 active:scale-[0.97] transition-all"
              >
                <ExternalLink size={13} />
                <span className="hidden sm:inline">Kulüp Sayfası</span>
              </Link>
              <Link
                href={`/topluluk/kuluplerim/${club.id}?tab=chat`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 active:scale-[0.97] transition-all"
              >
                <MessageSquare size={13} />
                <span>Sohbet Odası</span>
              </Link>
            </>
          }
        />

        {/* Club Hero Banner - Clean Single Card */}
        <div className="relative mb-5 overflow-hidden rounded-[24px] p-4 sm:p-5 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
          {/* Subtle Cover Backdrop if exists */}
          {form.cover && (
            <div className="absolute inset-0 z-0 opacity-15">
              <img src={form.cover} alt="Kapak" className="h-full w-full object-cover" />
            </div>
          )}

          <div className="relative z-10 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-md">
                {form.logo ? (
                  <img src={form.logo} alt={form.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-white">
                    <Crown size={24} />
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-lg sm:text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
                    {form.name || club.name}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                    <ShieldCheck size={12} /> Yönetici Paneli
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                  {form.category && (
                    <span className="rounded-lg bg-black/5 px-2 py-0.5 font-semibold text-neutral-700 dark:bg-white/10 dark:text-neutral-300 text-[11px]">
                      #{form.category}
                    </span>
                  )}
                  <span className="rounded-lg bg-black/5 px-2 py-0.5 font-medium text-neutral-600 dark:bg-white/10 dark:text-neutral-400 text-[11px]">
                    {form.privacy === "acik"
                      ? "Açık Kulüp"
                      : form.privacy === "onayli"
                      ? "Başvurulu Kulüp"
                      : form.privacy === "davetli"
                      ? "Davetli Kulüp"
                      : "Kapalı Kulüp"}
                  </span>
                  <span className="rounded-lg bg-yellow-100 px-2 py-0.5 font-semibold text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-400 text-[11px]">
                    {club.points.toLocaleString("tr-TR")} Puan
                  </span>
                  <span className="rounded-lg bg-black/5 px-2 py-0.5 font-semibold text-neutral-700 dark:bg-white/10 dark:text-neutral-300 text-[11px]">
                    {club.members.length} / {form.capacity} Üye
                  </span>
                </div>
              </div>
            </div>

            {/* Save Button when dirty */}
            {isFormDirty && (
              <div className="flex shrink-0 items-center">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-[0.97] disabled:opacity-60"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  Değişiklikleri Kaydet
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tab Navigation - Categorized & Compact 2-Tier */}
        <div className="mb-5 flex flex-col gap-2.5">
          {/* Tier 1: Category Groups */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              {
                id: "settings",
                label: "Ayarlar",
                icon: Settings,
                tabs: [
                  { key: "settings" as const, label: "Genel & Görseller", icon: Settings },
                  { key: "access" as const, label: "Erişim & Kurallar", icon: Lock },
                ],
              },
              {
                id: "community",
                label: "Topluluk",
                icon: Users,
                badge: joinRequests.length > 0 ? joinRequests.length : undefined,
                badgeColor: "bg-amber-500 text-white",
                tabs: [
                  { key: "members" as const, label: "Üyeler & Roller", icon: Users, badge: club.members.length },
                  { key: "requests" as const, label: "Başvurular", icon: ClipboardList, badge: joinRequests.length, badgeColor: joinRequests.length > 0 ? "bg-amber-500 text-white" : undefined },
                  { key: "invitations" as const, label: "Davet Linkleri", icon: Link2 },
                  { key: "admission" as const, label: "Başvuru Formu & Kriterler", icon: FileQuestion },
                ],
              },
              {
                id: "content",
                label: "İçerik & Çağrılar",
                icon: BookOpen,
                tabs: [
                  { key: "submissions" as const, label: "Eser Çağrıları", icon: BookOpen },
                  { key: "announcements" as const, label: "Duyurular", icon: MessageSquare, badge: announcements.length },
                ],
              },
              {
                id: "governance",
                label: "Puan & Yönetişim",
                icon: ShieldCheck,
                tabs: [
                  { key: "ledger" as const, label: "Puan Defteri", icon: Coins },
                  { key: "governance" as const, label: "Yönetim Sağlığı", icon: Activity },
                  ...(isOwner ? [{ key: "danger" as const, label: "Tehlikeli Bölge", icon: AlertTriangle, danger: true }] : []),
                ],
              },
            ].map((group) => {
              const Icon = group.icon;
              const isGroupActive = activeGroup === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => {
                    setActiveGroup(group.id);
                    if (!group.tabs.some((t) => t.key === activeTab)) {
                      setActiveTab(group.tabs[0].key);
                    }
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    isGroupActive
                      ? "bg-neutral-900 text-white shadow-sm dark:bg-white dark:text-neutral-900"
                      : "bg-black/5 text-neutral-600 hover:bg-black/10 dark:bg-white/5 dark:text-neutral-400 dark:hover:bg-white/10"
                  }`}
                >
                  <Icon size={14} />
                  <span>{group.label}</span>
                  {group.badge && (
                    <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${group.badgeColor || "bg-blue-600 text-white"}`}>
                      {group.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Tier 2: Sub-tabs of Active Group */}
          <div className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-black/5 bg-black/[0.03] p-1.5 dark:border-white/5 dark:bg-white/[0.03] scrollbar-none">
            {[
              {
                id: "settings",
                tabs: [
                  { key: "settings" as const, label: "Genel & Görseller", icon: Settings },
                  { key: "access" as const, label: "Erişim & Kurallar", icon: Lock },
                ],
              },
              {
                id: "community",
                tabs: [
                  { key: "members" as const, label: "Üyeler & Roller", icon: Users, badge: club.members.length },
                  { key: "requests" as const, label: "Başvurular", icon: ClipboardList, badge: joinRequests.length, badgeColor: joinRequests.length > 0 ? "bg-amber-500 text-white" : undefined },
                  { key: "invitations" as const, label: "Davet Linkleri", icon: Link2 },
                  { key: "admission" as const, label: "Başvuru Formu & Kriterler", icon: FileQuestion },
                ],
              },
              {
                id: "content",
                tabs: [
                  { key: "submissions" as const, label: "Eser Çağrıları", icon: BookOpen },
                  { key: "announcements" as const, label: "Duyurular", icon: MessageSquare, badge: announcements.length },
                ],
              },
              {
                id: "governance",
                tabs: [
                  { key: "ledger" as const, label: "Puan Defteri", icon: Coins },
                  { key: "governance" as const, label: "Yönetim Sağlığı", icon: Activity },
                  ...(isOwner ? [{ key: "danger" as const, label: "Tehlikeli Bölge", icon: AlertTriangle, danger: true }] : []),
                ],
              },
            ]
              .find((g) => g.id === activeGroup)
              ?.tabs.map((tab: any) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                      isActive
                        ? tab.danger
                          ? "bg-red-600 text-white shadow-sm"
                          : "bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-white"
                        : tab.danger
                        ? "text-red-600 hover:bg-red-500/10 dark:text-red-400"
                        : "text-neutral-600 hover:bg-black/5 dark:text-neutral-400 dark:hover:bg-white/5"
                    }`}
                  >
                    <Icon size={13} />
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                          tab.badgeColor
                            ? tab.badgeColor
                            : isActive
                            ? "bg-black/10 text-neutral-900 dark:bg-white/20 dark:text-white"
                            : "bg-black/10 text-neutral-700 dark:bg-white/10 dark:text-neutral-300"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
        </div>

        {/* Tab Contents */}
        <AnimatePresence mode="wait">
          {/* TAB 1: Genel Bilgiler & Görseller */}
          {activeTab === "settings" && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="grid gap-6 lg:grid-cols-12"
            >
              {/* Left Column: Visuals */}
              <div className="flex flex-col gap-4 lg:col-span-5">
                <div className="rounded-[24px] p-5 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <div className="flex flex-col gap-4">
                    <ClubImageUploader
                      type="logo"
                      value={form.logo}
                      onChange={(url) => setForm((prev) => ({ ...prev, logo: url }))}
                      clubId={clubId}
                      label="Kulüp Logosu"
                      description="Kare formatta (512x512px önerilir)."
                    />

                    <ClubImageUploader
                      type="cover"
                      value={form.cover}
                      onChange={(url) => setForm((prev) => ({ ...prev, cover: url }))}
                      clubId={clubId}
                      label="Kapak Banner Görseli"
                      description="Geniş formatta (1200x400px önerilir)."
                    />
                  </div>
                </div>
              </div>

              {/* Right Column: General Information Form */}
              <div className="flex flex-col gap-4 lg:col-span-7">
                <div className="rounded-[24px] p-5 sm:p-6 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                    <FileText size={16} className="text-blue-500" />
                    Temel Bilgiler
                  </h3>

                  <div className="flex flex-col gap-4">
                    {/* Club Name */}
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">Kulüp Adı</label>
                        <CharacterCounter value={form.name} max={CLUB_NAME_MAX_LENGTH} />
                      </div>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, name: limitText(e.target.value, CLUB_NAME_MAX_LENGTH) }))
                        }
                        maxLength={CLUB_NAME_MAX_LENGTH}
                        placeholder="Örn: Edebi Yolcular Topluluğu"
                        className="rounded-2xl border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] px-4 py-2.5 text-sm font-semibold outline-none transition-colors focus:border-blue-500/50"
                      />
                    </div>

                    {/* Description */}
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                          Kulüp Açıklaması & Amacı
                        </label>
                        <CharacterCounter value={form.description} max={CLUB_DESCRIPTION_MAX_LENGTH} />
                      </div>
                      <textarea
                        rows={4}
                        value={form.description}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            description: limitText(e.target.value, CLUB_DESCRIPTION_MAX_LENGTH),
                          }))
                        }
                        maxLength={CLUB_DESCRIPTION_MAX_LENGTH}
                        placeholder="Kulübünüzün amacı, odaklandığı edebiyat alanları ve okuma kültürü..."
                        className="resize-none rounded-2xl border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] px-4 py-2.5 text-xs leading-relaxed outline-none transition-colors focus:border-blue-500/50"
                      />
                    </div>

                    {/* Category Selection */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        Edebi Kategori
                      </label>
                      <input
                        type="text"
                        value={form.category}
                        onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                        placeholder="Örn: Şiir & Deneme"
                        className="rounded-2xl border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] px-4 py-2.5 text-xs font-semibold outline-none transition-colors focus:border-blue-500/50"
                      />
                      {/* Suggestion Chips */}
                      <div className="flex flex-wrap gap-1 pt-1">
                        {categorySuggestions.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, category: cat }))}
                            className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-all ${
                              form.category === cat
                                ? "bg-blue-600 text-white"
                                : "bg-black/5 text-neutral-600 hover:bg-black/10 dark:bg-white/5 dark:text-neutral-400 dark:hover:bg-white/10"
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Action button */}
                    <div className="mt-2 flex items-center justify-end">
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-[0.97] disabled:opacity-60"
                      >
                        {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                        Ayarları Kaydet
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 2: Erişim, Kurallar & Gizlilik */}
          {activeTab === "access" && (
            <motion.div
              key="access"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex flex-col gap-6"
            >
              <div className="rounded-[24px] p-5 sm:p-6 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                  <Lock size={16} className="text-blue-500" />
                  Kulüp Gizlilik & Katılım Modu
                </h3>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      id: "acik",
                      title: "Açık Kulüp",
                      desc: "Tüm okurlar tek tıkla hemen katılabilir.",
                      icon: Globe,
                      badge: "Doğrudan",
                    },
                    {
                      id: "onayli",
                      title: "Başvurulu Kulüp",
                      desc: "Adaylar form ve soruları doldurur, siz onaylarsınız.",
                      icon: FileSignature,
                      badge: "Önerilen",
                    },
                    {
                      id: "davetli",
                      title: "Davetli Kulüp",
                      desc: "Yalnızca özel davet linki ile katılınabilir.",
                      icon: Key,
                    },
                    {
                      id: "kapali",
                      title: "Kapalı Kulüp",
                      desc: "Dışarıdan yeni üye alımına tamamen kapalıdır.",
                      icon: Lock,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isSelected = form.privacy === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, privacy: item.id }))}
                        className={`relative flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all ${
                          isSelected
                            ? "border-blue-500 bg-blue-500/10 dark:bg-blue-500/15"
                            : "border-black/5 bg-black/5 hover:border-black/10 dark:border-white/5 dark:bg-white/5 dark:hover:border-white/10"
                        }`}
                      >
                        {item.badge && (
                          <span className="absolute right-3 top-3 rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                            {item.badge}
                          </span>
                        )}
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                            isSelected
                              ? "bg-blue-600 text-white"
                              : "bg-black/5 text-neutral-600 dark:bg-white/10 dark:text-neutral-300"
                          }`}
                        >
                          <Icon size={16} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-neutral-900 dark:text-white">{item.title}</p>
                          <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">{item.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 rounded-2xl bg-blue-500/10 p-3.5 text-xs text-blue-800 dark:text-blue-200">
                  <span className="font-medium">
                    Özel başvuru soruları ve otomatik katılım şartlarını yapılandırmak için:
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("admission")}
                    className="shrink-0 font-semibold underline hover:text-blue-600 dark:hover:text-blue-300"
                  >
                    Üye Alımı Sekmesine Git →
                  </button>
                </div>

                <div className="mt-6 grid gap-6 border-t border-black/5 pt-6 dark:border-white/5 sm:grid-cols-2">
                  {/* Capacity */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      Maksimum Üye Kapasitesi
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={5}
                        max={2000}
                        value={form.capacity}
                        onChange={(e) => setForm((prev) => ({ ...prev, capacity: e.target.value }))}
                        className="w-28 rounded-2xl border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] px-4 py-2 text-xs font-semibold outline-none transition-colors focus:border-blue-500"
                      />
                      <span className="text-xs text-neutral-500">üye</span>
                    </div>

                    {/* Presets */}
                    <div className="flex items-center gap-1.5 pt-1">
                      {capacityPresets.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, capacity: String(p) }))}
                          className={`rounded-xl px-2.5 py-1 text-xs font-semibold transition-all ${
                            form.capacity === String(p)
                              ? "bg-blue-600 text-white"
                              : "bg-black/5 text-neutral-600 hover:bg-black/10 dark:bg-white/5 dark:text-neutral-400"
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rules */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      Kulüp Kuralları & İlkeleri
                    </label>
                    <textarea
                      rows={4}
                      value={form.rules}
                      onChange={(e) => setForm((prev) => ({ ...prev, rules: e.target.value }))}
                      placeholder="1. Saygılı ve yapıcı eleştiri dili kullanın.&#10;2. Telif hakkı ihlali yapmayın.&#10;3. Kitap tartışmalarında spoiler uyarısı verin."
                      className="resize-none rounded-2xl border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] px-4 py-2.5 text-xs leading-relaxed outline-none transition-colors focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-[0.97] disabled:opacity-60"
                  >
                    {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    Erişim Ayarlarını Kaydet
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 3: Üyeler & Roller */}
          {activeTab === "members" && (
            <motion.div
              key="members"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex flex-col gap-6"
            >
              {/* Executive Board Showcase */}
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Başkan */}
                <div className="rounded-[24px] border border-amber-500/20 bg-amber-500/5 p-5">
                  <div className="flex items-center gap-3.5">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-sm">
                      {club.owner.image ? (
                        <img src={club.owner.image} alt="Başkan" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Crown size={22} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        👑 Kulüp Başkanı
                      </span>
                      <p className="mt-1 truncate text-sm font-semibold text-neutral-900 dark:text-white">
                        {club.owner.name || "İsimsiz"}
                      </p>
                      {club.owner.email && (
                        <p className="truncate text-xs text-neutral-500">{club.owner.email}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Başkan Yardımcısı */}
                <div className="rounded-[24px] border border-blue-500/20 bg-blue-500/5 p-5">
                  {club.vicePresident ? (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-blue-600 text-white shadow-sm">
                          {club.vicePresident.image ? (
                            <img src={club.vicePresident.image} alt="Yardımcı" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Shield size={22} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                            🛡️ Başkan Yardımcısı
                          </span>
                          <p className="mt-1 truncate text-sm font-semibold text-neutral-900 dark:text-white">
                            {club.vicePresident.name || "İsimsiz"}
                          </p>
                          {club.vicePresident.email && (
                            <p className="truncate text-xs text-neutral-500">
                              {club.vicePresident.email}
                            </p>
                          )}
                        </div>
                      </div>

                      {isOwner && (
                        <button
                          onClick={() => handleMemberAction("REMOVE_VICE_PRESIDENT")}
                          className="inline-flex items-center gap-1 rounded-xl bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 transition-all hover:bg-red-500/20 active:scale-[0.97] dark:text-red-400"
                          title="Başkan yardımcılığını kaldır"
                        >
                          <UserMinus size={13} />
                          <span className="hidden sm:inline">Kaldır</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex h-full flex-col justify-center">
                      <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-[10px] font-semibold text-neutral-500 dark:bg-white/10 dark:text-neutral-400 w-fit">
                        🛡️ Başkan Yardımcısı
                      </span>
                      <p className="mt-1 text-xs font-semibold text-neutral-500">Henüz atanmadı</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Members List Box */}
              <div className="rounded-[24px] p-5 sm:p-6 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
                {/* Search & Filter Header */}
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                    Kulüp Üyeleri ({club.members.length})
                  </h3>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Search Input */}
                    <div className="relative min-w-[180px] flex-1 sm:w-56">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="text"
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        placeholder="Üye ara..."
                        className="w-full rounded-xl border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] py-1.5 pl-8 pr-3 text-xs font-medium outline-none transition-colors focus:border-blue-500"
                      />
                    </div>

                    {/* Filter Pills */}
                    <div className="flex rounded-xl bg-black/[0.03] p-0.5 dark:bg-white/[0.04]">
                      {[
                        { key: "ALL" as const, label: "Tümü" },
                        { key: "MANAGERS" as const, label: "Yöneticiler" },
                        { key: "MEMBERS" as const, label: "Üyeler" },
                      ].map((f) => (
                        <button
                          key={f.key}
                          onClick={() => setMemberRoleFilter(f.key)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                            memberRoleFilter === f.key
                              ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-white"
                              : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Member Rows */}
                {filteredMembers.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 py-10 text-center dark:border-white/10">
                    <Users size={28} className="text-neutral-400" />
                    <p className="mt-2 text-xs font-semibold text-neutral-600 dark:text-neutral-400">Üye bulunamadı</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {filteredMembers.map((m) => {
                      const isTargetOwner = m.user.id === club.ownerId;
                      const isTargetVP = m.user.id === club.vicePresidentId;
                      const canManageThisUser =
                        (isOwner && !isTargetOwner) ||
                        (isVicePresident && !isTargetOwner && !isTargetVP) ||
                        (isModerator && m.role === "MEMBER" && !isTargetOwner && !isTargetVP);

                      return (
                        <div
                          key={m.id}
                          className="flex flex-col gap-2.5 rounded-2xl border border-black/5 bg-black/5 p-3.5 transition-all hover:bg-black/10 dark:border-white/5 dark:bg-white/5 dark:hover:bg-white/10 sm:flex-row sm:items-center sm:justify-between"
                        >
                          {/* User Info */}
                          <div className="flex items-center gap-3">
                            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-black/10 dark:bg-white/10">
                              {m.user.image ? (
                                <img src={m.user.image} alt={m.user.name || ""} className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <Users size={16} />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="truncate text-xs font-semibold text-neutral-900 dark:text-white">
                                  {m.user.name || "İsimsiz Üye"}
                                </p>
                                <span
                                  className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold ${
                                    roleBadgeStyles[m.role] || roleBadgeStyles.MEMBER
                                  }`}
                                >
                                  {roleLabels[m.role] || m.role}
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                                <span>{m.points.toLocaleString("tr-TR")} puan</span>
                                <span>•</span>
                                <span>
                                  {new Date(m.joinedAt).toLocaleDateString("tr-TR", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Member Role Actions */}
                          {canManageThisUser && (
                            <div className="flex items-center gap-1.5 self-end sm:self-center">
                              {isOwner && !club.vicePresidentId && m.role !== "VICE_PRESIDENT" && (
                                <button
                                  onClick={() => handleMemberAction("SET_VICE_PRESIDENT", undefined, m.user.id)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-600 transition-all hover:bg-blue-500/20 active:scale-[0.97] dark:text-blue-400"
                                  title="Başkan Yardımcısı Yap"
                                >
                                  <Shield size={12} />
                                  <span>Yrd. Yap</span>
                                </button>
                              )}

                              {(isOwner || isVicePresident) && m.role !== "MODERATOR" && m.role !== "VICE_PRESIDENT" && (
                                <button
                                  onClick={() => handleMemberAction("CHANGE_ROLE", m.id, undefined, "MODERATOR")}
                                  className="inline-flex items-center gap-1 rounded-xl bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-600 transition-all hover:bg-blue-500/20 active:scale-[0.97] dark:text-blue-400"
                                  title="Moderatör Yap"
                                >
                                  <Star size={12} />
                                  <span>Moderatör</span>
                                </button>
                              )}

                              {(isOwner || isVicePresident) && m.role === "MODERATOR" && (
                                <button
                                  onClick={() => handleMemberAction("CHANGE_ROLE", m.id, undefined, "MEMBER")}
                                  className="inline-flex items-center gap-1 rounded-xl bg-black/5 px-2.5 py-1 text-xs font-semibold text-neutral-600 transition-all hover:bg-black/10 active:scale-[0.97] dark:bg-white/10 dark:text-neutral-300"
                                  title="Normal Üyeye Düşür"
                                >
                                  <span>Üye Yap</span>
                                </button>
                              )}

                              {/* Remove from club button */}
                              <button
                                onClick={() => setRemovingMember(m)}
                                className="flex h-7 w-7 items-center justify-center rounded-xl bg-red-500/10 text-red-600 transition-all hover:bg-red-500/20 active:scale-[0.97] dark:text-red-400"
                                title="Kulüpten Çıkar"
                              >
                                <UserMinus size={13} />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* TAB 4: Katılım Başvuruları */}
          {activeTab === "requests" && (
            <motion.div
              key="requests"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex flex-col gap-4"
            >
              <div className="rounded-[24px] p-5 sm:p-6 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-white">
                      <ClipboardList size={16} className="text-blue-500" />
                      Katılım Başvuruları ({joinRequests.length})
                    </h3>
                  </div>
                </div>

                {joinRequests.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 py-12 text-center dark:border-white/10">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                      <CheckCircle2 size={24} />
                    </div>
                    <p className="mt-3 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      Bekleyen başvuru bulunmuyor
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {joinRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex flex-col gap-3 rounded-2xl border border-black/5 bg-black/[0.03] p-4 dark:border-white/5 dark:bg-white/[0.04]"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          {/* User Info */}
                          <div className="flex items-center gap-3">
                            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-blue-600 shadow-sm">
                              {req.user.image ? (
                                <img
                                  src={req.user.image}
                                  alt={req.user.name || ""}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-white">
                                  <UserPlus size={16} />
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-neutral-900 dark:text-white">
                                {req.user.name || "İsimsiz"}
                              </p>
                              <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                                <Clock size={11} />
                                <span>
                                  {new Date(req.createdAt).toLocaleDateString("tr-TR", {
                                    day: "numeric",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2 self-end sm:self-center">
                            <button
                              onClick={() => {
                                setRejectingRequestId(req.id);
                                setRejectNote("");
                              }}
                              disabled={processingReqId === req.id}
                              className="inline-flex items-center gap-1 rounded-xl bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 transition-all hover:bg-red-500/20 active:scale-[0.97] dark:text-red-400"
                            >
                              <XCircle size={13} />
                              Reddet
                            </button>
                            <button
                              onClick={async () => {
                                setProcessingReqId(req.id);
                                await handleMemberAction("APPROVE_REQUEST", undefined, undefined, undefined, req.id);
                                setProcessingReqId(null);
                              }}
                              disabled={processingReqId === req.id}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-[0.97] disabled:opacity-60"
                            >
                              {processingReqId === req.id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <CheckCircle2 size={13} />
                              )}
                              Onayla
                            </button>
                          </div>
                        </div>

                        {/* Note */}
                        {req.message && (
                          <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.04] p-2.5 text-xs text-neutral-700 dark:text-neutral-300">
                            <p className="font-semibold text-neutral-500 dark:text-neutral-400 mb-0.5 text-[11px]">Başvuru Notu:</p>
                            <p className="leading-relaxed">{req.message}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* TAB 5: Duyurular */}
          {activeTab === "announcements" && (
            <motion.div
              key="announcements"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="grid gap-6 lg:grid-cols-12"
            >
              {/* Left Column: List */}
              <div className="flex flex-col gap-4 lg:col-span-7">
                <div className="rounded-[24px] p-5 sm:p-6 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-white">
                    <MessageSquare size={16} className="text-blue-500" />
                    Yayınlanan Duyurular ({announcements.length})
                  </h3>

                  {announcements.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 py-10 text-center dark:border-white/10">
                      <MessageSquare size={24} className="text-neutral-400" />
                      <p className="mt-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        Henüz duyuru yayınlanmadı
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {announcements.map((ann) => (
                        <div
                          key={ann.id}
                          className="relative flex flex-col gap-2 rounded-2xl border border-black/5 bg-black/[0.03] p-4 dark:border-white/5 dark:bg-white/[0.04]"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              {ann.isPinned && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                                  <Pin size={10} /> Sabit
                                </span>
                              )}
                              <span className="text-xs text-neutral-400">
                                {new Date(ann.createdAt).toLocaleDateString("tr-TR", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleTogglePinAnnouncement(ann)}
                                className="flex h-7 w-7 items-center justify-center rounded-lg bg-black/5 text-neutral-600 hover:bg-black/10 active:scale-[0.97] dark:bg-white/10 dark:text-neutral-300"
                                title={ann.isPinned ? "Sabitlemeyi Kaldır" : "Başa Sabitle"}
                              >
                                {ann.isPinned ? <PinOff size={12} /> : <Pin size={12} />}
                              </button>
                              <button
                                onClick={() => handleDeleteAnnouncement(ann.id)}
                                disabled={deletingAnnouncementId === ann.id}
                                className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-500/10 text-red-600 hover:bg-red-500/20 active:scale-[0.97] dark:text-red-400"
                                title="Duyuruyu Sil"
                              >
                                {deletingAnnouncementId === ann.id ? (
                                  <Loader2 size={12} className="animate-spin" />
                                ) : (
                                  <Trash2 size={12} />
                                )}
                              </button>
                            </div>
                          </div>

                          <h4 className="text-xs font-semibold text-neutral-900 dark:text-white">{ann.title}</h4>
                          <p className="whitespace-pre-line text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                            {ann.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Form */}
              <div className="flex flex-col gap-4 lg:col-span-5">
                <div className="rounded-[24px] p-5 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                    <Sparkles size={16} className="text-blue-500" />
                    Yeni Duyuru
                  </h3>

                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">Başlık</label>
                      <input
                        type="text"
                        value={announcementForm.title}
                        onChange={(e) => setAnnouncementForm((prev) => ({ ...prev, title: e.target.value }))}
                        maxLength={120}
                        placeholder="Örn: Bu Haftanın Kitap Tahlili"
                        className="rounded-2xl border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] px-4 py-2 text-xs font-semibold outline-none focus:border-blue-500/50"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">Duyuru Metni</label>
                      <textarea
                        rows={5}
                        value={announcementForm.content}
                        onChange={(e) => setAnnouncementForm((prev) => ({ ...prev, content: e.target.value }))}
                        maxLength={4000}
                        placeholder="Kulüp üyelerine iletmek istediğiniz detayları buraya yazın..."
                        className="resize-none rounded-2xl border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] px-4 py-2.5 text-xs leading-relaxed outline-none focus:border-blue-500/50"
                      />
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] p-2.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      <input
                        type="checkbox"
                        checked={announcementForm.isPinned}
                        onChange={(e) => setAnnouncementForm((prev) => ({ ...prev, isPinned: e.target.checked }))}
                        className="h-3.5 w-3.5 rounded accent-blue-600"
                      />
                      <span>Başa sabitle</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleCreateAnnouncement}
                      disabled={creatingAnnouncement}
                      className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-blue-600 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 active:scale-[0.97] disabled:opacity-60"
                    >
                      {creatingAnnouncement ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <MessageSquare size={14} />
                      )}
                      Yayınla
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB: Puan Geçmişi */}
          {activeTab === "ledger" && (
            <motion.div
              key="ledger"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <ClubLedgerTab clubId={club.id} isManager={isManager} clubPoints={club.points} />
            </motion.div>
          )}

          {/* TAB: Başvuru Sayfası */}
          {activeTab === "admission" && (
            <motion.div
              key="admission"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <ClubAdmissionTab clubId={club.id} isManager={isManager} />
            </motion.div>
          )}

          {/* TAB: Davetler */}
          {activeTab === "invitations" && (
            <motion.div
              key="invitations"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <ClubInvitationsTab clubId={club.id} isManager={isManager} />
            </motion.div>
          )}

          {/* TAB: Eser Çağrıları */}
          {activeTab === "submissions" && (
            <motion.div
              key="submissions"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <ClubSubmissionsTab clubId={club.id} isManager={isManager} />
            </motion.div>
          )}

          {/* TAB: Yönetim Durumu */}
          {activeTab === "governance" && (
            <motion.div
              key="governance"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <ClubGovernanceTab clubId={club.id} isManager={isManager} />
            </motion.div>
          )}

          {/* TAB 6: Tehlikeli Bölge */}
          {activeTab === "danger" && isOwner && (
            <motion.div
              key="danger"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex flex-col gap-6"
            >
              <div className="rounded-[24px] border border-red-500/20 bg-red-500/5 p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-500/15 text-red-600">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">Tehlikeli İşlemler Bölgesi</h3>
                    <p className="text-xs text-red-600/80 dark:text-red-400/80">
                      Bu alandaki işlemler geri alınamaz.
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 border-t border-red-500/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold text-neutral-900 dark:text-white">Kulübü Tamamen Kapat / Sil</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Kulüp devre dışı bırakılır, sohbet geçmişi ve üyelikler arşive alınır.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-red-700 active:scale-[0.97]"
                  >
                    <Trash2 size={13} />
                    Kulübü Sil
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Reject Request Modal */}
      <AnimatePresence>
        {rejectingRequestId && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!processingReqId) setRejectingRequestId(null);
            }}
          >
            <motion.div
              className="relative w-full max-w-md rounded-[24px] border border-black/10 bg-white p-6 shadow-2xl ring-1 ring-black/5 dark:border-white/10 dark:bg-neutral-950 dark:ring-white/10"
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setRejectingRequestId(null)}
                aria-label="Modalı kapat"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 transition-colors hover:bg-black/10 hover:text-neutral-900 dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-white/15 dark:hover:text-white"
              >
                <X size={18} />
              </button>

              <div className="mb-5 flex items-start gap-4 pr-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600 ring-8 ring-red-50 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/5">
                  <XCircle size={22} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold leading-tight text-neutral-950 dark:text-white">
                    Başvuruyu Reddet
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                    Kullanıcıya iletilecek isteğe bağlı bir red açıklaması yazabilirsiniz.
                  </p>
                </div>
              </div>

              <textarea
                rows={3}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Örn: Kulüp kontenjanımız dolmuştur veya kriterler sağlanamamaktadır..."
                className="w-full resize-none rounded-2xl border border-black/5 bg-black/5 p-3 text-sm outline-none transition-colors focus:border-red-500/50 dark:border-white/10 dark:bg-black/20"
              />

              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setRejectingRequestId(null)}
                  className="rounded-xl bg-black/5 px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const reqId = rejectingRequestId;
                    setRejectingRequestId(null);
                    setProcessingReqId(reqId);
                    await handleMemberAction("REJECT_REQUEST", undefined, undefined, undefined, reqId, rejectNote);
                    setProcessingReqId(null);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700"
                >
                  <XCircle size={16} />
                  Başvuruyu Reddet
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Remove Member Confirmation Modal */}
      <AnimatePresence>
        {removingMember && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRemovingMember(null)}
          >
            <motion.div
              className="relative w-full max-w-md rounded-[24px] border border-black/10 bg-white p-6 shadow-2xl ring-1 ring-black/5 dark:border-white/10 dark:bg-neutral-950 dark:ring-white/10"
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setRemovingMember(null)}
                aria-label="Modalı kapat"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 transition-colors hover:bg-black/10 hover:text-neutral-900 dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-white/15 dark:hover:text-white"
              >
                <X size={18} />
              </button>

              <div className="mb-5 flex items-start gap-4 pr-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600 ring-8 ring-red-50 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/5">
                  <UserMinus size={22} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold leading-tight text-neutral-950 dark:text-white">
                    Üyeyi Kulüpten Çıkar
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                    <strong className="text-neutral-900 dark:text-white">
                      {removingMember.user.name || "Kullanıcı"}
                    </strong>{" "}
                    adlı üyeyi kulüpten çıkarmak üzeresiniz. Üyenin kulüp içi puanları ve yetkileri sonlandırılacaktır.
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setRemovingMember(null)}
                  className="rounded-xl bg-black/5 px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const m = removingMember;
                    setRemovingMember(null);
                    await handleMemberAction("REMOVE_MEMBER", m.id);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700"
                >
                  <Trash2 size={16} />
                  Kulüpten Çıkar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Club Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setShowDeleteModal(false);
              setDeleteConfirmText("");
            }}
          >
            <motion.div
              className="relative w-full max-w-md rounded-[24px] border border-black/10 bg-white p-6 shadow-2xl ring-1 ring-black/5 dark:border-white/10 dark:bg-neutral-950 dark:ring-white/10"
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmText("");
                }}
                aria-label="Modalı kapat"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 transition-colors hover:bg-black/10 hover:text-neutral-900 dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-white/15 dark:hover:text-white"
              >
                <X size={18} />
              </button>

              <div className="mb-5 flex items-start gap-4 pr-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600 ring-8 ring-red-50 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/5">
                  <Trash2 size={22} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold leading-tight text-neutral-950 dark:text-white">
                    Kulübü Kalıcı Olarak Sil
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                    Bu işlem kulübü, tüm sohbet geçmişini ve üyelikleri devre dışı bırakır. Bu işlem geri alınamaz.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                  Onaylamak için kulüp adını yazın:{" "}
                  <span className="rounded-md bg-black/5 px-2 py-0.5 font-mono font-semibold text-neutral-900 dark:bg-white/10 dark:text-white">
                    {club.name}
                  </span>
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={club.name}
                  className="w-full rounded-2xl border border-black/5 bg-black/5 px-4 py-3 text-sm font-semibold outline-none transition-colors focus:border-red-500/50 dark:border-white/10 dark:bg-black/20"
                />
              </div>

              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteConfirmText("");
                  }}
                  className="rounded-xl bg-black/5 px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={handleDeleteClub}
                  disabled={deleteConfirmText.trim().toLowerCase() !== club.name.trim().toLowerCase()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 size={16} />
                  Kulübü Sil
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
