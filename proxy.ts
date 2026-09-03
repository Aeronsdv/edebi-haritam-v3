import { NextRequest, NextResponse } from 'next/server';
import { checkApiRateLimit } from '@/lib/rate-limiter';

// Analytics tracking için gözardı edilecek yollar
const IGNORED_PATHS = [
  '/api/',
  '/_next/',
  '/favicon.ico',
  '/robots.txt',
  '/sitemap.xml',
  '/manifest.json'
];

// Static file extensions
const STATIC_EXTENSIONS = ['.js', '.css', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.woff', '.woff2'];

function shouldTrack(pathname: string): boolean {
  // Static dosyalar ve API rotalarını gözardı et
  if (IGNORED_PATHS.some(path => pathname.startsWith(path))) {
    return false;
  }
  
  // Static file extension'ları gözardı et
  if (STATIC_EXTENSIONS.some(ext => pathname.endsWith(ext))) {
    return false;
  }
  
  return true;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. API Rotaları için Merkezi Hız Sınırlama (Rate Limiting) Kontrolü
  if (pathname.startsWith('/api')) {
    // NextAuth rotalarını doğrudan geçir (Oturum açma çerezleri ve OAuth yönlendirmelerinin bozulmaması için)
    if (pathname.startsWith('/api/auth')) {
      return NextResponse.next();
    }

    const rateLimit = checkApiRateLimit(request);

    // İstek sınırı aşıldıysa 429 Too Many Requests döndür
    if (!rateLimit.allowed && rateLimit.response) {
      return rateLimit.response;
    }

    // İstek izinliyse hız sınırı başlıklarını (RateLimit Headers) ekleyerek devam et
    const response = NextResponse.next();
    response.headers.set('X-RateLimit-Limit', String(rateLimit.limit));
    response.headers.set('X-RateLimit-Remaining', String(rateLimit.remaining));
    response.headers.set('X-RateLimit-Reset', String(rateLimit.resetSeconds));
    return response;
  }
  
  // 2. Sayfa İstekleri için Analytics Tracking
  if (shouldTrack(pathname)) {
    try {
      // Session ID oluştur (cookie'den al veya yeni oluştur)
      let sessionId = request.cookies.get('analytics-session')?.value;
      
      if (!sessionId) {
        sessionId = crypto.randomUUID();
      }
      
      // Response oluştur
      const response = NextResponse.next();
      
      // Analytics session cookie'sini set et (7 gün) - sadece cookie yönetimi
      if (!request.cookies.get('analytics-session')?.value) {
        response.cookies.set('analytics-session', sessionId, {
          maxAge: 7 * 24 * 60 * 60, // 7 gün
          httpOnly: false, // Client-side'dan erişilebilir olmalı
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax'
        });
      }
      
      return response;
      
    } catch (error) {
      console.error('Middleware error:', error);
      // Error durumunda normal response döndür
      return NextResponse.next();
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Statik dosyalar ve optimizasyon dosyaları hariç tüm istekleri proxy'den geçir:
     * - _next/static (static dosyalar)
     * - _next/image (görsel optimizasyon)
     * - favicon.ico, robots.txt, sitemap.xml, manifest.json
     * Not: /api rotaları merkezi rate limiting için dahil edilmiştir.
     */
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.json).*)',
  ],
};
