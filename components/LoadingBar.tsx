'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import NProgress from 'nprogress';

// NProgress konfigürasyonu
NProgress.configure({ 
  showSpinner: false, // Spinner'ı gizle
  speed: 400, // Animasyon hızı (ms)
  minimum: 0.08, // Minimum ilerleme yüzdesi
  trickleSpeed: 200, // Otomatik artış hızı
  easing: 'ease', // CSS easing fonksiyonu
  positionUsing: 'translate3d' // CSS pozisyon kullanımı (GPU acceleration için)
});

export default function LoadingBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    // Sayfa navigasyonu başladığında
    const startLoading = () => {
      NProgress.start();
      
      // Gerçekçi bir loading simülasyonu
      let progress = 0.1;
      const updateProgress = () => {
        progress += Math.random() * 0.2;
        if (progress < 0.9) {
          NProgress.set(progress);
          timeoutId = setTimeout(updateProgress, 100 + Math.random() * 300);
        }
      };
      updateProgress();
    };

    // Sayfa yüklenmesi tamamlandığında
    const completeLoading = () => {
      clearTimeout(timeoutId);
      NProgress.done();
    };

    // İlk yüklemede başlat
    startLoading();

    // Sayfa tam yüklendiğinde tamamla
    const timer = setTimeout(() => {
      completeLoading();
    }, 500); // Kısa bir gecikme ile daha yumuşak görünüm

    return () => {
      clearTimeout(timer);
      clearTimeout(timeoutId);
      NProgress.remove();
    };
  }, [pathname, searchParams]);

  // Bu component görsel bir şey render etmez
  return null;
}
