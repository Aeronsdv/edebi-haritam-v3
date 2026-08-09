'use client';

import { useEffect, useState } from 'react';
import { ShieldAlert, RefreshCw, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import posthog from 'posthog-js';

export default function AdBlockDetector() {
  const [isBlocked, setIsBlocked] = useState(false);
  const [dismissed, setDismissed] = useState(false);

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
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      runDetection();
    }, 800);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {isBlocked && !dismissed && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.95 }}
          transition={{ duration: 0.3 }}
          className="fixed bottom-5 right-5 left-5 md:left-auto md:max-w-md z-[9999]"
        >
          <div className="relative overflow-hidden rounded-3xl border-2 dark:border-white/10 border-black/10 dark:bg-black/90 bg-white/95 text-neutral-900 dark:text-white p-6 shadow-2xl backdrop-blur-3xl">
            {/* Ambient amber glow */}
            <div className="absolute -top-10 -right-10 h-36 w-36 rounded-full bg-amber-500/10 dark:bg-amber-500/20 blur-3xl pointer-events-none" />

            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                <ShieldAlert className="h-5 w-5" />
              </div>

              <div className="flex-1 pr-6">
                <h4 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                  Reklam ve Takip Engelleyici Algılandı
                </h4>
                <p className="mt-2 text-xs dark:text-neutral-300 text-neutral-600 leading-relaxed">
                  Sitemizdeki harita ve analitik özelliklerinin sorunsuz çalışabilmesi için lütfen 
                  bu site için <span className="font-semibold text-amber-500 dark:text-amber-400">Brave Shields, uBlock veya AdGuard</span> engelleyicinizi devre dışı bırakın.
                </p>

                <div className="mt-5 flex items-center gap-2">
                  <button
                    onClick={() => window.location.reload()}
                    className="flex-1 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-semibold text-xs py-2.5 px-4 transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    Yeniden Kontrol Et
                  </button>
                  <button
                    onClick={() => setDismissed(true)}
                    className="flex-1 rounded-xl dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 active:scale-95 text-neutral-700 dark:text-neutral-200 font-medium text-xs py-2.5 px-3 transition-all cursor-pointer text-center"
                  >
                    Anladım, Kapat
                  </button>
                </div>
              </div>

              <button
                onClick={() => setDismissed(true)}
                className="absolute top-4 right-4 p-2 rounded-xl text-neutral-400 hover:text-neutral-900 dark:hover:text-white dark:hover:bg-white/10 hover:bg-black/5 transition-colors cursor-pointer"
                aria-label="Kapat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
