"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  FileQuestion,
  UserCheck,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Settings2,
  Users
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface ClubAdmissionTabProps {
  clubId: string;
  isManager: boolean;
}

const admissionModes = [
  {
    key: "DIRECT_JOIN",
    title: "Doğrudan Katılım",
    desc: "Kriterleri sağlayan her kullanıcı beklemeden tek tıkla üye olabilir."
  },
  {
    key: "APPLICATION",
    title: "Başvuru Formu İle",
    desc: "Kullanıcılar özel soruları yanıtlar, yöneticiler onayladığında üye olur."
  },
  {
    key: "INVITATION_ONLY",
    title: "Yalnızca Davet",
    desc: "Yalnızca yöneticilerin oluşturduğu özel davet bağlantıları ile katılım."
  },
  {
    key: "CLOSED",
    title: "Yeni Alıma Kapalı",
    desc: "Kulüp dışarıdan yeni üye alımını tamamen durdurur."
  }
];


/** Erişilebilir aç/kapa anahtarı (onay kutusunun yerine). */
function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 ${
        checked ? "bg-blue-600" : "bg-black/[0.12] dark:bg-white/[0.16]"
      }`}
    >
      <span className={`inline-block size-5 rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-[18px]" : "translate-x-0.5"}`} />
    </button>
  );
}

/** Sayı alanlarında tarayıcının artır/azalt oklarını gizler. */
const numberInput =
  "mt-1 w-full rounded-xl border border-black/10 bg-black/[0.02] px-3 py-2.5 text-sm font-medium text-neutral-900 outline-none transition [appearance:textfield] focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-white [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

