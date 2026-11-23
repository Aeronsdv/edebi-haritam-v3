"use client";

import React, { useState, useEffect } from "react";
import {
  Link2,
  UserPlus,
  Copy,
  Check,
  Ban,
  Clock,
  Plus,
  X,
  Share2,
  Users
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface ClubInvitationsTabProps {
  clubId: string;
  isManager: boolean;
}

export function ClubInvitationsTab({ clubId, isManager }: ClubInvitationsTabProps) {
  const { toast } = useToast();
  const [invitations, setInvitations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Modal
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState<"SHAREABLE_LINK" | "USER_SPECIFIC">("SHAREABLE_LINK");
  const [targetUserId, setTargetUserId] = useState("");
  const [maxUses, setMaxUses] = useState<string>("10");
  const [expiresInDays, setExpiresInDays] = useState<string>("30");
  const [creating, setCreating] = useState(false);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchInvitations = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/clubs/${clubId}/invitations`);
      if (res.ok) {
        const d = await res.json();
        setInvitations(d.invitations || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, [clubId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      const res = await fetch(`/api/clubs/${clubId}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          targetUserId: type === "USER_SPECIFIC" ? targetUserId.trim() : null,
          maxUses: type === "SHAREABLE_LINK" && maxUses ? Number(maxUses) : 1,
          expiresInDays: Number(expiresInDays || 30)
        })
      });

      const d = await res.json();
      if (res.ok) {
        toast({ title: "Davet bağlantısı oluşturuldu!" });
        const fullUrl = `${window.location.origin}${d.inviteUrl}`;
        setCreatedUrl(fullUrl);
        fetchInvitations();
      } else {
        toast({ title: d.error || "Oluşturulamadı", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      const res = await fetch(`/api/clubs/${clubId}/invitations?invitationId=${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        toast({ title: "Davet bağlantısı iptal edildi." });
        fetchInvitations();
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({ title: "Bağlantı kopyalandı!" });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-black/5 bg-white p-4 sm:p-5 shadow-sm dark:border-white/5 dark:bg-neutral-900/60">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
            <Link2 size={20} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Kulüp Davetleri</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Güvenli, tek kullanımlık veya paylaşımlı davet linkleri üreterek yeni üyeleri kulübe dahil edin.
            </p>
          </div>
        </div>

        {isManager && (
          <button
            onClick={() => {
              setCreatedUrl(null);
              setIsOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-all shadow-sm shrink-0"
          >
            <Plus size={15} />
            <span>Yeni Davet Oluştur</span>
          </button>
        )}
      </div>

      {/* Invitations List */}
      <div className="rounded-2xl border border-black/5 bg-white shadow-sm dark:border-white/5 dark:bg-neutral-900/60 overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs font-semibold text-neutral-400">Davetler yükleniyor...</div>
        ) : invitations.length === 0 ? (
          <div className="py-12 text-center text-xs font-medium text-neutral-400">
            Henüz aktif veya geçmiş davet bağlantısı bulunmamaktadır.
          </div>
        ) : (
          <div className="divide-y divide-black/5 dark:divide-white/5">
            {invitations.map((inv) => {
              const isExpired = new Date() > new Date(inv.expiresAt);
              const isUsedUp = inv.maxUses !== null && inv.usedCount >= inv.maxUses;
              const isInactive = inv.isRevoked || isExpired || isUsedUp;

              return (
                <div key={inv.id} className="p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-black/[0.01] dark:hover:bg-white/[0.01] transition-colors">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold ${
                          inv.type === "USER_SPECIFIC"
                            ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                            : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                        }`}
                      >
                        {inv.type === "USER_SPECIFIC" ? "Kişiye Özel" : "Paylaşılabilir Bağlantı"}
                      </span>

                      {inv.isRevoked ? (
                        <span className="rounded-lg bg-red-500/10 px-2 py-0.5 text-[10px] font-semibold text-red-500">
                          İptal Edildi
                        </span>
                      ) : isExpired ? (
                        <span className="rounded-lg bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-500">
                          Süresi Doldu
                        </span>
                      ) : isUsedUp ? (
                        <span className="rounded-lg bg-neutral-500/10 px-2 py-0.5 text-[10px] font-semibold text-neutral-400">
                          Kota Doldu
                        </span>
                      ) : (
                        <span className="rounded-lg bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                          Aktif
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                      <span>Kullanım: {inv.usedCount} / {inv.maxUses !== null ? inv.maxUses : "Sınırsız"}</span>
                      {inv.targetUser && (
                        <span className="text-neutral-500 font-normal">
                          (Hedef: {inv.targetUser.name})
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-neutral-400">
                      <span>Oluşturan: {inv.creator.name}</span>
                      <span>•</span>
                      <span>Son Geçerlilik: {new Date(inv.expiresAt).toLocaleDateString("tr-TR")}</span>
                    </div>
                  </div>

                  {isManager && !inv.isRevoked && !isExpired && !isUsedUp && (
                    <button
                      onClick={() => handleRevoke(inv.id)}
                      className="flex items-center gap-1 rounded-lg border border-red-500/20 px-2.5 py-1 text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors shrink-0"
                    >
                      <Ban size={13} />
                      <span>İptal Et</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[24px] border border-black/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-neutral-900">
            <div className="flex items-center justify-between border-b border-black/5 pb-4 dark:border-white/5">
              <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Yeni Davet Oluştur</h3>
              <button onClick={() => setIsOpen(false)} className="rounded-xl p-1 text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5">
                <X size={18} />
              </button>
            </div>

            {createdUrl ? (
              <div className="mt-5 space-y-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
                  <Share2 size={24} />
                </div>
                <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">Davet Bağlantınız Hazır!</h4>
                <div className="flex items-center gap-2 rounded-2xl border border-black/10 bg-black/[0.02] p-2 dark:border-white/10 dark:bg-white/[0.02]">
                  <input
                    type="text"
                    readOnly
                    value={createdUrl}
                    className="flex-1 bg-transparent px-2 text-xs font-mono text-neutral-700 dark:text-neutral-300 focus:outline-none"
                  />
                  <button
                    onClick={() => copyToClipboard(createdUrl)}
                    className="flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? "Kopyalandı" : "Kopyala"}</span>
                  </button>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="mt-4 w-full rounded-2xl bg-black/5 py-2.5 text-xs font-semibold text-neutral-600 hover:bg-black/10 dark:bg-white/5 dark:text-neutral-300"
                >
                  Kapat
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreate} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">Davet Türü</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setType("SHAREABLE_LINK")}
                      className={`rounded-2xl border p-3 text-xs font-semibold text-center transition-all ${
                        type === "SHAREABLE_LINK"
                          ? "border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400"
                          : "border-black/5 bg-black/[0.02] text-neutral-600 dark:border-white/5 dark:bg-white/[0.02] dark:text-neutral-400"
                      }`}
                    >
                      Paylaşılabilir Link
                    </button>
                    <button
                      type="button"
                      onClick={() => setType("USER_SPECIFIC")}
                      className={`rounded-2xl border p-3 text-xs font-semibold text-center transition-all ${
                        type === "USER_SPECIFIC"
                          ? "border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400"
                          : "border-black/5 bg-black/[0.02] text-neutral-600 dark:border-white/5 dark:bg-white/[0.02] dark:text-neutral-400"
                      }`}
                    >
                      Kişiye Özel
                    </button>
                  </div>
                </div>

                {type === "USER_SPECIFIC" ? (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Hedef Kullanıcı ID</label>
                    <input
                      type="text"
                      placeholder="Kullanıcı ID..."
                      value={targetUserId}
                      onChange={(e) => setTargetUserId(e.target.value)}
                      required
                      className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-blue-500"
                    />
                    <p className="mt-1 text-[10px] text-neutral-400">Hedef kullanıcıya otomatik bildirim gönderilecektir.</p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Kullanım Kotası (Boş ise sınırsız)</label>
                    <input
                      type="number"
                      min="1"
                      placeholder="Örn: 10"
                      value={maxUses}
                      onChange={(e) => setMaxUses(e.target.value)}
                      className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Geçerlilik Süresi (Gün)</label>
                  <input
                    type="number"
                    min="1"
                    value={expiresInDays}
                    onChange={(e) => setExpiresInDays(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="rounded-2xl px-4 py-2 text-xs font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="rounded-2xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {creating ? "Oluşturuluyor..." : "Bağlantıyı Üret"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
