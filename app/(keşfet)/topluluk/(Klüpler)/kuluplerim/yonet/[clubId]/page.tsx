"use client"

import * as React from "react"
import {
  Users, Crown, Shield, Settings, Trash2, UserMinus, UserPlus,
  Save, Loader2, ArrowLeft, ChevronDown, AlertTriangle,
  Image as ImageIcon, FileText, Lock, Globe, Mail,
  ClipboardList, CheckCircle2, XCircle, MessageSquare, Clock
} from "lucide-react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { useRouter, useParams } from "next/navigation"
import { useToast } from "@/components/ui/use-toast"
import { CLUB_DESCRIPTION_MAX_LENGTH, CLUB_NAME_MAX_LENGTH } from "@/lib/club-limits"
import { LoginRequired } from "@/components/community/LoginRequired"

interface MemberData {
  id: string
  role: string
  points: number
  joinedAt: string
  user: { id: string; name: string | null; image: string | null; email: string | null }
}

interface ClubDetail {
  id: string; name: string; slug: string; description: string
  logo?: string | null; cover?: string | null; category?: string | null
  rules?: string | null; capacity: number; privacy: string; points: number
  ownerId: string; vicePresidentId?: string | null
  owner: { id: string; name: string | null; image: string | null; email: string | null }
  vicePresident?: { id: string; name: string | null; image: string | null; email: string | null } | null
  members: MemberData[]
  _count: { members: number }
}

interface JoinRequestData {
  id: string
  message?: string | null
  status: string
  createdAt: string
  user: { id: string; name: string | null; image: string | null; email: string | null }
}

interface AnnouncementData {
  id: string
  title: string
  content: string
  isPinned: boolean
  createdAt: string
  creator: { id: string; name: string | null; image: string | null }
}

const roleLabels: Record<string, string> = {
  PRESIDENT: "Başkan", VICE_PRESIDENT: "Başkan Yardımcısı",
  MODERATOR: "Moderatör", MEMBER: "Üye",
}

const roleColors: Record<string, string> = {
  PRESIDENT: "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-400",
  VICE_PRESIDENT: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-400",
  MODERATOR: "bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-400",
  MEMBER: "bg-neutral-100 text-neutral-700 dark:bg-white/10 dark:text-neutral-300",
}

