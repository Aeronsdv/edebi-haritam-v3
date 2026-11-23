"use client";

import { useState, useEffect, useMemo } from "react";
import { widthPct } from "@/lib/tw";
import * as kit from "@/components/admin/list-kit";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  ShieldAlert,
  Vote,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Play,
  RotateCw,
  Search,
  Sliders,
  ChevronRight,
  UserCheck,
  Calendar,
  Layers,
  ArrowRight,
  Check,
  X,
  ExternalLink,
  Info,
  ShieldCheck,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";

interface ClubOwner {
  id: string;
  name: string | null;
  image: string | null;
  email: string | null;
}

interface GovernanceCase {
  id: string;
  clubId: string;
  triggerReason: string;
  status: string;
  warningIssuedAt: string;
  deadlineAt: string;
  resolvedAt: string | null;
  summary: string | null;
  createdAt: string;
  club: {
    id: string;
    name: string;
    slug: string;
    points: number;
    owner: ClubOwner;
    vicePresident: ClubOwner | null;
    _count: { members: number };
  };
  petitions?: Array<{
    id: string;
    userId: string;
    user: { id: string; name: string | null; image: string | null };
    createdAt: string;
  }>;
  elections?: Array<{
    id: string;
    type: string;
    stage: string;
    candidates: Array<{ id: string; user: { id: string; name: string | null } }>;
    _count?: { votes: number };
  }>;
}

interface ClubItem {
  id: string;
  name: string;
  slug: string;
  points: number;
  owner: { id: string; name: string | null; email: string | null };
  governanceSettings?: {
    id: string;
    autoHandoverEnabled: boolean;
    activityMinPoints: number;
    activityWindowDays: number;
    gracePeriodDays: number;
  } | null;
  _count: { members: number };
}

interface GovernanceSummary {
  totalClubs: number;
  openWarnings: number;
  petitionsPending: number;
  votesInProgress: number;
  electionsInProgress: number;
  handoverCompleted: number;
}

