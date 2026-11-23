import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkApiRateLimit, getClientIp } from "@/lib/rate-limiter";
import { hashApiKey, looksLikeApiKey, signGatewayIdentity } from "./crypto";
import { GATEWAY_HEADERS } from "./gateway-headers";
import { consumeQuota, type QuotaResult } from "./quota";
import { findTokenEndpoint, hasApiKeyPrefix, isTokenPath, parseScopes } from "./scopes";

/**
 * API Gateway — tüm /api/** istekleri proxy.ts üzerinden buradan geçer.
 *
 * Sıra:
 *  1. İstek kimliği, metot ve gövde boyutu denetimi, CORS ön kontrolü
 *  2. Mevcut hız sınırı (lib/rate-limiter.ts) — davranışı değiştirilmedi
 *  3. Kimlik: API token'ı (Authorization: Bearer ed_har_…) veya oturum çerezi
 *     - Token: uç/kapsam izni, dakikalık sınır ve plan kotası, kullanım kaydı
 *     - Çerez: yazma isteklerinde Origin (CSRF) denetimi
 *  4. /api/admin/** için admin oturumu zorunluluğu
 *  5. Güvenlik başlıkları ve tek biçimli hata yanıtları
 */

export { GATEWAY_HEADERS };

const ALLOWED_METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);

const KB = 1024;
const MB = 1024 * KB;
const DEFAULT_MAX_BODY = 2 * MB;
/** Dosya yükleyen uçların kendi sınırları var; gateway yalnızca üst sınırı korur. */
const BODY_LIMITS: Array<{ prefix: string; max: number }> = [
  { prefix: "/api/upload", max: 10 * MB },
  { prefix: "/api/dm/upload", max: 30 * MB },
  { prefix: "/api/clubs/", max: 30 * MB },
  { prefix: "/api/community/", max: 30 * MB },
  { prefix: "/api/stickers", max: 10 * MB },
  { prefix: "/api/gifs", max: 30 * MB },
  { prefix: "/api/artists/", max: 10 * MB },
  { prefix: "/api/book/", max: 10 * MB },
  { prefix: "/api/admin/", max: 30 * MB },
];

/** Başka kökenlerden gelen POST'ların meşru olduğu uçlar (ör. ödeme sağlayıcı geri dönüşleri). */
const CROSS_ORIGIN_WRITE_ALLOWED = ["/api/auth/", "/api/cron/"];

/** Mevcut proxy'de olduğu gibi hız sınırından muaf tutulan uçlar. */
const RATE_LIMIT_EXEMPT = ["/api/admin/rate-limits", "/api/analytics", "/api/openapi"];

/** Herkese açık, çerez kullanmayan ve her kökenden okunabilen uçlar. */
const PUBLIC_CORS_PATHS = ["/api/openapi"];

const SESSION_COOKIES = ["next-auth.session-token", "__Secure-next-auth.session-token"];

const QUOTA_EXPOSE_HEADERS =
  "X-Request-Id, X-Quota-Plan, X-Quota-Limit-Day, X-Quota-Remaining-Day, X-Quota-Reset-Day, X-Quota-Limit-Month, X-Quota-Remaining-Month, X-Quota-Reset-Month, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After";

function maxBodyFor(pathname: string): number {
  return BODY_LIMITS.find((l) => pathname.startsWith(l.prefix))?.max ?? DEFAULT_MAX_BODY;
}

