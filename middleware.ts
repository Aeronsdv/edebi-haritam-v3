import { NextRequest, NextResponse } from 'next/server';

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

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Analytics tracking yapılmalı mı kontrol et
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
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
