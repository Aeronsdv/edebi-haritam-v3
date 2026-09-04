"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import BackButton from "@/components/BackButton";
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
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold dark:bg-amber-500/15 bg-amber-50 dark:text-amber-400 text-amber-700 border dark:border-amber-500/20 border-amber-200">
            <Clock className="w-3 h-3" /> 14 Günlük Uyarı
          </span>
        );
      case "PETITION_PENDING":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold dark:bg-blue-500/15 bg-blue-50 dark:text-blue-400 text-blue-700 border dark:border-blue-500/20 border-blue-200">
            <Users className="w-3 h-3" /> İmza Toplama
          </span>
        );
      case "VOTE_IN_PROGRESS":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold dark:bg-indigo-500/15 bg-indigo-50 dark:text-indigo-400 text-indigo-700 border dark:border-indigo-500/20 border-indigo-200">
            <Vote className="w-3 h-3" /> Güven Oylaması
          </span>
        );
      case "ELECTION_IN_PROGRESS":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold dark:bg-purple-500/15 bg-purple-50 dark:text-purple-400 text-purple-700 border dark:border-purple-500/20 border-purple-200">
            <Vote className="w-3 h-3" /> Genel Seçim
          </span>
        );
      case "HANDOVER_COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold dark:bg-emerald-500/15 bg-emerald-50 dark:text-emerald-400 text-emerald-700 border dark:border-emerald-500/20 border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Devir Tamamlandı
          </span>
        );
      case "DISMISSED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold dark:bg-neutral-500/15 bg-neutral-100 dark:text-neutral-400 text-neutral-600 border dark:border-neutral-500/20 border-neutral-200">
            <XCircle className="w-3 h-3" /> Kapatıldı / İptal
          </span>
        );
      case "RESOLVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold dark:bg-emerald-500/15 bg-emerald-50 dark:text-emerald-400 text-emerald-700 border dark:border-emerald-500/20 border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Çözüldü
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold dark:bg-neutral-500/15 bg-neutral-100 dark:text-neutral-400 text-neutral-600 border dark:border-neutral-500/20 border-neutral-200">
            {status}
          </span>
        );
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
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Kulüp Yönetim & Seçim Merkezi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 text-xs mt-0.5">
              Kulüp başkanlığı denetimleri, üye imzaları, güven oylamaları ve otomatik/manuel devir süreçleri
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="default"
            size="sm"
            onClick={() => fetchData()}
            disabled={loading}
            className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border dark:text-neutral-200 text-neutral-800 hover:dark:bg-white/10 hover:bg-neutral-100 hover:scale-105 active:scale-95 transition-all rounded-xl text-xs h-8 px-3"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Yenile
          </Button>

          <Button
            size="sm"
            onClick={() => handleRunAudit()}
            disabled={runningAudit}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-8 px-3.5 font-semibold gap-1.5 shadow-sm hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
          >
            {runningAudit ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Denetleniyor...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Toplu Denetimi Çalıştır
              </>
            )}
          </Button>

          <Link href="/topluluk/kulupler" target="_blank">
            <Button
              variant="default"
              size="sm"
              className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border dark:text-neutral-200 text-neutral-800 hover:dark:bg-white/10 hover:bg-neutral-100 hover:scale-105 active:scale-95 transition-all rounded-xl text-xs h-8 px-3 gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Toplulukta Gör
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats 4-Grid (Restored Gradient Design) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Toplam Kulüp (Mavi) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100"
            aria-hidden
          />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Layers className="w-6 h-6 dark:text-blue-200 text-blue-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Kulüp</div>
                <div className="text-2xl font-semibold dark:text-white text-neutral-900">
                  {summary.totalClubs}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: 14 Günlük Uyarı (Turuncu/Amber) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100"
            aria-hidden
          />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Clock className="w-6 h-6 dark:text-amber-200 text-amber-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">14 Günlük Uyarı</div>
                <div className="text-2xl font-semibold dark:text-white text-neutral-900">
                  {summary.openWarnings}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: İmza Toplama (Mor/Violet) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100"
            aria-hidden
          />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Users className="w-6 h-6 dark:text-violet-200 text-violet-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">İmza Toplama</div>
                <div className="text-2xl font-semibold dark:text-white text-neutral-900">
                  {summary.petitionsPending}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Oylama & Devir (Yeşil/Zümrüt) */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100"
            aria-hidden
          />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Vote className="w-6 h-6 dark:text-green-200 text-green-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Oylama / Devir</div>
                <div className="text-2xl font-semibold dark:text-white text-neutral-900">
                  {summary.votesInProgress + summary.electionsInProgress + summary.handoverCompleted}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border dark:border-white/10 border-black/10 rounded-2xl p-3">
        <div className="flex flex-col md:flex-row gap-2.5 items-center justify-between">
          {/* Tabs */}
          <div className="flex items-center gap-1.5 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab("cases")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === "cases"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Yönetim Dosyaları ({cases.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("clubs")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === "clubs"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Kulüp Politikaları ({clubs.length})
            </button>
          </div>

          {/* Search and filter selector */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
              <Input
                placeholder="Kulüp veya başkan ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {activeTab === "cases" && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8 px-2.5 text-xs rounded-xl border dark:border-white/10 border-black/10 dark:bg-neutral-900 bg-white dark:text-neutral-200 text-neutral-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="ALL">Tüm Dosyalar</option>
                <option value="ACTIVE">Aktif Dosyalar ({activeCasesCount})</option>
                <option value="OPEN_WARNING">14 Günlük Uyarı</option>
                <option value="PETITION_PENDING">İmza Toplama</option>
                <option value="VOTE_IN_PROGRESS">Güven Oylaması</option>
                <option value="ELECTION_IN_PROGRESS">Genel Seçim</option>
                <option value="HANDOVER_COMPLETED">Devir Tamamlandı</option>
                <option value="DISMISSED">Kapatıldı</option>
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Tab 1: Governance Cases */}
      {activeTab === "cases" && (
        <div className="space-y-3">
          {loading ? (
            <div className="rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-12 text-center">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-neutral-400 mb-2" />
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Veriler yükleniyor...</div>
            </div>
          ) : filteredCases.length === 0 ? (
            <div className="rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-12 text-center">
              <ShieldCheck className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
              <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
                Aktif Yönetim Dosyası Yok
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                Filtre kriterlerinize uyan açık veya arşivlenmiş bir yönetim denetim kaydı bulunamadı.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredCases.map((c) => {
                const deadline = new Date(c.deadlineAt);
                const isExpired = deadline.getTime() < Date.now();
                const daysRemaining = Math.max(
                  0,
                  Math.ceil((deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                );

                return (
                  <div
                    key={c.id}
                    className="rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-5 hover:border-black/10 dark:hover:border-white/10 transition-all"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/topluluk/kulupler/${c.club.id}`}
                            target="_blank"
                            className="font-bold text-base text-neutral-900 dark:text-white hover:text-blue-500 transition flex items-center gap-1.5"
                          >
                            {c.club.name}
                            <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
                          </Link>
                          {getStatusBadge(c.status)}
                          <span className="text-[11px] dark:text-neutral-400 text-neutral-500">
                            ID: {c.id.substring(0, 8)}...
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs dark:text-neutral-400 text-neutral-500">
                          <div>
                            <span className="text-neutral-400">Başkan:</span>{" "}
                            <span className="font-medium dark:text-neutral-200 text-neutral-800">
                              {c.club.owner.name || "Bilinmiyor"}
                            </span>
                          </div>
                          {c.club.vicePresident && (
                            <div>
                              <span className="text-neutral-400">Başkan Yrd:</span>{" "}
                              <span className="font-medium dark:text-neutral-200 text-neutral-800">
                                {c.club.vicePresident.name}
                              </span>
                            </div>
                          )}
                          <div>
                            <span className="text-neutral-400">Üye:</span> {c.club._count.members}
                          </div>
                          <div>
                            <span className="text-neutral-400">Puan:</span> {c.club.points.toLocaleString()}
                          </div>
                          <div>
                            <span className="text-neutral-400">Başlangıç:</span>{" "}
                            {new Date(c.createdAt).toLocaleDateString("tr-TR")}
                          </div>
                        </div>

                        {c.summary && (
                          <div className="p-3 rounded-2xl dark:bg-white/[0.03] bg-black/[0.03] border dark:border-white/5 border-black/5 text-xs dark:text-neutral-300 text-neutral-700">
                            {c.summary}
                          </div>
                        )}

                        {c.petitions && c.petitions.length > 0 && (
                          <div className="text-xs text-blue-500 font-medium flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            İmza verenler: {c.petitions.length} üye (
                            {c.petitions
                              .map((p) => p.user.name)
                              .filter(Boolean)
                              .slice(0, 3)
                              .join(", ")}
                            {c.petitions.length > 3 ? "..." : ""})
                          </div>
                        )}
                      </div>

                      {/* Right side: deadline & Admin actions */}
                      <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 dark:border-white/5 border-black/5">
                        <div className="text-left lg:text-right">
                          <div className="text-xs dark:text-neutral-400 text-neutral-500">Son Süreç Tarihi</div>
                          <div
                            className={`text-xs font-semibold ${
                              isExpired && !["RESOLVED", "HANDOVER_COMPLETED", "DISMISSED"].includes(c.status)
                                ? "text-red-500"
                                : "dark:text-white text-neutral-900"
                            }`}
                          >
                            {deadline.toLocaleDateString("tr-TR")} ({daysRemaining} gün kaldı)
                          </div>
                        </div>

                        {/* Admin Action Buttons */}
                        {!["RESOLVED", "HANDOVER_COMPLETED", "DISMISSED"].includes(c.status) && (
                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => {
                                setSelectedCase(c);
                                setActionModal("EXTEND");
                              }}
                              className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border dark:text-neutral-200 text-neutral-800 hover:dark:bg-white/10 hover:bg-neutral-100 hover:scale-105 active:scale-95 transition-all rounded-xl text-xs h-8 px-2.5"
                            >
                              Süre Uzat
                            </Button>
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => {
                                setSelectedCase(c);
                                setActionModal("DISMISS");
                              }}
                              className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-xl text-xs h-8 px-2.5 hover:scale-105 active:scale-95 transition-all font-semibold"
                            >
                              Kapat
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedCase(c);
                                setActionModal("FORCE");
                              }}
                              className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-8 px-3 font-semibold hover:scale-105 active:scale-95 transition-all shadow-sm"
                            >
                              Doğrudan Devret
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Club Governance Settings */}
      {activeTab === "clubs" && (
        <div className="rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="dark:bg-white/[0.02] bg-black/[0.02] dark:text-neutral-400 text-neutral-500 font-semibold uppercase tracking-wider border-b dark:border-white/5 border-black/5">
                <tr>
                  <th className="px-5 py-3.5">Kulüp</th>
                  <th className="px-5 py-3.5">Başkan</th>
                  <th className="px-5 py-3.5">Üye / Puan</th>
                  <th className="px-5 py-3.5">Otomatik Devir (Mod)</th>
                  <th className="px-5 py-3.5">Denetim Politikası</th>
                  <th className="px-5 py-3.5 text-right">Eylemler</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-white/5 divide-black/5">
                {filteredClubs.map((club) => {
                  const autoEnabled = club.governanceSettings?.autoHandoverEnabled ?? false;
                  const minPoints = club.governanceSettings?.activityMinPoints ?? 25;
                  const windowDays = club.governanceSettings?.activityWindowDays ?? 30;

                  return (
                    <tr
                      key={club.id}
                      className="dark:hover:bg-white/[0.02] hover:bg-black/[0.02] transition-colors"
                    >
                      <td className="px-5 py-4">
                        <div className="font-semibold dark:text-white text-neutral-900">{club.name}</div>
                        <div className="text-[11px] dark:text-neutral-400 text-neutral-500">/{club.slug}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="dark:text-neutral-200 text-neutral-800 font-medium">
                          {club.owner.name || "Bilinmiyor"}
                        </div>
                        <div className="text-[11px] dark:text-neutral-400 text-neutral-500">{club.owner.email}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="dark:text-neutral-200 text-neutral-800 font-medium">
                          {club._count.members} Üye
                        </div>
                        <div className="text-[11px] dark:text-neutral-400 text-neutral-500">
                          {club.points.toLocaleString()} Puan
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => handleToggleAutoHandover(club.id, autoEnabled)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all hover:scale-105 active:scale-95 ${
                            autoEnabled
                              ? "dark:bg-emerald-500/15 bg-emerald-50 dark:text-emerald-400 text-emerald-700 border dark:border-emerald-500/20 border-emerald-200"
                              : "dark:bg-amber-500/15 bg-amber-50 dark:text-amber-400 text-amber-700 border dark:border-amber-500/20 border-amber-200"
                          }`}
                        >
                          {autoEnabled ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Otomatik Devir Açık
                            </>
                          ) : (
                            <>
                              <ShieldAlert className="w-3.5 h-3.5" /> Gözlem Modu (Kapalı)
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <div className="dark:text-neutral-300 text-neutral-700">
                          {windowDays} günde min. {minPoints} puan
                        </div>
                        <div className="text-[11px] dark:text-neutral-400 text-neutral-500">14 gün uyarı süresi</div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleRunAudit(club.id)}
                            disabled={runningAudit}
                            className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border dark:text-neutral-200 text-neutral-800 hover:dark:bg-white/10 hover:bg-neutral-100 hover:scale-105 active:scale-95 transition-all rounded-xl text-xs h-7 px-2.5"
                          >
                            Denetle
                          </Button>
                          <Link
                            href={`/topluluk/kuluplerim/yonet/${club.id}?tab=governance`}
                            target="_blank"
                            className="p-1.5 rounded-xl border dark:border-white/10 border-neutral-200 dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900 transition-colors"
                            title="Kulüp Yönetim Ekranı"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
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
        <DialogContent className="sm:max-w-md rounded-3xl dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10">
          <DialogHeader>
            <DialogTitle className="text-base font-bold dark:text-white text-neutral-900">
              {actionModal === "EXTEND" && "Süreç Süresini Uzat"}
              {actionModal === "DISMISS" && "Dosyayı Kapat (Dismiss)"}
              {actionModal === "FORCE" && "Doğrudan Devir Uygula"}
            </DialogTitle>
            <DialogDescription className="text-xs dark:text-neutral-400 text-neutral-500">
              <span className="font-semibold dark:text-neutral-200 text-neutral-800">
                {selectedCase?.club.name}
              </span>{" "}
              için yönetim müdahalesi uygulanıyor.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            {actionModal === "EXTEND" && (
              <div className="space-y-1.5">
                <label className="font-semibold dark:text-neutral-300 text-neutral-700">
                  Uzatılacak Gün Sayısı
                </label>
                <select
                  value={extendDays}
                  onChange={(e) => setExtendDays(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-xl border dark:border-white/10 border-black/10 dark:bg-neutral-800 bg-white text-xs dark:text-white text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value={7}>+7 Gün</option>
                  <option value={14}>+14 Gün (Standart)</option>
                  <option value={30}>+30 Gün</option>
                </select>
              </div>
            )}

            {actionModal === "FORCE" && (
              <div className="space-y-1.5">
                <label className="font-semibold dark:text-neutral-300 text-neutral-700">
                  Yeni Başkan Seçin (Kullanıcı ID)
                </label>
                {selectedCase?.club.vicePresident && (
                  <div className="p-2.5 rounded-2xl dark:bg-amber-500/10 bg-amber-50 border dark:border-amber-500/20 border-amber-200 text-xs dark:text-amber-400 text-amber-700 flex items-center justify-between">
                    <div>
                      Önerilen Başkan Yrd: <strong>{selectedCase.club.vicePresident.name}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => setForceNewPresidentId(selectedCase.club.vicePresident!.id)}
                      className="underline font-semibold hover:opacity-80"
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
                  className="h-8.5 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="font-semibold dark:text-neutral-300 text-neutral-700">
                Açıklama / Denetim Notu
              </label>
              <textarea
                rows={2}
                placeholder="İşlem gerekçesini yazınız..."
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                className="w-full p-2.5 rounded-xl border dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 text-xs dark:text-white text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="default"
              size="sm"
              onClick={() => {
                setActionModal(null);
                setSelectedCase(null);
              }}
              className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border rounded-xl text-xs h-8 px-3"
            >
              Vazgeç
            </Button>
            <Button
              size="sm"
              onClick={handleExecuteAction}
              disabled={isSubmittingAction || (actionModal === "FORCE" && !forceNewPresidentId)}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-8 px-3.5 font-semibold gap-1.5 shadow-sm hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
            >
              {isSubmittingAction ? "Uygulanıyor..." : "Onayla ve Uygula"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