function applySecurityHeaders(res: NextResponse, requestId: string) {
  res.headers.set("X-Request-Id", requestId);
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Cross-Origin-Resource-Policy", "same-site");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

function applyTokenCors(res: NextResponse) {
  // Token'lı istekler çerez taşımaz; bu yüzden her kökene açılabilir.
  res.headers.set("Access-Control-Allow-Origin", "*");
  res.headers.set("Access-Control-Expose-Headers", QUOTA_EXPOSE_HEADERS);
  res.headers.set("Cross-Origin-Resource-Policy", "cross-origin");
  res.headers.set("Vary", "Authorization");
  return res;
}

function applyQuotaHeaders(res: NextResponse, q: QuotaResult) {
  res.headers.set("X-Quota-Plan", q.plan.slug);
  res.headers.set("X-Quota-Limit-Day", String(q.plan.dailyLimit));
  res.headers.set("X-Quota-Remaining-Day", String(q.dayRemaining));
  res.headers.set("X-Quota-Reset-Day", String(q.daySeconds));
  res.headers.set("X-Quota-Limit-Month", String(q.plan.monthlyLimit));
  res.headers.set("X-Quota-Remaining-Month", String(q.monthRemaining));
  res.headers.set("X-Quota-Reset-Month", String(q.monthSeconds));
  res.headers.set("X-RateLimit-Limit", String(q.plan.perMinuteLimit));
  res.headers.set("X-RateLimit-Remaining", String(q.minuteRemaining));
  res.headers.set("X-RateLimit-Reset", String(q.minuteSeconds));
  return res;
}

export function gatewayError(
  status: number,
  code: string,
  message: string,
  requestId: string,
  extra?: Record<string, unknown>,
  headers?: Record<string, string>
) {
  const res = NextResponse.json(
    { error: message, code, status, requestId, ...extra },
    { status, headers: { "Cache-Control": "no-store", ...headers } }
  );
  return applySecurityHeaders(res, requestId);
}

function logDenied(requestId: string, request: NextRequest, status: number, code: string) {
  console.warn(
    `[api-gateway] ${status} ${code} ${request.method} ${request.nextUrl.pathname} id=${requestId}`
  );
}

interface TokenLogInput {
  requestId: string;
  userId?: string | null;
  apiKeyId?: string | null;
  request: NextRequest;
  status: number;
  errorCode?: string;
  startedAt: number;
}

/** Token isteklerini kalıcı olarak kaydeder; hata isteği engellemez. status 0 = rotaya iletildi. */
function logTokenRequest(input: TokenLogInput) {
  prisma.apiRequestLog
    .create({
      data: {
        requestId: input.requestId,
        userId: input.userId ?? null,
        apiKeyId: input.apiKeyId ?? null,
        method: input.request.method,
        path: input.request.nextUrl.pathname.slice(0, 300),
        status: input.status,
        errorCode: input.errorCode ?? null,
        ip: getClientIp(input.request),
        durationMs: Date.now() - input.startedAt,
      },
    })
    .catch((err: unknown) => console.error("[api-gateway] log yazılamadı:", err));
}

async function getCookieSessionUser(request: NextRequest) {
  const token = SESSION_COOKIES.map((n) => request.cookies.get(n)?.value).find(Boolean);
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { sessionToken: token },
    select: { expires: true, user: { select: { id: true, isAdmin: true, isBanned: true } } },
  });
  if (!session || session.expires < new Date()) return null;
  return session.user;
}

function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Tarayıcı dışı veya aynı köken GET/form istekleri
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Gelen istekten gateway'in iç başlıklarını temizler (sahtecilik önlemi). */
function cleanRequestHeaders(request: NextRequest, requestId: string): Headers {
  const headers = new Headers(request.headers);
  for (const h of Object.values(GATEWAY_HEADERS)) headers.delete(h);
  headers.set(GATEWAY_HEADERS.requestId, requestId);
  return headers;
}

