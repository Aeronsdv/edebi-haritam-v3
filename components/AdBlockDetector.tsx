'use client';

import { useEffect, useState } from 'react';
import { ShieldAlert, RefreshCw, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import posthog from 'posthog-js';
import { toast } from '@/components/ui/use-toast';
import { COOKIE_SAVED_EVENT } from '@/components/CookieConsent';

export default function AdBlockDetector() {
  const [isBlocked, setIsBlocked] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [checking, setChecking] = useState(false);

  const runDetection = async () => {
    let detected = false;

    // 1. Brave Browser Check
    let isBraveBrowser = false;
    try {
      if ((navigator as any).brave && typeof (navigator as any).brave.isBrave === 'function') {
        isBraveBrowser = await (navigator as any).brave.isBrave();
      }
    } catch {
      // Fallback
    }

    // 2. Fetch Check with Cache-Busting (Bypasses surrogate script mocks)
    try {
      const cacheBuster = Math.random().toString(36).substring(7);
      await fetch(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?b=${cacheBuster}`, {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-store',
      });
    } catch {
      detected = true;
    }

    // 3. PostHog Tracking Endpoint Check
    if (!detected) {
      try {
        const phHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';
        const cacheBuster = Math.random().toString(36).substring(7);
        await fetch(`${phHost}/static/array.js?b=${cacheBuster}`, {
          method: 'HEAD',
          mode: 'no-cors',
          cache: 'no-store',
        });
      } catch {
        detected = true;
      }
    }

    // 4. Cosmetic Bait Element Check with Double RAF
    if (!detected) {
      const bait = document.createElement('div');
      bait.className = 'adsbygoogle ad-unit ad-zone google-ad sponsor-ad ph-no-capture';
      bait.setAttribute('id', 'ad-detector-bait');
      bait.style.cssText = 'position: absolute !important; top: -9999px !important; left: -9999px !important; width: 100px !important; height: 100px !important;';
      document.body.appendChild(bait);

      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

      const style = window.getComputedStyle(bait);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        bait.offsetParent === null ||
        bait.offsetHeight === 0
      ) {
        detected = true;
      }

      if (bait.parentNode) {
        bait.parentNode.removeChild(bait);
      }
    }

    // 5. PostHog Loaded State Check
    if (!detected && process.env.NEXT_PUBLIC_POSTHOG_KEY) {
      if (!posthog.__loaded) {
        detected = true;
      }
    }

    // 6. Brave Shields Fallback Check
    if (!detected && isBraveBrowser) {
      try {
        await fetch('https://us.i.posthog.com/decide/?v=3', { method: 'POST', mode: 'no-cors' });
      } catch {
        detected = true;
      }
    }

    setIsBlocked(detected);
    return detected;
  };

  // Çerez kartı açıkken üst üste binmesin: çerez seçimi yapılana kadar bekle
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      timer = setTimeout(() => {
        runDetection();
      }, 800);
    };
    let hasConsent = false;
    try {
      hasConsent = !!localStorage.getItem('edebi_cookie_consent_v1');
    } catch {
      hasConsent = true;
    }
    if (hasConsent) start();
    else window.addEventListener(COOKIE_SAVED_EVENT, start, { once: true });
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(COOKIE_SAVED_EVENT, start);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recheck = async () => {
    setChecking(true);
    const still = await runDetection();
    setChecking(false);
    if (!still) {
      toast({ title: 'Engelleyici kapalı, teşekkürler', description: 'Tüm özellikler artık sorunsuz çalışacak.' });
    } else {
      toast({ variant: 'destructive', title: 'Engelleyici hâlâ açık', description: 'Bu site için kapatıp tekrar deneyin.' });
    }
  };

  const dismiss = () => {
    setDismissed(true);
    toast({ title: 'Uyarı gizlendi', description: 'Harita ve öneriler kısıtlı çalışabilir.' });
  };

  return (
    <AnimatePresence>
      {isBlocked && !dismissed && (
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          className="fixed inset-x-3 bottom-[8.75rem] z-[9999] mx-auto max-w-[420px] lg:inset-x-auto lg:bottom-6 lg:right-6"
          role="alertdialog"
          aria-label="Reklam engelleyici algılandı"
        >
          <div className="relative rounded-[26px] border border-black/[0.08] bg-white/90 p-5 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.35)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10 dark:bg-neutral-900/90">
            <button
              onClick={dismiss}
              className="absolute right-3.5 top-3.5 flex size-7 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 hover:text-neutral-900 dark:bg-white/[0.08] dark:hover:text-white"
              aria-label="Kapat"
            >
              <X className="size-3.5" />
            </button>
            <div className="flex items-start gap-3.5 pr-8">
              <motion.span
                initial={{ scale: 0.6 }}
                animate={{ scale: [0.6, 1.1, 1] }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-[#ff9f0a]/12 text-[#e08600] dark:text-[#ffb340]"
              >
                <ShieldAlert className="size-[22px]" strokeWidth={1.7} />
              </motion.span>
              <div className="min-w-0 flex-1">
                <h4 className="text-[15px] font-semibold tracking-[-0.01em]">Engelleyici algılandı</h4>
                <p className="mt-1 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                  Harita ve analitik özelliklerinin çalışması için bu sitede Brave Shields, uBlock veya AdGuard&apos;ı kapatın.
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                onClick={dismiss}
                className="press h-10 rounded-full bg-black/[0.05] text-[13.5px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08] dark:hover:bg-white/[0.12]"
              >
                Anladım
              </button>
              <button
                onClick={recheck}
                disabled={checking}
                className="press flex h-10 items-center justify-center gap-1.5 rounded-full bg-neutral-900 text-[13.5px] font-medium text-white hover:bg-neutral-700 disabled:opacity-70 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                <RefreshCw className={`size-3.5 ${checking ? 'animate-spin' : ''}`} />
                Tekrar kontrol et
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
