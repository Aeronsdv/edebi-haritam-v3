'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie, ShieldCheck, BarChart3, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

interface CookiePreferences {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
  functional: boolean;
  savedAt?: string;
}

const STORAGE_KEY = 'edebi_cookie_consent_v1';
export const COOKIE_SAVED_EVENT = 'cookie-consent-saved';

const defaultPreferences: CookiePreferences = {
  necessary: true,
  analytics: true,
  marketing: true,
  functional: true,
};

const spring = { type: 'spring' as const, stiffness: 380, damping: 32 };

/** iOS tarzı anahtar. */
function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={cn(
        'relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-60',
        checked ? 'bg-[#30d158]' : 'bg-neutral-300 dark:bg-white/20'
      )}
    >
      <motion.span
        className="absolute top-[2px] size-[27px] rounded-full bg-white shadow-[0_3px_8px_rgb(0_0_0/0.15),0_1px_1px_rgb(0_0_0/0.16)]"
        animate={{ left: checked ? 22 : 2 }}
        transition={{ type: 'spring', stiffness: 600, damping: 35 }}
      />
    </button>
  );
}

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>(defaultPreferences);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setPreferences(JSON.parse(saved));
      } else {
        const timer = setTimeout(() => setShowBanner(true), 1200);
        return () => clearTimeout(timer);
      }
    } catch {
      // Depolama kapalı olabilir
    }
  }, []);

  useEffect(() => {
    const open = () => {
      setShowModal(true);
      setShowBanner(false);
    };
    window.addEventListener('open-cookie-settings', open);
    return () => window.removeEventListener('open-cookie-settings', open);
  }, []);

  const savePreferences = (newPrefs: CookiePreferences, mode: 'all' | 'none' | 'custom') => {
    const prefsToSave = { ...newPrefs, necessary: true, savedAt: new Date().toISOString() };
    setPreferences(prefsToSave);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefsToSave));
    } catch {
      // Depolama kapalı olabilir
    }
    setShowBanner(false);
    setShowModal(false);
    window.dispatchEvent(new Event(COOKIE_SAVED_EVENT));

    // Onay bildirimi artık dinamik adada gösterilir
    toast({
      title: 'Çerez tercihleri kaydedildi',
      description:
        mode === 'all'
          ? 'Tüm çerezlere izin verdiniz.'
          : mode === 'none'
            ? 'Yalnızca zorunlu çerezler kullanılacak.'
            : 'Seçimleriniz uygulandı. Dilediğiniz zaman değiştirebilirsiniz.',
    });
  };

  const acceptAll = () => savePreferences({ necessary: true, analytics: true, marketing: true, functional: true }, 'all');
  const rejectAll = () => savePreferences({ necessary: true, analytics: false, marketing: false, functional: false }, 'none');

  const rows = [
    {
      key: 'necessary' as const,
      icon: ShieldCheck,
      title: 'Zorunlu',
      text: 'Güvenlik, oturum açma ve harita servisleri için gereklidir.',
      locked: true,
    },
    {
      key: 'analytics' as const,
      icon: BarChart3,
      title: 'Analitik ve performans',
      text: 'Hangi sayfaların ve rotaların ilgi gördüğünü ölçmemize yardımcı olur.',
    },
    {
      key: 'marketing' as const,
      icon: Sparkles,
      title: 'Kişiselleştirme',
      text: 'Size özel sanatçı, eser ve rota önerileri sunmamızı sağlar.',
    },
  ];

  return (
    <>
      {/* Alt bilgi kartı */}
      <AnimatePresence>
        {showBanner && !showModal && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.97 }}
            transition={spring}
            className="fixed inset-x-3 bottom-[8.75rem] z-[9999] mx-auto max-w-[420px] lg:inset-x-auto lg:bottom-6 lg:right-6"
            role="dialog"
            aria-label="Çerez tercihleri"
          >
            <div className="rounded-[26px] border border-black/[0.08] bg-white/90 p-5 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.35)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10 dark:bg-neutral-900/90">
              <div className="flex items-start gap-3.5">
                <motion.span
                  initial={{ rotate: -20, scale: 0.6 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 14, delay: 0.1 }}
                  className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-black/[0.04] text-neutral-700 dark:bg-white/[0.07] dark:text-neutral-200"
                >
                  <Cookie className="size-[22px]" strokeWidth={1.7} />
                </motion.span>
                <div className="min-w-0 flex-1">
                  <h4 className="text-[15px] font-semibold tracking-[-0.01em]">Çerezleri kullanıyoruz</h4>
                  <p className="mt-1 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                    Haritayı, önerileri ve deneyiminizi iyileştirmek için.{' '}
                    <Link href="/gizlilik-politikasi" className="text-blue-600 hover:underline dark:text-blue-400">Ayrıntılar</Link>
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  onClick={rejectAll}
                  className="press h-10 rounded-full bg-black/[0.05] text-[13.5px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08] dark:hover:bg-white/[0.12]"
                >
                  Yalnızca zorunlu
                </button>
                <button
                  onClick={acceptAll}
                  className="press h-10 rounded-full bg-neutral-900 text-[13.5px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                >
                  Tümünü kabul et
                </button>
              </div>
              <button
                onClick={() => setShowModal(true)}
                className="mt-2 w-full rounded-full py-1.5 text-[13px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              >
                Tercihleri özelleştir
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ayrıntılı tercih sayfası */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            className="fixed inset-0 z-[99999] flex items-end justify-center bg-black/30 p-3 backdrop-blur-sm sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => e.target === e.currentTarget && setShowModal(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Çerez tercihlerini yönet"
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.98 }}
              transition={spring}
              className="w-full max-w-md overflow-hidden rounded-[28px] border border-black/[0.08] bg-neutral-50/95 shadow-[0_40px_100px_-20px_rgb(0_0_0/0.4)] backdrop-blur-2xl dark:border-white/10 dark:bg-neutral-900/95"
            >
              <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-6">
                <div>
                  <h3 className="text-[22px] font-semibold tracking-[-0.03em]">Çerez tercihleri</h3>
                  <p className="mt-1 text-[13px] text-neutral-500">Hangi verileri paylaşacağınızı seçin.</p>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 hover:text-neutral-900 dark:bg-white/[0.08] dark:hover:text-white"
                  aria-label="Kapat"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="mx-4 mt-3 overflow-hidden rounded-2xl bg-white dark:bg-white/[0.05]">
                {rows.map((r, i) => (
                  <div key={r.key} className={cn('flex items-center gap-3.5 px-4 py-3.5', i > 0 && 'border-t border-black/[0.06] dark:border-white/[0.07]')}>
                    <r.icon className="size-5 shrink-0 text-neutral-500" strokeWidth={1.8} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14.5px] font-medium">{r.title}</p>
                      <p className="mt-0.5 text-[12.5px] leading-snug text-neutral-500">{r.text}</p>
                    </div>
                    <Switch
                      label={r.title}
                      checked={r.locked ? true : preferences[r.key]}
                      disabled={r.locked}
                      onChange={(v) => setPreferences((p) => ({ ...p, [r.key]: v, ...(r.key === 'marketing' ? { functional: v } : {}) }))}
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 p-4">
                <button
                  onClick={rejectAll}
                  className="press h-11 rounded-full bg-black/[0.05] text-[14px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08] dark:hover:bg-white/[0.12]"
                >
                  Tümünü reddet
                </button>
                <button
                  onClick={() => savePreferences(preferences, 'custom')}
                  className="press h-11 rounded-full bg-neutral-900 text-[14px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                >
                  Kaydet
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
