"use client";

import React, { useState } from "react";
import { 
  Users, 
  Target, 
  Type,
  Send,
  ArrowLeft,
  CheckCircle2,
  ShieldAlert,
  Loader2,
  BookOpen,
  ImageIcon,
  Lock,
  Globe2,
  ArrowRight,
  Trash2
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { CLUB_DESCRIPTION_MAX_LENGTH, CLUB_NAME_MAX_LENGTH } from "@/lib/club-limits";
import { LoginRequired } from "@/components/community/LoginRequired";
import { useAchievementToast } from "@/lib/hooks/useAchievementToast";

const steps = [
  { id: "temel", title: "Temel Bilgiler" },
  { id: "detay", title: "Detaylar & Amaç" },
  { id: "ayarlar", title: "Ayarlar" }
];

function CharacterCounter({ value, max }: { value: string; max: number }) {
  const remaining = Math.max(0, max - value.length);
  const isTight = remaining <= Math.ceil(max * 0.12);

  return (
    <span
      aria-live="polite"
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
        isTight
          ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
          : "bg-black/5 text-neutral-500 dark:bg-white/10 dark:text-neutral-400"
      }`}
    >
      {remaining} kaldı
    </span>
  );
}

const limitText = (value: string, max: number) => value.slice(0, max);

export default function KulupOlusturPage() {
  const { data: session, status } = useSession();
  const { showAchievementToast } = useAchievementToast();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    isim: "",
    logo: "",
    kategori: "",
    amac: "",
    kurallar: "",
    kapasite: "50-100",
    gizlilik: "acik"
  });
  
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
  };

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <LoginRequired
        title="Yeni Kulüp Oluşturmak İçin Giriş Yapmalısın"
        description="Edebi topluluğumuza yeni bir renk katmak, kendi okuma veya yazma kulübünü kurmak için bir hesaba ihtiyacın var."
      />
    );
  }

  const validateStep = () => {
    if (currentStep === 0) {
      if (!formData.isim.trim()) {
        setError("Lütfen kulüp adını giriniz.");
        triggerShake();
        return false;
      }
      if (formData.isim.trim().length > CLUB_NAME_MAX_LENGTH) {
        setError(`Kulüp adı en fazla ${CLUB_NAME_MAX_LENGTH} karakter olabilir.`);
        triggerShake();
        return false;
      }
    } else if (currentStep === 1) {
      if (!formData.amac.trim()) {
        setError("Lütfen kulüp amacını ve topluluğa katkısını açıklayınız.");
        triggerShake();
        return false;
      }
      if (formData.amac.trim().length > CLUB_DESCRIPTION_MAX_LENGTH) {
        setError(`Kulüp açıklaması en fazla ${CLUB_DESCRIPTION_MAX_LENGTH} karakter olabilir.`);
        triggerShake();
        return false;
      }
    }
    setError(null);
    return true;
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!session) {
      setError("Resim yüklemek için giriş yapmalısınız.");
      return;
    }

    const userId = session.user?.id;
    if (!userId) {
      setError("Resim yüklemek için giriş yapmalısınız.");
      return;
    }

    // Client-side validation
    if (file.size > 2 * 1024 * 1024) {
      setError("Dosya boyutu 2MB'den küçük olmalıdır.");
      return;
    }

    setUploading(true);
    setError(null);

    const uploadData = new FormData();
    uploadData.append("image", file);
    uploadData.append("entityId", userId);
    uploadData.append("entityType", "CLUB_REQUEST");
    uploadData.append("purpose", "LOGO");

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: uploadData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Yükleme başarısız oldu.");
      }

      setFormData({ ...formData, logo: data.url });
    } catch (err: any) {
      setError(err.message || "Resim yüklenirken bir hata oluştu.");
    } finally {
      setUploading(false);
    }
  };

  const handleNext = () => {
    if (validateStep()) {
      if (currentStep < steps.length - 1) setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) setCurrentStep((prev) => prev - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      setError("Talebinizi iletebilmek için giriş yapmalısınız.");
      triggerShake();
      return;
    }

    if (!validateStep()) {
      return;
    }

    // Sadece son adımda (index 2) gönderime izin ver
    if (currentStep !== steps.length - 1) {
      handleNext(); // Eğer bir şekilde submit tetiklendiyse sonraki adıma geçmeyi dene
      return;
    }
    
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/clubs/request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Beklenmeyen bir hata oluştu.");
      }

      if (data.unlockedAchievements && Array.isArray(data.unlockedAchievements)) {
        data.unlockedAchievements.forEach((ach: any) => showAchievementToast(ach));
      }

      setIsSubmitted(true);
    } catch (err: any) {
      setError(err.message || "Talebiniz alınırken bir sorun oluştu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-24 pt-12 overflow-hidden">
      <div className="mx-auto max-w-3xl px-5 sm:px-0">
        
        <Link 
          href="/topluluk/kulupler" 
          className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-blue-500 mb-6 transition-colors"
        >
          <ArrowLeft size={16} />
          Kulüplere Dön
        </Link>
        
        {isSubmitted ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-6 text-center"
          >
            <div className="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-500/20 flex flex-col items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h2 className="text-3xl font-bold mb-2">Talebiniz Alındı!</h2>
              <p className="text-neutral-500 dark:text-neutral-400 text-lg max-w-md mx-auto">
                Kulüp kurma isteğiniz başarıyla iletildi. Moderatör onayından geçtikten sonra kulübünüz topluluğa eklenecektir.
              </p>
            </div>
            <Link 
              href="/topluluk"
              className="mt-4 px-6 py-3 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-xl font-bold hover:scale-105 active:scale-95 transition-all"
            >
              Topluluğa Dön
            </Link>
          </motion.div>
        ) : (
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-2 text-center sm:text-left">
              <h1 className="text-4xl font-bold flex items-center justify-center sm:justify-start gap-3">
                Yeni Kulüp Kur
              </h1>
              <p className="text-neutral-500 dark:text-neutral-400 text-lg">
                Edebi topluluğumuza yeni bir renk katmak için ilk adımı at. İlgili alanları doldurarak talebini iletebilirsin.
              </p>
            </div>

            {/* Stepper Progress Muted */}
            <div className="flex justify-between items-start relative px-2 mb-4">
              <div className="absolute left-7 right-7 top-5 h-1 dark:bg-white/10 bg-black/5 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-blue-500"
                  initial={{ width: "0%" }}
                  animate={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              {steps.map((step, idx) => (
                <div key={step.id} className="relative z-10 flex flex-col items-center gap-2">
                  <div 
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-colors duration-300 ${
                      idx <= currentStep 
                        ? "bg-blue-600 text-white" 
                        : "bg-black text-white dark:bg-white dark:text-black"
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <span className={`text-sm hidden sm:block ${idx <= currentStep ? "text-neutral-900 dark:text-white font-medium" : "text-neutral-500"}`}>
                    {step.title}
                  </span>
                </div>
              ))}
            </div>

            <motion.form 
              onSubmit={handleSubmit} 
              animate={isShaking ? { x: [-8, 8, -6, 6, -3, 3, 0] } : {}}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 sm:p-10 shadow-lg shadow-black/5"
            >
              <AnimatePresence mode="wait">
                {currentStep === 0 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex flex-col gap-6"
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-3">
                        <label htmlFor="isim" className="text-base font-semibold text-neutral-900 dark:text-white flex flex-row items-center gap-2">
                          <Type size={18} className="text-blue-500" /> Kulüp Adı
                        </label>
                        <CharacterCounter value={formData.isim} max={CLUB_NAME_MAX_LENGTH} />
                      </div>
                      <input 
                        id="isim" 
                        value={formData.isim}
                        onChange={(e) => setFormData({ ...formData, isim: limitText(e.target.value, CLUB_NAME_MAX_LENGTH) })}
                        maxLength={CLUB_NAME_MAX_LENGTH}
                        placeholder="Örn: Bilim Kurgu Severler Loncası" 
                        className="w-full bg-white dark:bg-black/50 border-2 border-black/5 dark:border-white/5 rounded-xl py-3 px-4 outline-none text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:border-blue-500/50 transition-colors"
                        required
                      />
                    </div>

                    <div className="flex flex-col gap-3">
                      <label htmlFor="kategori" className="text-base font-semibold text-neutral-900 dark:text-white flex flex-row items-center gap-2">
                        <BookOpen size={18} className="text-blue-500" /> Odak Alanı / Kategori
                      </label>
                      <input 
                        id="kategori" 
                        value={formData.kategori}
                        onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                        placeholder="Örn: Klasikler, Şiir, Fantastik, Polisiye..." 
                        className="w-full bg-white dark:bg-black/50 border-2 border-black/5 dark:border-white/5 rounded-xl py-3 px-4 outline-none text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:border-blue-500/50 transition-colors"
                      />
                    </div>

                    <div className="flex flex-col gap-3">
                      <label className="text-base font-semibold text-neutral-900 dark:text-white flex flex-row items-center gap-2">
                        <ImageIcon size={18} className="text-blue-500" /> Kulüp Logosu (İsteğe Bağlı)
                      </label>
                      <div 
                        onClick={() => document.getElementById("logo-input")?.click()}
                        className="border-2 border-dashed border-black/10 dark:border-white/10 rounded-xl p-8 text-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer group relative overflow-hidden"
                      >
                        {formData.logo ? (
                          <div className="flex flex-col items-center gap-4">
                            <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-blue-500/20 shadow-xl">
                              <img 
                                src={formData.logo} 
                                alt="Logo Önizleme" 
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFormData({ ...formData, logo: "" });
                                }}
                                className="absolute top-1 right-1 bg-red-500 text-white p-1.5 rounded-lg hover:bg-red-600 transition-colors shadow-lg"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <p className="text-sm text-blue-500 font-medium">Değiştirmek için tıklayın</p>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-3">
                            {uploading ? (
                              <div className="flex flex-col items-center gap-2">
                                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                                <p className="text-sm font-medium">Yükleniyor...</p>
                              </div>
                            ) : (
                              <>
                                <div className="p-4 bg-black/5 dark:bg-white/5 rounded-full group-hover:scale-110 transition-transform">
                                  <ImageIcon className="w-8 h-8 text-neutral-400" />
                                </div>
                                <div>
                                  <p className="font-medium text-neutral-900 dark:text-white">Aygıtınızdan seçin</p>
                                  <p className="text-sm text-neutral-500">PNG, JPG veya GIF (Max. 2MB)</p>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                        <input 
                          type="file" 
                          id="logo-input" 
                          className="hidden" 
                          accept="image/*" 
                          onChange={handleImageUpload}
                          disabled={uploading}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {currentStep === 1 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex flex-col gap-6"
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-3">
                        <label htmlFor="amac" className="text-base font-semibold text-neutral-900 dark:text-white flex flex-row items-center gap-2">
                          <Target size={18} className="text-blue-500" /> Kulüp Amacı
                        </label>
                        <CharacterCounter value={formData.amac} max={CLUB_DESCRIPTION_MAX_LENGTH} />
                      </div>
                      <textarea 
                        id="amac" 
                        value={formData.amac}
                        onChange={(e) => setFormData({ ...formData, amac: limitText(e.target.value, CLUB_DESCRIPTION_MAX_LENGTH) })}
                        maxLength={CLUB_DESCRIPTION_MAX_LENGTH}
                        placeholder="Bu kulübü neden kurmak istiyorsunuz? Topluluğa ne gibi katkılar sağlayacaksınız?" 
                        className="w-full min-h-[150px] resize-y bg-white dark:bg-black/50 border-2 border-black/5 dark:border-white/5 rounded-xl py-3 px-4 outline-none text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:border-blue-500/50 transition-colors"
                        required
                      />
                    </div>

                    <div className="flex flex-col gap-3">
                      <label htmlFor="kurallar" className="text-base font-semibold text-neutral-900 dark:text-white flex flex-row items-center gap-2">
                        <Lock size={18} className="text-blue-500" /> Kulüp Kuralları
                      </label>
                      <textarea 
                        id="kurallar" 
                        value={formData.kurallar}
                        onChange={(e) => setFormData({ ...formData, kurallar: e.target.value })}
                        placeholder="1. Saygı çerçerçevesinde tartışmalar...&#10;2. Aktif katılım..." 
                        className="w-full min-h-[100px] resize-y bg-white dark:bg-black/50 border-2 border-black/5 dark:border-white/5 rounded-xl py-3 px-4 outline-none text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:border-blue-500/50 transition-colors"
                      />
                    </div>
                  </motion.div>
                )}

                {currentStep === 2 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex flex-col gap-8"
                  >
                    <div className="flex flex-col gap-4">
                      <label className="text-base font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                        <Users size={18} className="text-blue-500" /> Başlangıç Kapasitesi
                      </label>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {["10-25", "25-50", "50-100", "Sınırsız"].map((cap) => (
                          <div 
                            key={cap}
                            onClick={() => setFormData({ ...formData, kapasite: cap })}
                            className={`cursor-pointer rounded-xl border-2 p-4 text-center transition-all ${
                              formData.kapasite === cap 
                              ? "border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400 scale-105" 
                              : "border-black/5 dark:border-white/5 bg-white dark:bg-black/50 hover:border-blue-500/50"
                            }`}
                          >
                            <div className="font-bold text-lg">{cap}</div>
                            <div className="text-xs text-neutral-500">Kişi</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      <label className="text-base font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                        <Globe2 size={18} className="text-blue-500" /> Katılım Türü (Gizlilik)
                      </label>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div 
                          onClick={() => setFormData({ ...formData, gizlilik: "acik" })}
                          className={`cursor-pointer rounded-xl border-2 p-5 transition-all flex flex-col gap-2 ${
                            formData.gizlilik === "acik" 
                            ? "border-blue-500 bg-blue-500/10" 
                            : "border-black/5 dark:border-white/5 bg-white dark:bg-black/50 hover:border-blue-500/50"
                          }`}
                        >
                          <Globe2 className={`w-6 h-6 ${formData.gizlilik === "acik" ? "text-blue-500" : "text-neutral-500"}`} />
                          <h3 className={`font-bold text-lg ${formData.gizlilik === "acik" ? "text-blue-600 dark:text-blue-400" : "text-neutral-900 dark:text-white"}`}>Herkese Açık</h3>
                          <p className="text-sm text-neutral-500">İsteyen herkes tek tıkla kulübe katılabilir.</p>
                        </div>
                        
                        <div 
                          onClick={() => setFormData({ ...formData, gizlilik: "onayli" })}
                          className={`cursor-pointer rounded-xl border-2 p-5 transition-all flex flex-col gap-2 ${
                            formData.gizlilik === "onayli" 
                            ? "border-blue-500 bg-blue-500/10" 
                            : "border-black/5 dark:border-white/5 bg-white dark:bg-black/50 hover:border-blue-500/50"
                          }`}
                        >
                          <Lock className={`w-6 h-6 ${formData.gizlilik === "onayli" ? "text-blue-500" : "text-neutral-500"}`} />
                          <h3 className={`font-bold text-lg ${formData.gizlilik === "onayli" ? "text-blue-600 dark:text-blue-400" : "text-neutral-900 dark:text-white"}`}>Onaylı Katılım</h3>
                          <p className="text-sm text-neutral-500">Kullanıcılar katılma isteği gönderir, kurucular onaylar.</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && (
                <div className="mt-6 dark:text-red-400 text-red-500 text-sm font-medium dark:bg-red-500/20 bg-red-100 p-3 rounded-xl ">
                  {error}
                </div>
              )}

              <div className="flex justify-between items-center mt-8 pt-6 border-t border-black/5 dark:border-white/5">
                <button 
                  type="button" 
                  onClick={handlePrev}
                  disabled={currentStep === 0}
                  className="flex items-center gap-2 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-neutral-900 dark:text-white px-5 py-2.5 rounded-xl font-semibold transition-all hover:scale-105 active:scale-95 active:rounded-3xl disabled:opacity-50"
                >
                  <ArrowLeft size={18} />
                  Geri
                </button>
                
                {currentStep < steps.length - 1 ? (
                  <button 
                    type="button" 
                    onClick={(e) => {
                      e.preventDefault();
                      handleNext();
                    }}
                    disabled={!session}
                    className="flex items-center gap-2 bg-neutral-900 dark:bg-white hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 px-6 py-2.5 rounded-xl font-bold transition-all hover:scale-105 active:scale-95 active:rounded-3xl disabled:opacity-50"
                  >
                    İleri
                    <ArrowRight size={18} />
                  </button>
                ) : (
                  <button 
                    type="submit" 
                    disabled={loading || !session}
                    className="flex items-center gap-2 bg-blue-600 disabled:opacity-50 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all hover:scale-105 active:scale-95 shadow-lg shadow-blue-500/20"
                  >
                    {loading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                    Talebi Gönder
                  </button>
                )}
              </div>
            </motion.form>
          </div>
        )}
      </div>
    </div>
  );
}
