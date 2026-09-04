import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";

/**
 * ============================================================================
 * MERKEZİ API RATE LIMITING (HIZ SINIRLAMA) SİSTEMİ
 * ============================================================================
 * Bu dosya projedeki tüm /api/* rotalarının hız sınırlarını, bekleme sürelerini
 * ve kötü niyetli girişimlere (sızma, brute-force, DoS, AI kota tüketimi) karşı
 * güvenlik konfigürasyonlarını yönetir.
 *
 * Admin paneli üzerinden canlı olarak:
 * - Tamamen açılıp kapatılabilir (Master toggle)
 * - Engelleme veya sadece izleme modu (Enforce vs Monitor Only)
 * - Kural bazında açılıp kapatılabilir
 * - Eşik değerleri (maxRequests, windowMs, minIntervalMs, errorMessage) değiştirilebilir
 * - IP ve Yol Beyaz Listesi (Whitelist) yönetilebilir
 * - Bellek havuzu (rateLimitStore) anında sıfırlanabilir
 * - Son engellenen istekler canlı izlenebilir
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
  enabled?: boolean;      // Kural aktif mi?
  isCustom?: boolean;     // Özel tanımlanmış kural mı?
}

export interface RuleOverride {
  enabled?: boolean;
  maxRequests?: number;
  windowMs?: number;
  minIntervalMs?: number;
  errorMessage?: string;
}

export interface CustomRuleDefinition {
  id: string;
  name: string;
  description: string;
  pattern: string; // Serialized regex veya prefix string
  methods?: string[];
  maxRequests: number;
  windowMs: number;
  minIntervalMs?: number;
  errorMessage?: string;
  enabled: boolean;
  isCritical?: boolean;
}

export interface RateLimiterSettings {
  enabled: boolean;                      // Genel aç/kapat (Master toggle)
  mode: "enforce" | "monitor_only";      // Engelleme veya sadece izleme
  whitelistedIps: string[];              // Muaf tutulacak IP adresleri
  whitelistedPaths: string[];            // Muaf tutulacak URL yolları
  ruleOverrides: Record<string, RuleOverride>; // Dahili kural özelleştirmeleri
  customRules: CustomRuleDefinition[];   // Eklenen özel kurallar
  blockAutomatedWrites?: boolean;        // Harici oturumsuz curl/bot POST/PUT/DELETE isteklerini engelle
  updatedAt?: string;
}

export interface ClientIdentity {
  id: string;              // Rate limit anahtarı için benzersiz kimlik (örn: usr:abc123, guest:xyz789:127.0.0.1, bot:127.0.0.1:curl)
  type: "user" | "guest" | "bot";
  label: string;           // Admin panelinde ve loglarda okunabilir etiket
  isAutomated: boolean;    // CLI/curl/script mi?
  botReason?: string;
}

export interface RateLimitBlockedEvent {
  id: string;
  timestamp: number;
  ip: string;
  path: string;
  method: string;
  ruleId: string;
  ruleName: string;
  retryAfter: number;
  limit: number;
  mode: "enforce" | "monitor_only";
  clientType?: "user" | "guest" | "bot";
  clientLabel?: string;
  blockedReason?: string;
}

export interface RateLimitStats {
  enabled: boolean;
  mode: "enforce" | "monitor_only";
  activeTrackedKeys: number;
  totalRequestsChecked: number;
  totalAllowed: number;
  totalBlocked: number;
  totalBotsBlocked?: number;
  whitelistedIpsCount: number;
  whitelistedPathsCount: number;
  rulesCount: number;
  recentBlocked: RateLimitBlockedEvent[];
  lastResetAt: string;
  blockAutomatedWrites?: boolean;
  updatedAt?: string;
}

/**
 * Varsayılan API Hız Sınırı Kuralları Tablosu
 * Not: Kurallar sırayla denetlenir, ilk eşleşen kural yürürlüğe girer.
 */
