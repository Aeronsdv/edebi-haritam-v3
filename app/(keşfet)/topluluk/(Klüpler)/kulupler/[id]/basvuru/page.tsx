"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession, signIn } from "next-auth/react";
import {
  Users,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  FileSignature,
  Clock,
  ArrowLeft,
  Lock,
  Loader2,
  Send,
  AlertCircle,
  LogIn,
  Settings,
  BookOpen,
  Globe2
} from "lucide-react";
import Link from "next/link";
import { useToast } from "@/components/ui/use-toast";

export default function ClubApplicationPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any | null>(null);
  const [message, setMessage] = useState("");
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/clubs/${encodeURIComponent(id)}/admission`)
      .then((res) => res.json())
      .then((d) => {
        if (!d.error) {
          setData(d);
        } else {
          toast({ title: d.error, variant: "destructive" });
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id, toast]);

  const handleAnswerChange = (qId: string, val: any) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) {
      signIn("google");
      return;
    }

    if (!data?.club?.id) return;

    try {
      setSubmitting(true);
      const formattedAnswers = Object.entries(answers).map(([questionId, value]) => ({
        questionId,
        value
      }));

      const res = await fetch(`/api/clubs/${data.club.id}/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          answers: formattedAnswers
        })
      });

      const d = await res.json();
      if (res.ok) {
        if (d.directJoin) {
          toast({ title: "Kulübe başarıyla katıldınız!" });
          router.push(`/topluluk/kuluplerim/${data.club.id}`);
        } else {
          toast({ title: "Başvurunuz yöneticilere iletildi!" });
          router.push(`/topluluk/basvurularim`);
        }
      } else {
        toast({ title: d.error || "Başvuru gönderilemedi", variant: "destructive" });
      }
    } catch {
      toast({ title: "Sunucu hatası oluştu", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
        <p className="text-xs text-neutral-500">Kulüp ve katılım bilgileri yükleniyor...</p>
      </div>
    );
  }

  if (!data || !data.club) {
    return (
      <div className="py-24 text-center space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] text-neutral-400">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Kulüp Bulunamadı</h2>
        <p className="text-xs text-neutral-500 max-w-sm mx-auto">
          Aradığınız kulüp mevcut değil, silinmiş veya henüz aktif edilmemiş olabilir.
        </p>
        <Link
          href="/topluluk/kulupler"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
        >
          <ArrowLeft size={14} /> Tüm Kulüplere Dön
        </Link>
      </div>
    );
  }

  const { club, userCheck, alreadyMember, existingApplication, isManager } = data;
  const isClosed = club.admissionMode === "CLOSED" || club.privacy === "kapali";
  const isInvite = club.admissionMode === "INVITATION_ONLY" || club.privacy === "davetli";
  const isDirectJoin = club.admissionMode === "DIRECT_JOIN" || club.privacy === "acik";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-8">
      {/* Geri Dön Butonu */}
      <Link
        href="/topluluk/kulupler"
        className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
      >
        <ArrowLeft size={16} />
        <span>Kulüplere Dön</span>
      </Link>

      {/* Kulüp Başlık Kartı */}
      <div className="rounded-[24px] border border-black/5 bg-white p-6 sm:p-8 shadow-sm dark:border-white/5 dark:bg-neutral-900/60 relative overflow-hidden space-y-5">
        {club.cover && (
          <img src={club.cover} alt="" className="absolute inset-0 h-32 w-full object-cover opacity-15" />
        )}
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-5">
          {club.logo ? (
            <img src={club.logo} alt="" className="h-20 w-20 rounded-2xl object-cover shadow-md shrink-0 border border-black/10 dark:border-white/10" />
          ) : (
            <div className="h-20 w-20 rounded-2xl bg-amber-500/20 text-amber-600 font-semibold text-2xl flex items-center justify-center shrink-0">
              {club.name[0]}
            </div>
          )}

          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white truncate tracking-[-0.03em]">{club.name}</h1>
              {club.category && (
                <span className="rounded-lg bg-black/5 px-2.5 py-0.5 text-xs font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                  #{club.category}
                </span>
              )}
            </div>

            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">{club.description}</p>

            <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-medium text-neutral-500">
              <span className="inline-flex items-center gap-1">
                <Users size={14} className="text-neutral-400" />
                {club.memberCount} / {club.capacity} Üye
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                {isClosed ? (
                  <><Lock size={13} /> Kapalı Kulüp</>
                ) : isInvite ? (
                  <><Lock size={13} /> Davetli Katılım</>
                ) : isDirectJoin ? (
                  <><Globe2 size={13} /> Açık Kulüp (Doğrudan Katılım)</>
                ) : (
                  <><FileSignature size={13} /> Başvurulu Kulüp (Onay Gerekir)</>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Kulüp Kuralları (Varsa) */}
      {club.rules && (
        <div className="rounded-[24px] border border-black/5 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-neutral-900/60 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-neutral-400 flex items-center gap-2">
            <BookOpen size={16} className="text-blue-500" /> Kulüp Kuralları
          </h3>
          <p className="text-xs text-neutral-700 dark:text-neutral-300 whitespace-pre-line leading-relaxed pl-6">
            {club.rules}
          </p>
        </div>
      )}

      {/* Ziyaretçi Durumu: Zaten Üye */}
      {alreadyMember ? (
        <div className="rounded-[24px] border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-4">
          <CheckCircle2 size={36} className="mx-auto text-emerald-500" />
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Zaten Bu Kulübün Üyesisiniz!</h3>
            <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
              Kulüp sayfasına giderek etkinliklere, sohbete ve kütüphane yayınlarına katılabilirsiniz.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href={`/topluluk/kuluplerim/${club.id}`}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-all shadow-sm"
            >
              Kulübe Git
            </Link>
            {isManager && (
              <Link
                href={`/topluluk/kuluplerim/yonet/${club.id}`}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-neutral-900 dark:bg-white dark:text-neutral-900 px-6 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-all shadow-sm"
              >
                <Settings size={14} />
                Yönetim Paneli
              </Link>
            )}
          </div>
        </div>
      ) : existingApplication ? (
        /* Bekleyen Başvuru Kartı */
        <div className="rounded-[24px] border border-blue-500/30 bg-blue-500/10 p-6 text-center space-y-4">
          <Clock size={36} className="mx-auto text-blue-500" />
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Başvurunuz Değerlendiriliyor</h3>
            <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
              {new Date(existingApplication.createdAt).toLocaleDateString("tr-TR", {
                day: "numeric",
                month: "long",
                year: "numeric"
              })} tarihinde ilettiğiniz başvuru kulüp yöneticileri tarafından incelenmektedir.
            </p>
          </div>
          <div>
            <Link
              href="/topluluk/basvurularim"
              className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 transition-all shadow-sm"
            >
              <FileSignature size={14} />
              Başvurularıma Git
            </Link>
          </div>
        </div>
      ) : isClosed ? (
        /* Kapalı Kulüp Kartı */
        <div className="rounded-[24px] border border-red-500/30 bg-red-500/10 p-6 text-center space-y-2">
          <Lock size={32} className="mx-auto text-red-500" />
          <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Üye Alımı Kapalı</h3>
          <p className="text-xs text-neutral-500">Bu kulüp şu anda yeni üye başvurusu kabul etmemektedir.</p>
        </div>
      ) : isInvite ? (
        /* Yalnızca Davet Kartı */
        <div className="rounded-[24px] border border-blue-500/30 bg-blue-500/10 p-6 text-center space-y-2">
          <FileSignature size={32} className="mx-auto text-blue-500" />
          <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Yalnızca Davet İle Katılım</h3>
          <p className="text-xs text-neutral-500">Bu kulübe sadece geçerli bir özel davet bağlantısı ile katılabilirsiniz.</p>
        </div>
      ) : (
        <>
          {/* Giriş Yapılmamışsa Uyarı */}
          {!session?.user && (
            <div className="rounded-[24px] border border-amber-500/30 bg-amber-500/10 p-6 text-center space-y-3">
              <LogIn size={28} className="mx-auto text-amber-500" />
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Giriş Yapmanız Gerekiyor</h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 max-w-sm mx-auto">
                Bu kulübe katılmak veya başvuru formunu doldurmak için lütfen hesabınızla giriş yapınız.
              </p>
              <button
                type="button"
                onClick={() => signIn("google")}
                className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-600 transition-all shadow-sm"
              >
                <LogIn size={15} /> Giriş Yap
              </button>
            </div>
          )}

          {/* Otomatik Ön Kriter Kontrolü (Giriş Yapılmışsa) */}
          {userCheck && (
            <div className="rounded-[24px] border border-black/5 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-neutral-900/60 space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-neutral-400 flex items-center gap-2">
                <ShieldCheck size={18} className="text-emerald-500" /> Ön Kriter Uyumluluğu
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02]">
                  <span>Hesap Yaşı ({club.admissionCriteria?.minAccountAgeDays || 0} gün şartı):</span>
                  <span className={`font-semibold flex items-center gap-1 ${userCheck.meetsAccountAge ? "text-emerald-500" : "text-red-500"}`}>
                    {userCheck.meetsAccountAge ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                    {userCheck.accountAgeDays} gün
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02]">
                  <span>Edebi Puan ({club.admissionCriteria?.minUserPoints || 0} puan şartı):</span>
                  <span className={`font-semibold flex items-center gap-1 ${userCheck.meetsUserPoints ? "text-emerald-500" : "text-red-500"}`}>
                    {userCheck.meetsUserPoints ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                    {userCheck.userScore} puan
                  </span>
                </div>

                {club.admissionCriteria?.requireVerifiedProfile && (
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02]">
                    <span>Doğrulanmış Profil:</span>
                    <span className={`font-semibold flex items-center gap-1 ${userCheck.meetsVerified ? "text-emerald-500" : "text-red-500"}`}>
                      {userCheck.meetsVerified ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                      {userCheck.isVerified ? "Evet" : "Hayır"}
                    </span>
                  </div>
                )}

                {club.admissionCriteria?.requireCompleteProfile && (
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02]">
                    <span>Eksiksiz Profil:</span>
                    <span className={`font-semibold flex items-center gap-1 ${userCheck.meetsComplete ? "text-emerald-500" : "text-red-500"}`}>
                      {userCheck.meetsComplete ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                      {userCheck.isComplete ? "Tamamlandı" : "Eksik"}
                    </span>
                  </div>
                )}
              </div>

              {!userCheck.isEligible && (
                <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-xs font-semibold text-red-500 flex items-center gap-2">
                  <AlertCircle size={18} />
                  <span>Kulübün belirlediği ön kriterleri karşılamadığınız için başvuru yapamazsınız.</span>
                </div>
              )}
            </div>
          )}

          {/* Başvuru / Katılım Formu */}
          <form onSubmit={handleSubmit} className="rounded-[24px] border border-black/5 bg-white p-6 sm:p-8 shadow-sm dark:border-white/5 dark:bg-neutral-900/60 space-y-6">
            <div>
              <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
                {isDirectJoin ? "Kulübe Doğrudan Katıl" : "Katılım Başvuru Formu"}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {isDirectJoin
                  ? "Bu kulüp doğrudan katılıma açıktır. Kriterleri sağlıyorsanız anında üye olabilirsiniz."
                  : "Lütfen aşağıdaki bilgileri ve kulüp sorularını eksiksiz yanıtlayarak başvurunuzu iletiniz."}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Başvuru Mesajınız (İsteğe bağlı)
              </label>
              <textarea
                placeholder="Kulübe katılma amacınız, edebiyat ilginiz vb..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                className="mt-1.5 w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Kulüp Özel Soruları (Varsa) */}
            {club.questions && club.questions.length > 0 && (
              <div className="space-y-4 border-t border-black/5 pt-4 dark:border-white/5">
                <h4 className="text-xs font-semibold uppercase tracking-[0.06em] text-neutral-400">Kulüp Özel Soruları</h4>
                {club.questions.map((q: any) => {
                  let options: string[] = [];
                  if (q.options) {
                    try {
                      options = typeof q.options === "string" ? JSON.parse(q.options) : q.options;
                    } catch {
                      options = q.options.split(",").map((s: string) => s.trim());
                    }
                  }

                  return (
                    <div key={q.id} className="space-y-2">
                      <label className="block text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                        {q.prompt} {q.isRequired && <span className="text-red-500">*</span>}
                      </label>

                      {q.type === "SHORT_TEXT" && (
                        <input
                          type="text"
                          required={q.isRequired}
                          value={answers[q.id] || ""}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          className="w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-amber-500"
                        />
                      )}

                      {q.type === "LONG_TEXT" && (
                        <textarea
                          required={q.isRequired}
                          rows={3}
                          value={answers[q.id] || ""}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          className="w-full rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/[0.02] dark:text-white focus:outline-none focus:border-amber-500"
                        />
                      )}

                      {q.type === "SINGLE_CHOICE" && (
                        <div className="space-y-2">
                          {options.map((opt, i) => (
                            <label key={i} className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                              <input
                                type="radio"
                                name={`q_${q.id}`}
                                required={q.isRequired}
                                checked={answers[q.id] === opt}
                                onChange={() => handleAnswerChange(q.id, opt)}
                                className="h-4 w-4 text-amber-500"
                              />
                              <span>{opt}</span>
                            </label>
                          ))}
                        </div>
                      )}

                      {q.type === "MULTIPLE_CHOICE" && (
                        <div className="space-y-2">
                          {options.map((opt, i) => {
                            const selectedList: string[] = Array.isArray(answers[q.id]) ? answers[q.id] : [];
                            const isChecked = selectedList.includes(opt);
                            return (
                              <label key={i} className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      handleAnswerChange(q.id, [...selectedList, opt]);
                                    } else {
                                      handleAnswerChange(q.id, selectedList.filter((s) => s !== opt));
                                    }
                                  }}
                                  className="h-4 w-4 rounded text-amber-500"
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}

                      {q.type === "CHECKBOX" && (
                        <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                          <input
                            type="checkbox"
                            required={q.isRequired}
                            checked={!!answers[q.id]}
                            onChange={(e) => handleAnswerChange(q.id, e.target.checked)}
                            className="h-4 w-4 rounded text-amber-500"
                          />
                          <span>{q.prompt} (Onaylıyorum)</span>
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                disabled={submitting || (userCheck && !userCheck.isEligible)}
                className="flex items-center gap-2 rounded-2xl bg-amber-500 px-6 py-3 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50 transition-all shadow-md"
              >
                <Send size={15} />
                <span>
                  {submitting
                    ? "Gönderiliyor..."
                    : !session?.user
                    ? "Giriş Yaparak Devam Et"
                    : isDirectJoin
                    ? "Kulübe Katıl"
                    : "Başvuruyu Tamamla"}
                </span>
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
