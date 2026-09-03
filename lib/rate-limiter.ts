import { NextRequest, NextResponse } from "next/server";

/**
 * ============================================================================
 * MERKEZİ API RATE LIMITING (HIZ SINIRLAMA) SİSTEMİ
 * ============================================================================
 * Bu dosya projedeki tüm /api/* rotalarının hız sınırlarını, bekleme sürelerini
 * ve kötü niyetli girişimlere (sızma, brute-force, DoS, AI kota tüketimi) karşı
 * güvenlik konfigürasyonlarını TEK BİR NOKTADAN yönetir.
 *
 * Kuralları değiştirmek veya yeni bir API rotası için özel kural tanımlamak için
 * aşağıdaki API_RATE_LIMIT_RULES dizisini düzenleyebilirsiniz.
 */

export interface RateLimitRule {
  id: string;             // Benzersiz kural kimliği
  name: string;           // Açıklayıcı kural ismi
  description: string;    // Tehdit ve güvenlik gerekçesi
  pattern: RegExp | string; // Hedef rotayı eşleştiren regex veya prefix string
  methods?: string[];     // Belirli HTTP metotları (boşsa tüm metotlar geçerlidir)
  maxRequests: number;    // Belirtilen penceredeki maksimum istek sayısı
  windowMs: number;       // Kayan pencere süresi (milisaniye, örn: 60000 = 1 dakika)
  minIntervalMs?: number; // İki ardışık istek arasındaki minimum bekleme süresi (spam/bot kalkanı)
  errorMessage?: string;  // Kullanıcıya/istemciye dönecek Türkçe hata mesajı
  isCritical?: boolean;   // Yüksek güvenlik önceliği olan kritik rota bayrağı
}

/**
 * API Hız Sınırı Kuralları Tablosu
 * Not: Kurallar sırayla kontrol edilir, ilk eşleşen kural uygulanır.
 * En özel/kritik kurallar en üstte, genel kurallar en alttadır.
 */
