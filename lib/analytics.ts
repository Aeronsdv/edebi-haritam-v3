import { AnalyticsEventData, AnalyticsTrackingData } from '@/types/analytics';

// UUID generator fallback for older browsers
function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  
  // Fallback implementation
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

class AnalyticsService {
  private sessionId: string | null = null;
  private isInitialized = false;
  private lastTrackedPage: string | null = null;
  private lastTrackTime: number = 0;
  private trackingInProgress = false;
  private userId: string | null = null;
  private pendingPageViews: Array<{ path: string; title?: string; referrer?: string; timestamp: number }> = [];

  // User ID'yi set et
  setUserId(userId: string | null): void {
    const wasNull = this.userId === null;
    this.userId = userId;
    
    // Eğer userId daha önce null idi ve şimdi set edildi ise pending page view'ları işle
    if (wasNull && userId && this.pendingPageViews.length > 0) {
      this.processPendingPageViews();
    }
  }

  // Pending page view'ları işle
  private async processPendingPageViews(): Promise<void> {
    const pendingViews = [...this.pendingPageViews];
    this.pendingPageViews = [];
    
    for (const pageView of pendingViews) {
      // Son 5 saniye içindeki page view'ları işle
      if (Date.now() - pageView.timestamp < 5000) {
        await this.trackPageViewInternal(pageView.path, pageView.title, pageView.referrer);
      }
    }
  }