export async function handleApiRequest(request: NextRequest): Promise<NextResponse> {
  const startedAt = Date.now();
  const requestId = crypto.randomUUID();
  const { pathname } = request.nextUrl;
  const method = request.method.toUpperCase();
  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";
  const isTokenRequest = looksLikeApiKey(bearer);

  const fail = (status: number, code: string, message: string, extra?: Record<string, unknown>, headers?: Record<string, string>) => {
    logDenied(requestId, request, status, code);
    const res = gatewayError(status, code, message, requestId, extra, headers);
    return isTokenRequest ? applyTokenCors(res) : res;
  };

  // 1a. Metot denetimi
  if (!ALLOWED_METHODS.has(method)) {
    return fail(405, "METHOD_NOT_ALLOWED", `${method} metodu desteklenmiyor.`, undefined, {
      Allow: [...ALLOWED_METHODS].join(", "),
    });
  }

  // 1b. CORS ön kontrolü: yalnızca token'lı kullanım için başka kökenlere izin verilir.
  if (method === "OPTIONS") {
    const res = new NextResponse(null, { status: 204 });
    if (isTokenPath(pathname)) {
      res.headers.set("Access-Control-Allow-Origin", "*");
      res.headers.set("Access-Control-Allow-Methods", "GET, HEAD, POST, PUT, DELETE, OPTIONS");
      res.headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
      res.headers.set("Access-Control-Max-Age", "600");
    }
    return applySecurityHeaders(res, requestId);
  }

  // 1c. Gövde boyutu
  const contentLength = Number(request.headers.get("content-length") || 0);
  const maxBody = maxBodyFor(pathname);
  if (contentLength > maxBody) {
    return fail(413, "PAYLOAD_TOO_LARGE", `İstek gövdesi çok büyük (en fazla ${Math.round(maxBody / MB)} MB).`);
  }

  // 2a. Token istekleri: anahtarı hız sınırından önce doğrula
  const key = isTokenRequest
    ? await prisma.apiKey.findUnique({
        where: { hashedKey: hashApiKey(bearer) },
        select: {
          id: true,
          userId: true,
          scopes: true,
          expiresAt: true,
          revokedAt: true,
          user: { select: { isBanned: true } },
        },
      })
    : null;
  const hasUsableKey = !!key && !key.revokedAt && !(key.expiresAt && key.expiresAt < new Date()) && !key.user.isBanned;

  // 2b. Mevcut hız sınırı — çerezli/anonim isteklerde ve geçersiz anahtarlarda davranışı değiştirilmeden çalışır.
  //     Geçerli API anahtarı taşıyan istekler bunun yerine plan kotasıyla sınırlanır (3c).
  let rateLimit: ReturnType<typeof checkApiRateLimit> | null = null;
  if (!hasUsableKey && !RATE_LIMIT_EXEMPT.some((p) => pathname.startsWith(p))) {
    rateLimit = checkApiRateLimit(request);
    if (!rateLimit.allowed && rateLimit.response) {
      const res = applySecurityHeaders(rateLimit.response, requestId);
      logDenied(requestId, request, res.status, "RATE_LIMIT");
      return isTokenRequest ? applyTokenCors(res) : res;
    }
  }

  const forwardHeaders = cleanRequestHeaders(request, requestId);
  let quota: QuotaResult | null = null;

  // Önekli ama biçimi bozuk anahtar (kısa/uzun): açık bir hata ver
  if (authHeader && hasApiKeyPrefix(bearer) && !isTokenRequest) {
    return fail(401, "INVALID_API_KEY", "API anahtarı geçersiz biçimde.");
  }

  if (isTokenRequest) {
    // 3a. Token kimlik doğrulama (anahtar 2a'da okundu)
    const deny = (status: number, code: string, message: string, extra?: Record<string, unknown>, headers?: Record<string, string>) => {
      logTokenRequest({ requestId, userId: key?.userId, apiKeyId: key?.id, request, status, errorCode: code, startedAt });
      return fail(status, code, message, extra, headers);
    };

    if (!key) return deny(401, "INVALID_API_KEY", "API anahtarı bulunamadı.");
    if (key.revokedAt) return deny(401, "API_KEY_REVOKED", "Bu API anahtarı iptal edilmiş.");
    if (key.expiresAt && key.expiresAt < new Date()) return deny(401, "API_KEY_EXPIRED", "Bu API anahtarının süresi dolmuş.");
    if (key.user.isBanned) return deny(403, "ACCOUNT_RESTRICTED", "Hesabınız kısıtlandığı için API erişiminiz kapalı.");

    // 3b. Uç ve kapsam izni (admin uçları hiçbir zaman token'a açık değildir)
    const endpoint = pathname.startsWith("/api/admin") ? null : findTokenEndpoint(method, pathname);
    if (!endpoint) {
      return isTokenPath(pathname)
        ? deny(405, "METHOD_NOT_ALLOWED", `${method} bu uçta API anahtarıyla kullanılamaz.`)
        : deny(403, "ENDPOINT_NOT_ALLOWED", "Bu uç API anahtarıyla erişime açık değil.");
    }
    const scopes = parseScopes(key.scopes);
    if (!scopes.includes(endpoint.scope)) {
      return deny(403, "INSUFFICIENT_SCOPE", `Bu istek için "${endpoint.scope}" kapsamı gerekiyor.`, {
        requiredScope: endpoint.scope,
      });
    }

    // 3c. Plan kotası
    quota = await consumeQuota(key.userId, key.id);
    if (!quota.allowed && quota.exceeded === "minute") {
      const res = deny(
        429,
        "RATE_LIMITED",
        `Çok hızlı istek gönderiyorsunuz. ${quota.plan.name} planında dakikada en fazla ${quota.plan.perMinuteLimit.toLocaleString("tr-TR")} istek yapılabilir.`,
        { limit: "minute", plan: quota.plan.slug },
        { "Retry-After": String(quota.minuteSeconds) }
      );
      return applyQuotaHeaders(res, quota);
    }
    if (!quota.allowed) {
      const retryAfter = quota.exceeded === "month" ? quota.monthSeconds : quota.daySeconds;
      const res = deny(
        429,
        "QUOTA_EXCEEDED",
        quota.exceeded === "month"
          ? `Aylık API kotanız (${quota.plan.monthlyLimit.toLocaleString("tr-TR")} istek) doldu. Planınızı yükselterek limitinizi artırabilirsiniz.`
          : `Günlük API kotanız (${quota.plan.dailyLimit.toLocaleString("tr-TR")} istek) doldu. Planınızı yükselterek limitinizi artırabilirsiniz.`,
        { quota: quota.exceeded, plan: quota.plan.slug },
        { "Retry-After": String(retryAfter) }
      );
      return applyQuotaHeaders(res, quota);
    }

    prisma.apiKey
      .update({
        where: { id: key.id },
        data: { lastUsedAt: new Date(), lastUsedIp: getClientIp(request), totalRequests: { increment: 1 } },
      })
      .catch(() => {});
    logTokenRequest({ requestId, userId: key.userId, apiKeyId: key.id, request, status: 0, startedAt });

    // 3d. Kimliği imzalı başlıklarla rotalara ilet; çerezleri düşür ki token kapsamı oturumla aşılamasın.
    const scopeStr = scopes.join(",");
    forwardHeaders.delete("cookie");
    forwardHeaders.set(GATEWAY_HEADERS.userId, key.userId);
    forwardHeaders.set(GATEWAY_HEADERS.keyId, key.id);
    forwardHeaders.set(GATEWAY_HEADERS.scopes, scopeStr);
    forwardHeaders.set(
      GATEWAY_HEADERS.signature,
      signGatewayIdentity([key.userId, key.id, scopeStr, requestId])
    );
  } else {
    // 3e. Çerezli (tarayıcı) istekler: başka kökenden yazma isteklerini reddet (CSRF).
    const isWrite = !["GET", "HEAD"].includes(method);
    if (isWrite && !CROSS_ORIGIN_WRITE_ALLOWED.some((p) => pathname.startsWith(p)) && !sameOrigin(request)) {
      return fail(403, "CROSS_ORIGIN_FORBIDDEN", "Başka bir siteden gelen yazma isteklerine izin verilmiyor.");
    }

    // 4. Admin uçları
    if (pathname.startsWith("/api/admin")) {
      const user = await getCookieSessionUser(request);
      if (!user) return fail(401, "UNAUTHENTICATED", "Bu işlem için oturum açmanız gerekiyor.");
      if (!user.isAdmin || user.isBanned) return fail(403, "FORBIDDEN", "Bu işlem için yönetici yetkisi gerekiyor.");
    }
  }

  // 5. İsteği rotaya ilet
  const response = NextResponse.next({ request: { headers: forwardHeaders } });
  applySecurityHeaders(response, requestId);

  if (PUBLIC_CORS_PATHS.includes(pathname) && method === "GET") {
    response.headers.set("Access-Control-Allow-Origin", "*");
    response.headers.set("Cross-Origin-Resource-Policy", "cross-origin");
    response.headers.delete("X-Robots-Tag");
  }

  if (quota) {
    applyQuotaHeaders(response, quota);
    applyTokenCors(response);
    response.headers.set("Cache-Control", "no-store");
  }

  if (rateLimit && !rateLimit.bypassed && rateLimit.rule) {
    response.headers.set("X-RateLimit-Limit", String(rateLimit.limit));
    response.headers.set("X-RateLimit-Remaining", String(rateLimit.remaining));
    response.headers.set("X-RateLimit-Reset", String(rateLimit.resetSeconds));
    if (rateLimit.clientType) response.headers.set("X-RateLimit-ClientType", rateLimit.clientType);

    // Mevcut davranış: çerezsiz gerçek tarayıcı ziyaretçilerine misafir kimliği ver.
    const hasSessionCookie = SESSION_COOKIES.some((n) => request.cookies.get(n));
    const hasGuestCookie = request.cookies.get("analytics-session") || request.cookies.get("_edebi_guest_id");
    if (!isTokenRequest && !hasSessionCookie && !hasGuestCookie && !rateLimit.isAutomated) {
      response.cookies.set("_edebi_guest_id", crypto.randomUUID(), {
        maxAge: 30 * 24 * 60 * 60,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });
    }
  }

  return response;
}
