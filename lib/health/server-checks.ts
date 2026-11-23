import { promises as fs } from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiRequest } from "@/lib/api-gateway/gateway";
import { GATEWAY_HEADERS } from "@/lib/api-gateway/gateway-headers";
import { getAllMarkers } from "@/lib/public-data";

/**
 * Admin sağlık kontrolü — sunucu tarafı denetimleri.
 * Ortam değişkenlerinin yalnızca tanımlı olup olmadığı raporlanır; değerleri asla döndürülmez.
 * Gateway denetimleri gerçek HTTP isteği atmaz: sahte istekler doğrudan gateway fonksiyonuna verilir,
 * böylece hiçbir veri değişmez ve sonuç ağdan bağımsızdır.
 */

export type HealthStatus = "ok" | "warn" | "fail";

export interface HealthCheck {
  id: string;
  group: string;
  name: string;
  status: HealthStatus;
  detail: string;
  ms?: number;
}

const BASE = "http://health.internal";
// Bilinen bot imzalarından biri değil; gateway bunu sıradan bir ziyaretçi gibi değerlendirir.
const SIM_HEADERS = { "user-agent": "Mozilla/5.0 (EdebiHaritam HealthCheck)", "accept-language": "tr" };

async function timed<T>(fn: () => Promise<T>): Promise<{ value: T; ms: number }> {
  const t = Date.now();
  const value = await fn();
  return { value, ms: Date.now() - t };
}

async function safe(id: string, group: string, name: string, fn: () => Promise<Omit<HealthCheck, "id" | "group" | "name">>): Promise<HealthCheck> {
  try {
    return { id, group, name, ...(await fn()) };
  } catch (err) {
    return { id, group, name, status: "fail", detail: `Denetim çalışırken hata: ${err instanceof Error ? err.message : String(err)}`.slice(0, 300) };
  }
}

/* ───────────── Veritabanı ───────────── */