  // Internal page view tracking
  private async trackPageViewInternal(path: string, title?: string, referrer?: string): Promise<void> {
    try {
      const trackingData: AnalyticsTrackingData = {
        sessionId: this.getSessionId(),
        userId: this.getUserId() || undefined,
        path,
        title: title || document.title,
        userAgent: navigator.userAgent,
        deviceType: this.getDeviceType(),
        browser: this.getBrowser(),
        os: this.getOS(),
        referrer: referrer || document.referrer,
        timestamp: new Date().toISOString()
      };

      await fetch('/api/analytics/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(trackingData)
      });
      
    } catch (error) {
      console.error('Failed to track page view:', error);
    }
  }

  // User ID'yi al
  getUserId(): string | null {
    return this.userId;
  }

  // Session ID'yi al veya oluştur
  private getSessionId(): string {
    if (typeof window === 'undefined') return '';
    
    if (this.sessionId) return this.sessionId;
    
    // Önce sessionStorage'dan kontrol et
    const sessionStorageId = sessionStorage.getItem('analytics-session-id');
    const sessionStart = sessionStorage.getItem('analytics-session-start');
    
    // SessionStorage'da ID varsa ve son 2 saat içindeyse kullan
    if (sessionStorageId && sessionStart) {
      const timeDiff = Date.now() - parseInt(sessionStart);
      if (timeDiff < 2 * 60 * 60 * 1000) { // 2 saat
        this.sessionId = sessionStorageId;
        return sessionStorageId;
      } else {
        // Eski session'ı temizle
        this.clearOldSession();
      }
    }
    
    // Cookie'den kontrol et
    const existing = document.cookie
      .split('; ')
      .find(row => row.startsWith('analytics-session='))
      ?.split('=')[1];
    
    if (existing && sessionStart) {
      const timeDiff = Date.now() - parseInt(sessionStart);
      if (timeDiff < 2 * 60 * 60 * 1000) { // 2 saat
        this.sessionId = existing;
        sessionStorage.setItem('analytics-session-id', existing);
        return existing;
      } else {
        // Eski session'ı temizle
        this.clearOldSession();
      }
    }
    
    // Yeni session oluştur
    const newSessionId = generateUUID();
    
    console.log('[Analytics] Creating new session:', newSessionId); // Debug log
    
    // Cookie - 2 saat süreyle
    document.cookie = `analytics-session=${newSessionId}; max-age=${2 * 60 * 60}; path=/; SameSite=Lax`;
    
    // SessionStorage'a kaydet
    sessionStorage.setItem('analytics-session-id', newSessionId);
    sessionStorage.setItem('analytics-session-start', Date.now().toString());
    
    this.sessionId = newSessionId;
    
    return newSessionId;
  }

  // Eski session'ı temizle
  private clearOldSession(): void {
    if (typeof window === 'undefined') return;
    
    // Cookie'yi sil
    document.cookie = 'analytics-session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    
    // SessionStorage'ı temizle
    sessionStorage.removeItem('analytics-session-id');
    sessionStorage.removeItem('analytics-session-start');
    
    // Memory'deki sessionId'yi sıfırla
    this.sessionId = null;
  }

  // Cihaz türünü tespit et
  private getDeviceType(): string {
    if (typeof window === 'undefined') return 'UNKNOWN';
    
    const ua = navigator.userAgent.toLowerCase();
    
    if (ua.includes('tablet') || ua.includes('ipad')) {
      return 'TABLET';
    }
    
    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
      return 'MOBILE';
    }
    
    return 'DESKTOP';
  }

  // Tarayıcıyı tespit et
  private getBrowser(): string {
    if (typeof window === 'undefined') return 'Unknown';
    
    const ua = navigator.userAgent.toLowerCase();
    
    if (ua.includes('chrome') && !ua.includes('edg')) return 'Chrome';
    if (ua.includes('firefox')) return 'Firefox';
    if (ua.includes('safari') && !ua.includes('chrome')) return 'Safari';
    if (ua.includes('edg')) return 'Edge';
    if (ua.includes('opera')) return 'Opera';
    
    return 'Unknown';
  }

  // İşletim sistemini tespit et
  private getOS(): string {
    if (typeof window === 'undefined') return 'Unknown';
    
    const ua = navigator.userAgent.toLowerCase();
    
    if (ua.includes('windows')) return 'Windows';
    if (ua.includes('macintosh') || ua.includes('mac os')) return 'macOS';
    if (ua.includes('linux')) return 'Linux';
    if (ua.includes('android')) return 'Android';
    if (ua.includes('ios') || ua.includes('iphone') || ua.includes('ipad')) return 'iOS';
    
    return 'Unknown';
  }

  // Page view tracking
  async trackPageView(path: string, title?: string, referrer?: string): Promise<void> {
    if (typeof window === 'undefined') return;
    
    // Aynı sayfa için çok kısa sürede tekrar tracking yapma (2 saniye minimum)
    const now = Date.now();
    if (this.lastTrackedPage === path && (now - this.lastTrackTime) < 2000) {
      return;
    }
    
    // Eğer tracking zaten devam ediyorsa bekle
    if (this.trackingInProgress) {
      return;
    }
    
    this.trackingInProgress = true;
    
    try {
      // Eğer userId null ise, bu page view'ı pending listesine ekle
      if (this.userId === null) {
        this.pendingPageViews.push({
          path,
          title,
          referrer,
          timestamp: now
        });
        
        // 2 saniye sonra userId hala null ise pending olmadan track et
        setTimeout(async () => {
          if (this.userId === null) {
            await this.trackPageViewInternal(path, title, referrer);
          }
        }, 2000);
        
        this.lastTrackedPage = path;
        this.lastTrackTime = now;
        return;
      }
      
      await this.trackPageViewInternal(path, title, referrer);
      
      // Başarılı tracking sonrası bilgileri güncelle
      this.lastTrackedPage = path;
      this.lastTrackTime = now;
      
    } catch (error) {
      console.error('Failed to track page view:', error);
    } finally {
      this.trackingInProgress = false;
    }
  }

  // Event tracking
  async trackEvent(eventData: Omit<AnalyticsEventData, 'sessionId' | 'userId'>): Promise<void> {
    if (typeof window === 'undefined') return;
    
    try {
      // Küçük bir delay ekleyerek userId'nin set edilmesini bekle
      await new Promise(resolve => setTimeout(resolve, 25));
      
      const fullEventData: AnalyticsEventData = {
        sessionId: this.getSessionId(),
        userId: this.getUserId() || undefined,
        ...eventData
      };

      await fetch('/api/analytics/event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(fullEventData)
      });
    } catch (error) {
      console.error('Failed to track event:', error);
    }
  }

  // Click tracking
  trackClick(element: HTMLElement, additionalData?: any): void {
    const elementSelector = element.tagName + 
                           (element.id ? `#${element.id}` : '') + 
                           (element.className ? `.${element.className.split(' ').join('.')}` : '');
    
    this.trackEvent({
      eventType: 'CLICK',
      eventName: 'element_click',
      path: window.location.pathname,
      element: elementSelector,
      elementText: element.textContent?.trim().substring(0, 100) || '',
      additionalData: {
        href: element.getAttribute('href'),
        type: element.getAttribute('type'),
        ...additionalData
      }
    });
  }

  // Form submission tracking
  trackFormSubmit(form: HTMLFormElement, additionalData?: any): void {
    this.trackEvent({
      eventType: 'FORM_SUBMIT',
      eventName: 'form_submission',
      path: window.location.pathname,
      element: form.id || form.className || 'form',
      additionalData: {
        action: form.action,
        method: form.method,
        ...additionalData
      }
    });
  }

  // Search tracking
  trackSearch(query: string, results?: number): void {
    this.trackEvent({
      eventType: 'SEARCH',
      eventName: 'search_performed',
      path: window.location.pathname,
      additionalData: {
        query,
        results
      }
    });
  }

  // Download tracking
  trackDownload(fileName: string, fileType?: string): void {
    this.trackEvent({
      eventType: 'DOWNLOAD',
      eventName: 'file_download',
      path: window.location.pathname,
      additionalData: {
        fileName,
        fileType
      }
    });
  }

  // Custom conversion tracking
  trackConversion(conversionType: string, value?: number, additionalData?: any): void {
    this.trackEvent({
      eventType: 'CONVERSION',
      eventName: conversionType,
      path: window.location.pathname,
      additionalData: {
        value,
        ...additionalData
      }
    });
  }

  // Session end tracking
  endSession(): void {
    if (typeof window === 'undefined') return;

    const sessionId = this.sessionId || this.getSessionId();
    const sessionStart = sessionStorage.getItem('analytics-session-start');
    
    if (sessionStart) {
      const startTime = parseInt(sessionStart);
      const endTime = Date.now();
      const duration = Math.round((endTime - startTime) / 1000);
      
      // Sadece makul durations için gönder (min 5 saniye, max 24 saat)
      if (duration >= 5 && duration < 86400) {
        // Beacon API kullan (daha güvenilir)
        const data = JSON.stringify({
          sessionId,
          duration
        });
        
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/analytics/session-end', data);
        } else {
          // Fallback for browsers without sendBeacon
          fetch('/api/analytics/session-end', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: data,
            keepalive: true
          }).catch(() => {
            // Ignore errors during page unload
          });
        }
      }
    }
    
    // Session'ı temizle
    this.clearOldSession();
  }

  // Sayfa kapatılmadan önce session'ı sonlandır
  private setupSessionEndListeners(): void {
    if (typeof window === 'undefined') return;
    
    // Sayfa kapatılırken
    window.addEventListener('beforeunload', () => {
      this.endSession();
    });

    // Sadece periodic session validation - aggressive olmayan yaklaşım
    setInterval(() => {
      this.validateSession();
    }, 5 * 60 * 1000); // Her 5 dakikada bir kontrol et
  }

  // Session geçerliliğini kontrol et
  private validateSession(): void {
    if (typeof window === 'undefined') return;
    
    const sessionStart = sessionStorage.getItem('analytics-session-start');
    if (sessionStart) {
      const timeDiff = Date.now() - parseInt(sessionStart);
      // 2 saati geçtiyse session'ı sonlandır
      if (timeDiff > 2 * 60 * 60 * 1000) {
        this.endSession();
      }
    }
  }

  // Initialize analytics (çağrılmalı)
  initialize(): void {
    if (typeof window === 'undefined' || this.isInitialized) return;
    
    // Session ID'yi al (bu da session start time'ı ayarlayacak)
    this.getSessionId();

    // Session sonlandırma event'lerini kur
    this.setupSessionEndListeners();

    // Visibility change tracking
    document.addEventListener('visibilitychange', () => {
      this.trackEvent({
        eventType: 'NAVIGATION',
        eventName: document.hidden ? 'page_blur' : 'page_focus',
        path: window.location.pathname,
        additionalData: {
          hidden: document.hidden,
          visibilityState: document.visibilityState
        }
      });
    });

    this.isInitialized = true;
  }
}

// Singleton instance
export const analytics = new AnalyticsService();

// React hook for analytics
export const useAnalyticsService = () => {
  return {
    trackPageView: analytics.trackPageView.bind(analytics),
    trackEvent: analytics.trackEvent.bind(analytics),
    trackClick: analytics.trackClick.bind(analytics),
    trackFormSubmit: analytics.trackFormSubmit.bind(analytics),
    trackSearch: analytics.trackSearch.bind(analytics),
    trackDownload: analytics.trackDownload.bind(analytics),
    trackConversion: analytics.trackConversion.bind(analytics),
    initialize: analytics.initialize.bind(analytics),
    setUserId: analytics.setUserId.bind(analytics),
    endSession: analytics.endSession.bind(analytics)
  };
};
