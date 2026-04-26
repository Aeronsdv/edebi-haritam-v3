"use client";

import { useState, useEffect, useRef } from "react";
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
  PRESIDENT: "dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700",
  VICE_PRESIDENT: "dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700",
  MODERATOR: "dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700",
  MEMBER: "dark:bg-neutral-500/15 bg-neutral-100 dark:text-neutral-400 text-neutral-700",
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
    if (!window.confirm(`"${formData.name}" kulübünü silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`)) return;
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
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              {formData.name ? `${formData.name}` : "Kulüp Düzenleniyor"}
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">Kulüp bilgilerini düzenleyin</p>
          </div>
        </div>
        <Button onClick={handleDelete} disabled={deleteLoading}
          className="dark:bg-red-500/20 bg-red-200 dark:border-red-500/20 border-red-300 border-2 dark:text-red-400 text-red-700 hover:scale-105 active:scale-95 transition-all rounded-xl">
          {deleteLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
          Kulübü Sil
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Üye Sayısı", value: club?._count.members || 0, icon: Users, gradient: "from-blue-500/20 via-indigo-500/10 to-transparent", iconBg: "bg-blue-500/20", iconColor: "dark:text-blue-200 text-blue-700" },
          { label: "Puan", value: formData.points, icon: Trophy, gradient: "from-amber-500/20 via-orange-500/10 to-transparent", iconBg: "bg-amber-500/20", iconColor: "dark:text-amber-200 text-amber-700" },
          { label: "Kapasite", value: formData.capacity, icon: Hash, gradient: "from-green-500/20 via-emerald-500/10 to-transparent", iconBg: "bg-green-500/20", iconColor: "dark:text-green-200 text-green-700" },
          { label: "Durum", value: formData.isActive ? "Aktif" : "Pasif", icon: formData.isActive ? Eye : EyeOff, gradient: "from-violet-500/20 via-purple-500/10 to-transparent", iconBg: "bg-violet-500/20", iconColor: "dark:text-violet-200 text-violet-700" },
        ].map((stat) => (
          <div key={stat.label} className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
            <div className={`absolute inset-0 bg-gradient-to-br dark:${stat.gradient} ${stat.gradient.replace(/\/20/g, '/10')}`} aria-hidden />
            <div className="relative flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl ${stat.iconBg} backdrop-blur flex items-center justify-center shadow-inner`}>
                <stat.icon className={`w-6 h-6 ${stat.iconColor}`} />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">{stat.label}</div>
                <div className="text-2xl font-semibold dark:text-white">{stat.value}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div ref={errorRef} className="flex items-center gap-3 p-4 rounded-2xl border-2 dark:bg-red-500/10 bg-red-50 dark:border-red-500/20 border-red-200">
          <AlertCircle className="w-5 h-5 dark:text-red-400 text-red-600 flex-shrink-0" />
          <p className="dark:text-red-400 text-red-600 text-sm">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto"><X className="w-4 h-4 dark:text-red-400 text-red-600" /></button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Temel Bilgiler */}
        <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <Shield className="w-4 h-4 dark:text-blue-300 text-blue-600" />
            </div>
            <h2 className="text-lg font-semibold dark:text-white text-neutral-900">Temel Bilgiler</h2>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2"><Shield className="w-3.5 h-3.5" />Kulüp Adı *</Label>
                <Input type="text" name="name" value={formData.name} onChange={handleChange} required
                  className="dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2"><Hash className="w-3.5 h-3.5" />Kategori</Label>
                <select name="category" value={formData.category} onChange={handleChange}
                  className="flex h-10 w-full rounded-xl px-3 text-sm dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all">
                  {CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value} className="dark:bg-neutral-900 bg-white">{o.label}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2"><FileText className="w-3.5 h-3.5" />Açıklama *</Label>
              <textarea name="description" rows={4} value={formData.description} onChange={handleChange} required
                className="flex w-full rounded-xl px-3 py-2 text-sm dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all resize-none" />
            </div>
            <div className="space-y-2">
              <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2"><FileText className="w-3.5 h-3.5" />Kurallar</Label>
              <textarea name="rules" rows={4} value={formData.rules} onChange={handleChange}
                className="flex w-full rounded-xl px-3 py-2 text-sm dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all resize-none"
                placeholder="Kulüp kurallarını yazın..." />
            </div>
          </div>
        </div>

        {/* Yönetim */}
        <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
              <Crown className="w-4 h-4 dark:text-amber-300 text-amber-600" />
            </div>
            <h2 className="text-lg font-semibold dark:text-white text-neutral-900">Yönetim</h2>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2"><Crown className="w-3.5 h-3.5 dark:text-amber-400 text-amber-600" />Başkan *</Label>
                <select name="ownerId" value={formData.ownerId} onChange={handleChange} required
                  className="flex h-10 w-full rounded-xl px-3 text-sm dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all">
                  <option value="" className="dark:bg-neutral-900 bg-white">Başkan seçin</option>
                  {club?.members.map(m => (
                    <option key={m.user.id} value={m.user.id} className="dark:bg-neutral-900 bg-white">
                      {m.user.name || m.user.email} {m.role === "PRESIDENT" ? "(Mevcut Başkan)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2"><Star className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" />Başkan Yardımcısı</Label>
                <select name="vicePresidentId" value={formData.vicePresidentId} onChange={handleChange}
                  className="flex h-10 w-full rounded-xl px-3 text-sm dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all">
                  <option value="" className="dark:bg-neutral-900 bg-white">Yardımcı seçin (opsiyonel)</option>
                  {club?.members.filter(m => m.user.id !== formData.ownerId).map(m => (
                    <option key={m.user.id} value={m.user.id} className="dark:bg-neutral-900 bg-white">
                      {m.user.name || m.user.email} {m.role === "VICE_PRESIDENT" ? "(Mevcut Yardımcı)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Ayarlar */}
        <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
              <Hash className="w-4 h-4 dark:text-green-300 text-green-600" />
            </div>
            <h2 className="text-lg font-semibold dark:text-white text-neutral-900">Ayarlar</h2>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Kapasite</Label>
                <Input type="number" name="capacity" value={formData.capacity} onChange={handleChange} min="1"
                  className="dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Puan</Label>
                <Input type="number" name="points" value={formData.points} onChange={handleChange} min="0"
                  className="dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Gizlilik</Label>
                <select name="privacy" value={formData.privacy} onChange={handleChange}
                  className="flex h-10 w-full rounded-xl px-3 text-sm dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all">
                  {PRIVACY_OPTIONS.map(o => <option key={o.value} value={o.value} className="dark:bg-neutral-900 bg-white">{o.label}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Durum</Label>
                <select name="isActive" value={formData.isActive ? "true" : "false"}
                  onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.value === "true" }))}
                  className="flex h-10 w-full rounded-xl px-3 text-sm dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all">
                  <option value="true" className="dark:bg-neutral-900 bg-white">Aktif</option>
                  <option value="false" className="dark:bg-neutral-900 bg-white">Pasif</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Logo URL</Label>
                <Input type="text" name="logo" value={formData.logo} onChange={handleChange} placeholder="https://..."
                  className="dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Kapak URL</Label>
                <Input type="text" name="cover" value={formData.cover} onChange={handleChange} placeholder="https://..."
                  className="dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 rounded-xl" />
              </div>
            </div>
          </div>
        </div>

        {/* Üyeler */}
        {club && club.members.length > 0 && (
          <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-lg bg-violet-500/20 flex items-center justify-center">
                <Users className="w-4 h-4 dark:text-violet-300 text-violet-600" />
              </div>
              <h2 className="text-lg font-semibold dark:text-white text-neutral-900">Üyeler ({club.members.length})</h2>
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
        <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl dark:bg-blue-500/10 bg-blue-50 flex items-center justify-center">
                <Shield className="w-5 h-5 dark:text-blue-400 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium dark:text-white text-neutral-900">Değişiklikleri kaydetmeye hazır mısınız?</p>
                <p className="text-xs dark:text-neutral-400 text-neutral-500">Tüm değişiklikler anında uygulanacaktır</p>
              </div>
            </div>
            <div className="flex gap-3 w-full sm:w-auto">
              <Button type="button" onClick={() => router.back()}
                className="flex-1 sm:flex-none dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 transition-all rounded-xl px-6">
                İptal
              </Button>
              <Button type="submit" disabled={loading}
                className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white font-semibold hover:scale-105 active:scale-95 transition-all rounded-xl px-8 py-3 text-base">
                {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" />Kaydediliyor...</> : <><Save className="w-5 h-5 mr-2" />Değişiklikleri Kaydet</>}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