export const DEFAULT_API_RATE_LIMIT_RULES: RateLimitRule[] = [
  // 0. DIŞ CLI & BOT İSTEK KALKANI (Curl, Wget, Python, Otomatik Betikler)
  {
    id: "curl-bot-protection",
    name: "Dış CLI & Otomatik İstek Kalkanı (curl, bot)",
    description: "Tarayıcı dışı doğrudan curl, script ve bot istekleri için sıkı hız sınırı ve denetim",
    pattern: /^\/api/,
    maxRequests: 15,
    windowMs: 60_000, // 1 dakikada maks 15 istek
    minIntervalMs: 1000,
    errorMessage: "Dışarıdan yapılan otomatik (curl/script) istek sınırı aşıldı. Lütfen bekleyin.",
    isCritical: true,
  },

  // 1. KRİTİK ADMİN İŞLEMLERİ (Yetki yükseltme, yasaklama, veri silme/düzenleme)
  {
    id: "admin-critical",
    name: "Kritik Yönetici İşlemleri",
    description: "Yetki değiştirme, kullanıcı banlama, silme gibi geri dönüşü zor kritik admin işlemleri",
    pattern: /^\/api\/admin\/(users\/toggle-.*|.*\/delete|.*\/edit)/,
    maxRequests: 15,
    windowMs: 60_000, // 1 dakikada maks 15 istek
    minIntervalMs: 300,
    errorMessage: "Kritik yönetim işlemi sınırı aşıldı. Lütfen bekleyip tekrar deneyin.",
    isCritical: true,
  },

  // 2. GENEL ADMİN İŞLEMLERİ (Zafiyet tarayıcıları ve dizin taramalarına karşı koruma)
  {
    id: "admin-general",
    name: "Yönetici Paneli API'leri",
    description: "Yönetim paneli rotalarının taranması ve brute-force girişimlerini engelleme",
    pattern: /^\/api\/admin/,
    maxRequests: 60,
    windowMs: 60_000, // 1 dakikada maks 60 istek
    minIntervalMs: 0,
    errorMessage: "Yönetici paneli istek sınırı aşıldı. Lütfen biraz bekleyin.",
    isCritical: true,
  },

  // 3. YAPAY ZEKA VE LLM SERVİSLERİ (Maliyet ve sunucu kaynaklarının tükenmesini önleme)
  {
    id: "ai-services",
    name: "Yapay Zeka Servisleri (LLM/Gemini/OpenAI)",
    description: "Yüksek maliyetli ve yoğun CPU tüketen yapay zeka sorgularını sınırlama",
    pattern: /^\/api\/ai/,
    maxRequests: 12,
    windowMs: 60_000, // 1 dakikada maks 12 istek
    minIntervalMs: 1000,
    errorMessage: "Yapay zeka analiz ve üretim kotanız doldu. Lütfen 1 dakika bekleyin.",
    isCritical: true,
  },

  // 4. KÜTÜPHANE VE YAYIN İŞLEMLERİ (Eser, bölüm, sayfa ve antoloji oluşturma)
  // Not: Kitap oluşturulduktan hemen sonra ilk bölüm ardışık gönderildiği için minIntervalMs 0 olmalıdır!
  {
    id: "library-content",
    name: "Kütüphane ve Yayın Yönetimi",
    description: "Kulüp ve topluluk kütüphanesine eser, bölüm ve antoloji ekleme/yayınlama rotaları",
    pattern: /^\/api\/(clubs\/[^/]+\/(library|publish)|community\/library)/,
    methods: ["POST", "PUT", "DELETE"],
    maxRequests: 60,
    windowMs: 60_000, // 1 dakikada maks 60 işlem
    minIntervalMs: 0,
    errorMessage: "Kütüphane içerik ekleme kotanız doldu. Lütfen 1 dakika bekleyin.",
  },

  // 5. DOSYA YÜKLEME SERVİSLERİ (Disk dolumu ve multipart DoS saldırılarını önleme)
  {
    id: "uploads",
    name: "Dosya Yükleme Rotaları",
    description: "Sunucu depolama alanının şişirilmesini ve bellek tüketimini önleme",
    pattern: /^\/api\/(upload|dm\/upload|clubs\/[^/]+\/upload|admin\/uploads)/,
    methods: ["POST", "PUT"],
    maxRequests: 20,
    windowMs: 60_000, // 1 dakikada maks 20 dosya yükleme
    minIntervalMs: 0, // Çoklu görsel yüklemelerinin engellenmemesi için 0
    errorMessage: "Dosya yükleme sıklık sınırı aşıldı. Lütfen biraz bekleyip tekrar deneyin.",
    isCritical: true,
  },

  // 6. ÖDEME VE TEST ENTEGRASYONLARI (Kart deneme ve sahte callback saldırılarını önleme)
  {
    id: "payments",
    name: "Ödeme Geçitleri",
    description: "Kart deneme (BIN attack) ve sahte webhook/callback manipülasyonlarını engelleme",
    pattern: /^\/api\/(test\/)?payments/,
    maxRequests: 10,
    windowMs: 60_000, // 1 dakikada maks 10 istek
    minIntervalMs: 1000,
    errorMessage: "Ödeme servisi istek sınırı aşıldı. Lütfen biraz bekleyin.",
    isCritical: true,
  },

  // 7. İLETİŞİM FORMU (Spam ve e-posta flood saldırılarını engelleme)
  {
    id: "contact-form",
    name: "İletişim Formu",
    description: "Botların iletişim formu üzerinden veri tabanını veya posta sunucusunu doldurmasını önleme",
    pattern: /^\/api\/contact/,
    methods: ["POST"],
    maxRequests: 5,
    windowMs: 60_000, // 1 dakikada maks 5 mesaj
    minIntervalMs: 2000,
    errorMessage: "Çok fazla iletişim formu gönderdiniz. Lütfen birkaç dakika bekleyin.",
    isCritical: true,
  },

  // 8. KİMLİK DOĞRULAMA (Auth brute-force, oturum çalma ve callback manipülasyonu)
  {
    id: "auth-endpoints",
    name: "Kimlik Doğrulama API'leri",
    description: "NextAuth giriş ve oturum denemelerini güvenli aralıkta tutma",
    pattern: /^\/api\/auth/,
    maxRequests: 40,
    windowMs: 60_000, // 1 dakikada maks 40 istek
    minIntervalMs: 0,
    errorMessage: "Kimlik doğrulama istek sınırı aşıldı. Lütfen biraz bekleyin.",
    isCritical: true,
  },

  // 9. OYUNLAŞTIRMA VE QUİZLER (Bot ile skor ve ödül çiftçiliğini önleme)
  {
    id: "gamification",
    name: "Quiz ve Görev Ödülleri",
    description: "Otomatik botlarla yarışma birinciliği veya görev sandığı istismarını engelleme",
    pattern: /^\/api\/(quiz|community\/daily-tasks\/(claim|chest))/,
    maxRequests: 25,
    windowMs: 60_000, // 1 dakikada maks 25 işlem
    minIntervalMs: 0,
    errorMessage: "Quiz ve görev işlem sınırı aşıldı. Lütfen biraz yavaşlayın.",
  },

  // 10. TOPLULUK VE MESAJLAŞMA YAZMA İŞLEMLERİ (Yorum, beğeni, mesaj bot spamı)
  {
    id: "social-write",
    name: "Sosyal İçerik Yazma",
    description: "Yorum, gönderi, beğeni ve mesajlaşma spam saldırılarını durdurma",
    pattern: /^\/api\/(community|clubs|dm)/,
    methods: ["POST", "PUT", "DELETE", "PATCH"],
    maxRequests: 40,
    windowMs: 60_000, // 1 dakikada maks 40 yazma işlemi
    minIntervalMs: 0, // Hızlı kullanıcı etkileşimlerini (beğeni + yorum vb.) engellememek için 0
    errorMessage: "Çok hızlı işlem yapıyorsunuz. Lütfen biraz yavaşlayın.",
  },

  // 11. ARAMA VE KULLANICI LİSTELEME (Scraping ve veri tabanı tüketimini önleme)
  {
    id: "search-scraping",
    name: "Kullanıcı ve Arama API'leri",
    description: "Tüm kullanıcı listesini ve içerikleri otomatik araçlarla kazımayı engelleme",
    pattern: /^\/api\/(dm\/users\/search|users\/mention|users\/recommend)/,
    maxRequests: 60,
    windowMs: 60_000, // 1 dakikada maks 60 istek
    minIntervalMs: 0,
    errorMessage: "Arama kotası aşıldı. Lütfen biraz bekleyin.",
  },

  // 12. GENEL API KORUMASI (Varsayılan genel sınır)
  {
    id: "api-default",
    name: "Varsayılan API Kalkanı",
    description: "Belirtilmemiş tüm genel API rotaları için temel DoS ve döngü koruması",
    pattern: /^\/api/,
    maxRequests: 120,
    windowMs: 60_000, // 1 dakikada maks 120 istek
    errorMessage: "API istek kotası aşıldı. Lütfen biraz bekleyin.",
  },
];

