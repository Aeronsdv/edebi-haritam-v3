"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  Edit3,
  Sparkles,
  Eye,
  X,
  FileText,
  AlertCircle,
  Loader2,
  ExternalLink,
  Filter,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

function getCallCategory(callType?: string | null): string {
  if (!callType) return "Genel";
  const match = callType.match(/\(([^)]+)\)/);
  const raw = match ? match[1].trim() : callType.replace(/^Eser Çağrısı/i, "").trim();

  const map: Record<string, string> = {
    POETRY: "Şiir",
    STORY: "Öykü",
    ESSAY: "Deneme",
    REVIEW: "İnceleme",
    NOVEL: "Roman Bölümü",
    ŞİİR: "Şiir",
    Şiir: "Şiir",
    ÖYKÜ: "Öykü",
    Öykü: "Öykü",
    DENEME: "Deneme",
    Deneme: "Deneme",
    İNCELEME: "İnceleme",
    İnceleme: "İnceleme",
  };

  return map[raw] || (raw ? (map[raw.toUpperCase()] || raw) : "Genel");
}

interface ClubSubmissionsTabProps {
  clubId: string;
  isManager: boolean;
}

const statusBadges: Record<string, { label: string; color: string; bg: string }> = {
  SUBMITTED: { label: "İletildi", color: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  UNDER_REVIEW: { label: "İnceleniyor", color: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  REVISION_REQUESTED: { label: "Revizyon İstendi", color: "text-amber-500", bg: "bg-amber-500/10 border-amber-500/20" },
  APPROVED: { label: "Editör Onayladı", color: "text-emerald-500", bg: "bg-emerald-500/10 border-emerald-500/20" },
  ACCEPTED_BY_AUTHOR: { label: "Yazar Onayladı", color: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  PUBLISHED: { label: "Yayımlandı", color: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  REJECTED: { label: "Kabul Edilmedi", color: "text-red-500", bg: "bg-red-500/10 border-red-500/20" }
};

export function ClubSubmissionsTab({ clubId, isManager }: ClubSubmissionsTabProps) {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const urlCallId = searchParams?.get("callId");

  const [calls, setCalls] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Call Selection & Status Filter
  const [selectedCallId, setSelectedCallId] = useState<string | null>(urlCallId || null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [quickApprovingId, setQuickApprovingId] = useState<string | null>(null);

  // Modals
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [selectedSub, setSelectedSub] = useState<any | null>(null);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);

  // New Call Form
  const [callTitle, setCallTitle] = useState("");
  const [callDesc, setCallDesc] = useState("");
  const [callCategory, setCallCategory] = useState("Deneme");
  const [callDeadline, setCallDeadline] = useState("");
  const [callGuidelines, setCallGuidelines] = useState("");
  const [creatingCall, setCreatingCall] = useState(false);

  // Review Form
  const [reviewNote, setReviewNote] = useState("");
  const [revisionNote, setRevisionNote] = useState("");
  const [reviewing, setReviewing] = useState(false);

  // Anthology Publish
  const [selectedSubIds, setSelectedSubIds] = useState<string[]>([]);
  const [anthologyTitle, setAnthologyTitle] = useState("");
  const [anthologyDesc, setAnthologyDesc] = useState("");
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (urlCallId) {
      setSelectedCallId(urlCallId);
    }
  }, [urlCallId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resCalls, resSubs] = await Promise.all([
        fetch(`/api/clubs/${clubId}/submission-calls`),
        fetch(`/api/clubs/${clubId}/submissions`)
      ]);

      if (resCalls.ok) {
        const d = await resCalls.json();
        setCalls(d.calls || []);
      }
      if (resSubs.ok) {
        const d = await resSubs.json();
        setSubmissions(d.submissions || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [clubId]);

  const handleCreateCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!callTitle.trim()) {
      toast({ title: "Lütfen bir çağrı başlığı girin.", variant: "destructive" });
      return;
    }
    if (!callDeadline) {
      toast({ title: "Lütfen bitiş (son teslim) tarihi seçin.", variant: "destructive" });
      return;
    }
    try {
      setCreatingCall(true);
      const res = await fetch(`/api/clubs/${clubId}/submission-calls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: callTitle.trim(),
          description: callDesc.trim(),
          category: callCategory,
          startsAt: new Date().toISOString(),
          submissionDeadline: callDeadline,
          endsAt: callDeadline,
          submissionGuidelines: callGuidelines.trim()
        })
      });
      const d = await res.json();
      if (res.ok) {
        toast({ title: "Eser çağrısı başlatıldı! Tüm kulüp üyelerine bildirim gönderildi." });
        window.dispatchEvent(new CustomEvent('refresh-notifications'));
        setIsCallModalOpen(false);
        setCallTitle("");
        setCallDesc("");
        setCallDeadline("");
        setCallGuidelines("");
        fetchData();
      } else {
        toast({ title: d.error || "Oluşturulamadı", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setCreatingCall(false);
    }
  };

  const handleReviewAction = async (action: "APPROVE" | "REJECT" | "REQUEST_REVISION") => {
    if (!selectedSub) return;
    try {
      setReviewing(true);
      const res = await fetch(`/api/clubs/${clubId}/submissions/${selectedSub.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          editorialNotes: reviewNote.trim() || undefined,
          revisionNote: action === "REQUEST_REVISION" ? revisionNote.trim() : undefined
        })
      });
      const d = await res.json();
      if (res.ok) {
        toast({ title: "Değerlendirme kaydedildi!" });
        setSelectedSub(null);
        setReviewNote("");
        setRevisionNote("");
        fetchData();
      } else {
        toast({ title: d.error || "İşlem başarısız", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setReviewing(false);
    }
  };

  const handleQuickApprove = async (subId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      setQuickApprovingId(subId);
      const res = await fetch(`/api/clubs/${clubId}/submissions/${subId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE" })
      });
      const d = await res.json();
      if (res.ok) {
        toast({ title: "✨ Eser Başarıyla Onaylandı!" });
        fetchData();
      } else {
        toast({ title: d.error || "İşlem başarısız", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setQuickApprovingId(null);
    }
  };


  const handlePublishAnthology = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSubIds.length === 0) {
      toast({ title: "En az bir eser seçmelisiniz", variant: "destructive" });
      return;
    }
    try {
      setPublishing(true);
      const res = await fetch(`/api/clubs/${clubId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionIds: selectedSubIds,
          anthologyTitle: anthologyTitle.trim(),
          anthologyDescription: anthologyDesc.trim()
        })
      });
      const d = await res.json();
      if (res.ok) {
        toast({ title: "Antoloji başarıyla kulüp kütüphanesinde yayımlandı!" });
        setIsPublishModalOpen(false);
        setSelectedSubIds([]);
        setAnthologyTitle("");
        setAnthologyDesc("");
        fetchData();
      } else {
        toast({ title: d.error || "Yayımlanamadı", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setPublishing(false);
    }
  };

  const selectedCall = calls.find((c) => c.id === selectedCallId) || null;

  const callSubmissions = selectedCallId
    ? submissions.filter((s) => s.eventId === selectedCallId || s.event?.id === selectedCallId)
    : submissions;

  const filteredSubmissions = callSubmissions.filter((sub) => {
    if (statusFilter === "ALL") return true;
    if (statusFilter === "PENDING") return sub.status === "SUBMITTED" || sub.status === "UNDER_REVIEW";
    if (statusFilter === "APPROVED") return sub.status === "APPROVED" || sub.status === "ACCEPTED_BY_AUTHOR" || sub.status === "PUBLISHED";
    if (statusFilter === "REVISION") return sub.status === "REVISION_REQUESTED";
    if (statusFilter === "REJECTED") return sub.status === "REJECTED";
    return true;
  });

  const pendingCount = callSubmissions.filter((s) => s.status === "SUBMITTED" || s.status === "UNDER_REVIEW").length;
  const approvedCount = callSubmissions.filter((s) => s.status === "APPROVED" || s.status === "ACCEPTED_BY_AUTHOR" || s.status === "PUBLISHED").length;
  const revisionCount = callSubmissions.filter((s) => s.status === "REVISION_REQUESTED").length;
  const rejectedCount = callSubmissions.filter((s) => s.status === "REJECTED").length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-black/5 bg-white p-4 sm:p-5 shadow-sm dark:border-white/5 dark:bg-neutral-900/60">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
            <BookOpen size={20} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Eser Çağrıları & Seçkiler</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Tematik eser çağrıları açın, gelen yazıları inceleyin ve onaylananları kulüp antolojisi olarak yayımlayın.
            </p>
          </div>
        </div>

        {isManager && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => setIsCallModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-all shadow-sm"
            >
              <Plus size={15} />
              <span>Yeni Çağrı</span>
            </button>
            <button
              onClick={() => setIsPublishModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-all shadow-sm"
            >
              <Sparkles size={15} />
              <span>Antoloji Yayınla</span>
            </button>
          </div>
        )}
      </div>

      {/* 1. Active Calls List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-[0.06em] text-neutral-400">Aktif Eser Çağrıları</h4>
          <span className="text-[11px] text-neutral-500">
            Çağrıya tıklayarak gelen eserleri filtreleyebilirsiniz
          </span>
        </div>
        {calls.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/10 py-8 text-center text-xs font-medium text-neutral-400 dark:border-white/10">
            Şu anda açık bir eser çağrısı bulunmamaktadır.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {calls.map((call) => {
              const isSelected = selectedCallId === call.id;
              const callSubs = submissions.filter((s) => s.eventId === call.id || s.event?.id === call.id);
              const callPendingSubs = callSubs.filter((s) => s.status === "SUBMITTED" || s.status === "UNDER_REVIEW");
              const isCompleted = call.status === "completed" || (call.submissionDeadline ? new Date() >= new Date(call.submissionDeadline) : (call.endsAt ? new Date() >= new Date(call.endsAt) : false));

              return (
                <div
                  key={call.id}
                  onClick={() => {
                    setSelectedCallId(isSelected ? null : call.id);
                    document.getElementById("submissions-management-section")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`group relative rounded-2xl border p-4 shadow-sm transition-all cursor-pointer ${
                    isSelected
                      ? "border-blue-500 bg-blue-50/20 dark:border-blue-500 dark:bg-blue-950/20 ring-2 ring-blue-500/20 shadow-md"
                      : "border-black/5 bg-white dark:border-white/5 dark:bg-neutral-900/60 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md"
                  } space-y-2.5`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-lg bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-500">
                        {getCallCategory(call.type)}
                      </span>
                      {isCompleted ? (
                        <span className="rounded-lg bg-neutral-200 dark:bg-neutral-800 px-2 py-0.5 text-[10px] font-semibold text-neutral-500">
                          Süresi Doldu
                        </span>
                      ) : (
                        <span className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                          </span>
                          Aktif
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {callPendingSubs.length > 0 && (
                        <span className="rounded-lg bg-amber-500/15 border border-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400 animate-pulse">
                          {callPendingSubs.length} Bekleyen
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-neutral-400 flex items-center gap-1">
                        <FileText size={12} /> {callSubs.length} Eser
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5">
                      <h5 className="text-sm font-semibold text-neutral-900 dark:text-white line-clamp-1 group-hover:text-blue-600 transition-colors">
                        {call.title}
                      </h5>
                      {isSelected && (
                        <span className="rounded-full bg-blue-600 text-white text-[9px] font-semibold px-1.5 py-0.2 shrink-0">
                          Seçili
                        </span>
                      )}
                    </div>
                    {call.description && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-0.5">
                        {call.description}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-black/5 pt-2.5 dark:border-white/5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400">
                    <span className="flex items-center gap-1">
                      <Clock size={11} /> {call.submissionDeadline ? new Date(call.submissionDeadline).toLocaleDateString("tr-TR") : "Belirtilmedi"}
                    </span>
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCallId(isSelected ? null : call.id);
                          document.getElementById("submissions-management-section")?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                          isSelected
                            ? "bg-blue-600 text-white shadow-sm ring-1 ring-blue-400"
                            : "bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 dark:text-blue-300"
                        }`}
                      >
                        <Eye size={12} />
                        <span>{isSelected ? "Kaldır" : `İncele (${callSubs.length})`}</span>
                      </button>

                      <Link
                        href={`/topluluk/kuluplerim/${clubId}?tab=events`}
                        className="flex items-center gap-1 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-neutral-800 px-2 py-1 text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/5 transition-all shadow-sm"
                      >
                        <ExternalLink size={11} />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Submissions Table with Call Filter */}
      <section id="submissions-management-section" className="space-y-3 pt-1">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-[0.06em] text-neutral-400">
                {selectedCall ? `Gelen Eserler: ${selectedCall.title}` : `Tüm Gelen Eserler (${submissions.length})`}
              </h4>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {selectedCall
                  ? `"${selectedCall.title}" çağrısına iletilen eserler listeleniyor.`
                  : `Tüm çağrılara gelen eserler listeleniyor. Çağrı kartına tıklayarak filtreleyebilirsiniz.`}
              </p>
            </div>

            {selectedCall && (
              <button
                type="button"
                onClick={() => setSelectedCallId(null)}
                className="flex items-center gap-1 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-neutral-800 px-3 py-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/5 transition-all shadow-sm w-fit"
              >
                <X size={13} />
                <span>Filtreyi Temizle</span>
              </button>
            )}
          </div>

          {/* Seçili Çağrı Başlığı ve Detayı - No Gradients */}
          {selectedCall && (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white font-semibold shadow-sm">
                  <BookOpen size={16} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded-md bg-blue-600 text-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em]">
                      {getCallCategory(selectedCall.type)}
                    </span>
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                      {selectedCall.title}
                    </h3>
                  </div>
                  {selectedCall.description && (
                    <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1 line-clamp-2">
                      {selectedCall.description}
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-neutral-500">
                    <span>📅 Son Teslim: {selectedCall.submissionDeadline ? new Date(selectedCall.submissionDeadline).toLocaleDateString("tr-TR") : "Belirtilmedi"}</span>
                    <span>•</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">
                      Toplam {callSubmissions.length} Eser
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={`/topluluk/kuluplerim/${clubId}?tab=events`}
                  className="flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-neutral-800 px-3 py-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/5 transition-all shadow-sm"
                >
                  <ExternalLink size={12} />
                  <span>Kulüp Sayfasında Gör</span>
                </Link>
              </div>
            </div>
          )}

          {/* Çağrı Sekmeleri (Hızlı Seçim) */}
          {calls.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCallId(null)}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all shrink-0 ${
                  selectedCallId === null
                    ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-sm"
                    : "bg-black/5 text-neutral-600 dark:bg-white/5 dark:text-neutral-400 hover:bg-black/10"
                }`}
              >
                <span>Tüm Çağrılar</span>
                <span className={`rounded-full px-1.5 py-0.2 text-[10px] ${selectedCallId === null ? "bg-white/20 text-white dark:bg-black/20 dark:text-black" : "bg-black/10 dark:bg-white/10"}`}>
                  {submissions.length}
                </span>
              </button>
              {calls.map((c) => {
                const count = submissions.filter((s) => s.eventId === c.id || s.event?.id === c.id).length;
                const isCurrent = selectedCallId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCallId(c.id)}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all shrink-0 ${
                      isCurrent
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-black/5 text-neutral-600 dark:bg-white/5 dark:text-neutral-400 hover:bg-black/10"
                    }`}
                  >
                    <span className="truncate max-w-[150px]">{c.title}</span>
                    <span className={`rounded-full px-1.5 py-0.2 text-[10px] ${isCurrent ? "bg-white/20 text-white" : "bg-black/10 dark:bg-white/10"}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Durum Filtreleri */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {[
              { key: "ALL", label: "Tümü", count: callSubmissions.length },
              { key: "PENDING", label: "⏳ Onay Bekleyen", count: pendingCount },
              { key: "APPROVED", label: "✓ Onaylananlar", count: approvedCount },
              { key: "REVISION", label: "✍ Revizyon İstenen", count: revisionCount },
              { key: "REJECTED", label: "✕ Reddedilen", count: rejectedCount }
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all shrink-0 ${
                  statusFilter === tab.key
                    ? "bg-black/10 text-neutral-900 dark:bg-white/15 dark:text-white font-semibold"
                    : "text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] opacity-70">({tab.count})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Eserler Listesi */}
        <div className="rounded-2xl border border-black/5 bg-white shadow-sm dark:border-white/5 dark:bg-neutral-900/60 overflow-hidden">
          {filteredSubmissions.length === 0 ? (
            <div className="py-12 text-center text-xs font-medium text-neutral-400">
              {callSubmissions.length === 0
                ? "Bu çağrıya henüz iletilen bir eser bulunmuyor."
                : "Seçilen filtreye uygun eser bulunamadı."}
            </div>
          ) : (
            <div className="divide-y divide-black/5 dark:divide-white/5">
              {filteredSubmissions.map((sub) => {
                const badge = statusBadges[sub.status] || { label: sub.status, color: "text-neutral-400", bg: "bg-neutral-500/10 border-neutral-500/20" };
                const isPending = sub.status === "SUBMITTED" || sub.status === "UNDER_REVIEW";

                return (
                  <div key={sub.id} className="p-3.5 sm:p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 hover:bg-black/[0.01] dark:hover:bg-white/[0.01] transition-colors">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${badge.bg} ${badge.color}`}>
                          {badge.label}
                        </span>
                        {sub.category && (
                          <span className="rounded-lg bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                            {sub.category}
                          </span>
                        )}
                        <span className="text-[11px] font-semibold text-neutral-400 truncate">
                          Çağrı: {sub.event?.title}
                        </span>
                      </div>

                      <h5 className="text-sm font-semibold text-neutral-900 dark:text-white truncate">{sub.title}</h5>

                      {sub.content && (
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 font-serif italic">
                          "{sub.content.slice(0, 140)}..."
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-400 pt-0.5">
                        <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                          Yazar: {sub.user?.name || "İsimsiz"}
                        </span>
                        <span>•</span>
                        <span>Tarih: {new Date(sub.submittedAt).toLocaleDateString("tr-TR")}</span>
                        {sub.revisions && sub.revisions.length > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-amber-500 font-semibold">
                              {sub.revisions.length} Revizyon
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                      {isManager && isPending && (
                        <button
                          type="button"
                          onClick={(e) => handleQuickApprove(sub.id, e)}
                          disabled={quickApprovingId === sub.id}
                          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 active:scale-[0.97] transition-all shadow-sm disabled:opacity-50"
                          title="Hızlı Onayla"
                        >
                          {quickApprovingId === sub.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={13} />
                          )}
                          <span>Onayla</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedSub(sub)}
                        className="flex items-center gap-1.5 rounded-xl border border-black/10 bg-black/[0.02] px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-black/5 dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-300 dark:hover:bg-white/10 transition-all"
                      >
                        <Eye size={13} />
                        <span>İncele</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Submission Detail & Review Modal */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-[24px] border border-black/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-neutral-900 max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b border-black/5 pb-4 dark:border-white/5">
              <div>
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  {selectedSub.event?.title && (
                    <span className="rounded-lg bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                      Çağrı: {selectedSub.event.title}
                    </span>
                  )}
                  {selectedSub.category && (
                    <span className="rounded-lg bg-black/5 px-2 py-0.5 text-[10px] font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                      {selectedSub.category}
                    </span>
                  )}
                  {selectedSub.status && statusBadges[selectedSub.status] && (
                    <span className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${statusBadges[selectedSub.status].bg} ${statusBadges[selectedSub.status].color}`}>
                      {statusBadges[selectedSub.status].label}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-neutral-900 dark:text-white">{selectedSub.title}</h3>
                <span className="text-xs text-neutral-400">Yazar: {selectedSub.user?.name || "İsimsiz"} {selectedSub.user?.email ? `(${selectedSub.user.email})` : ""}</span>
              </div>
              <button onClick={() => setSelectedSub(null)} className="rounded-xl p-1 text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5">
                <X size={18} />
              </button>
            </div>

            <div className="rounded-2xl border border-black/5 bg-black/[0.01] p-4 dark:border-white/5 dark:bg-white/[0.01]">
              <span className="text-[10px] font-semibold uppercase text-neutral-400 block mb-2">Eser İçeriği</span>
              <div className="text-xs leading-relaxed text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap">
                {selectedSub.content}
              </div>
            </div>

            {selectedSub.revisions && selectedSub.revisions.length > 0 && (
              <div className="rounded-2xl border border-black/5 bg-black/[0.01] p-4 dark:border-white/5 dark:bg-white/[0.01] space-y-2">
                <span className="text-[10px] font-semibold uppercase text-neutral-400 block">Revizyon Geçmişi</span>
                {selectedSub.revisions.map((rev: any) => (
                  <div key={rev.id} className="text-xs text-neutral-600 dark:text-neutral-400 border-t border-black/5 pt-2 first:border-0 first:pt-0">
                    <span className="font-semibold">İsteyen: {rev.requestedBy?.name}</span> - {rev.requestedNote}
                    {rev.authorResponse && <p className="mt-1 text-[11px] text-blue-600 dark:text-blue-400">Yanıt: {rev.authorResponse}</p>}
                  </div>
                ))}
              </div>
            )}

            {isManager && (
              <div className="border-t border-black/5 pt-4 dark:border-white/5 space-y-4">
                <h4 className="text-xs font-semibold uppercase tracking-[0.06em] text-neutral-400">Editör Değerlendirmesi</h4>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Editör Notu</label>
                  <input
                    type="text"
                    placeholder="Yazara iletilecek genel not..."
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-black/10 bg-black/[0.02] p-2.5 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Revizyon Talep Notu (Revizyon isteniyorsa)</label>
                  <input
                    type="text"
                    placeholder="Düzeltilmesi istenen kısımlar..."
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-black/10 bg-black/[0.02] p-2.5 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <button
                    onClick={() => handleReviewAction("REJECT")}
                    disabled={reviewing}
                    className="flex items-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/20 disabled:opacity-50"
                  >
                    <XCircle size={15} /> Reddet
                  </button>
                  <button
                    onClick={() => handleReviewAction("REQUEST_REVISION")}
                    disabled={reviewing || !revisionNote.trim()}
                    className="flex items-center gap-1.5 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 disabled:opacity-50"
                  >
                    <Edit3 size={15} /> Revizyon İste
                  </button>
                  <button
                    onClick={() => handleReviewAction("APPROVE")}
                    disabled={reviewing}
                    className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 shadow-sm"
                  >
                    <CheckCircle2 size={15} /> Onayla
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Submission Call Modal */}
      {isCallModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[24px] border border-black/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-neutral-900 space-y-4">
            <div className="flex items-center justify-between border-b border-black/5 pb-4 dark:border-white/5">
              <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Yeni Eser Çağrısı</h3>
              <button onClick={() => setIsCallModalOpen(false)} className="rounded-xl p-1 text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateCall} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Çağrı Başlığı</label>
                <input
                  type="text"
                  placeholder="Örn: Sonbahar Şiirleri Seçkisi"
                  value={callTitle}
                  onChange={(e) => setCallTitle(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Kategori</label>
                  <select
                    value={callCategory}
                    onChange={(e) => setCallCategory(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-black/10 bg-white p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-neutral-900 dark:text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Şiir">Şiir</option>
                    <option value="Öykü">Öykü</option>
                    <option value="Deneme">Deneme</option>
                    <option value="İnceleme">İnceleme</option>
                    <option value="Roman Bölümü">Roman Bölümü</option>
                    <option value="Genel">Serbest / Genel</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Bitiş Tarihi (Son Teslim) *
                  </label>
                  <input
                    type="date"
                    value={callDeadline}
                    onChange={(e) => setCallDeadline(e.target.value)}
                    min={new Date().toISOString().split("T")[0]}
                    required
                    className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-blue-500"
                  />
                  <p className="mt-1 text-[10px] text-neutral-400">Çağrı hemen başlar, bu tarihte sonlanır.</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Çağrı Açıklaması</label>
                <textarea
                  placeholder="Çağrının konusu, teması ve detayları..."
                  value={callDesc}
                  onChange={(e) => setCallDesc(e.target.value)}
                  rows={3}
                  className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Katılım Kuralları / Yönergeler</label>
                <textarea
                  placeholder="Kelime sınırı, format kuralları vb..."
                  value={callGuidelines}
                  onChange={(e) => setCallGuidelines(e.target.value)}
                  rows={2}
                  className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCallModalOpen(false)}
                  className="rounded-2xl px-4 py-2 text-xs font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={creatingCall}
                  className="rounded-2xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {creatingCall ? "Başlatılıyor..." : "Çağrıyı Başlat"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Publish Anthology Modal */}
      {isPublishModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[24px] border border-black/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-neutral-900 space-y-4">
            <div className="flex items-center justify-between border-b border-black/5 pb-4 dark:border-white/5">
              <h3 className="text-base font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                <Sparkles size={18} className="text-blue-500" /> Antoloji Olarak Yayımla
              </h3>
              <button onClick={() => setIsPublishModalOpen(false)} className="rounded-xl p-1 text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePublishAnthology} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Antoloji Kitap Başlığı</label>
                <input
                  type="text"
                  placeholder="Örn: 2026 Kulüp Bahar Antolojisi"
                  value={anthologyTitle}
                  onChange={(e) => setAnthologyTitle(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Antoloji Açıklaması</label>
                <textarea
                  placeholder="Antolojinin ön sözü veya teması..."
                  value={anthologyDesc}
                  onChange={(e) => setAnthologyDesc(e.target.value)}
                  rows={2}
                  className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
                  Dahil Edilecek Onaylı Eserler ({selectedSubIds.length} Seçili)
                </label>
                <div className="max-h-48 overflow-y-auto rounded-2xl border border-black/10 p-2 dark:border-white/10 space-y-1">
                  {submissions
                    .filter((s) => ["APPROVED", "ACCEPTED_BY_AUTHOR"].includes(s.status))
                    .map((s) => {
                      const isChecked = selectedSubIds.includes(s.id);
                      return (
                        <div
                          key={s.id}
                          onClick={() => {
                            if (isChecked) {
                              setSelectedSubIds(selectedSubIds.filter((id) => id !== s.id));
                            } else {
                              setSelectedSubIds([...selectedSubIds, s.id]);
                            }
                          }}
                          className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer text-xs transition-colors ${
                            isChecked ? "bg-blue-500/10 text-blue-600 dark:text-blue-400" : "hover:bg-black/5 dark:hover:bg-white/5"
                          }`}
                        >
                          <input type="checkbox" checked={isChecked} readOnly className="h-4 w-4 rounded text-blue-600" />
                          <div className="flex-1 truncate">
                            <span className="font-semibold">{s.title}</span> - {s.user.name}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsPublishModalOpen(false)}
                  className="rounded-2xl px-4 py-2 text-xs font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={publishing || selectedSubIds.length === 0}
                  className="rounded-2xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {publishing ? "Yayımlanıyor..." : "Antolojiyi Yayımla"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