export const API_RATE_LIMIT_RULES: RateLimitRule[] = [
  // 1. KRİTİK ADMİN İŞLEMLERİ (Yetki yükseltme, yasaklama, veri silme/düzenleme)
  {
    id: "admin-critical",
    name: "Kritik Yönetici İşlemleri",
    description: "Yetki değiştirme, kullanıcı banlama, silme gibi geri dönüşü zor kritik admin işlemleri",
    pattern: /^\/api\/admin\/(users\/toggle-.*|.*\/delete|.*\/edit)/,
    maxRequests: 10,
    windowMs: 60_000, // 1 dakikada maks 10 istek
    minIntervalMs: 1000, // İstekler arası min 1 saniye
    errorMessage: "Kritik yönetim işlemi sınırı aşıldı. Lütfen bekleyip tekrar deneyin.",
    isCritical: true,
  },

  // 2. GENEL ADMİN İŞLEMLERİ (Zafiyet tarayıcıları ve dizin taramalarına karşı koruma)
  {
    id: "admin-general",
    name: "Yönetici Paneli API'leri",
    description: "Yönetim paneli rotalarının taranması ve brute-force girişimlerini engelleme",
    pattern: /^\/api\/admin/,
    maxRequests: 25,
    windowMs: 60_000, // 1 dakikada maks 25 istek
    minIntervalMs: 300,
    errorMessage: "Yönetici paneli istek sınırı aşıldı. Lütfen biraz bekleyin.",
    isCritical: true,
  },

  // 3. YAPAY ZEKA VE LLM SERVİSLERİ (Maliyet ve sunucu kaynaklarının tükenmesini önleme)
  {
    id: "ai-services",
    name: "Yapay Zeka Servisleri (LLM/Gemini/OpenAI)",
    description: "Yüksek maliyetli ve yoğun CPU tüketen yapay zeka sorgularını sınırlama",
    pattern: /^\/api\/ai/,
    maxRequests: 8,
    windowMs: 60_000, // 1 dakikada maks 8 istek
    minIntervalMs: 2000, // Bot spamını engellemek için min 2 saniye aralık
    errorMessage: "Yapay zeka analiz ve üretim kotanız doldu. Lütfen 1 dakika bekleyin.",
    isCritical: true,
  },

  // 4. DOSYA YÜKLEME SERVİSLERİ (Disk dolumu ve multipart DoS saldırılarını önleme)
  {
    id: "uploads",
    name: "Dosya Yükleme Rotaları",
    description: "Sunucu depolama alanının şişirilmesini ve bellek tüketimini önleme",
    pattern: /^\/api\/(upload|dm\/upload|clubs\/[^/]+\/upload|admin\/uploads)/,
    methods: ["POST", "PUT"],
    maxRequests: 8,
    windowMs: 60_000, // 1 dakikada maks 8 dosya yükleme
    minIntervalMs: 2000,
    errorMessage: "Dosya yükleme sıklık sınırı aşıldı. Lütfen biraz bekleyip tekrar deneyin.",
    isCritical: true,
  },

  // 5. ÖDEME VE TEST ENTEGRASYONLARI (Kart deneme ve sahte callback saldırılarını önleme)
  {
    id: "payments",
    name: "Ödeme Geçitleri",
    description: "Kart deneme (BIN attack) ve sahte webhook/callback manipülasyonlarını engelleme",
    pattern: /^\/api\/(test\/)?payments/,
    maxRequests: 10,
    windowMs: 60_000, // 1 dakikada maks 10 istek
    minIntervalMs: 1500,
    errorMessage: "Ödeme servisi istek sınırı aşıldı. Lütfen biraz bekleyin.",
    isCritical: true,
  },

  // 6. İLETİŞİM FORMU (Spam ve e-posta flood saldırılarını engelleme)
  {
    id: "contact-form",
    name: "İletişim Formu",
    description: "Botların iletişim formu üzerinden veri tabanını veya posta sunucusunu doldurmasını önleme",
    pattern: /^\/api\/contact/,
    methods: ["POST"],
    maxRequests: 5,
    windowMs: 60_000, // 1 dakikada maks 5 mesaj
    minIntervalMs: 4000, // İstekler arası min 4 saniye
    errorMessage: "Çok fazla iletişim formu gönderdiniz. Lütfen birkaç dakika bekleyin.",
    isCritical: true,
  },

  // 7. KİMLİK DOĞRULAMA (Auth brute-force, oturum çalma ve callback manipülasyonu)
  {
    id: "auth-endpoints",
    name: "Kimlik Doğrulama API'leri",
    description: "NextAuth giriş ve oturum denemelerini güvenli aralıkta tutma",
    pattern: /^\/api\/auth/,
    maxRequests: 35,
    windowMs: 60_000, // 1 dakikada maks 35 istek
    minIntervalMs: 200,
    errorMessage: "Kimlik doğrulama istek sınırı aşıldı. Lütfen biraz bekleyin.",
    isCritical: true,
  },

  // 8. OYUNLAŞTIRMA VE QUİZLER (Bot ile skor ve ödül çiftçiliğini önleme)
  {
    id: "gamification",
    name: "Quiz ve Görev Ödülleri",
    description: "Otomatik botlarla yarışma birinciliği veya görev sandığı istismarını engelleme",
    pattern: /^\/api\/(quiz|community\/daily-tasks\/(claim|chest))/,
    maxRequests: 15,
    windowMs: 60_000, // 1 dakikada maks 15 işlem
    minIntervalMs: 1000,
    errorMessage: "Quiz ve görev işlem sınırı aşıldı. Lütfen biraz yavaşlayın.",
  },

  // 9. TOPLULUK VE MESAJLAŞMA YAZMA İŞLEMLERİ (Yorum, beğeni, mesaj bot spamı)
  {
    id: "social-write",
    name: "Sosyal İçerik Yazma",
    description: "Yorum, gönderi, beğeni ve mesajlaşma spam saldırılarını durdurma",
    pattern: /^\/api\/(community|clubs|dm)/,
    methods: ["POST", "PUT", "DELETE", "PATCH"],
    maxRequests: 25,
    windowMs: 60_000, // 1 dakikada maks 25 yazma işlemi
    minIntervalMs: 400,
    errorMessage: "Çok hızlı işlem yapıyorsunuz. Lütfen biraz yavaşlayın.",
  },

  // 10. ARAMA VE KULLANICI LİSTELEME (Scraping ve veri tabanı tüketimini önleme)
  {
    id: "search-scraping",
    name: "Kullanıcı ve Arama API'leri",
    description: "Tüm kullanıcı listesini ve içerikleri otomatik araçlarla kazımayı engelleme",
    pattern: /^\/api\/(dm\/users\/search|users\/mention|users\/recommend)/,
    maxRequests: 45,
    windowMs: 60_000, // 1 dakikada maks 45 istek
    minIntervalMs: 200,
    errorMessage: "Arama kotası aşıldı. Lütfen biraz bekleyin.",
  },

  // 11. GENEL API KORUMASI (Varsayılan genel sınır)
  {
    id: "api-default",
    name: "Varsayılan API Kalkanı",
    description: "Belirtilmemiş tüm genel API rotaları için temel DoS ve döngü koruması",
    pattern: /^\/api/,
    maxRequests: 100,
    windowMs: 60_000, // 1 dakikada maks 100 istek
    errorMessage: "API istek kotası aşıldı. Lütfen biraz bekleyin.",
  },
];