export function ClubAdmissionTab({ clubId, isManager }: ClubAdmissionTabProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Settings
  const [admissionMode, setAdmissionMode] = useState("DIRECT_JOIN");
  const [criteria, setCriteria] = useState({
    minAccountAgeDays: 0,
    minUserPoints: 0,
    requireVerifiedProfile: false,
    requireCompleteProfile: false
  });

  // Questions
  const [questions, setQuestions] = useState<any[]>([]);
  const [savingQuestions, setSavingQuestions] = useState(false);

  // Applications
  const [applications, setApplications] = useState<any[]>([]);
  const [appFilter, setAppFilter] = useState<"PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);

  const fetchAdmissionData = async () => {
    try {
      setLoading(true);
      const [resAdm, resApps] = await Promise.all([
        fetch(`/api/clubs/${clubId}/admission`),
        fetch(`/api/clubs/${clubId}/applications`)
      ]);

      if (resAdm.ok) {
        const d = await resAdm.json();
        setAdmissionMode(d.club.admissionMode || "DIRECT_JOIN");
        if (d.club.admissionCriteria) {
          setCriteria(d.club.admissionCriteria);
        }
        setQuestions(d.club.questions || []);
      }

      if (resApps.ok) {
        const d = await resApps.json();
        setApplications(d.applications || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmissionData();
  }, [clubId]);

  const handleSaveSettings = async () => {
    try {
      setSubmitting(true);
      const res = await fetch(`/api/clubs/${clubId}/admission`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admissionMode, criteria })
      });
      if (res.ok) {
        toast({ title: "Katılım ayarları güncellendi!" });
      } else {
        const d = await res.json();
        toast({ title: d.error || "Ayarlar kaydedilemedi", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddQuestion = () => {
    setQuestions([
      ...questions,
      {
        id: `temp_${Date.now()}`,
        prompt: "",
        type: "SHORT_TEXT",
        options: "",
        isRequired: true,
        order: questions.length
      }
    ]);
  };

  const handleQuestionChange = (index: number, field: string, value: any) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    setQuestions(updated);
  };

  const handleRemoveQuestion = (index: number) => {
    const updated = questions.filter((_, i) => i !== index);
    setQuestions(updated);
  };

  const handleSaveQuestions = async () => {
    try {
      setSavingQuestions(true);
      const formatted = questions.map((q, idx) => ({
        prompt: q.prompt,
        type: q.type,
        options: typeof q.options === "string" ? (q.options as string).split(",").map((s: string) => s.trim()).filter(Boolean) : q.options,
        isRequired: q.isRequired,
        order: idx
      }));

      const res = await fetch(`/api/clubs/${clubId}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: formatted })
      });

      if (res.ok) {
        const d = await res.json();
        setQuestions(d.questions || []);
        toast({ title: "Form soruları kaydedildi!" });
      } else {
        const d = await res.json();
        toast({ title: d.error || "Sorular kaydedilemedi", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setSavingQuestions(false);
    }
  };

  const handleEvaluateApp = async (appId: string, status: "APPROVED" | "REJECTED") => {
    try {
      setEvaluatingId(appId);
      const res = await fetch(`/api/clubs/${clubId}/applications/${appId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reviewNotes: reviewNotes[appId] || ""
        })
      });
      if (res.ok) {
        toast({ title: status === "APPROVED" ? "Başvuru onaylandı! Üye kulübe katıldı." : "Başvuru reddedildi." });
        fetchAdmissionData();
      } else {
        const d = await res.json();
        toast({ title: d.error || "İşlem başarısız", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata oluştu", variant: "destructive" });
    } finally {
      setEvaluatingId(null);
    }
  };

  const filteredApps = applications.filter((a) => a.status === appFilter);

  if (loading) {
    return <div className="py-16 text-center text-xs font-semibold text-neutral-400">Yükleniyor...</div>;
  }

  return (
    <div className="space-y-6">
      {/* 1. Admission Mode */}
      <section className="space-y-4 rounded-2xl border border-black/5 bg-white p-4 shadow-sm dark:border-white/5 dark:bg-neutral-900/60 sm:p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
            <Settings2 size={18} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Üye Alım Modu</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Kulübünüze yeni üyelerin nasıl dahil olacağını belirleyin.</p>
          </div>
        </div>

        <div role="radiogroup" aria-label="Üye alım modu" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {admissionModes.map((mode) => {
            const isSelected = admissionMode === mode.key;
            return (
              <button
                type="button"
                key={mode.key}
                role="radio"
                aria-checked={isSelected}
                onClick={() => setAdmissionMode(mode.key)}
                className={`rounded-2xl border p-3.5 text-left transition-all sm:p-4 ${
                  isSelected
                    ? "border-blue-500 bg-blue-500/[0.06] ring-4 ring-blue-500/10"
                    : "border-black/5 bg-black/[0.01] hover:border-black/10 dark:border-white/5 dark:bg-white/[0.02] dark:hover:border-white/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[13px] font-semibold ${isSelected ? "text-blue-600 dark:text-blue-400" : "text-neutral-900 dark:text-white"}`}>
                    {mode.title}
                  </span>
                  <div
                    className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                      isSelected ? "border-blue-500 bg-blue-500" : "border-neutral-300 dark:border-neutral-700"
                    }`}
                  >
                    {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">{mode.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Automated Criteria */}
      <section className="rounded-2xl border border-black/5 bg-white p-4 sm:p-5 shadow-sm dark:border-white/5 dark:bg-neutral-900/60 space-y-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Otomatik Ön Kriterler</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Kullanıcıların başvuru yapabilmesi için sistem tarafından otomatik denetlenen koşullar.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Minimum Hesap Yaşı (Gün)</label>
            <input
              type="number"
              min="0"
              value={criteria.minAccountAgeDays}
              onChange={(e) => setCriteria({ ...criteria, minAccountAgeDays: Number(e.target.value) })}
              className={numberInput}
            />
            <p className="mt-1 text-[10px] text-neutral-400">0 ise hesap yaşı şartı aranmaz.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">Minimum Edebi Haritam Puanı</label>
            <input
              type="number"
              min="0"
              value={criteria.minUserPoints}
              onChange={(e) => setCriteria({ ...criteria, minUserPoints: Number(e.target.value) })}
              className={numberInput}
            />
            <p className="mt-1 text-[10px] text-neutral-400">Kullanıcının platformdaki genel katkı skoru.</p>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-black/5 bg-black/[0.01] p-3 dark:border-white/5 dark:bg-white/[0.01]">
            <div>
              <span className="text-xs font-semibold text-neutral-900 dark:text-white block">Doğrulanmış Profil Şartı</span>
              <span className="text-[10px] text-neutral-400">Yalnızca mavi rozetli doğrulanmış kullanıcılar katılabilir.</span>
            </div>
            <Toggle
              label="Doğrulanmış profil şartı"
              checked={criteria.requireVerifiedProfile}
              onChange={(v) => setCriteria({ ...criteria, requireVerifiedProfile: v })}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-black/5 bg-black/[0.01] p-3 dark:border-white/5 dark:bg-white/[0.01]">
            <div>
              <span className="text-xs font-semibold text-neutral-900 dark:text-white block">Eksiksiz Profil Şartı</span>
              <span className="text-[10px] text-neutral-400">Profil resmi, ismi ve biyografisi dolu olmalıdır.</span>
            </div>
            <Toggle
              label="Eksiksiz profil şartı"
              checked={criteria.requireCompleteProfile}
              onChange={(v) => setCriteria({ ...criteria, requireCompleteProfile: v })}
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            onClick={handleSaveSettings}
            disabled={submitting}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-50"
          >
            <Save size={14} />
            <span>{submitting ? "Kaydediliyor..." : "Ayarları Kaydet"}</span>
          </button>
        </div>
      </section>

      {/* 3. Question Builder (Active if mode === APPLICATION) */}
      <section className="rounded-2xl border border-black/5 bg-white p-4 sm:p-5 shadow-sm dark:border-white/5 dark:bg-neutral-900/60 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
              <FileQuestion size={18} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Başvuru Formu Soruları</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Başvuru yapan adaylara yöneltilecek özel sorular (metin, tekli/çoklu seçim vb.).</p>
            </div>
          </div>
          <button
            onClick={handleAddQuestion}
            className="flex items-center gap-1.5 rounded-xl bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-500/20 dark:text-blue-400 transition-all shrink-0"
          >
            <Plus size={14} />
            <span>Soru Ekle</span>
          </button>
        </div>

        {questions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-black/10 py-8 text-center text-xs font-medium text-neutral-400 dark:border-white/10">
            Henüz özel soru eklenmedi. Adaylar sadece standart başvuru mesajı iletecek.
          </div>
        ) : (
          <div className="space-y-3">
            {questions.map((q, idx) => (
              <div
                key={q.id || idx}
                className="rounded-xl border border-black/5 bg-black/[0.01] p-3.5 dark:border-white/5 dark:bg-white/[0.01] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-400">Soru #{idx + 1}</span>
                  <button
                    onClick={() => handleRemoveQuestion(idx)}
                    className="text-neutral-400 hover:text-red-500 transition-colors p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <div className="md:col-span-2">
                    <input
                      type="text"
                      placeholder="Soru metnini yazın..."
                      value={q.prompt}
                      onChange={(e) => handleQuestionChange(idx, "prompt", e.target.value)}
                      className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-medium text-neutral-900 dark:border-white/10 dark:bg-neutral-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <select
                      value={q.type}
                      onChange={(e) => handleQuestionChange(idx, "type", e.target.value)}
                      className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-medium text-neutral-900 dark:border-white/10 dark:bg-neutral-900 dark:text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="SHORT_TEXT">Kısa Metin</option>
                      <option value="LONG_TEXT">Uzun Yanıt (Paragraf)</option>
                      <option value="SINGLE_CHOICE">Tekli Seçim</option>
                      <option value="MULTIPLE_CHOICE">Çoklu Seçim</option>
                      <option value="CHECKBOX">Onay Kutusu</option>
                    </select>
                  </div>
                </div>

                {["SINGLE_CHOICE", "MULTIPLE_CHOICE"].includes(q.type) && (
                  <div>
                    <input
                      type="text"
                      placeholder="Seçenekleri virgülle ayırarak yazın (Örn: Roman, Şiir, Felsefe)"
                      value={typeof q.options === "string" ? q.options : Array.isArray(q.options) ? q.options.join(", ") : ""}
                      onChange={(e) => handleQuestionChange(idx, "options", e.target.value)}
                      className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs text-neutral-900 dark:border-white/10 dark:bg-neutral-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                <div className="flex items-center gap-2.5">
                  <Toggle label={`Soru ${idx + 1} zorunlu`} checked={!!q.isRequired} onChange={(v) => handleQuestionChange(idx, "isRequired", v)} />
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Zorunlu soru</span>
                </div>
              </div>
            ))}

            <div className="flex justify-end pt-1">
              <button
                onClick={handleSaveQuestions}
                disabled={savingQuestions}
                className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-all shadow-sm"
              >
                <Save size={14} />
                <span>{savingQuestions ? "Kaydediliyor..." : "Soruları Kaydet"}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 4. Application Evaluation List */}
      <section className="rounded-2xl border border-black/5 bg-white p-4 sm:p-5 shadow-sm dark:border-white/5 dark:bg-neutral-900/60 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
              <UserCheck size={18} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Başvuru İncelemeleri</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Adayların doldurduğu form yanıtları ve ön kriter değerlendirmesi.</p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-black/[0.03] p-1 dark:bg-white/[0.04] shrink-0">
            {(["PENDING", "APPROVED", "REJECTED"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setAppFilter(tab)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                  appFilter === tab
                    ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-white font-semibold"
                    : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400"
                }`}
              >
                {tab === "PENDING" ? "Bekleyen" : tab === "APPROVED" ? "Onaylanan" : "Reddedilen"}
                <span className="ml-1 opacity-70 text-[10px]">
                  ({applications.filter((a) => a.status === tab).length})
                </span>
              </button>
            ))}
          </div>
        </div>

        {filteredApps.length === 0 ? (
          <div className="py-8 text-center text-xs font-medium text-neutral-400">
            {appFilter === "PENDING" ? "Bekleyen başvuru bulunmamaktadır." : "Bu filtrede kayıt yok."}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredApps.map((app) => {
              let snap: any = null;
              if (app.criteriaSnapshot) {
                try {
                  snap = JSON.parse(app.criteriaSnapshot);
                } catch {}
              }

              return (
                <div
                  key={app.id}
                  className="rounded-xl border border-black/5 bg-black/[0.01] p-3.5 sm:p-4 dark:border-white/5 dark:bg-white/[0.01] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5">
                      {app.user.image ? (
                        <img src={app.user.image} alt="" className="h-9 w-9 rounded-full object-cover" />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.06] text-xs font-semibold text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300">
                          {app.user.name?.[0] || "U"}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-neutral-900 dark:text-white">{app.user.name}</span>
                          {app.user.verified && (
                            <span className="rounded-full bg-blue-500/10 px-1.5 py-0.2 text-[9px] font-semibold text-blue-500">
                              Doğrulanmış
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-neutral-400">{app.user.email}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                      <Clock size={12} />
                      <span>{new Date(app.createdAt).toLocaleDateString("tr-TR")}</span>
                    </div>
                  </div>

                  {/* Criteria Snapshot Pills */}
                  {snap?.userStats && (
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-lg border border-black/5 bg-white px-2 py-0.5 text-[10px] font-semibold text-neutral-600 dark:border-white/5 dark:bg-neutral-800 dark:text-neutral-300">
                        Hesap Yaşı: {snap.userStats.accountAgeDays} gün
                      </span>
                      <span className="rounded-lg border border-black/5 bg-white px-2 py-0.5 text-[10px] font-semibold text-neutral-600 dark:border-white/5 dark:bg-neutral-800 dark:text-neutral-300">
                        Edebi Puan: {snap.userStats.userScore}
                      </span>
                    </div>
                  )}

                  {/* Standard message if any */}
                  {app.message && (
                    <div className="rounded-lg bg-black/[0.02] p-2.5 text-xs text-neutral-700 dark:bg-white/[0.02] dark:text-neutral-300">
                      <span className="text-[10px] font-semibold uppercase text-neutral-400 block mb-0.5">Aday Mesajı</span>
                      {app.message}
                    </div>
                  )}

                  {/* Custom Question Answers */}
                  {app.answers && app.answers.length > 0 && (
                    <div className="space-y-1.5 rounded-lg bg-black/[0.02] p-2.5 dark:bg-white/[0.02]">
                      <span className="text-[10px] font-semibold uppercase text-neutral-400 block">Form Cevapları</span>
                      {app.answers.map((ans: any) => (
                        <div key={ans.id} className="border-t border-black/5 pt-1.5 first:border-0 first:pt-0 dark:border-white/5">
                          <span className="text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 block">
                            {ans.question?.prompt || "Soru"}
                          </span>
                          <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">{ans.value}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Actions if PENDING */}
                  {app.status === "PENDING" && isManager && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 border-t border-black/5 pt-2.5 dark:border-white/5">
                      <input
                        type="text"
                        placeholder="Değerlendirme notu (isteğe bağlı)..."
                        value={reviewNotes[app.id] || ""}
                        onChange={(e) => setReviewNotes({ ...reviewNotes, [app.id]: e.target.value })}
                        className="flex-1 rounded-lg border border-black/10 bg-white p-2 text-xs text-neutral-900 dark:border-white/10 dark:bg-neutral-900 dark:text-white focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEvaluateApp(app.id, "REJECTED")}
                          disabled={evaluatingId === app.id}
                          className="flex items-center gap-1 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-500/20 transition-all disabled:opacity-50"
                        >
                          <XCircle size={14} />
                          <span>Reddet</span>
                        </button>
                        <button
                          onClick={() => handleEvaluateApp(app.id, "APPROVED")}
                          disabled={evaluatingId === app.id}
                          className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-all disabled:opacity-50 shadow-sm"
                        >
                          <CheckCircle2 size={14} />
                          <span>Onayla ve Ekle</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