export default function AdminGovernancePage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [runningAudit, setRunningAudit] = useState(false);
  const [cases, setCases] = useState<GovernanceCase[]>([]);
  const [clubs, setClubs] = useState<ClubItem[]>([]);
  const [summary, setSummary] = useState<GovernanceSummary>({
    totalClubs: 0,
    openWarnings: 0,
    petitionsPending: 0,
    votesInProgress: 0,
    electionsInProgress: 0,
    handoverCompleted: 0,
  });

  const [activeTab, setActiveTab] = useState<"cases" | "clubs">("cases");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal states
  const [selectedCase, setSelectedCase] = useState<GovernanceCase | null>(null);
  const [actionModal, setActionModal] = useState<"DISMISS" | "EXTEND" | "FORCE" | null>(null);
  const [extendDays, setExtendDays] = useState<number>(14);
  const [actionNotes, setActionNotes] = useState<string>("");
  const [forceNewPresidentId, setForceNewPresidentId] = useState<string>("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/clubs/governance");
      if (!res.ok) {
        throw new Error("Veriler yüklenemedi.");
      }
      const data = await res.json();
      setCases(data.cases || []);
      setClubs(data.clubs || []);
      setSummary(
        data.summary || {
          totalClubs: 0,
          openWarnings: 0,
          petitionsPending: 0,
          votesInProgress: 0,
          electionsInProgress: 0,
          handoverCompleted: 0,
        }
      );
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Veriler yüklenirken bir sorun oluştu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRunAudit = async (clubId?: string) => {
    setRunningAudit(true);
    try {
      const res = await fetch("/api/admin/clubs/governance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clubId ? { clubId } : {}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Denetim çalıştırılamadı.");

      toast({
        title: "Denetim Tamamlandı",
        description: clubId ? "Kulüp başarıyla denetlendi." : "Tüm kulüpler başarıyla denetlendi!",
      });
      fetchData();
    } catch (err: any) {
      toast({
        title: "Denetim Hatası",
        description: err.message || "İşlem sırasında hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setRunningAudit(false);
    }
  };

  const handleToggleAutoHandover = async (clubId: string, currentValue: boolean) => {
    try {
      const res = await fetch(`/api/clubs/${clubId}/governance`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoHandoverEnabled: !currentValue }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ayar güncellenemedi.");

      toast({
        title: !currentValue ? "Otomatik Devir Aktif" : "Gözlem Modu Aktif",
        description: !currentValue
          ? "Bu kulüp için otomatik devir süreci etkinleştirildi."
          : "Otomatik devir durduruldu, kulüp gözlem moduna alındı.",
      });

      setClubs((prev) =>
        prev.map((c) =>
          c.id === clubId
            ? {
                ...c,
                governanceSettings: {
                  ...(c.governanceSettings || {
                    id: "",
                    activityMinPoints: 25,
                    activityWindowDays: 30,
                    gracePeriodDays: 14,
                  }),
                  autoHandoverEnabled: !currentValue,
                },
              }
            : c
        )
      );
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Ayar kaydedilemedi.",
        variant: "destructive",
      });
    }
  };

  const handleExecuteAction = async () => {
    if (!selectedCase || !actionModal) return;
    setIsSubmittingAction(true);

    try {
      const payload: any = {
        action: actionModal,
        caseId: selectedCase.id,
        notes: actionNotes,
      };

      if (actionModal === "EXTEND") {
        payload.extendDays = extendDays;
      } else if (actionModal === "FORCE") {
        payload.action = "FORCE_HANDOVER";
        payload.newPresidentId = forceNewPresidentId;
      }

      const res = await fetch(`/api/admin/clubs/${selectedCase.clubId}/governance`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "İşlem başarısız.");

      toast({
        title: "İşlem Uygulandı",
        description: "Yönetim müdahalesi başarıyla uygulandı.",
      });

      setActionModal(null);
      setSelectedCase(null);
      setActionNotes("");
      setForceNewPresidentId("");
      fetchData();
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "İşlem sırasında bir hata meydana geldi.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "OPEN_WARNING":
        return <kit.Pill tone="warn" icon={Clock}>14 günlük uyarı</kit.Pill>;
      case "PETITION_PENDING":
        return <kit.Pill tone="accent" icon={Users}>İmza toplama</kit.Pill>;
      case "VOTE_IN_PROGRESS":
        return <kit.Pill tone="accent" icon={Vote}>Güven oylaması</kit.Pill>;
      case "ELECTION_IN_PROGRESS":
        return <kit.Pill tone="accent" icon={Vote}>Genel seçim</kit.Pill>;
      case "HANDOVER_COMPLETED":
        return <kit.Pill tone="good" icon={CheckCircle2}>Devir tamamlandı</kit.Pill>;
      case "RESOLVED":
        return <kit.Pill tone="good" icon={CheckCircle2}>Çözüldü</kit.Pill>;
      case "DISMISSED":
        return <kit.Pill icon={XCircle}>Kapatıldı</kit.Pill>;
      default:
        return <kit.Pill>{status}</kit.Pill>;
    }
  };

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" &&
          ["OPEN_WARNING", "PETITION_PENDING", "VOTE_IN_PROGRESS", "ELECTION_IN_PROGRESS"].includes(c.status)) ||
        c.status === statusFilter;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        c.club.name.toLowerCase().includes(q) ||
        (c.club.owner.name && c.club.owner.name.toLowerCase().includes(q)) ||
        (c.summary && c.summary.toLowerCase().includes(q));

      return matchesStatus && matchesSearch;
    });
  }, [cases, statusFilter, searchQuery]);

  const filteredClubs = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return clubs;
    return clubs.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.owner.name && c.owner.name.toLowerCase().includes(q)) ||
        (c.owner.email && c.owner.email.toLowerCase().includes(q))
    );
  }, [clubs, searchQuery]);

  const activeCasesCount = useMemo(() => {
    return cases.filter((c) =>
      ["OPEN_WARNING", "PETITION_PENDING", "VOTE_IN_PROGRESS", "ELECTION_IN_PROGRESS"].includes(c.status)
    ).length;
  }, [cases]);

  return (
    <div>
      <kit.ListHeader
        title="Kulüp yönetişimi"
        description="Başkanlık denetimleri, üye imzaları, güven oylamaları ve devir süreçleri."
        count={cases.length}
        onRefresh={() => fetchData()}
        refreshing={loading}
      >
        <Link href="/topluluk/kulupler" target="_blank" className={kit.btn.secondary}>
          <ExternalLink className="size-4" /> Toplulukta gör
        </Link>
        <button onClick={() => handleRunAudit()} disabled={runningAudit} className={kit.btn.primary}>
          {runningAudit ? <RefreshCw className="size-4 animate-spin" /> : <Play className="size-4" />}
          {runningAudit ? "Denetleniyor…" : "Toplu denetim"}
        </button>
      </kit.ListHeader>

      <kit.StatStrip
        items={[
          { label: "Toplam kulüp", value: summary.totalClubs, icon: Layers },
          { label: "14 günlük uyarı", value: summary.openWarnings, icon: Clock, tone: summary.openWarnings > 0 ? "warn" : "default" },
          { label: "İmza toplama", value: summary.petitionsPending, icon: Users },
          { label: "Oylama / devir", value: summary.votesInProgress + summary.electionsInProgress + summary.handoverCompleted, icon: Vote },
        ]}
      />

      <kit.Toolbar>
        <kit.Segmented
          layoutId="gov-tab"
          value={activeTab}
          onChange={(v) => setActiveTab(v as "cases" | "clubs")}
          options={[
            { value: "cases", label: `Dosyalar (${cases.length})` },
            { value: "clubs", label: `Politikalar (${clubs.length})` },
          ]}
        />
        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          <kit.SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Kulüp veya başkan ara…" />
          {activeTab === "cases" && (
            <kit.FilterMenu
              label="Durum"
              value={statusFilter}
              defaultValue="ALL"
              onChange={setStatusFilter}
              options={[
                { value: "ALL", label: "Tüm dosyalar" },
                { value: "ACTIVE", label: "Aktif", hint: String(activeCasesCount) },
                { value: "OPEN_WARNING", label: "14 günlük uyarı" },
                { value: "PETITION_PENDING", label: "İmza toplama" },
                { value: "VOTE_IN_PROGRESS", label: "Güven oylaması" },
                { value: "ELECTION_IN_PROGRESS", label: "Genel seçim" },
                { value: "HANDOVER_COMPLETED", label: "Devir tamamlandı" },
                { value: "DISMISSED", label: "Kapatıldı" },
              ]}
            />
          )}
        </div>
      </kit.Toolbar>

      {/* Tab 1: Governance Cases */}
      {activeTab === "cases" && (
        <kit.ListPanel>
          {loading ? (
            <kit.LoadingState text="Dosyalar yükleniyor…" />
          ) : filteredCases.length === 0 ? (
            <kit.EmptyState icon={ShieldCheck} title="Yönetim dosyası yok" text="Filtrelere uyan açık ya da arşivlenmiş bir denetim kaydı bulunamadı." />
          ) : (
            filteredCases.map((c) => {
              const deadline = new Date(c.deadlineAt);
              const closed = ["RESOLVED", "HANDOVER_COMPLETED", "DISMISSED"].includes(c.status);
              const msLeft = deadline.getTime() - Date.now();
              const daysRemaining = Math.max(0, Math.ceil(msLeft / 86400000));
              const total = Math.max(1, deadline.getTime() - new Date(c.warningIssuedAt || c.createdAt).getTime());
              const progress = Math.min(100, Math.max(0, 100 - (msLeft / total) * 100));

              return (
                <div key={c.id} className="flex flex-col gap-4 border-b border-black/[0.05] px-5 py-4 last:border-0 dark:border-white/[0.06] lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/topluluk/kulupler/${c.club.id}`} target="_blank" className="truncate text-[15px] font-semibold hover:underline">
                        {c.club.name}
                      </Link>
                      {getStatusBadge(c.status)}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-neutral-500">
                      <span>Başkan: <span className="text-neutral-800 dark:text-neutral-200">{c.club.owner.name || "Bilinmiyor"}</span></span>
                      {c.club.vicePresident && <span>Yardımcı: <span className="text-neutral-800 dark:text-neutral-200">{c.club.vicePresident.name}</span></span>}
                      <span>{c.club._count.members} üye</span>
                      <span>{c.club.points.toLocaleString("tr-TR")} puan</span>
                      <span>{new Date(c.createdAt).toLocaleDateString("tr-TR")} açıldı</span>
                    </div>
                    {c.summary && <p className="rounded-xl bg-black/[0.03] px-3 py-2 text-[13px] text-neutral-600 dark:bg-white/[0.04] dark:text-neutral-300">{c.summary}</p>}
                    {c.petitions && c.petitions.length > 0 && (
                      <p className="flex items-center gap-1.5 text-[12.5px] text-neutral-500">
                        <Users className="size-3.5" />
                        {c.petitions.length} imza · {c.petitions.map((p) => p.user.name).filter(Boolean).slice(0, 3).join(", ")}
                        {c.petitions.length > 3 ? "…" : ""}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col gap-3 lg:w-64 lg:items-end">
                    <div className="w-full">
                      <div className="flex items-baseline justify-between text-[12px]">
                        <span className="text-neutral-500">Son tarih</span>
                        <span className={`font-medium tabular-nums ${!closed && msLeft < 0 ? "text-red-500" : ""}`}>
                          {deadline.toLocaleDateString("tr-TR")} · {closed ? "kapalı" : msLeft < 0 ? "süre doldu" : `${daysRemaining} gün`}
                        </span>
                      </div>
                      {!closed && (
                        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                          <div className={`h-full rounded-full ${widthPct(progress)} ${progress > 80 ? "bg-red-500" : "bg-blue-600"}`} />
                        </div>
                      )}
                    </div>
                    {!closed && (
                      <div className="flex flex-wrap gap-1.5">
                        <button onClick={() => { setSelectedCase(c); setActionModal("EXTEND"); }} className={kit.btn.ghost}>Süre uzat</button>
                        <button onClick={() => { setSelectedCase(c); setActionModal("DISMISS"); }} className={kit.btn.ghost + " text-red-600 dark:text-red-400"}>Kapat</button>
                        <button onClick={() => { setSelectedCase(c); setActionModal("FORCE"); }} className={kit.btn.primary + " h-8 px-3 text-[13px]"}>Devret</button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </kit.ListPanel>
      )}

      {/* Tab 2: Club Governance Settings */}
      {activeTab === "clubs" && (
        <kit.ListPanel>
          {loading ? (
            <kit.LoadingState text="Kulüpler yükleniyor…" />
          ) : filteredClubs.length === 0 ? (
            <kit.EmptyState icon={Layers} title="Kulüp bulunamadı" />
          ) : (
            filteredClubs.map((club) => {
              const autoEnabled = club.governanceSettings?.autoHandoverEnabled ?? false;
              const minPoints = club.governanceSettings?.activityMinPoints ?? 25;
              const windowDays = club.governanceSettings?.activityWindowDays ?? 30;
              const grace = club.governanceSettings?.gracePeriodDays ?? 14;
              return (
                <kit.ListRow
                  key={club.id}
                  leading={<kit.Thumb text={club.name} />}
                  title={club.name}
                  badges={autoEnabled ? <kit.Pill tone="good" icon={Check}>Otomatik devir</kit.Pill> : <kit.Pill icon={ShieldAlert}>Gözlem modu</kit.Pill>}
                  meta={
                    <>
                      <span>{club.owner.name || "Bilinmiyor"}</span>
                      <span>{club._count.members} üye · {club.points.toLocaleString("tr-TR")} puan</span>
                      <span>{windowDays} günde min. {minPoints} puan · {grace} gün uyarı</span>
                    </>
                  }
                  actions={
                    <>
                      <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-neutral-500" title="Otomatik devir">
                        <span className="max-sm:hidden">Oto. devir</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={autoEnabled}
                          onClick={() => handleToggleAutoHandover(club.id, autoEnabled)}
                          className={`relative h-[22px] w-9 rounded-full transition-colors ${autoEnabled ? "bg-[#30d158]" : "bg-black/[0.12] dark:bg-white/[0.16]"}`}
                        >
                          <span className={`absolute top-0.5 size-[18px] rounded-full bg-white shadow transition-all ${autoEnabled ? "left-[16px]" : "left-0.5"}`} />
                        </button>
                      </label>
                      <button onClick={() => handleRunAudit(club.id)} disabled={runningAudit} className={kit.btn.ghost}>Denetle</button>
                      <Link href={`/topluluk/kuluplerim/yonet/${club.id}?tab=governance`} target="_blank" className={kit.btn.icon} title="Kulüp yönetim ekranı">
                        <ExternalLink className="size-4" />
                      </Link>
                    </>
                  }
                />
              );
            })
          )}
        </kit.ListPanel>
      )}

      {/* Modal: Extend / Dismiss / Force Handover via Dialog */}
      <Dialog
        open={Boolean(actionModal && selectedCase)}
        onOpenChange={(open) => {
          if (!open) {
            setActionModal(null);
            setSelectedCase(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-[18px] font-semibold tracking-[-0.02em]">
              {actionModal === "EXTEND" && "Süreyi uzat"}
              {actionModal === "DISMISS" && "Dosyayı kapat"}
              {actionModal === "FORCE" && "Doğrudan devret"}
            </DialogTitle>
            <DialogDescription className="text-[13.5px] text-neutral-500">
              <span className="font-semibold dark:text-neutral-200 text-neutral-800">
                {selectedCase?.club.name}
              </span>{" "}
              için yönetim müdahalesi uygulanıyor.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-[13.5px]">
            {actionModal === "EXTEND" && (
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-neutral-600 dark:text-neutral-300">
                  Uzatılacak Gün Sayısı
                </label>
                <select
                  value={extendDays}
                  onChange={(e) => setExtendDays(Number(e.target.value))}
                  className={kit.inputCls}
                >
                  <option value={7}>+7 Gün</option>
                  <option value={14}>+14 Gün (Standart)</option>
                  <option value={30}>+30 Gün</option>
                </select>
              </div>
            )}

            {actionModal === "FORCE" && (
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-neutral-600 dark:text-neutral-300">
                  Yeni Başkan Seçin (Kullanıcı ID)
                </label>
                {selectedCase?.club.vicePresident && (
                  <div className="flex items-center justify-between rounded-xl bg-black/[0.04] px-3 py-2.5 text-[13px] dark:bg-white/[0.06]">
                    <div>
                      Önerilen Başkan Yrd: <strong>{selectedCase.club.vicePresident.name}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => setForceNewPresidentId(selectedCase.club.vicePresident!.id)}
                      className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Bunu Seç
                    </button>
                  </div>
                )}
                <Input
                  type="text"
                  placeholder="Yeni başkan User ID giriniz..."
                  value={forceNewPresidentId}
                  onChange={(e) => setForceNewPresidentId(e.target.value)}
                  className={kit.inputCls}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-neutral-600 dark:text-neutral-300">
                Açıklama / Denetim Notu
              </label>
              <textarea
                rows={2}
                placeholder="İşlem gerekçesini yazınız..."
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                className={kit.inputCls + " h-auto py-2.5 resize-none"}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={() => {
                setActionModal(null);
                setSelectedCase(null);
              }}
              className={kit.btn.secondary}
            >
              Vazgeç
            </Button>
            <Button
              size="sm"
              onClick={handleExecuteAction}
              disabled={isSubmittingAction || (actionModal === "FORCE" && !forceNewPresidentId)}
              className={actionModal === "DISMISS" ? kit.btn.danger : kit.btn.primary}
            >
              {isSubmittingAction ? "Uygulanıyor…" : actionModal === "EXTEND" ? "Süreyi uzat" : actionModal === "DISMISS" ? "Dosyayı kapat" : "Devret"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
