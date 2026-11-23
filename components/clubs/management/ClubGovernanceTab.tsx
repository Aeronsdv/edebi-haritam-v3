"use client";

import React, { useState, useEffect } from "react";
import { widthPct } from "@/lib/tw";
import {
  ShieldAlert,
  Vote,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileSignature,
  Crown,
  Users,
  Activity,
  ChevronRight,
  Sparkles,
  Info,
  Calendar,
  X
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface ClubGovernanceTabProps {
  clubId: string;
  isManager: boolean;
}

export function ClubGovernanceTab({ clubId, isManager }: ClubGovernanceTabProps) {
  const { toast } = useToast();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Petition Modal
  const [isPetitionModalOpen, setIsPetitionModalOpen] = useState(false);
  const [petitionReason, setPetitionReason] = useState("");
  const [signingPetition, setSigningPetition] = useState(false);

  // Nomination Modal
  const [isNominateModalOpen, setIsNominateModalOpen] = useState(false);
  const [statement, setStatement] = useState("");
  const [nominating, setNominating] = useState(false);

  // Election Vote
  const [voting, setVoting] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null);

  // Election Live Data
  const [electionData, setElectionData] = useState<any | null>(null);

  const fetchGovernance = async () => {
    try {
      setLoading(true);
      const [resGov, resElec] = await Promise.all([
        fetch(`/api/clubs/${clubId}/governance`),
        fetch(`/api/clubs/${clubId}/governance/election`)
      ]);

      if (resGov.ok) {
        const d = await resGov.json();
        setData(d);
      }
      if (resElec.ok) {
        const d = await resElec.json();
        setElectionData(d);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGovernance();
  }, [clubId]);

  const handleSignPetition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.activeCase) return;
    try {
      setSigningPetition(true);
      const res = await fetch(`/api/clubs/${clubId}/governance/petition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: data.activeCase.id,
          reason: petitionReason.trim()
        })
      });
      const d = await res.json();
      if (res.ok) {
        toast({ title: "Destek imzanız kaydedildi!" });
        setIsPetitionModalOpen(false);
        setPetitionReason("");
        fetchGovernance();
      } else {
        toast({ title: d.error || "İmza verilemedi", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setSigningPetition(false);
    }
  };

  const handleNominate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!electionData?.election) return;
    try {
      setNominating(true);
      const res = await fetch(`/api/clubs/${clubId}/governance/election`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "NOMINATE",
          electionId: electionData.election.id,
          statement: statement.trim()
        })
      });
      const d = await res.json();
      if (res.ok) {
        toast({ title: "Adaylığınız başarıyla kaydedildi!" });
        setIsNominateModalOpen(false);
        setStatement("");
        fetchGovernance();
      } else {
        toast({ title: d.error || "Adaylık kaydedilemedi", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setNominating(false);
    }
  };

  const handleVote = async (isYes?: boolean, candidateId?: string) => {
    if (!electionData?.election) return;
    try {
      setVoting(true);
      const res = await fetch(`/api/clubs/${clubId}/governance/election`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "VOTE",
          electionId: electionData.election.id,
          isYes,
          candidateId
        })
      });
      const d = await res.json();
      if (res.ok) {
        toast({ title: "Oyunuz kaydedildi!" });
        fetchGovernance();
      } else {
        toast({ title: d.error || "Oy kullanılamadı", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setVoting(false);
    }
  };

  if (loading || !data) {
    return <div className="py-16 text-center text-xs font-semibold text-neutral-400">Yönetim durumu yükleniyor...</div>;
  }

  const { club, settings, activeCase, presidentTerms, petitionThreshold, hasSignedPetition, isMember } = data;
  const clubAgeDays = Math.floor((Date.now() - new Date(club.createdAt).getTime()) / (1000 * 60 * 60 * 24));
  const election = electionData?.election;

  return (
    <div className="space-y-5">
      {/* 1. Health Status Card */}
      <div className="rounded-2xl border border-black/5 bg-white p-4 sm:p-5 shadow-sm dark:border-white/5 dark:bg-neutral-900/60 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <Activity size={20} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Kulüp Yönetim Sağlığı</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Kulüp aktivite göstergeleri ve otomatik denetim mekanizması.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-left sm:text-right">
              <div className="flex items-center gap-1.5 sm:justify-end">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  Otomatik Devir Sistemi: Aktif
                </span>
              </div>
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400">
                Aktivite yetersizliğinde otomatik seçim süreci işletilir.
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-black/5 pt-3 dark:border-white/5">
          <div className="rounded-xl bg-black/[0.02] p-3 dark:bg-white/[0.02] space-y-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-400">Kulüp Yaşı</span>
            <div className="text-base font-semibold text-neutral-900 dark:text-white">{clubAgeDays} Gün</div>
            <span className="text-[10px] text-neutral-500 block truncate">
              {clubAgeDays >= settings.minClubAgeDays ? "Denetim kriteri için yeterli" : `Denetime ${settings.minClubAgeDays - clubAgeDays} gün`}
            </span>
          </div>

          <div className="rounded-xl bg-black/[0.02] p-3 dark:bg-white/[0.02] space-y-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-400">Mevcut Başkan</span>
            <div className="text-base font-semibold text-neutral-900 dark:text-white truncate">{club.owner.name}</div>
            <span className="text-[10px] text-neutral-500 truncate block">{club.owner.email}</span>
          </div>

          <div className="rounded-xl bg-black/[0.02] p-3 dark:bg-white/[0.02] space-y-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-400">Başkan Yardımcısı</span>
            <div className="text-base font-semibold text-neutral-900 dark:text-white truncate">
              {club.vicePresident ? club.vicePresident.name : "Atanmadı"}
            </div>
            <span className="text-[10px] text-neutral-500 block truncate">
              {club.vicePresident ? "Öncelikli vekil" : "Doğrudan genel seçime tabi"}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Active Governance Case Banner */}
      {activeCase ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 shadow-sm dark:bg-amber-500/[0.03] space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-600">
                <AlertTriangle size={18} />
              </div>
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-amber-600">Aktivite Uyarısı Devrede</span>
                <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">{activeCase.reason}</h4>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <Clock size={13} />
              <span>Son Süre: {new Date(activeCase.deadlineAt).toLocaleDateString("tr-TR")}</span>
            </div>
          </div>

          {/* Petition Status */}
          {activeCase.status === "PETITION_PENDING" && (
            <div className="rounded-xl border border-black/5 bg-white p-3.5 sm:p-4 dark:border-white/5 dark:bg-neutral-900 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h5 className="text-xs font-semibold text-neutral-900 dark:text-white">Üye Destek Süreci Açık</h5>
                  <p className="text-[11px] text-neutral-500">
                    Gerekli imza sayısı: {activeCase.petitions.length} / {petitionThreshold}
                  </p>
                </div>

                {isMember && !hasSignedPetition && (
                  <button
                    onClick={() => setIsPetitionModalOpen(true)}
                    className="flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 transition-all shadow-sm shrink-0"
                  >
                    <FileSignature size={13} /> Destek Ver
                  </button>
                )}
              </div>

              {/* Progress bar */}
              <div className="h-1.5 w-full rounded-full bg-black/5 dark:bg-white/5 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-amber-500 transition-all duration-500 ${widthPct(Math.min(100, Math.round((activeCase.petitions.length / petitionThreshold) * 100)))}`}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
          <CheckCircle2 size={16} />
          <span>Kulüpte aktif bir yönetim uyarısı bulunmamaktadır. Tüm aktivite koşulları sağlıklıdır.</span>
        </div>
      )}

      {/* 3. Active Election Card */}
      {election && (
        <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-4 sm:p-5 shadow-sm dark:bg-blue-500/[0.03] space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/20 text-blue-600">
                <Vote size={18} />
              </div>
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-blue-600">
                  {election.isConfidenceVote ? "Güven Oylaması" : "Başkanlık Seçimi"}
                </span>
                <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">
                  Aşama: {election.stage === "NOMINATION" ? "Adaylık Süreci" : "Oylama Süreci"}
                </h4>
              </div>
            </div>

            <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
              <Clock size={13} />
              <span>
                {election.stage === "NOMINATION"
                  ? `Adaylık Bitiş: ${new Date(election.nominationEndsAt).toLocaleDateString("tr-TR")}`
                  : `Oylama Bitiş: ${new Date(election.votingEndsAt).toLocaleDateString("tr-TR")}`}
              </span>
            </div>
          </div>

          {/* Stage: NOMINATION */}
          {election.stage === "NOMINATION" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Mevcut Adaylar ({election.candidates.length})
                </span>
                {isMember && !electionData.isCandidate && (
                  <button
                    onClick={() => setIsNominateModalOpen(true)}
                    className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-all shadow-sm shrink-0"
                  >
                    <Crown size={13} /> Aday Ol
                  </button>
                )}
              </div>

              {election.candidates.length === 0 ? (
                <div className="py-4 text-center text-xs text-neutral-400">Henüz aday olan üye bulunmuyor.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {election.candidates.map((cand: any) => (
                    <div key={cand.id} className="rounded-xl border border-black/5 bg-white p-3 dark:border-white/5 dark:bg-neutral-900 space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        {cand.image ? (
                          <img src={cand.image} alt="" className="h-8 w-8 rounded-full object-cover" />
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-blue-500/20 text-xs font-semibold flex items-center justify-center text-blue-600">
                            {cand.name?.[0] || "U"}
                          </div>
                        )}
                        <div>
                          <h6 className="text-xs font-semibold text-neutral-900 dark:text-white">{cand.name}</h6>
                          <span className="text-[10px] text-neutral-400 line-clamp-1">{cand.bio || "Kulüp Üyesi"}</span>
                        </div>
                      </div>
                      {cand.statement && (
                        <p className="text-[11px] text-neutral-600 dark:text-neutral-400 italic">"{cand.statement}"</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Stage: VOTING */}
          {election.stage === "VOTING" && (
            <div className="space-y-3">
              {election.isConfidenceVote ? (
                /* Confidence Vote */
                <div className="rounded-xl border border-black/5 bg-white p-4 dark:border-white/5 dark:bg-neutral-900 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h5 className="text-xs font-semibold text-neutral-900 dark:text-white">
                        Başkan Yardımcısının Göreve Gelmesine Onay Veriyor Musunuz?
                      </h5>
                      <span className="text-[11px] text-neutral-400">
                        Katılım yeter sayısı: %25 • Karar eşiği: Salt çoğunluk (%50+)
                      </span>
                    </div>

                    {isMember && !electionData.hasVoted && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleVote(true)}
                          disabled={voting}
                          className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Evet
                        </button>
                        <button
                          onClick={() => handleVote(false)}
                          disabled={voting}
                          className="rounded-lg border border-red-500/20 bg-red-500/10 px-3.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-500/20 disabled:opacity-50"
                        >
                          Hayır
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Tally */}
                  <div className="flex items-center gap-3 text-xs font-semibold pt-2 border-t border-black/5 dark:border-white/5">
                    <span className="text-emerald-500">Evet: {election.yesVotes}</span>
                    <span className="text-red-500">Hayır: {election.noVotes}</span>
                    <span className="text-neutral-400">Toplam Oy: {election.totalVotes}</span>
                  </div>
                </div>
              ) : (
                /* General Election */
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    <span>Adayınızı Seçin ve Oyunuzu Kullanın</span>
                    <span className="text-[10px] text-neutral-400 font-normal">
                      Eşitlikte kıdemli üye kazanır.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {election.candidates.map((cand: any) => {
                      const isSelected = selectedCandidate === cand.id;
                      return (
                        <div
                          key={cand.id}
                          onClick={() => !electionData.hasVoted && setSelectedCandidate(cand.id)}
                          className={`rounded-xl border p-3 cursor-pointer transition-all ${
                            isSelected
                              ? "border-blue-500 bg-blue-500/10 dark:bg-blue-500/5 ring-1 ring-blue-500/30"
                              : "border-black/5 bg-white dark:border-white/5 dark:bg-neutral-900"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              {cand.image ? (
                                <img src={cand.image} alt="" className="h-8 w-8 rounded-full object-cover" />
                              ) : (
                                <div className="h-8 w-8 rounded-full bg-blue-500/20 text-xs font-semibold flex items-center justify-center text-blue-600">
                                  {cand.name?.[0] || "U"}
                                </div>
                              )}
                              <div>
                                <h6 className="text-xs font-semibold text-neutral-900 dark:text-white">{cand.name}</h6>
                                <span className="text-[10px] text-neutral-400">Oy: {cand.voteCount}</span>
                              </div>
                            </div>

                            {isSelected && <CheckCircle2 size={16} className="text-blue-500" />}
                          </div>

                          {cand.statement && (
                            <p className="mt-1.5 text-[11px] text-neutral-600 dark:text-neutral-400 italic">"{cand.statement}"</p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {isMember && !electionData.hasVoted && selectedCandidate && (
                    <div className="flex justify-end pt-1">
                      <button
                        onClick={() => handleVote(undefined, selectedCandidate)}
                        disabled={voting}
                        className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 shadow-sm"
                      >
                        {voting ? "Gönderiliyor..." : "Oyu Onayla"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. Past President Terms Timeline */}
      <div className="rounded-2xl border border-black/5 bg-white p-4 sm:p-5 shadow-sm dark:border-white/5 dark:bg-neutral-900/60 space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-[0.06em] text-neutral-400">Kulüp Başkanlık Geçmişi</h4>
        {presidentTerms.length === 0 ? (
          <div className="py-4 text-center text-xs text-neutral-400">Dönem kaydı bulunmuyor.</div>
        ) : (
          <div className="space-y-2">
            {presidentTerms.map((term: any, idx: number) => {
              const isCurrent = !term.endedAt;
              return (
                <div
                  key={term.id || idx}
                  className="flex items-center justify-between rounded-xl border border-black/5 bg-black/[0.01] p-3 dark:border-white/5 dark:bg-white/[0.01]"
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${isCurrent ? "bg-amber-500/20 text-amber-600" : "bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400"}`}>
                      <Crown size={15} />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-neutral-900 dark:text-white">{term.user.name}</span>
                        {isCurrent && (
                          <span className="rounded-full bg-amber-500/10 px-1.5 py-0.2 text-[9px] font-semibold text-amber-600">
                            Aktif Başkan
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-neutral-400">
                        {term.transitionReason === "FOUNDER"
                          ? "Kurucu Başkan"
                          : term.transitionReason === "CONFIDENCE_VOTE"
                          ? "Güven Oylaması İle Devraldı"
                          : term.transitionReason === "GENERAL_ELECTION"
                          ? "Genel Seçim İle Seçildi"
                          : "Atama / Devir"}
                      </span>
                    </div>
                  </div>

                  <div className="text-right text-[10px] text-neutral-400">
                    <div>Başlangıç: {new Date(term.startedAt).toLocaleDateString("tr-TR")}</div>
                    {term.endedAt && <div>Bitiş: {new Date(term.endedAt).toLocaleDateString("tr-TR")}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Petition Signing Modal */}
      {isPetitionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-neutral-900 space-y-3.5">
            <div className="flex items-center justify-between border-b border-black/5 pb-3 dark:border-white/5">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Yönetim Devri Destek İmzası</h3>
              <button onClick={() => setIsPetitionModalOpen(false)} className="rounded-lg p-1 text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5">
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Kulüp başkanının aktivite eksikliği nedeniyle yönetim sürecinin başlatılmasını onaylıyorsunuz. Yeterli imza toplandığında güven oylaması veya genel seçim süreci başlayacaktır.
            </p>

            <form onSubmit={handleSignPetition} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Gerekçe / Talep Açıklaması (İsteğe bağlı)</label>
                <textarea
                  placeholder="Neden yönetim devrini destekliyorsunuz?..."
                  value={petitionReason}
                  onChange={(e) => setPetitionReason(e.target.value)}
                  rows={3}
                  className="mt-1 w-full rounded-xl border border-black/10 bg-black/[0.02] p-2.5 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsPetitionModalOpen(false)}
                  className="rounded-xl px-3.5 py-1.5 text-xs font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={signingPetition}
                  className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50 shadow-sm"
                >
                  {signingPetition ? "İmzalanıyor..." : "İmzayı Onayla"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Nomination Modal */}
      {isNominateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-neutral-900 space-y-3.5">
            <div className="flex items-center justify-between border-b border-black/5 pb-3 dark:border-white/5">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Kulüp Başkanlığına Aday Ol</h3>
              <button onClick={() => setIsNominateModalOpen(false)} className="rounded-lg p-1 text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleNominate} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Adaylık Vizyonu / Mesajınız</label>
                <textarea
                  placeholder="Kulüp için hedefleriniz, planladığınız etkinlikler ve üyelere mesajınız..."
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  rows={3}
                  required
                  className="mt-1 w-full rounded-xl border border-black/10 bg-black/[0.02] p-2.5 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsNominateModalOpen(false)}
                  className="rounded-xl px-3.5 py-1.5 text-xs font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={nominating}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 shadow-sm"
                >
                  {nominating ? "Kaydediliyor..." : "Adaylığı Kesinleştir"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