// Geriye dönük uyumluluk için alias export
export const API_RATE_LIMIT_RULES = DEFAULT_API_RATE_LIMIT_RULES;

/**
 * ============================================================================
 * KALICI KONFİGÜRASYON VE ÇOKLU-WORKER SENKRONİZASYON YÖNETİMİ
 * ============================================================================
 */

const CONFIG_FILE_PATH = path.join(process.cwd(), "data", "rate-limit-config.json");
const TELEMETRY_FILE_PATH = path.join(process.cwd(), "data", "rate-limit-telemetry.jsonl");
const RESET_FILE_PATH = path.join(process.cwd(), "data", "rate-limit-reset.json");

function getDefaultSettings(): RateLimiterSettings {
  return {
    enabled: true,
    mode: "enforce",
    whitelistedIps: [],
    whitelistedPaths: [],
    ruleOverrides: {},
    customRules: [],
    blockAutomatedWrites: true,
    updatedAt: new Date().toISOString(),
  };
}

function loadSettingsFromDisk(): RateLimiterSettings {
  try {
    if (fs.existsSync(CONFIG_FILE_PATH)) {
      const raw = fs.readFileSync(CONFIG_FILE_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      return {
        enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : true,
        mode: parsed.mode === "monitor_only" ? "monitor_only" : "enforce",
        whitelistedIps: Array.isArray(parsed.whitelistedIps) ? parsed.whitelistedIps : [],
        whitelistedPaths: Array.isArray(parsed.whitelistedPaths) ? parsed.whitelistedPaths : [],
        ruleOverrides: parsed.ruleOverrides && typeof parsed.ruleOverrides === "object" ? parsed.ruleOverrides : {},
        customRules: Array.isArray(parsed.customRules) ? parsed.customRules : [],
        blockAutomatedWrites: typeof parsed.blockAutomatedWrites === "boolean" ? parsed.blockAutomatedWrites : true,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
  } catch (error) {
    console.error("[RateLimiter] Konfigürasyon okunamadı, varsayılanlar kullanılıyor:", error);
  }
  return getDefaultSettings();
}

function saveSettingsToDisk(settings: RateLimiterSettings): boolean {
  try {
    const dir = path.dirname(CONFIG_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(CONFIG_FILE_PATH, JSON.stringify(settings, null, 2), "utf-8");
    return true;
  } catch (error) {
    console.error("[RateLimiter] Konfigürasyon kaydedilemedi:", error);
    return false;
  }
}

// Bellek içi aktif ayar nesnesi
let currentSettings: RateLimiterSettings = loadSettingsFromDisk();
let lastMtimeCheck = 0;
let lastKnownMtime = 0;

/**
 * proxy.ts (middleware) ve API worker'ları arasında dosya değişikliklerini
 * anında algılayarak senkronize eden fonksiyon
 */
export function getActiveSettings(): RateLimiterSettings {
  const now = Date.now();
  // Her 500ms'de bir mtime kontrolü yaparak dosya güncellemelerini anında belleğe yükle
  if (now - lastMtimeCheck > 500) {
    lastMtimeCheck = now;
    try {
      if (fs.existsSync(CONFIG_FILE_PATH)) {
        const stats = fs.statSync(CONFIG_FILE_PATH);
        if (stats.mtimeMs !== lastKnownMtime) {
          lastKnownMtime = stats.mtimeMs;
          currentSettings = loadSettingsFromDisk();
        }
      }
    } catch {
      // ignore
    }
  }
  return currentSettings;
}

/**
 * Bellek İçi Kayan Pencere Deposu (In-Memory Sliding Window Store)
 */
interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitRecord>();
const MAX_STORE_SIZE = 10000;

// İstatistikler ve Blok Günlüğü
const MAX_BLOCKED_EVENTS = 50;
const blockedEventsBuffer: RateLimitBlockedEvent[] = [];
let totalRequestsChecked = 0;
let totalAllowed = 0;
let totalBlocked = 0;
let totalBotsBlocked = 0;
let lastResetAt = new Date().toISOString();
let lastResetMtimeCheck = 0;
let lastKnownResetMtime = 0;

interface RateLimitTelemetryEntry {
  timestamp: number;
  allowed: boolean;
  blocked: boolean;
  violated?: boolean;
  bot: boolean;
  trackingKey?: string;
  blockedEvent?: RateLimitBlockedEvent;
}

function recordBlockedEvent(event: Omit<RateLimitBlockedEvent, "id">): RateLimitBlockedEvent {
  const storedEvent = {
    id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    ...event,
  };
  blockedEventsBuffer.unshift(storedEvent);
  if (blockedEventsBuffer.length > MAX_BLOCKED_EVENTS) {
    blockedEventsBuffer.pop();
  }
  return storedEvent;
}

function ensureDataDirectory(): void {
  const dir = path.dirname(TELEMETRY_FILE_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// Proxy ve route handler'larin ayri belleklerde calistigi durumda ortak telemetri gunlugu.
function recordTelemetry(entry: RateLimitTelemetryEntry): void {
  try {
    ensureDataDirectory();
    fs.appendFileSync(TELEMETRY_FILE_PATH, `${JSON.stringify(entry)}\n`, "utf-8");
  } catch (error) {
    console.error("[RateLimiter] Telemetri kaydedilemedi:", error);
  }
}

function synchronizeExternalReset(): void {
  const now = Date.now();
  if (now - lastResetMtimeCheck < 500) return;
  lastResetMtimeCheck = now;

  try {
    if (!fs.existsSync(RESET_FILE_PATH)) return;
    const resetMtime = fs.statSync(RESET_FILE_PATH).mtimeMs;
    if (resetMtime !== lastKnownResetMtime) {
      rateLimitStore.clear();
      blockedEventsBuffer.length = 0;
    }
    lastKnownResetMtime = resetMtime;
    const resetState = JSON.parse(fs.readFileSync(RESET_FILE_PATH, "utf-8"));
    if (typeof resetState.lastResetAt === "string") lastResetAt = resetState.lastResetAt;
  } catch (error) {
    console.error("[RateLimiter] Sifirlama durumu okunamadi:", error);
  }
}

function resetSharedTelemetry(): void {
  const resetAt = new Date().toISOString();
  try {
    ensureDataDirectory();
    fs.writeFileSync(TELEMETRY_FILE_PATH, "", "utf-8");
    fs.writeFileSync(RESET_FILE_PATH, JSON.stringify({ lastResetAt: resetAt }), "utf-8");
    lastKnownResetMtime = fs.statSync(RESET_FILE_PATH).mtimeMs;
  } catch (error) {
    console.error("[RateLimiter] Paylasilan telemetri sifirlanamadi:", error);
  }
  lastResetAt = resetAt;
}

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

/**
 * ============================================================================
 * SİSTEM GETTER / SETTER VE YÖNETİM FONKSİYONLARI
 * ============================================================================
 */

export function getRateLimiterSettings(): RateLimiterSettings {
  return { ...getActiveSettings() };
}

export function updateRateLimiterSettings(newSettings: Partial<RateLimiterSettings>): RateLimiterSettings {
  const previousSettings = currentSettings;
  const nextSettings = {
    ...getActiveSettings(),
    ...newSettings,
    updatedAt: new Date().toISOString(),
  };
  if (!saveSettingsToDisk(nextSettings)) {
    currentSettings = previousSettings;
    throw new Error("Rate limiter ayarları kalıcı depolamaya yazılamadı.");
  }
  currentSettings = nextSettings;
  // Mtime'ı hemen güncelle
  try {
    if (fs.existsSync(CONFIG_FILE_PATH)) {
      lastKnownMtime = fs.statSync(CONFIG_FILE_PATH).mtimeMs;
    }
  } catch {}
  return { ...currentSettings };
}

export function resetRateLimiterToDefaults(): RateLimiterSettings {
  currentSettings = getDefaultSettings();
  saveSettingsToDisk(currentSettings);
  try {
    if (fs.existsSync(CONFIG_FILE_PATH)) {
      lastKnownMtime = fs.statSync(CONFIG_FILE_PATH).mtimeMs;
    }
  } catch {}
  rateLimitStore.clear();
  blockedEventsBuffer.length = 0;
  totalRequestsChecked = 0;
  totalAllowed = 0;
  totalBlocked = 0;
  totalBotsBlocked = 0;
  resetSharedTelemetry();
  return { ...currentSettings };
}

export function clearRateLimitStore(): void {
  rateLimitStore.clear();
  blockedEventsBuffer.length = 0;
  totalRequestsChecked = 0;
  totalAllowed = 0;
  totalBlocked = 0;
  totalBotsBlocked = 0;
  resetSharedTelemetry();
}

export function getRateLimitStats(): RateLimitStats {
  const settings = getActiveSettings();
  const effectiveRules = getEffectiveRules();
  synchronizeExternalReset();

  let sharedEntries: RateLimitTelemetryEntry[] = [];
  let hasSharedTelemetry = false;
  try {
    if (fs.existsSync(TELEMETRY_FILE_PATH)) {
      hasSharedTelemetry = true;
      sharedEntries = fs
        .readFileSync(TELEMETRY_FILE_PATH, "utf-8")
        .split(/\r?\n/)
        .filter(Boolean)
        .flatMap((line) => {
          try {
            return [JSON.parse(line) as RateLimitTelemetryEntry];
          } catch {
            return [];
          }
        });
    }
  } catch (error) {
    console.error("[RateLimiter] Telemetri okunamadi, yerel sayaclar kullaniliyor:", error);
    hasSharedTelemetry = false;
  }

  const activeSince = Date.now() - 300_000;
  const activeTrackedKeys = new Set(
    sharedEntries
      .filter((entry) => entry.timestamp >= activeSince && entry.trackingKey)
      .map((entry) => entry.trackingKey as string)
  ).size;
  const recentBlocked = sharedEntries
    .filter((entry) => entry.blockedEvent)
    .slice(-MAX_BLOCKED_EVENTS)
    .reverse()
    .map((entry) => entry.blockedEvent as RateLimitBlockedEvent);

  return {
    enabled: settings.enabled,
    mode: settings.mode,
    activeTrackedKeys: hasSharedTelemetry ? activeTrackedKeys : rateLimitStore.size,
    totalRequestsChecked: hasSharedTelemetry ? sharedEntries.length : totalRequestsChecked,
    totalAllowed: hasSharedTelemetry ? sharedEntries.filter((entry) => entry.allowed).length : totalAllowed,
    totalBlocked: hasSharedTelemetry
      ? sharedEntries.filter((entry) => entry.blocked && !entry.allowed).length
      : totalBlocked,
    totalBotsBlocked: hasSharedTelemetry
      ? sharedEntries.filter((entry) => entry.blocked && !entry.allowed && entry.bot).length
      : totalBotsBlocked,
    whitelistedIpsCount: settings.whitelistedIps.length,
    whitelistedPathsCount: settings.whitelistedPaths.length,
    rulesCount: effectiveRules.length,
    recentBlocked: hasSharedTelemetry ? recentBlocked : [...blockedEventsBuffer],
    lastResetAt,
    blockAutomatedWrites: settings.blockAutomatedWrites !== false,
    updatedAt: settings.updatedAt,
  };
}

/**
 * Özel kuralları regex veya prefix nesnesine dönüştürür
 */
function compileCustomRule(ruleDef: CustomRuleDefinition): RateLimitRule {
  let pattern: RegExp | string = ruleDef.pattern;
  if (ruleDef.pattern.startsWith("^") || ruleDef.pattern.includes("*") || ruleDef.pattern.includes("(")) {
    try {
      pattern = new RegExp(ruleDef.pattern);
    } catch {
      pattern = ruleDef.pattern;
    }
  }

  return {
    id: ruleDef.id,
    name: ruleDef.name,
    description: ruleDef.description,
    pattern,
    methods: ruleDef.methods && ruleDef.methods.length > 0 ? ruleDef.methods : undefined,
    maxRequests: ruleDef.maxRequests,
    windowMs: ruleDef.windowMs,
    minIntervalMs: ruleDef.minIntervalMs,
    errorMessage: ruleDef.errorMessage,
    isCritical: !!ruleDef.isCritical,
    enabled: ruleDef.enabled !== false,
    isCustom: true,
  };
}

/**
 * Canlı kuralları döner:
 * Özel kurallar en üstte + Dahili kurallar (üzerine override'lar yazılmış halde)
 */
export function getEffectiveRules(): RateLimitRule[] {
  const settings = getActiveSettings();
  const compiledCustomRules = (settings.customRules || []).map(compileCustomRule);

  const builtInRules = DEFAULT_API_RATE_LIMIT_RULES.map((rule) => {
    const override = settings.ruleOverrides[rule.id];
    return {
      ...rule,
      enabled: override?.enabled !== undefined ? override.enabled : true,
      maxRequests: override?.maxRequests !== undefined ? override.maxRequests : rule.maxRequests,
      windowMs: override?.windowMs !== undefined ? override.windowMs : rule.windowMs,
      minIntervalMs: override?.minIntervalMs !== undefined ? override.minIntervalMs : rule.minIntervalMs,
      errorMessage: override?.errorMessage !== undefined ? override.errorMessage : rule.errorMessage,
      isCustom: false,
    };
  });

  return [...compiledCustomRules, ...builtInRules];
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
 */
export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions = { maxRequests: 5, windowMs: 3000, minIntervalMs: 0 }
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

function hashIdentifier(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex").slice(0, 16);
}

/**
 * Gelen isteğin curl, wget, python veya otomatik betik olup olmadığını tespit eder
 */
export function isAutomatedClient(request: NextRequest): { isBot: boolean; reason?: string; toolName?: string } {
  const userAgent = (request.headers.get("user-agent") || "").toLowerCase().trim();

  // 1. User-Agent eksik veya boşsa -> doğrudan bot/script
  if (!userAgent) {
    return { isBot: true, reason: "Eksik veya boş User-Agent başlığı", toolName: "Bilinmeyen CLI/Bot" };
  }

  // 2. Bilinen CLI ve Script Kütüphaneleri
  const botSignatures: Array<{ sig: string; name: string }> = [
    { sig: "curl/", name: "curl" },
    { sig: "wget/", name: "wget" },
    { sig: "httpie", name: "HTTPie" },
    { sig: "python-requests", name: "Python Requests" },
    { sig: "python-urllib", name: "Python urllib" },
    { sig: "aiohttp", name: "Python aiohttp" },
    { sig: "httpx", name: "HTTPX" },
    { sig: "postmanruntime", name: "Postman" },
    { sig: "insomnia", name: "Insomnia" },
    { sig: "go-http-client", name: "Go HTTP Client" },
    { sig: "apache-httpclient", name: "Apache HTTPClient" },
    { sig: "libwww-perl", name: "Perl LWP" },
    { sig: "scrapy", name: "Scrapy" },
    { sig: "node-fetch", name: "Node Fetch" },
    { sig: "undici", name: "Node Undici" },
    { sig: "axios/", name: "Axios CLI" },
    { sig: "java/", name: "Java Client" },
  ];

  for (const item of botSignatures) {
    if (userAgent.includes(item.sig)) {
      return { isBot: true, reason: `Otomatik araç tespit edildi (${item.name})`, toolName: item.name };
    }
  }

  if (userAgent === "curl") {
    return { isBot: true, reason: "curl CLI", toolName: "curl" };
  }

  return { isBot: false };
}

/**
 * Kullanıcıya, oturuma, misafir cihazına veya bot türüne özel bireysel kimliği tespit eder.
 * Bu sayede aynı IP'deki (localhost, üniversite/şirket Wi-Fi veya mobil CGNAT) kullanıcılar
 * asla birbirlerinin hız sınırını tüketmez veya sayfaya girişleri engellenmez.
 */
export function getClientIdentity(request: NextRequest): ClientIdentity {
  const clientIp = getClientIp(request);
  const botCheck = isAutomatedClient(request);

  // 1. Dışarıdan doğrudan atılan curl / bot / CLI araçları
  if (botCheck.isBot) {
    const userAgent = request.headers.get("user-agent") || "empty";
    const uaHash = hashIdentifier(userAgent);
    return {
      id: `bot:${clientIp}:${uaHash}`,
      type: "bot",
      label: `${botCheck.toolName || "Bot"} (${clientIp})`,
      isAutomated: true,
      botReason: botCheck.reason,
    };
  }

  // 2. Oturum açmış kullanıcılar (NextAuth session token)
  const sessionToken =
    request.cookies.get("next-auth.session-token")?.value ||
    request.cookies.get("__Secure-next-auth.session-token")?.value;

  if (sessionToken) {
    const tokenHash = hashIdentifier(sessionToken);
    return {
      id: `usr:${tokenHash}`,
      type: "user",
      label: `Kullanıcı (${tokenHash.slice(0, 8)})`,
      isAutomated: false,
    };
  }

  // 3. Misafir / Tarayıcı Ziyaretçileri (Analytics session veya misafir çerezi)
  const guestCookie =
    request.cookies.get("analytics-session")?.value ||
    request.cookies.get("_edebi_guest_id")?.value;

  if (guestCookie) {
    const cookieHash = hashIdentifier(guestCookie);
    return {
      id: `guest:${cookieHash}:${clientIp}`,
      type: "guest",
      label: `Misafir (${cookieHash.slice(0, 6)})`,
      isAutomated: false,
    };
  }

  // 4. İlk kez gelen tarayıcı (Çerezler henüz set edilmemişse IP + Tarayıcı Parmak İzi)
  const userAgent = request.headers.get("user-agent") || "";
  const acceptLang = request.headers.get("accept-language") || "";
  const fingerprint = hashIdentifier(`${clientIp}|${userAgent}|${acceptLang}`);

  return {
    id: `anon:${fingerprint}:${clientIp}`,
    type: "guest",
    label: `Ziyaretçi (${fingerprint.slice(0, 6)})`,
    isAutomated: false,
  };
}

function matchRulePattern(rule: RateLimitRule, pathname: string): boolean {
  if (typeof rule.pattern === "string") {
    return pathname.startsWith(rule.pattern);
  } else if (rule.pattern instanceof RegExp) {
    return rule.pattern.test(pathname);
  }
  return false;
}

/**
 * URL, HTTP metodu ve istemci türüne (bot vs normal kullanıcı) göre eşleşen rate limit kuralını bulur
 */
export function findMatchingRule(pathname: string, method: string, isBot = false): RateLimitRule {
  const upperMethod = method.toUpperCase();
  const rules = getEffectiveRules();

  // Eğer istemci curl/bot ise:
  if (isBot) {
    // Kritik admin veya ödeme rotası varsa öncelikle sıkı admin kuralını uygula
    const criticalRule = rules.find(
      (r) =>
        r.isCritical &&
        r.id !== "curl-bot-protection" &&
        r.enabled !== false &&
        (!r.methods || r.methods.includes(upperMethod)) &&
        matchRulePattern(r, pathname)
    );
    if (criticalRule) {
      return criticalRule;
    }
    // Aksi halde özel curl-bot-protection kuralını uygula
    const botRule = rules.find((r) => r.id === "curl-bot-protection" && r.enabled !== false);
    if (botRule) {
      return botRule;
    }
  }

  for (const rule of rules) {
    // Kural devre dışı bırakılmışsa eşleşse bile atla
    if (rule.enabled === false) {
      continue;
    }

    // Bot koruma kuralı sadece botlar içindir, normal kullanıcıları sınırlamaz
    if (rule.id === "curl-bot-protection" && !isBot) {
      continue;
    }

    // Metot kısıtlaması varsa kontrol et
    if (rule.methods && !rule.methods.includes(upperMethod)) {
      continue;
    }

    // Yol şablonunu kontrol et
    if (matchRulePattern(rule, pathname)) {
      return rule;
    }
  }

  // Varsayılan kuralı döndür (fallback)
  const defaultRule =
    rules.find((r) => r.id === "api-default") ||
    DEFAULT_API_RATE_LIMIT_RULES[DEFAULT_API_RATE_LIMIT_RULES.length - 1];
  return defaultRule;
}

export interface CheckApiRateLimitResult {
  allowed: boolean;
  rule: RateLimitRule | null;
  limit: number;
  remaining: number;
  resetSeconds: number;
  bypassed?: boolean;
  bypassReason?: string;
  response?: NextResponse;
  clientType?: "user" | "guest" | "bot";
  clientLabel?: string;
  isAutomated?: boolean;
}

/**
 * Gelen NextRequest için hız sınırını denetleyen ana fonksiyon.
 * proxy.ts (Next.js middleware) içerisinden tek satırla çağrılır.
 */
export function checkApiRateLimit(request: NextRequest): CheckApiRateLimitResult {
  synchronizeExternalReset();
  const settings = getActiveSettings();
  totalRequestsChecked++;

  // 1. GLOBAL MASTER KILL SWITCH KONTROLÜ
  if (!settings.enabled) {
    totalAllowed++;
    recordTelemetry({ timestamp: Date.now(), allowed: true, blocked: false, bot: false });
    return {
      allowed: true,
      rule: null,
      limit: 0,
      remaining: 999,
      resetSeconds: 0,
      bypassed: true,
      bypassReason: "Rate limiter admin tarafından tamamen devre dışı bırakıldı.",
    };
  }

  const { pathname } = request.nextUrl;
  const method = request.method.toUpperCase();
  const clientIp = getClientIp(request);
  const client = getClientIdentity(request);

  // 2. IP BEYAZ LİSTESİ KONTROLÜ
  if (settings.whitelistedIps && settings.whitelistedIps.includes(clientIp)) {
    totalAllowed++;
    recordTelemetry({ timestamp: Date.now(), allowed: true, blocked: false, bot: client.isAutomated });
    return {
      allowed: true,
      rule: null,
      limit: 0,
      remaining: 999,
      resetSeconds: 0,
      bypassed: true,
      bypassReason: `IP adresi (${clientIp}) beyaz listede.`,
      clientType: client.type,
      clientLabel: client.label,
      isAutomated: client.isAutomated,
    };
  }

  // 3. YOL (PATH) BEYAZ LİSTESİ KONTROLÜ
  if (settings.whitelistedPaths && settings.whitelistedPaths.some((p) =>
    pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`)
  )) {
    totalAllowed++;
    recordTelemetry({ timestamp: Date.now(), allowed: true, blocked: false, bot: client.isAutomated });
    return {
      allowed: true,
      rule: null,
      limit: 0,
      remaining: 999,
      resetSeconds: 0,
      bypassed: true,
      bypassReason: `Rota (${pathname}) beyaz listede.`,
      clientType: client.type,
      clientLabel: client.label,
      isAutomated: client.isAutomated,
    };
  }

  // 4. HARİCİ CURL / BOT YAZMA (POST/PUT/DELETE/PATCH) EK KORUMASI
  const isWriteMethod = ["POST", "PUT", "DELETE", "PATCH"].includes(method);
  if (client.isAutomated && isWriteMethod && settings.blockAutomatedWrites !== false) {
    // Bearer token / cron secret / NextAuth çerezi var mı?
    const authHeader = request.headers.get("authorization");
    const hasSessionToken =
      request.cookies.get("next-auth.session-token") ||
      request.cookies.get("__Secure-next-auth.session-token");

    if (!authHeader && !hasSessionToken) {
      if (settings.mode === "enforce") {
        totalBlocked++;
        totalBotsBlocked++;
      }
      const blockedEvent = recordBlockedEvent({
        timestamp: Date.now(),
        ip: clientIp,
        path: pathname,
        method,
        ruleId: "curl-bot-protection",
        ruleName: "Dış CLI & Otomatik İstek Kalkanı",
        retryAfter: 60,
        limit: 0,
        mode: settings.mode,
        clientType: client.type,
        clientLabel: client.label,
        blockedReason: "Harici curl/bot oturumsuz veri değiştirme koruması",
      });
      recordTelemetry({
        timestamp: blockedEvent.timestamp,
        allowed: settings.mode === "monitor_only",
        blocked: settings.mode === "enforce",
        violated: true,
        bot: true,
        blockedEvent,
      });

      if (settings.mode === "enforce") {
        const response = NextResponse.json(
          {
            error: "Dışarıdan doğrudan curl veya otomatik betik ile veri değiştirme isteklerine izin verilmemektedir. Lütfen web tarayıcısı üzerinden oturum açın.",
            code: "AUTOMATED_CLIENT_RESTRICTED",
            rule: "curl-bot-protection",
          },
          {
            status: 403,
            headers: {
              "X-Robots-Tag": "noindex, nofollow",
            },
          }
        );

        return {
          allowed: false,
          rule: null,
          limit: 0,
          remaining: 0,
          resetSeconds: 60,
          response,
          clientType: client.type,
          clientLabel: client.label,
          isAutomated: true,
        };
      }

      totalAllowed++;
      return {
        allowed: true,
        rule: null,
        limit: 0,
        remaining: 0,
        resetSeconds: 60,
        clientType: client.type,
        clientLabel: client.label,
        isAutomated: true,
      };
    }
  }

  // 5. EŞLEŞEN KURALI BUL (Bot ise curl-bot-protection, normal kullanıcı ise standart rotalar)
  const rule = findMatchingRule(pathname, method, client.isAutomated);

  // Eğer kural bulunamadıysa veya devre dışıysa doğrudan geçir
  if (!rule || rule.enabled === false) {
    totalAllowed++;
    recordTelemetry({ timestamp: Date.now(), allowed: true, blocked: false, bot: client.isAutomated });
    return {
      allowed: true,
      rule: rule || null,
      limit: rule ? rule.maxRequests : 100,
      remaining: rule ? rule.maxRequests : 100,
      resetSeconds: 0,
      bypassed: true,
      bypassReason: "Eşleşen kural devre dışı.",
      clientType: client.type,
      clientLabel: client.label,
      isAutomated: client.isAutomated,
    };
  }

  // 6. KULLANICIYA / İSTEMCİYE ÖZEL KAYAN PENCERE HIZ DENETİMİ
  // IP adresi yerine kullanıcı/misafir/bot bazlı client.id kullanıyoruz!
  const identifier = `api:${rule.id}:${client.id}`;
  const result = checkRateLimit(identifier, {
    maxRequests: rule.maxRequests,
    windowMs: rule.windowMs,
    minIntervalMs: rule.minIntervalMs,
    errorMessage: rule.errorMessage,
  });

  // 7. SINIR AŞIMI DURUMU
  if (!result.success) {
    if (settings.mode === "enforce") {
      totalBlocked++;
      if (client.isAutomated) totalBotsBlocked++;
    }
    const retryAfter = result.resetSeconds;
    const errorMsg = result.error || rule.errorMessage || "İstek sınırı aşıldı. Lütfen bekleyin.";

    // İhlal kaydını tut
    const blockedEvent = recordBlockedEvent({
      timestamp: Date.now(),
      ip: clientIp,
      path: pathname,
      method,
      ruleId: rule.id,
      ruleName: rule.name,
      retryAfter,
      limit: result.limit,
      mode: settings.mode,
      clientType: client.type,
      clientLabel: client.label,
      blockedReason: client.isAutomated
        ? "Otomatik bot/curl hız sınırı aşıldı"
        : "Kullanıcı hız sınırı aşıldı",
    });
    recordTelemetry({
      timestamp: blockedEvent.timestamp,
      allowed: settings.mode === "monitor_only",
      blocked: settings.mode === "enforce",
      violated: true,
      bot: client.isAutomated,
      trackingKey: identifier,
      blockedEvent,
    });

    // İZLEME MODUNDA (MONITOR ONLY) İSTEK ENGELLENMEZ
    if (settings.mode === "monitor_only") {
      totalAllowed++;
      return {
        allowed: true,
        rule,
        limit: result.limit,
        remaining: 0,
        resetSeconds: retryAfter,
        clientType: client.type,
        clientLabel: client.label,
        isAutomated: client.isAutomated,
      };
    }

    // ENGELLEME MODUNDA (ENFORCE) 429 DÖNDÜR
    const response = NextResponse.json(
      {
        error: errorMsg,
        code: client.isAutomated ? "BOT_RATE_LIMIT_EXCEEDED" : "RATE_LIMIT_EXCEEDED",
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
          ...(client.isAutomated ? { "X-RateLimit-Client": "Automated-CLI" } : {}),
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
      clientType: client.type,
      clientLabel: client.label,
      isAutomated: client.isAutomated,
    };
  }

  // 8. İZİNLİ İSTEK
  totalAllowed++;
  recordTelemetry({
    timestamp: Date.now(),
    allowed: true,
    blocked: false,
    bot: client.isAutomated,
    trackingKey: identifier,
  });
  return {
    allowed: true,
    rule,
    limit: result.limit,
    remaining: result.remaining,
    resetSeconds: result.resetSeconds,
    clientType: client.type,
    clientLabel: client.label,
    isAutomated: client.isAutomated,
  };
}

/**
 * Belirli bir rota ve IP için simülasyon yapar (Gerçek sayacı etkilemez)
 */
export function simulateRateLimitCheck(
  pathname: string,
  method: string,
  ip: string,
  clientType: "user" | "guest" | "bot" = "user"
) {
  const settings = getActiveSettings();
  if (!settings.enabled) {
    return {
      allowed: true,
      reason: "Rate limiter devre dışı.",
      matchedRule: null,
      clientIp: ip,
      limit: 0,
      remaining: 999,
      resetSeconds: 0,
    };
  }

  if (settings.whitelistedIps.includes(ip)) {
    return {
      allowed: true,
      reason: `IP adresi (${ip}) beyaz listede muaf.`,
      matchedRule: null,
      clientIp: ip,
      limit: 0,
      remaining: 999,
      resetSeconds: 0,
    };
  }

  if (settings.whitelistedPaths.some((p) =>
    pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`)
  )) {
    return {
      allowed: true,
      reason: `Rota (${pathname}) beyaz listede muaf.`,
      matchedRule: null,
      clientIp: ip,
      limit: 0,
      remaining: 999,
      resetSeconds: 0,
    };
  }

  const isBot = clientType === "bot";
  const rule = findMatchingRule(pathname, method, isBot);
  const simKey = isBot ? `bot:${ip}:sim` : clientType === "guest" ? `guest:sim:${ip}` : `usr:sim-${ip}`;
  const identifier = `api:${rule.id}:${simKey}`;
  const record = rateLimitStore.get(identifier);
  const now = Date.now();
  const validTimestamps = record ? record.timestamps.filter((ts) => now - ts < rule.windowMs) : [];
  const currentCount = validTimestamps.length;
  const isExceeded = currentCount >= rule.maxRequests;

  return {
    allowed: !isExceeded,
    reason: isExceeded
      ? `Kota aşıldı: ${currentCount}/${rule.maxRequests} istek kullanılmış.`
      : `İzinli: ${currentCount}/${rule.maxRequests} istek kullanılmış.`,
    matchedRule: {
      id: rule.id,
      name: rule.name,
      maxRequests: rule.maxRequests,
      windowMs: rule.windowMs,
      minIntervalMs: rule.minIntervalMs,
    },
    clientIp: ip,
    limit: rule.maxRequests,
    remaining: Math.max(0, rule.maxRequests - currentCount),
    resetSeconds: Math.ceil(rule.windowMs / 1000),
  };
}
