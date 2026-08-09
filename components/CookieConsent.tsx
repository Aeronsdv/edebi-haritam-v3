'use client';

import { useEffect, useState } from 'react';
import { Cookie, Settings, Check, X, ShieldCheck, BarChart3, Sparkles, SlidersHorizontal, UserCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CookiePreferences {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
  functional: boolean;
  savedAt?: string;
}

const STORAGE_KEY = 'edebi_cookie_consent_v1';

const defaultPreferences: CookiePreferences = {
  necessary: true,
  analytics: true,
  marketing: true,
  functional: true,
};

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>(defaultPreferences);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setPreferences(JSON.parse(saved));
      } else {
        const timer = setTimeout(() => {
          setShowBanner(true);
        }, 1200);
        return () => clearTimeout(timer);
      }
    } catch {
      // Fallback
    }
  }, []);

  useEffect(() => {
    const handleOpenSettings = () => {
      setShowModal(true);
      setShowBanner(false);
    };

    window.addEventListener('open-cookie-settings', handleOpenSettings);
    return () => window.removeEventListener('open-cookie-settings', handleOpenSettings);
  }, []);

  const savePreferences = (newPrefs: CookiePreferences) => {
    const prefsToSave = {
      ...newPrefs,
      necessary: true,
      savedAt: new Date().toISOString(),
    };
    setPreferences(prefsToSave);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefsToSave));
    } catch {
      // Storage fallback
    }

    setShowBanner(false);
    setShowModal(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleAcceptAll = () => {
    savePreferences({
      necessary: true,
      analytics: true,
      marketing: true,
      functional: true,
    });
  };

  const handleRejectAll = () => {
    savePreferences({
      necessary: true,
      analytics: false,
      marketing: false,
      functional: false,
    });
  };

  return (
    <>
      {/* Toast Notification when saved */}
      <AnimatePresence>
        {savedSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 right-5 z-[99999] flex items-center gap-3 rounded-2xl border-2 dark:border-emerald-500/30 border-emerald-600/30 dark:bg-emerald-950/90 bg-emerald-50 text-emerald-900 dark:text-emerald-200 px-4 py-3 shadow-2xl backdrop-blur-2xl"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-500">
              <Check className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium">Çerez tercihleriniz başarıyla kaydedildi.</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Bottom Island Banner */}
      <AnimatePresence>
        {showBanner && !showModal && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="fixed bottom-5 left-5 right-5 md:left-6 md:right-auto md:max-w-md z-[9999]"
          >
            <div className="relative overflow-hidden rounded-3xl border-2 dark:border-white/10 border-black/10 dark:bg-black/90 bg-white/95 text-neutral-900 dark:text-white p-6 shadow-2xl backdrop-blur-3xl">
              {/* Subtle ambient light */}
              <div className="absolute -top-10 -left-10 h-36 w-36 rounded-full bg-blue-500/10 dark:bg-blue-500/20 blur-3xl pointer-events-none" />

              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  <Cookie className="h-5 w-5" />
                </div>

                <div className="flex-1">
                  <h4 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    Çerez Tercihleri
                  </h4>
                  <p className="mt-2 text-xs dark:text-neutral-300 text-neutral-600 leading-relaxed">
                    Sitemizde harita verilerini, içerik önerilerini ve kullanıcı deneyimini iyileştirmek için çerezler kullanıyoruz.
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <button
                      onClick={handleAcceptAll}
                      className="flex-1 min-w-[120px] rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold text-xs py-2.5 px-4 transition-all shadow-md cursor-pointer text-center"
                    >
                      Hepsini Kabul Et
                    </button>
                    <button
                      onClick={handleRejectAll}
                      className="flex-1 min-w-[100px] rounded-lg dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 active:scale-95 text-neutral-700 dark:text-neutral-200 font-medium text-xs py-2.5 px-3 transition-all cursor-pointer text-center"
                    >
                      Tümünü Reddet
                    </button>
                    <button
                      onClick={() => setShowModal(true)}
                      className="rounded-xl dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-800 dark:text-white p-2.5 transition-all cursor-pointer border dark:border-white/5 border-black/5"
                      title="Ayarları Özelleştir"
                      aria-label="Ayarları Özelleştir"
                    >
                      <Settings className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preferences Detail Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-lg rounded-3xl border-2 dark:border-white/10 border-black/10 dark:bg-black/90 bg-white/95 text-neutral-900 dark:text-white shadow-2xl backdrop-blur-3xl overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                    <SlidersHorizontal className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Çerez Tercihlerini Yönet</h3>
                    <p className="text-xs dark:text-neutral-400 text-neutral-500">Gizlilik ve analitik tercihlerinizi özelleştirin</p>
                  </div>
                </div>

                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 rounded-xl text-neutral-400 hover:text-neutral-900 dark:hover:text-white dark:hover:bg-white/10 hover:bg-black/5 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Content Toggles */}
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                {/* Mandatory Cookies */}
                <div className="p-4 rounded-2xl border dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">Zorunlu Çerezler</h4>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500 border border-blue-500/30">
                          Zorunlu
                        </span>
                      </div>
                      <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">
                        Web sitesinin güvenliği, oturum açma ve harita servislerinin sorunsuz çalışması için gereklidir.
                      </p>
                    </div>
                  </div>
                  <div className="relative inline-flex items-center cursor-not-allowed opacity-60">
                    <input type="checkbox" checked disabled className="sr-only peer" />
                    <div className="w-11 h-6 bg-blue-600 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all" />
                  </div>
                </div>

                {/* Analytics Cookies */}
                <div className="p-4 rounded-2xl border dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <BarChart3 className="h-5 w-5 text-sky-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">Analitik & Performans Çerezleri</h4>
                      <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">
                        Sayfa ziyaretlerini, popüler edebi rotaları ve site etkileşimlerini ölçümlememize imkan tanır.
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.analytics}
                      onChange={(e) => setPreferences({ ...preferences, analytics: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 dark:bg-neutral-700 bg-neutral-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
                  </label>
                </div>

                {/* Personalization / Marketing Cookies */}
                <div className="p-4 rounded-2xl border dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Sparkles className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">Kişiselleştirme Çerezleri</h4>
                      <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">
                        Size özel sanatçı, kitap ve harita rota önerileri sunmamıza yardımcı olur.
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.marketing}
                      onChange={(e) => setPreferences({ ...preferences, marketing: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 dark:bg-neutral-700 bg-neutral-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
                  </label>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between px-6 py-4 border-t dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5">
                <button
                  onClick={handleRejectAll}
                  className="text-xs font-medium dark:text-neutral-400 text-neutral-600 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  Tümünü Reddet
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleAcceptAll}
                    className="rounded-xl dark:bg-white/10 bg-black/10 hover:bg-black/20 dark:hover:bg-white/20 text-xs font-medium px-4 py-2 text-neutral-900 dark:text-white transition-colors cursor-pointer"
                  >
                    Tümünü Kabul Et
                  </button>
                  <button
                    onClick={() => savePreferences(preferences)}
                    className="rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold px-4 py-2 text-white transition-all cursor-pointer shadow-md"
                  >
                    Tercihleri Kaydet
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