function CharacterCounter({ value, max }: { value: string; max: number }) {
  const remaining = Math.max(0, max - value.length)
  const isTight = remaining <= Math.ceil(max * 0.12)

  return (
    <span
      aria-live="polite"
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
        isTight
          ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
          : "bg-black/5 text-neutral-500 dark:bg-white/10 dark:text-neutral-400"
      }`}
    >
      {remaining} kaldı
    </span>
  )
}

const limitText = (value: string, max: number) => value.slice(0, max)

function RequestCard({ req, processing, onApprove, onReject }: {
  req: JoinRequestData; processing: boolean
  onApprove: () => void; onReject: (notes?: string) => void
}) {
  const [showRejectNotes, setShowRejectNotes] = React.useState(false)
  const [rejectNotes, setRejectNotes] = React.useState("")

  return (
    <div className="rounded-2xl bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white overflow-hidden">
            {req.user.image ? <img src={req.user.image} className="w-full h-full object-cover" /> : <UserPlus size={18} />}
          </div>
          <div>
            <p className="font-semibold">{req.user.name || "İsimsiz"}</p>
            <div className="flex items-center gap-2 text-xs text-neutral-500">
              <Clock size={12} />
              {new Date(req.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}
            </div>
          </div>
        </div>
        <span className="bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400 px-3 py-1 rounded-xl text-xs font-bold">Bekliyor</span>
      </div>

      {req.message && (
        <div className="bg-black/5 dark:bg-white/5 rounded-xl p-3 text-sm flex items-start gap-2">
          <MessageSquare size={14} className="text-neutral-400 mt-0.5 shrink-0" />
          <p className="text-neutral-700 dark:text-neutral-300">{req.message}</p>
        </div>
      )}

      {showRejectNotes && (
        <div className="flex flex-col gap-2">
          <textarea
            value={rejectNotes}
            onChange={(e) => setRejectNotes(e.target.value)}
            placeholder="Red sebebi yazın (isteğe bağlı)..."
            rows={2}
            className="bg-black/5 dark:bg-white/5 border-2 border-red-200 dark:border-red-500/20 rounded-xl px-4 py-2 outline-none text-sm resize-none focus:border-red-400 transition-colors"
          />
        </div>
      )}

      <div className="flex items-center gap-2 justify-end">
        {showRejectNotes ? (
          <>
            <button onClick={() => setShowRejectNotes(false)} disabled={processing}
              className="px-4 py-2 rounded-xl text-sm font-medium bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 transition-all">
              İptal
            </button>
            <button onClick={() => onReject(rejectNotes)} disabled={processing}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-red-600 text-white hover:bg-red-700 hover:scale-105 active:scale-95 transition-all disabled:opacity-60">
              {processing ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />} Reddet
            </button>
          </>
        ) : (
          <>
            <button onClick={() => setShowRejectNotes(true)} disabled={processing}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-500/25 hover:scale-105 active:scale-95 transition-all">
              <XCircle size={14} /> Reddet
            </button>
            <button onClick={onApprove} disabled={processing}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 hover:scale-105 active:scale-95 transition-all disabled:opacity-60">
              {processing ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />} Onayla
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default function ClubManagePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const { toast } = useToast()
  const clubId = params.clubId as string

  const [club, setClub] = React.useState<ClubDetail | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [activeTab, setActiveTab] = React.useState<"settings" | "members" | "requests" | "announcements" | "danger">("settings")
  const [joinRequests, setJoinRequests] = React.useState<JoinRequestData[]>([])
  const [announcements, setAnnouncements] = React.useState<AnnouncementData[]>([])
  const [processingReqId, setProcessingReqId] = React.useState<string | null>(null)
  const [creatingAnnouncement, setCreatingAnnouncement] = React.useState(false)

  // Form state
  const [form, setForm] = React.useState({
    name: "", description: "", rules: "", capacity: "50",
    privacy: "acik", category: "", logo: "", cover: "",
  })
  const [announcementForm, setAnnouncementForm] = React.useState({
    title: "",
    content: "",
    isPinned: false,
  })

  const showToast = React.useCallback(
    (msg: string, type: "ok" | "err" = "ok", title?: string) => {
      toast({
        title: title || (type === "ok" ? "İşlem tamamlandı" : "İşlem başarısız"),
        description: msg,
        variant: type === "err" ? "destructive" : undefined,
      })
    },
    [toast]
  )

  const fetchClub = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/clubs/manage?clubId=${clubId}`)
      const data = await res.json()
      if (data.club) {
        setClub(data.club)
        setJoinRequests(data.joinRequests || [])
        setForm({
          name: data.club.name || "",
          description: data.club.description || "",
          rules: data.club.rules || "",
          capacity: String(data.club.capacity || 50),
          privacy: data.club.privacy || "acik",
          category: data.club.category || "",
          logo: data.club.logo || "",
          cover: data.club.cover || "",
        })

        const announcementRes = await fetch(`/api/clubs/${encodeURIComponent(data.club.id)}/announcements`)
        const announcementData = await announcementRes.json()
        if (announcementRes.ok) {
          setAnnouncements(announcementData.announcements || [])
        }
      } else {
        showToast(data.error || "Kulüp bulunamadı.", "err", "Kulüp yüklenemedi")
      }
    } catch { showToast("Bağlantı hatası.", "err", "Kulüp yüklenemedi") }
    finally { setLoading(false) }
  }, [clubId, showToast])

  React.useEffect(() => {
    if (status === "authenticated") fetchClub()
  }, [status, fetchClub])

  const handleSave = async () => {
    const trimmedName = form.name.trim()
    const trimmedDescription = form.description.trim()

    if (!trimmedName) {
      showToast("Kulüp adı boş bırakılamaz.", "err", "Eksik bilgi")
      return
    }

    if (trimmedName.length > CLUB_NAME_MAX_LENGTH) {
      showToast(`Kulüp adı en fazla ${CLUB_NAME_MAX_LENGTH} karakter olabilir.`, "err", "Karakter sınırı")
      return
    }

    if (trimmedDescription.length > CLUB_DESCRIPTION_MAX_LENGTH) {
      showToast(`Açıklama en fazla ${CLUB_DESCRIPTION_MAX_LENGTH} karakter olabilir.`, "err", "Karakter sınırı")
      return
    }

    setSaving(true)
    try {
      const res = await fetch("/api/clubs/manage", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clubId, ...form, name: trimmedName, description: trimmedDescription, capacity: parseInt(form.capacity) || 50 }),
      })
      const data = await res.json()
      if (data.success) { showToast("Kulüp ayarları kaydedildi.", "ok", "Ayarlar kaydedildi"); fetchClub() }
      else showToast(data.error || "Ayarlar kaydedilemedi.", "err", "Ayarlar kaydedilemedi")
    } catch { showToast("Bağlantı hatası.", "err", "Ayarlar kaydedilemedi") }
    finally { setSaving(false) }
  }

  const handleMemberAction = async (action: string, memberId?: string, targetUserId?: string, role?: string, requestId?: string, reviewNotes?: string) => {
    try {
      const res = await fetch("/api/clubs/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, clubId, memberId, targetUserId, role, requestId, reviewNotes }),
      })
      const data = await res.json()
      if (data.success) {
        showToast(data.message || "Kulüp yönetimi güncellendi.", "ok", "İşlem tamamlandı")
        fetchClub()
        return true
      }
      showToast(data.error || "İşlem tamamlanamadı.", "err", "İşlem başarısız")
      return false
    } catch {
      showToast("Bağlantı hatası.", "err", "İşlem başarısız")
      return false
    }
  }

  const handleCreateAnnouncement = async () => {
    setCreatingAnnouncement(true)
    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(clubId)}/announcements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(announcementForm),
      })
      const data = await res.json()
      if (data.success) {
        showToast("Duyuru kulüp sayfasında yayınlandı.", "ok", "Duyuru yayınlandı")
        setAnnouncementForm({ title: "", content: "", isPinned: false })
        fetchClub()
      } else {
        showToast(data.error || "Duyuru oluşturulamadı.", "err", "Duyuru oluşturulamadı")
      }
    } catch {
      showToast("Bağlantı hatası.", "err", "Duyuru oluşturulamadı")
    } finally {
      setCreatingAnnouncement(false)
    }
  }

  const handleDeleteClub = async () => {
    if (!confirm("Kulübü silmek istediğine emin misin? Bu işlem geri alınamaz.")) return
    const deleted = await handleMemberAction("DELETE_CLUB")
    if (deleted) router.push("/topluluk/kuluplerim")
  }

  const isOwner = club?.ownerId === session?.user?.id

  if (status === "loading" || loading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <Loader2 size={32} className="animate-spin text-blue-500" />
      <p className="text-sm text-neutral-500">Kulüp bilgileri yükleniyor...</p>
    </div>
  )

  if (status === "unauthenticated") {
    return (
      <LoginRequired
        title="Kulüp Yönetimine Erişmek İçin Giriş Yapmalısın"
        description="Sahibi olduğun veya yönetici rolüne sahip olduğun kulüplerin ayarlarını düzenlemek, üyeleri ve başvuruları yönetmek için giriş yapmalısın."
      />
    )
  }

  if (!club) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <AlertTriangle size={40} className="text-red-500" />
      <p className="text-lg font-semibold">Kulüp bulunamadı veya yetkiniz yok.</p>
      <Link href="/topluluk/kuluplerim" className="text-blue-500 hover:underline flex items-center gap-2">
        <ArrowLeft size={16} /> Kulüplerime Dön
      </Link>
    </div>
  )

  return (
    <div className="pb-24">
      <section className="flex mx-auto max-w-[70rem] min-h-[40vh] px-10 max-sm:px-5">
        <div className="flex flex-col gap-6 w-full">

          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/topluluk/kuluplerim" className="w-10 h-10 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-center hover:scale-110 active:scale-95 transition-all">
                <ArrowLeft size={20} />
              </Link>
              <div className="flex items-center gap-3">
                {club.logo ? (
                  <img src={club.logo} alt={club.name} className="w-12 h-12 rounded-2xl object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white">
                    <Crown size={20} />
                  </div>
                )}
                <div>
                  <h1 className="text-2xl font-bold">{club.name}</h1>
                  <p className="text-sm text-neutral-500">Kulüp Yönetimi</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-400 px-3 py-1 rounded-xl font-bold">
                {club.points.toLocaleString()} Puan
              </span>
              <span className="bg-black/5 dark:bg-white/5 px-3 py-1 rounded-xl font-medium">
                {club._count.members} Üye
              </span>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-2 border-b-2 border-black/5 dark:border-white/5 pb-0">
            {([
              { key: "settings" as const, label: "Ayarlar", icon: <Settings size={16} /> },
              { key: "members" as const, label: "Üyeler", icon: <Users size={16} /> },
              { key: "requests" as const, label: "Başvurular", icon: <ClipboardList size={16} />, badge: joinRequests.length },
              { key: "announcements" as const, label: "Duyurular", icon: <MessageSquare size={16} />, badge: announcements.length },
              ...(isOwner ? [{ key: "danger" as const, label: "Tehlikeli", icon: <AlertTriangle size={16} /> }] : []),
            ] as { key: typeof activeTab; label: string; icon: React.ReactNode; badge?: number }[]).map((tab) => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-[2px] transition-all ${
                  activeTab === tab.key
                    ? "border-blue-500 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
                }`}
              >
                {tab.icon} {tab.label}
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold min-w-[20px] text-center">{tab.badge}</span>
                )}
              </button>
            ))}
          </div>

          {/* Settings Tab */}
          {activeTab === "settings" && (
            <div className="grid grid-cols-2 gap-6">
              <div className="col-span-2 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-sm font-semibold">Kulüp Adı</label>
                  <CharacterCounter value={form.name} max={CLUB_NAME_MAX_LENGTH} />
                </div>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: limitText(e.target.value, CLUB_NAME_MAX_LENGTH) })}
                  maxLength={CLUB_NAME_MAX_LENGTH}
                  className="bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 rounded-xl px-4 py-3 outline-none focus:border-blue-500/50 transition-colors" />
              </div>
              <div className="col-span-2 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-sm font-semibold">Açıklama</label>
                  <CharacterCounter value={form.description} max={CLUB_DESCRIPTION_MAX_LENGTH} />
                </div>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: limitText(e.target.value, CLUB_DESCRIPTION_MAX_LENGTH) })} rows={3}
                  maxLength={CLUB_DESCRIPTION_MAX_LENGTH}
                  className="bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 rounded-xl px-4 py-3 outline-none focus:border-blue-500/50 transition-colors resize-none" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold">Kategori</label>
                <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Şiir, Roman, Öykü..."
                  className="bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 rounded-xl px-4 py-3 outline-none focus:border-blue-500/50 transition-colors" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold">Kapasite</label>
                <input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  className="bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 rounded-xl px-4 py-3 outline-none focus:border-blue-500/50 transition-colors" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold">Gizlilik</label>
                <select value={form.privacy} onChange={(e) => setForm({ ...form, privacy: e.target.value })}
                  className="bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 rounded-xl px-4 py-3 outline-none focus:border-blue-500/50 transition-colors">
                  <option value="acik">Açık — Herkes katılabilir</option>
                  <option value="davetli">Davetli — Başvuru gerekli</option>
                  <option value="kapali">Kapalı — Yeni üye kabul edilmez</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold">Logo URL</label>
                <input value={form.logo} onChange={(e) => setForm({ ...form, logo: e.target.value })}
                  placeholder="https://..."
                  className="bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 rounded-xl px-4 py-3 outline-none focus:border-blue-500/50 transition-colors" />
              </div>
              <div className="col-span-2 flex flex-col gap-1">
                <label className="text-sm font-semibold">Kurallar</label>
                <textarea value={form.rules} onChange={(e) => setForm({ ...form, rules: e.target.value })} rows={4}
                  placeholder="Kulüp kurallarını buraya yazın..."
                  className="bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 rounded-xl px-4 py-3 outline-none focus:border-blue-500/50 transition-colors resize-none" />
              </div>
              <div className="col-span-2">
                <button onClick={handleSave} disabled={saving}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold hover:scale-105 active:scale-95 transition-all disabled:opacity-60">
                  {saving ? <><Loader2 size={18} className="animate-spin" /> Kaydediliyor...</> : <><Save size={18} /> Değişiklikleri Kaydet</>}
                </button>
              </div>
            </div>
          )}

          {/* Members Tab */}
          {activeTab === "members" && (
            <div className="flex flex-col gap-4">
              {/* Yöneticiler */}
              <div className="flex flex-col gap-3">
                <h3 className="text-lg font-bold flex items-center gap-2"><Crown size={18} className="text-yellow-500" /> Yöneticiler</h3>
                <div className="grid grid-cols-2 gap-3">
                  {/* Başkan */}
                  <div className="rounded-2xl border-2 border-yellow-200 dark:border-yellow-500/20 bg-yellow-50 dark:bg-yellow-500/5 p-4 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-600 flex items-center justify-center text-white">
                      {club.owner.image ? <img src={club.owner.image} className="w-full h-full rounded-xl object-cover" /> : <Crown size={18} />}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold">{club.owner.name}</p>
                      <p className="text-xs text-yellow-700 dark:text-yellow-400">Başkan</p>
                    </div>
                  </div>
                  {/* Başkan Yardımcısı */}
                  <div className="rounded-2xl border-2 border-blue-200 dark:border-blue-500/20 bg-blue-50 dark:bg-blue-500/5 p-4 flex items-center gap-4">
                    {club.vicePresident ? (
                      <>
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white">
                          {club.vicePresident.image ? <img src={club.vicePresident.image} className="w-full h-full rounded-xl object-cover" /> : <Shield size={18} />}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold">{club.vicePresident.name}</p>
                          <p className="text-xs text-blue-700 dark:text-blue-400">Başkan Yardımcısı</p>
                        </div>
                        {isOwner && (
                          <button onClick={() => handleMemberAction("REMOVE_VICE_PRESIDENT")}
                            className="text-red-500 hover:bg-red-100 dark:hover:bg-red-500/10 p-2 rounded-lg transition-all" title="Yardımcıyı kaldır">
                            <UserMinus size={16} />
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="flex-1 text-center">
                        <p className="text-sm text-neutral-500">Henüz atanmadı</p>
                        <p className="text-xs text-neutral-400">Üyeler listesinden atayabilirsiniz</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Üye Listesi */}
              <div className="flex flex-col gap-3">
                <h3 className="text-lg font-bold flex items-center gap-2"><Users size={18} /> Üyeler ({club.members.length})</h3>
                {club.members.length === 0 ? (
                  <div className="text-center py-8 text-neutral-500 rounded-2xl border-2 border-dashed border-black/10 dark:border-white/10">
                    Henüz üye yok.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {club.members.map((m) => (
                      <div key={m.id} className="rounded-2xl bg-black/5 dark:bg-white/5 p-4 flex items-center gap-4 hover:bg-black/10 dark:hover:bg-white/10 transition-all">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neutral-400 to-neutral-600 flex items-center justify-center text-white overflow-hidden">
                          {m.user.image ? <img src={m.user.image} className="w-full h-full object-cover" /> : <Users size={16} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate">{m.user.name || "İsimsiz"}</p>
                          <div className="flex items-center gap-2 text-xs text-neutral-500">
                            <span className={`px-2 py-0.5 rounded-lg font-medium ${roleColors[m.role]}`}>{roleLabels[m.role]}</span>
                            <span>{m.points} puan</span>
                            <span>•</span>
                            <span>{new Date(m.joinedAt).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}</span>
                          </div>
                        </div>
                        {/* Aksiyonlar (sadece owner ve farklı kullanıcı) */}
                        {isOwner && m.user.id !== club.ownerId && (
                          <div className="flex items-center gap-1">
                            {!club.vicePresidentId && m.role !== "VICE_PRESIDENT" && (
                              <button onClick={() => handleMemberAction("SET_VICE_PRESIDENT", undefined, m.user.id)}
                                className="text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-500/10 p-2 rounded-lg transition-all" title="Yardımcı ata">
                                <Shield size={16} />
                              </button>
                            )}
                            <button onClick={() => { if (confirm(`${m.user.name} üyesini çıkarmak istiyor musun?`)) handleMemberAction("REMOVE_MEMBER", m.id) }}
                              className="text-red-500 hover:bg-red-100 dark:hover:bg-red-500/10 p-2 rounded-lg transition-all" title="Üyeyi çıkar">
                              <UserMinus size={16} />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Requests Tab */}
          {activeTab === "requests" && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <ClipboardList size={18} className="text-blue-500" /> Katılma Başvuruları
                </h3>
                <span className="text-sm text-neutral-500">{joinRequests.length} bekleyen başvuru</span>
              </div>

              {joinRequests.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3 rounded-2xl border-2 border-dashed border-black/10 dark:border-white/10">
                  <div className="w-14 h-14 rounded-2xl bg-black/5 dark:bg-white/5 flex items-center justify-center">
                    <CheckCircle2 size={24} className="text-emerald-500" />
                  </div>
                  <p className="text-neutral-500 font-medium">Bekleyen başvuru yok</p>
                  <p className="text-xs text-neutral-400">Tüm başvurular değerlendirilmiş.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {joinRequests.map((req) => (
                    <RequestCard
                      key={req.id}
                      req={req}
                      processing={processingReqId === req.id}
                      onApprove={async () => {
                        setProcessingReqId(req.id)
                        await handleMemberAction("APPROVE_REQUEST", undefined, undefined, undefined, req.id)
                        setProcessingReqId(null)
                      }}
                      onReject={async (notes?: string) => {
                        setProcessingReqId(req.id)
                        await handleMemberAction("REJECT_REQUEST", undefined, undefined, undefined, req.id, notes)
                        setProcessingReqId(null)
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Announcements Tab */}
          {activeTab === "announcements" && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <div className="flex flex-col gap-3">
                <h3 className="flex items-center gap-2 text-lg font-bold">
                  <MessageSquare size={18} className="text-blue-500" /> Yayınlanan Duyurular
                </h3>
                {announcements.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {announcements.map((announcement) => (
                      <div key={announcement.id} className="rounded-2xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          {announcement.isPinned && (
                            <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                              Sabit
                            </span>
                          )}
                          <span className="text-xs text-neutral-500">
                            {new Date(announcement.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <p className="font-bold">{announcement.title}</p>
                        <p className="mt-2 line-clamp-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{announcement.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border-2 border-dashed border-black/10 py-10 text-center text-sm text-neutral-500 dark:border-white/10">
                    Henüz duyuru yayınlanmadı.
                  </div>
                )}
              </div>

              <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5">
                <h3 className="mb-4 text-lg font-bold">Yeni Duyuru</h3>
                <div className="flex flex-col gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-sm font-semibold">Başlık</span>
                    <input
                      value={announcementForm.title}
                      onChange={(e) => setAnnouncementForm((current) => ({ ...current, title: e.target.value }))}
                      maxLength={120}
                      className="rounded-xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-sm font-semibold">Duyuru Metni</span>
                    <textarea
                      value={announcementForm.content}
                      onChange={(e) => setAnnouncementForm((current) => ({ ...current, content: e.target.value }))}
                      rows={7}
                      maxLength={4000}
                      className="resize-none rounded-xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm leading-6 outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                    />
                  </label>
                  <label className="flex items-center gap-2 rounded-xl bg-black/5 p-3 text-sm font-semibold dark:bg-white/5">
                    <input
                      type="checkbox"
                      checked={announcementForm.isPinned}
                      onChange={(e) => setAnnouncementForm((current) => ({ ...current, isPinned: e.target.checked }))}
                    />
                    Sabit duyuru olarak öne çıkar
                  </label>
                  <button
                    type="button"
                    onClick={handleCreateAnnouncement}
                    disabled={creatingAnnouncement}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
                  >
                    {creatingAnnouncement ? <Loader2 size={17} className="animate-spin" /> : <MessageSquare size={17} />}
                    Duyuruyu Yayınla
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Danger Zone */}
          {activeTab === "danger" && isOwner && (
            <div className="flex flex-col gap-6">
              <div className="rounded-3xl border-2 border-red-200 dark:border-red-500/20 bg-red-50 dark:bg-red-500/5 p-6 flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-500 flex items-center justify-center text-white">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-red-700 dark:text-red-400">Tehlikeli Bölge</h3>
                    <p className="text-sm text-red-600 dark:text-red-400/80">Bu işlemler geri alınamaz.</p>
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between bg-white dark:bg-black/20 rounded-xl p-4 border border-red-200 dark:border-red-500/20">
                    <div>
                      <p className="font-semibold text-red-700 dark:text-red-400">Kulübü Sil</p>
                      <p className="text-sm text-red-500">Kulüp ve tüm verileri kalıcı olarak silinir.</p>
                    </div>
                    <button onClick={handleDeleteClub}
                      className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-xl font-semibold hover:scale-105 active:scale-95 transition-all flex items-center gap-2">
                      <Trash2 size={16} /> Kulübü Sil
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </section>
    </div>
  )
}
