'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { analytics } from '@/lib/analytics';

export default function AnalyticsTracker() {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  // Initialize analytics - sadece bir kez
  useEffect(() => {
    analytics.initialize();
  }, []);

  // Session değiştiğinde userId'yi güncelle
  useEffect(() => {
    if (status === 'loading') return; // Session henüz yükleniyorsa bekle
    
    if (session?.user?.id) {
      analytics.setUserId(session.user.id);
    } else {
      analytics.setUserId(null);
    }
  }, [session, status]);

  // Track page views - pathname değiştiğinde
  useEffect(() => {
    if (pathname) {
      // Kısa bir delay ile tracking yap
      const timer = setTimeout(() => {
        analytics.trackPageView(pathname, document.title);
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [pathname]);

  // Track clicks on important elements
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      
      // Track clicks on links, buttons, and trackable elements
      if (target.tagName === 'A' || 
          target.tagName === 'BUTTON' || 
          target.closest('a') || 
          target.closest('button') ||
          target.hasAttribute('data-track')) {
        
        const element = target.closest('a, button, [data-track]') as HTMLElement || target;
        analytics.trackClick(element);
      }
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  // Track form submissions
  useEffect(() => {
    const handleSubmit = (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement;
      analytics.trackFormSubmit(form);
    };

    document.addEventListener('submit', handleSubmit);
    return () => document.removeEventListener('submit', handleSubmit);
  }, []);

  // Track scroll depth
  useEffect(() => {
    const scrollThresholds = [0.25, 0.5, 0.75, 1.0];
    const trackedScrolls = new Set<number>();

    const handleScroll = () => {
      const scrollPercent = (window.scrollY + window.innerHeight) / document.body.scrollHeight;
      
      scrollThresholds.forEach(threshold => {
        if (scrollPercent >= threshold && !trackedScrolls.has(threshold)) {
          trackedScrolls.add(threshold);
          
          analytics.trackEvent({
            eventType: 'SCROLL',
            eventName: 'scroll_depth',
            path: pathname,
            additionalData: {
              depth: Math.round(threshold * 100)
            }
          });
        }
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [pathname]);

  return null; // Bu component görsel bir şey render etmez
}

// Hook for manual event tracking
export const useAnalytics = () => {
  return {
    trackEvent: analytics.trackEvent.bind(analytics),
    trackClick: analytics.trackClick.bind(analytics),
    trackFormSubmit: analytics.trackFormSubmit.bind(analytics),
    trackSearch: analytics.trackSearch.bind(analytics),
    trackDownload: analytics.trackDownload.bind(analytics),
    trackConversion: analytics.trackConversion.bind(analytics),
    setUserId: analytics.setUserId.bind(analytics),
    endSession: analytics.endSession.bind(analytics)
  };
};