/**
 * Bellek İçi Kayan Pencere Deposu (In-Memory Sliding Window Store)
 */
interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitRecord>();
const MAX_STORE_SIZE = 10000;

/**
 * Bellek taşmasını (Memory Exhaustion) önlemek için koruyucu temizlik
 */
function enforceStoreCapacity(): void {
  if (rateLimitStore.size <= MAX_STORE_SIZE) return;
  const pruneCount = Math.floor(MAX_STORE_SIZE * 0.2);
  let removed = 0;
  for (const key of rateLimitStore.keys()) {
    rateLimitStore.delete(key);
    removed++;
    if (removed >= pruneCount) break;
  }
}

// Süresi geçmiş kayıtları periyodik temizle (her 2 dakikada bir)
if (typeof setInterval !== "undefined") {
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore.entries()) {
      // 5 dakikadan eski tüm zaman damgalarını temizle
      const validTimestamps = record.timestamps.filter((ts) => now - ts < 300_000);
      if (validTimestamps.length === 0) {
        rateLimitStore.delete(key);
      } else {
        record.timestamps = validTimestamps;
      }
    }
  }, 120_000);
  if (cleanupTimer && typeof cleanupTimer.unref === "function") {
    cleanupTimer.unref();
  }
}

export interface RateLimitOptions {
  maxRequests: number;
  windowMs: number;
  minIntervalMs?: number;
  errorMessage?: string;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetMs: number;
  resetSeconds: number;
  error?: string;
}

/**
 * Temel kayan pencere kontrol fonksiyonu
 * (Geriye dönük uyumluluk için dm ve club mesaj rotaları tarafından doğrudan kullanılabilir)
 */
export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions = { maxRequests: 5, windowMs: 3000, minIntervalMs: 300 }
): RateLimitResult {
  const now = Date.now();
  const { maxRequests, windowMs, minIntervalMs = 0, errorMessage } = options;

  let record = rateLimitStore.get(identifier);
  if (!record) {
    enforceStoreCapacity();
    record = { timestamps: [] };
    rateLimitStore.set(identifier, record);
  }

  // Kayan pencere içindeki geçerli zaman damgalarını filtrele
  record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);

  // İki istek arasındaki minimum bekleme süresini denetle
  if (minIntervalMs > 0 && record.timestamps.length > 0) {
    const lastTimestamp = record.timestamps[record.timestamps.length - 1];
    const diff = now - lastTimestamp;
    if (diff < minIntervalMs) {
      const waitMs = minIntervalMs - diff;
      const resetSeconds = Math.max(1, Math.ceil(waitMs / 1000));
      return {
        success: false,
        limit: maxRequests,
        remaining: 0,
        resetMs: waitMs,
        resetSeconds,
        error: errorMessage || "Çok hızlı istek gönderiyorsunuz. Lütfen biraz yavaşlayın.",
      };
    }
  }

  // Penceredeki maksimum istek adedini denetle
  if (record.timestamps.length >= maxRequests) {
    const oldestTimestamp = record.timestamps[0];
    const resetMs = Math.max(0, windowMs - (now - oldestTimestamp));
    const resetSeconds = Math.max(1, Math.ceil(resetMs / 1000));
    return {
      success: false,
      limit: maxRequests,
      remaining: 0,
      resetMs,
      resetSeconds,
      error: errorMessage || `Çok fazla istek gönderildi. Lütfen ${resetSeconds} saniye bekleyin.`,
    };
  }

  // Yeni isteği kaydet
  record.timestamps.push(now);

  return {
    success: true,
    limit: maxRequests,
    remaining: Math.max(0, maxRequests - record.timestamps.length),
    resetMs: windowMs,
    resetSeconds: Math.ceil(windowMs / 1000),
  };
}

