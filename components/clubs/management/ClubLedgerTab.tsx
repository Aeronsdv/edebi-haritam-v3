"use client";

import React, { useState, useEffect } from "react";
import {
  Coins,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  Search,
  Plus,
  X,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Ban
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface ClubLedgerTabProps {
  clubId: string;
  isManager: boolean;
  clubPoints: number;
}

const sourceLabels: Record<string, { label: string; color: string; bg: string }> = {
  EVENT_ATTENDANCE: { label: "Etkinlik Katılımı", color: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  EVENT_HOST: { label: "Etkinlik Düzenleme", color: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  CONTENT_PUBLISH: { label: "Eser Yayını", color: "text-emerald-500", bg: "bg-emerald-500/10 border-emerald-500/20" },
  MEMBER_JOIN: { label: "Yeni Üye", color: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  MANUAL_ADJUSTMENT: { label: "Manuel Ayarlama", color: "text-amber-500", bg: "bg-amber-500/10 border-amber-500/20" },
  GOVERNANCE_BONUS: { label: "Yönetim Bonusu", color: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  MIGRATION_OPENING: { label: "Başlangıç Bakiyesi", color: "text-zinc-400", bg: "bg-zinc-500/10 border-zinc-500/20" }
};

export function ClubLedgerTab({ clubId, isManager, clubPoints }: ClubLedgerTabProps) {
  const { toast } = useToast();
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sourceFilter, setSourceFilter] = useState<string>("");
  const [search, setSearch] = useState("");

  // Manual point modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [adjustPoints, setAdjustPoints] = useState<number>(10);
  const [adjustReason, setAdjustReason] = useState("");
  const [adjusting, setAdjusting] = useState(false);

  // Cancellation modal
  const [cancelLedgerId, setCancelLedgerId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const fetchLedger = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        ...(sourceFilter ? { source: sourceFilter } : {}),
        ...(search ? { search } : {})
      });
      const res = await fetch(`/api/clubs/${clubId}/ledger?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setEntries(data.entries || []);
        setTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, [clubId, page, sourceFilter]);

  const handleManualAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustReason.trim()) {
      toast({ title: "Gerekçe zorunludur", variant: "destructive" });
      return;
    }
    try {
      setAdjusting(true);
      const res = await fetch(`/api/clubs/${clubId}/ledger`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          points: Number(adjustPoints),
          reason: adjustReason.trim()
        })
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: "Puan kaydedildi!" });
        setIsModalOpen(false);
        setAdjustReason("");
        fetchLedger();
      } else {
        toast({ title: data.error || "İşlem başarısız", variant: "destructive" });
      }
    } catch {
      toast({ title: "Sunucu hatası", variant: "destructive" });
    } finally {
      setAdjusting(false);
    }
  };

  const handleCancelLedger = async () => {
    if (!cancelLedgerId) return;
    try {
      setCancelling(true);
      const res = await fetch(`/api/clubs/${clubId}/ledger?ledgerId=${cancelLedgerId}&reason=${encodeURIComponent(cancelReason || "Yönetici tarafından iptal edildi")}`, {
        method: "DELETE"
      });
      if (res.ok) {
        toast({ title: "Puan hareketi iptal edildi." });
        setCancelLedgerId(null);
        setCancelReason("");
        fetchLedger();
      } else {
        const d = await res.json();
        toast({ title: d.error || "İptal edilemedi", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner Stats */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-black/5 bg-white p-4 sm:p-5 shadow-sm dark:border-white/5 dark:bg-neutral-900/60">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
            <Coins size={20} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Kulüp Puan Defteri</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Bütün puan hareketleri denetlenebilir ve tekilleştirilmiş olarak listelenir.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <div className="text-xl font-semibold text-amber-500">{clubPoints.toLocaleString("tr-TR")}</div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-400">Toplam Kulüp Puanı</div>
          </div>
          {isManager && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-amber-600 shadow-sm"
            >
              <Plus size={15} />
              <span>Manuel Ayarla</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Gerekçe veya üye ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchLedger()}
            className="w-full rounded-xl border border-black/5 bg-white py-2 pl-9 pr-3 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 focus:border-amber-500 focus:outline-none dark:border-white/5 dark:bg-neutral-900/60 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Filter size={14} className="text-neutral-400" />
          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-black/5 bg-white px-3 py-2 text-xs font-medium text-neutral-800 focus:border-amber-500 focus:outline-none dark:border-white/5 dark:bg-neutral-900/60 dark:text-neutral-200"
          >
            <option value="">Tüm Kaynaklar</option>
            <option value="EVENT_ATTENDANCE">Etkinlik Katılımı</option>
            <option value="CONTENT_PUBLISH">Eser Yayını</option>
            <option value="MEMBER_JOIN">Üye Katılımı</option>
            <option value="MANUAL_ADJUSTMENT">Manuel Ayarlama</option>
            <option value="GOVERNANCE_BONUS">Yönetim Bonusu</option>
            <option value="MIGRATION_OPENING">Başlangıç Bakiyesi</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm dark:border-white/5 dark:bg-neutral-900/60">
        {loading ? (
          <div className="py-12 text-center text-xs font-semibold text-neutral-400">Puan kayıtları yükleniyor...</div>
        ) : entries.length === 0 ? (
          <div className="py-12 text-center text-xs font-semibold text-neutral-400">Henüz puan kaydı bulunmamaktadır.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-black/5 bg-black/[0.02] text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-400 dark:border-white/5 dark:bg-white/[0.02]">
                <tr>
                  <th className="px-3.5 py-2.5">Tarih</th>
                  <th className="px-3.5 py-2.5">Kullanıcı</th>
                  <th className="px-3.5 py-2.5">Kaynak</th>
                  <th className="px-3.5 py-2.5">Gerekçe</th>
                  <th className="px-3.5 py-2.5 text-right">Puan</th>
                  {isManager && <th className="px-3.5 py-2.5 text-center">İşlem</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/5">
                {entries.map((entry) => {
                  const src = sourceLabels[entry.source] || { label: entry.source, color: "text-zinc-400", bg: "bg-zinc-500/10 border-zinc-500/20" };
                  const isPositive = entry.points > 0;
                  return (
                    <tr
                      key={entry.id}
                      className={`transition-colors hover:bg-black/[0.01] dark:hover:bg-white/[0.01] ${
                        entry.isCancelled ? "opacity-50 line-through" : ""
                      }`}
                    >
                      <td className="px-3.5 py-2.5 whitespace-nowrap text-neutral-500">
                        {new Date(entry.createdAt).toLocaleDateString("tr-TR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        {entry.user ? (
                          <div className="flex items-center gap-2">
                            {entry.user.image ? (
                              <img src={entry.user.image} alt="" className="h-5 w-5 rounded-full object-cover" />
                            ) : (
                              <div className="h-5 w-5 rounded-full bg-amber-500/20 text-[9px] font-semibold flex items-center justify-center text-amber-600">
                                {entry.user.name?.[0] || "U"}
                              </div>
                            )}
                            <span className="font-semibold text-neutral-900 dark:text-white">{entry.user.name}</span>
                          </div>
                        ) : (
                          <span className="italic text-neutral-400">Genel Kulüp</span>
                        )}
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${src.bg} ${src.color}`}>
                          {src.label}
                        </span>
                      </td>

                      <td className="px-3.5 py-2.5 max-w-xs truncate text-neutral-700 dark:text-neutral-300">
                        {entry.reason}
                        {entry.isCancelled && (
                          <span className="ml-1.5 rounded-md bg-red-500/10 px-1.5 py-0.2 text-[9px] font-semibold text-red-500 no-underline inline-block">
                            İptal: {entry.cancelReason}
                          </span>
                        )}
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap text-right font-semibold">
                        <span className={`inline-flex items-center gap-0.5 ${isPositive ? "text-emerald-500" : "text-red-500"}`}>
                          {isPositive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                          {isPositive ? `+${entry.points}` : entry.points}
                        </span>
                      </td>

                      {isManager && (
                        <td className="px-3.5 py-2.5 whitespace-nowrap text-center">
                          {!entry.isCancelled && (
                            <button
                              onClick={() => setCancelLedgerId(entry.id)}
                              title="Puanı İptal Et"
                              className="rounded-lg p-1 text-neutral-400 hover:bg-red-500/10 hover:text-red-500 transition-colors"
                            >
                              <Ban size={13} />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-black/5 p-3 dark:border-white/5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold disabled:opacity-40 hover:bg-black/5 dark:hover:bg-white/5"
            >
              Önceki
            </button>
            <span className="text-xs font-medium text-neutral-400">
              Sayfa {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold disabled:opacity-40 hover:bg-black/5 dark:hover:bg-white/5"
            >
              Sonraki
            </button>
          </div>
        )}
      </div>

      {/* Manual Point Adjustment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[24px] border border-black/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-neutral-900">
            <div className="flex items-center justify-between border-b border-black/5 pb-4 dark:border-white/5">
              <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Manuel Puan Ayarla</h3>
              <button onClick={() => setIsModalOpen(false)} className="rounded-xl p-1 text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleManualAdjust} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Puan Değeri (+ veya -)</label>
                <input
                  type="number"
                  value={adjustPoints}
                  onChange={(e) => setAdjustPoints(Number(e.target.value))}
                  required
                  className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs font-semibold text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Gerekçe / Açıklama</label>
                <textarea
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Örn: Özel etkinlik ödülü veya denetim düzeltmesi"
                  required
                  rows={3}
                  className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-2xl px-4 py-2 text-xs font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="rounded-2xl bg-amber-500 px-5 py-2 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                >
                  {adjusting ? "Kaydediliyor..." : "Puanı Uygula"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancellation Reason Modal */}
      {cancelLedgerId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[24px] border border-black/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-neutral-900">
            <div className="flex items-center justify-between border-b border-black/5 pb-4 dark:border-white/5">
              <h3 className="text-base font-semibold text-red-500 flex items-center gap-2">
                <AlertCircle size={18} /> Puan İptali
              </h3>
              <button onClick={() => setCancelLedgerId(null)} className="rounded-xl p-1 text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5">
                <X size={18} />
              </button>
            </div>

            <p className="mt-4 text-xs text-neutral-600 dark:text-neutral-400">
              Bu puan hareketi iptal edilecek ve kulüp puanı ile ilgili üyenin puanı eksiltilecektir.
            </p>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">İptal Gerekçesi</label>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Örn: Hatalı işlem veya geçersiz katılım"
                className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-6">
              <button
                type="button"
                onClick={() => setCancelLedgerId(null)}
                className="rounded-2xl px-4 py-2 text-xs font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleCancelLedger}
                disabled={cancelling}
                className="rounded-2xl bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {cancelling ? "İptal Ediliyor..." : "Puanı İptal Et"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