function databaseChecks(): Promise<HealthCheck>[] {
  const G = "Veritabanı";
  return [
    safe("db-connect", G, "Bağlantı ve gecikme", async () => {
      const { ms } = await timed(() => prisma.$queryRaw`SELECT 1`);
      return { status: ms > 250 ? "warn" : "ok", detail: ms > 250 ? `Yanıt yavaş (${ms} ms)` : `Yanıt veriyor (${ms} ms)`, ms };
    }),
    safe("db-migrations", G, "Migration durumu", async () => {
      const dir = path.join(process.cwd(), "prisma", "migrations");
      let folders: string[];
      try {
        folders = (await fs.readdir(dir, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
      } catch {
        return { status: "warn", detail: "Migration klasörü bu ortamda okunamadı; denetim atlandı." };
      }
      const applied = await prisma.$queryRaw<Array<{ migration_name: string }>>`
        SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`;
      const done = new Set(applied.map((r) => r.migration_name));
      const pending = folders.filter((f) => !done.has(f)).sort();
      return pending.length
        ? { status: "warn", detail: `Uygulanmamış görünen ${pending.length} migration: ${pending.join(", ")}` }
        : { status: "ok", detail: `${folders.length} migration'ın tamamı uygulanmış.` };
    }),
    safe("db-content", G, "İçerik", async () => {
      const [artists, books, markers, users] = await Promise.all([
        prisma.artist.count(),
        prisma.book.count(),
        prisma.marker.count(),
        prisma.user.count(),
      ]);
      const empty = [!artists && "sanatçı", !books && "eser", !markers && "harita işareti"].filter(Boolean);
      return {
        status: empty.length ? "warn" : "ok",
        detail: `${artists} sanatçı, ${books} eser, ${markers} işaret, ${users} kullanıcı${empty.length ? ` — boş: ${empty.join(", ")}` : ""}`,
      };
    }),
  ];
}

/* ───────────── Yapılandırma ───────────── */

const REQUIRED_ENV: Array<[string, string]> = [
  ["NEXTAUTH_SECRET", "Oturum ve gateway imzası"],
  ["NEXTAUTH_URL", "Giriş yönlendirmeleri, doküman örnekleri"],
  ["GOOGLE_CLIENT_ID", "Google ile giriş"],
  ["GOOGLE_CLIENT_SECRET", "Google ile giriş"],
];

const OPTIONAL_ENV: Array<[string, string]> = [
  ["OPENROUTER_API_KEY", "Yapay zekâ özellikleri"],
  ["PUSHER_APP_ID", "Mesajlarda anlık iletim"],
  ["PUSHER_SECRET", "Mesajlarda anlık iletim"],
  ["NEXT_PUBLIC_PUSHER_KEY", "Mesajlarda anlık iletim"],
  ["CRON_SECRET", "Zamanlanmış görevler"],
  ["GOOGLE_BOOKS_API_KEY", "Google Books araması"],
  ["TENOR_API_KEY", "GIF araması"],
];

function configChecks(): Promise<HealthCheck>[] {
  const G = "Yapılandırma";
  const has = (k: string) => !!process.env[k]?.trim();
  return [
    safe("env-required", G, "Zorunlu ortam değişkenleri", async () => {
      const missing = REQUIRED_ENV.filter(([k]) => !has(k));
      return missing.length
        ? { status: "fail", detail: `Eksik: ${missing.map(([k, why]) => `${k} (${why})`).join(", ")}` }
        : { status: "ok", detail: `${REQUIRED_ENV.length} değişkenin tamamı tanımlı.` };
    }),
    safe("env-optional", G, "İsteğe bağlı servisler", async () => {
      const missing = OPTIONAL_ENV.filter(([k]) => !has(k));
      return missing.length
        ? { status: "warn", detail: `Tanımsız: ${missing.map(([k, why]) => `${k} (${why})`).join(", ")}. Bu özellikler çalışmaz.` }
        : { status: "ok", detail: "Tüm servis anahtarları tanımlı." };
    }),
    safe("env-secret-strength", G, "İmza anahtarı", async () => {
      const secret = process.env.API_GATEWAY_SECRET || process.env.NEXTAUTH_SECRET || "";
      if (secret.length >= 32) return { status: "ok", detail: "Yeterince uzun bir gizli anahtar tanımlı." };
      if (secret.length >= 16) return { status: "warn", detail: "Gizli anahtar kısa; en az 32 karakter önerilir." };
      return { status: "fail", detail: "Gizli anahtar yok ya da çok kısa; canlı ortamda istekler reddedilir." };
    }),
  ];
}

/* ───────────── Geliştirici API'si ───────────── */

function apiPlatformChecks(): Promise<HealthCheck>[] {
  const G = "Geliştirici API'si";
  return [
    safe("api-default-plan", G, "Varsayılan plan", async () => {
      const plans = await prisma.apiPlan.findMany({ where: { isActive: true }, select: { name: true, isDefault: true, dailyLimit: true, monthlyLimit: true, perMinuteLimit: true } });
      if (!plans.length) return { status: "fail", detail: "Etkin API planı yok; anahtarlar kota alamaz." };
      const def = plans.find((p) => p.isDefault);
      const odd = plans.filter((p) => p.dailyLimit > p.monthlyLimit || p.perMinuteLimit > p.dailyLimit);
      if (odd.length) return { status: "warn", detail: `Tutarsız limitler: ${odd.map((p) => p.name).join(", ")}` };
      return def
        ? { status: "ok", detail: `${plans.length} etkin plan; varsayılan: ${def.name}.` }
        : { status: "warn", detail: "Varsayılan plan seçili değil; ilk sıradaki plan kullanılıyor." };
    }),
    safe("api-cache", G, "Harita önbelleği", async () => {
      const [cached, real] = await Promise.all([getAllMarkers(), prisma.marker.count()]);
      return cached.length === real
        ? { status: "ok", detail: `Önbellek güncel (${real} işaret).` }
        : { status: "warn", detail: `Önbellekte ${cached.length}, veritabanında ${real} işaret var; en geç 5 dakika içinde eşitlenir.` };
    }),
  ];
}

/* ───────────── Gateway güvenliği ───────────── */

function sim(pathname: string, init: { method?: string; headers?: Record<string, string> } = {}) {
  return new NextRequest(`${BASE}${pathname}`, {
    method: init.method ?? "GET",
    headers: { ...SIM_HEADERS, ...init.headers },
  });
}

async function errorCode(res: Response) {
  try {
    return ((await res.clone().json()) as { code?: string }).code ?? "";
  } catch {
    return "";
  }
}

function expectStatus(
  id: string,
  name: string,
  req: () => NextRequest,
  expected: number,
  expectedCode: string | null,
  okText: string
) {
  return safe(id, "Gateway güvenliği", name, async () => {
    const { value: res, ms } = await timed(() => handleApiRequest(req()));
    const code = await errorCode(res);
    if (res.status === 429) return { status: "warn", detail: "Hız sınırına takıldı; birkaç saniye sonra tekrar çalıştırın.", ms };
    const pass = res.status === expected && (!expectedCode || code === expectedCode);
    return pass
      ? { status: "ok", detail: okText, ms }
      : { status: "fail", detail: `Beklenen ${expected}${expectedCode ? ` ${expectedCode}` : ""}, gelen ${res.status}${code ? ` ${code}` : ""}.`, ms };
  });
}

function gatewayChecks(): Promise<HealthCheck>[] {
  const fakeKey = `ed_har_${"x".repeat(43)}`;
  return [
    expectStatus("gw-admin-anon", "Admin uçları oturumsuz kapalı", () => sim("/api/admin/users"), 401, "UNAUTHENTICATED", "Oturumsuz admin isteği 401 ile reddedildi."),
    expectStatus("gw-invalid-key", "Geçersiz API anahtarı", () => sim("/api/markers", { headers: { authorization: `Bearer ${fakeKey}` } }), 401, "INVALID_API_KEY", "Tanınmayan anahtar 401 ile reddedildi."),
    expectStatus(
      "gw-csrf",
      "Başka siteden yazma (CSRF)",
      () => sim("/api/collections", { method: "POST", headers: { origin: "https://evil.example", "content-type": "application/json" } }),
      403,
      "CROSS_ORIGIN_FORBIDDEN",
      "Başka kökenden gelen yazma isteği 403 ile reddedildi."
    ),
    expectStatus("gw-method", "Desteklenmeyen metot", () => sim("/api/markers", { method: "PROPFIND" }), 405, "METHOD_NOT_ALLOWED", "PROPFIND isteği 405 ile reddedildi."),
    expectStatus(
      "gw-body-size",
      "Aşırı büyük gövde",
      () => sim("/api/collections", { method: "POST", headers: { "content-length": String(50 * 1024 * 1024), "content-type": "application/json" } }),
      413,
      "PAYLOAD_TOO_LARGE",
      "50 MB'lık istek 413 ile reddedildi."
    ),
    safe("gw-forged-identity", "Gateway güvenliği", "Sahte kimlik başlıkları", async () => {
      const forged = "forged-user-id";
      const { value: res, ms } = await timed(() =>
        handleApiRequest(
          sim("/api/collections", {
            headers: {
              [GATEWAY_HEADERS.userId]: forged,
              [GATEWAY_HEADERS.keyId]: "forged-key",
              [GATEWAY_HEADERS.scopes]: "collections:write",
              [GATEWAY_HEADERS.signature]: "00",
            },
          })
        )
      );
      if (res.status === 429) return { status: "warn", detail: "Hız sınırına takıldı; tekrar çalıştırın.", ms };
      // Rotaya iletilen istek başlıkları x-middleware-request-* olarak taşınır
      const leaked = Object.values(GATEWAY_HEADERS)
        .filter((h) => h !== GATEWAY_HEADERS.requestId)
        .filter((h) => res.headers.get(`x-middleware-request-${h}`) !== null);
      // Gateway'in kendi eklediği istek kimliği görünmüyorsa iletilen başlıklar okunamıyor demektir;
      // bu durumda test bir şey kanıtlamaz, "başarılı" sayılmaz.
      if (!res.headers.get(`x-middleware-request-${GATEWAY_HEADERS.requestId}`)) {
        return { status: "warn", detail: "İletilen istek başlıkları okunamadı; bu ortamda denetim yapılamıyor.", ms };
      }
      return leaked.length
        ? { status: "fail", detail: `İstemciden gelen iç başlıklar rotaya ulaşıyor: ${leaked.join(", ")}`, ms }
        : { status: "ok", detail: "İstemcinin gönderdiği iç kimlik başlıkları silindi.", ms };
    }),
  ];
}

export async function runServerChecks(): Promise<HealthCheck[]> {
  return Promise.all([...databaseChecks(), ...configChecks(), ...apiPlatformChecks(), ...gatewayChecks()]);
}