/**
 * İstek sahibinin IP adresini güvenilir kaynaklardan tespit eder
 */
export function getClientIp(request: NextRequest): string {
  // 1. Cloudflare koruması altındaysa
  const cfConnectingIp = request.headers.get("cf-connecting-ip");
  if (cfConnectingIp) {
    return cfConnectingIp.trim();
  }

  // 2. Standart Reverse Proxy / Load Balancer (X-Forwarded-For ilk adresi gerçek istemcidir)
  const xForwardedFor = request.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    const firstIp = xForwardedFor.split(",")[0].trim();
    if (firstIp) return firstIp;
  }

  // 3. Nginx / Diğer Proxy başlığı
  const xRealIp = request.headers.get("x-real-ip");
  if (xRealIp) {
    return xRealIp.trim();
  }

  // 4. Next.js dahili IP alanı
  if ((request as any).ip) {
    return (request as any).ip;
  }

  // 5. Yerel geliştirme / Fallback
  return "127.0.0.1";
}

/**
 * URL ve HTTP metoduna göre eşleşen rate limit kuralını bulur
 */
export function findMatchingRule(pathname: string, method: string): RateLimitRule {
  const upperMethod = method.toUpperCase();

  for (const rule of API_RATE_LIMIT_RULES) {
    // Metot kısıtlaması varsa kontrol et
    if (rule.methods && !rule.methods.includes(upperMethod)) {
      continue;
    }

    // Yol şablonunu kontrol et
    if (typeof rule.pattern === "string") {
      if (pathname.startsWith(rule.pattern)) {
        return rule;
      }
    } else if (rule.pattern instanceof RegExp) {
      if (rule.pattern.test(pathname)) {
        return rule;
      }
    }
  }

  // Varsayılan kuralı döndür
  return API_RATE_LIMIT_RULES[API_RATE_LIMIT_RULES.length - 1];
}

export interface CheckApiRateLimitResult {
  allowed: boolean;
  rule: RateLimitRule;
  limit: number;
  remaining: number;
  resetSeconds: number;
  response?: NextResponse;
}

/**
 * Gelen NextRequest için hız sınırını denetleyen ana fonksiyon.
 * proxy.ts (Next.js middleware) içerisinden tek satırla çağrılır.
 */
export function checkApiRateLimit(request: NextRequest): CheckApiRateLimitResult {
  const { pathname } = request.nextUrl;
  const method = request.method;

  const rule = findMatchingRule(pathname, method);
  const clientIp = getClientIp(request);
  const identifier = `api:${rule.id}:${clientIp}`;

  const result = checkRateLimit(identifier, {
    maxRequests: rule.maxRequests,
    windowMs: rule.windowMs,
    minIntervalMs: rule.minIntervalMs,
    errorMessage: rule.errorMessage,
  });

  if (!result.success) {
    const retryAfter = result.resetSeconds;
    const errorMsg = result.error || rule.errorMessage || "İstek sınırı aşıldı. Lütfen bekleyin.";

    const response = NextResponse.json(
      {
        error: errorMsg,
        code: "RATE_LIMIT_EXCEEDED",
        rule: rule.id,
        retryAfter,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
          "X-RateLimit-Limit": String(result.limit),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(retryAfter),
        },
      }
    );

    return {
      allowed: false,
      rule,
      limit: result.limit,
      remaining: 0,
      resetSeconds: retryAfter,
      response,
    };
  }

  return {
    allowed: true,
    rule,
    limit: result.limit,
    remaining: result.remaining,
    resetSeconds: result.resetSeconds,
  };
}
