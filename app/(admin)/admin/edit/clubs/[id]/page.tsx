"use client";

import { islandConfirm } from "@/lib/island";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import * as kit from "@/components/admin/list-kit";
import { useRouter, useParams } from "next/navigation";
import {
  Shield, Crown, Star, Users, Trophy, Hash, FileText,
  Loader2, AlertCircle, X, Save, Eye, EyeOff, Globe,
  Lock, Mail, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import BackButton from "@/components/BackButton";
import { useToast } from "@/components/ui/use-toast";

interface ClubMember {
  id: string;
  role: string;
  points: number;
  joinedAt: string;
  user: { id: string; name: string | null; email: string | null; image: string | null };
}

interface ClubData {
  id: string;
  name: string;
  slug: string;
  description: string;
  logo: string | null;
  cover: string | null;
  category: string | null;
  rules: string | null;
  capacity: number;
  privacy: string;
  points: number;
  isActive: boolean;
  ownerId: string;
  vicePresidentId: string | null;
  owner: { id: string; name: string | null; email: string | null };
  vicePresident: { id: string; name: string | null; email: string | null } | null;
  members: ClubMember[];
  _count: { members: number };
}

const CATEGORY_OPTIONS = [
  { value: "", label: "Kategori Seçin" },
  { value: "siir", label: "Şiir" },
  { value: "roman", label: "Roman" },
  { value: "hikaye", label: "Hikaye" },
  { value: "deneme", label: "Deneme" },
  { value: "elestiri", label: "Eleştiri" },
  { value: "genel", label: "Genel Edebiyat" },
  { value: "ceviri", label: "Çeviri" },
  { value: "diger", label: "Diğer" },
];

const PRIVACY_OPTIONS = [
  { value: "acik", label: "Açık", icon: Globe },
  { value: "kapali", label: "Kapalı", icon: Lock },
  { value: "davetli", label: "Davetli", icon: Mail },
];

const ROLE_LABELS: Record<string, string> = {
  PRESIDENT: "Başkan",
  VICE_PRESIDENT: "Başkan Yardımcısı",
  MODERATOR: "Moderatör",
  MEMBER: "Üye",
};

const ROLE_COLORS: Record<string, string> = {
  PRESIDENT: "bg-blue-600/10 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300",
  VICE_PRESIDENT: "bg-black/[0.06] text-neutral-700 dark:bg-white/[0.1] dark:text-neutral-200",
  MODERATOR: "bg-black/[0.05] text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300",
  MEMBER: "bg-black/[0.04] text-neutral-500 dark:bg-white/[0.06] dark:text-neutral-400",
};

export default function EditClubPage() {
  const router = useRouter();
  const params = useParams();
  const clubId = params.id as string;
  const { toast } = useToast();

  const [pageLoading, setPageLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [club, setClub] = useState<ClubData | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    name: "", description: "", rules: "", category: "",
    capacity: "50", privacy: "acik", points: "0",
    isActive: true, ownerId: "", vicePresidentId: "",
    logo: "", cover: "",
  });

  useEffect(() => {
    const fetchClub = async () => {
      try {
        setPageLoading(true);
        const res = await fetch(`/api/admin/clubs/${clubId}`);
        if (!res.ok) throw new Error("Kulüp bilgileri yüklenemedi");
        const data: ClubData = await res.json();
        setClub(data);
        setFormData({
          name: data.name || "",
          description: data.description || "",
          rules: data.rules || "",
          category: data.category || "",
          capacity: String(data.capacity || 50),
          privacy: data.privacy || "acik",
          points: String(data.points || 0),
          isActive: data.isActive,
          ownerId: data.ownerId || "",
          vicePresidentId: data.vicePresidentId || "",
          logo: data.logo || "",
          cover: data.cover || "",
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Bir hata oluştu");
      } finally {
        setPageLoading(false);
      }
    };
    if (clubId) fetchClub();
  }, [clubId]);

  useEffect(() => {
    if (error && errorRef.current) {
      errorRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [error]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!formData.name.trim()) { setError("Kulüp adı zorunludur."); setLoading(false); return; }
    if (!formData.description.trim()) { setError("Açıklama zorunludur."); setLoading(false); return; }

    try {
      const res = await fetch(`/api/admin/clubs/${clubId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          capacity: formData.capacity,
          points: formData.points,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Güncelleme hatası");
      }

      toast({ title: "Kulüp güncellendi", description: `"${formData.name}" başarıyla güncellendi.` });
      router.push("/admin/manage/clubs");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Güncelleme sırasında hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!(await islandConfirm(`"${formData.name}" kulübünü silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`))) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/admin/clubs/${clubId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Silme hatası");
      toast({ title: "Kulüp silindi", description: `"${formData.name}" başarıyla silindi.` });
      router.push("/admin/manage/clubs");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Silme sırasında hata oluştu.");
    } finally {
      setDeleteLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-6 h-6 animate-spin dark:text-neutral-400 text-neutral-500" />
        <span className="dark:text-neutral-400 text-neutral-500 text-sm">Kulüp bilgileri yükleniyor...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <kit.ListHeader title={formData.name || "Kulübü düzenle"} description="Kulüp bilgileri, yönetim kadrosu ve ayarlar.">
        {club && (
          <Link href={`/topluluk/kulupler/${club.id}`} target="_blank" className={kit.btn.secondary}>
            Kulübü aç
          </Link>
        )}
        <button type="button" onClick={handleDelete} disabled={deleteLoading} className={kit.btn.danger}>
          {deleteLoading ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
          Sil
        </button>
      </kit.ListHeader>

      <kit.StatStrip
        items={[
          { label: "Üye", value: club?._count.members || 0, icon: Users },
          { label: "Puan", value: formData.points, icon: Trophy },
          { label: "Kapasite", value: formData.capacity, icon: Hash },
          { label: "Durum", value: formData.isActive ? "Aktif" : "Pasif", icon: formData.isActive ? Eye : EyeOff, tone: formData.isActive ? "good" : "warn" },
        ]}
      />

      {/* Error */}
      {error && (
        <div ref={errorRef} className="flex items-center gap-3 rounded-2xl bg-red-500/10 p-4">
          <AlertCircle className="w-5 h-5 dark:text-red-400 text-red-600 flex-shrink-0" />
          <p className="dark:text-red-400 text-red-600 text-sm">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto"><X className="w-4 h-4 dark:text-red-400 text-red-600" /></button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Temel Bilgiler */}
        <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
          <div className="mb-5 flex items-center gap-2">
            <Shield className="size-[18px] text-neutral-400" />
            <h2 className="text-[17px] font-semibold tracking-[-0.02em]">Temel Bilgiler</h2>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" />Kulüp Adı *</Label>
                <Input type="text" name="name" value={formData.name} onChange={handleChange} required
                  className={kit.inputCls} />
              </div>
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5"><Hash className="w-3.5 h-3.5" />Kategori</Label>
                <select name="category" value={formData.category} onChange={handleChange}
                  className={kit.inputCls}>
                  {CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" />Açıklama *</Label>
              <textarea name="description" rows={4} value={formData.description} onChange={handleChange} required
                className={kit.inputCls + " h-auto resize-none py-2.5"} />
            </div>
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" />Kurallar</Label>
              <textarea name="rules" rows={4} value={formData.rules} onChange={handleChange}
                className={kit.inputCls + " h-auto resize-none py-2.5"}
                placeholder="Kulüp kurallarını yazın..." />
            </div>
          </div>
        </div>

        {/* Yönetim */}
        <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
          <div className="mb-5 flex items-center gap-2">
            <Crown className="size-[18px] text-neutral-400" />
            <h2 className="text-[17px] font-semibold tracking-[-0.02em]">Yönetim</h2>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5"><Crown className="w-3.5 h-3.5 dark:text-amber-400 text-amber-600" />Başkan *</Label>
                <select name="ownerId" value={formData.ownerId} onChange={handleChange} required
                  className={kit.inputCls}>
                  <option value="">Başkan seçin</option>
                  {club?.members.map(m => (
                    <option key={m.user.id} value={m.user.id}>
                      {m.user.name || m.user.email} {m.role === "PRESIDENT" ? "(Mevcut Başkan)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5"><Star className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" />Başkan Yardımcısı</Label>
                <select name="vicePresidentId" value={formData.vicePresidentId} onChange={handleChange}
                  className={kit.inputCls}>
                  <option value="">Yardımcı seçin (opsiyonel)</option>
                  {club?.members.filter(m => m.user.id !== formData.ownerId).map(m => (
                    <option key={m.user.id} value={m.user.id}>
                      {m.user.name || m.user.email} {m.role === "VICE_PRESIDENT" ? "(Mevcut Yardımcı)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Ayarlar */}
        <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
          <div className="mb-5 flex items-center gap-2">
            <Hash className="size-[18px] text-neutral-400" />
            <h2 className="text-[17px] font-semibold tracking-[-0.02em]">Ayarlar</h2>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Kapasite</Label>
                <Input type="number" name="capacity" value={formData.capacity} onChange={handleChange} min="1"
                  className={kit.inputCls} />
              </div>
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Puan</Label>
                <Input type="number" name="points" value={formData.points} onChange={handleChange} min="0"
                  className={kit.inputCls} />
              </div>
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Gizlilik</Label>
                <select name="privacy" value={formData.privacy} onChange={handleChange}
                  className={kit.inputCls}>
                  {PRIVACY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Durum</Label>
                <select name="isActive" value={formData.isActive ? "true" : "false"}
                  onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.value === "true" }))}
                  className={kit.inputCls}>
                  <option value="true">Aktif</option>
                  <option value="false">Pasif</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Logo URL</Label>
                <Input type="text" name="logo" value={formData.logo} onChange={handleChange} placeholder="https://..."
                  className={kit.inputCls} />
              </div>
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Kapak URL</Label>
                <Input type="text" name="cover" value={formData.cover} onChange={handleChange} placeholder="https://..."
                  className={kit.inputCls} />
              </div>
            </div>
          </div>
        </div>

        {/* Üyeler */}
        {club && club.members.length > 0 && (
          <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
            <div className="mb-5 flex items-center gap-2">
              <Users className="size-[18px] text-neutral-400" />
            <h2 className="text-[17px] font-semibold tracking-[-0.02em]">Üyeler ({club.members.length})</h2>
            </div>
            <div className="space-y-1">
              {club.members.map(member => (
                <div key={member.id} className="flex items-center gap-3 p-3 rounded-2xl dark:hover:bg-white/5 hover:bg-black/5 transition-all">
                  <div className="w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-semibold dark:text-neutral-300 text-neutral-600">
                      {(member.user.name || "?").charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium dark:text-white text-neutral-900 text-sm">{member.user.name || "Bilinmeyen"}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${ROLE_COLORS[member.role] || ROLE_COLORS.MEMBER}`}>
                        {ROLE_LABELS[member.role] || member.role}
                      </span>
                    </div>
                    <div className="text-xs dark:text-neutral-500 text-neutral-400 mt-0.5">
                      {member.user.email} · {member.points} puan · {new Date(member.joinedAt).toLocaleDateString("tr-TR")}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Kaydet */}
        <div className="sticky bottom-[8.75rem] z-30 rounded-[22px] border border-black/[0.06] bg-white/80 p-3 pl-5 shadow-[0_8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/80 lg:bottom-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
                            <div>
                <p className="text-sm font-medium max-sm:hidden">Kaydedilmemiş değişiklikler</p>
                <p className="text-xs text-neutral-500 max-sm:hidden">Değişiklikler kaydettiğiniz anda yayına girer.</p>
              </div>
            </div>
            <div className="flex gap-2 max-sm:w-full">
              <button type="button" onClick={() => router.back()}
                className={kit.btn.secondary + " max-sm:flex-1"}>
                İptal
              </button>
              <Button type="submit" disabled={loading}
                className={kit.btn.primary + " max-sm:flex-1"}>
                {loading ? <><Loader2 className="size-4 animate-spin" />Kaydediliyor…</> : <><Save className="size-4" />Kaydet</>}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
