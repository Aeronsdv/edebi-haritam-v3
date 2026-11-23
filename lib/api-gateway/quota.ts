import { prisma } from "@/lib/prisma";

/**
 * Geliştirici API kota sistemi.
 * Mevcut rate-limiter'dan (lib/rate-limiter.ts, kısa süreli/IP bazlı) tamamen bağımsızdır:
 * burada kullanıcının planına bağlı günlük ve aylık toplam istek hakkı sayılır.
 * Kota, kullanıcının tüm token'ları için ortaktır.
 */

export interface PlanLimits {
  id: string | null;
  slug: string;
  name: string;
  dailyLimit: number;
  monthlyLimit: number;
  maxKeys: number;
  perMinuteLimit: number;
}

const FALLBACK_PLAN: PlanLimits = {
  id: null,
  slug: "free",
  name: "Free",
  dailyLimit: 100,
  monthlyLimit: 2000,
  maxKeys: 2,
  perMinuteLimit: 30,
};

export function utcDay(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function utcMonth(date = new Date()): string {
  return date.toISOString().slice(0, 7);
}

/** Bir sonraki UTC gün ve ay başlangıcına kalan saniye. */
export function resetTimes(now = new Date()) {
  const nextDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const nextMonth = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);
  return {
    dayResetAt: new Date(nextDay),
    monthResetAt: new Date(nextMonth),
    daySeconds: Math.ceil((nextDay - now.getTime()) / 1000),
    monthSeconds: Math.ceil((nextMonth - now.getTime()) / 1000),
  };
}

export async function getDefaultPlan() {
  return (
    (await prisma.apiPlan.findFirst({ where: { isDefault: true, isActive: true } })) ??
    (await prisma.apiPlan.findFirst({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }))
  );
}

/** Kullanıcının geçerli planı: atanmış ve aktif plan, yoksa varsayılan plan. */
export async function getUserPlan(userId: string): Promise<PlanLimits> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { apiPlan: true },
  });
  const plan = user?.apiPlan?.isActive ? user.apiPlan : await getDefaultPlan();
  if (!plan) return FALLBACK_PLAN;
  return {
    id: plan.id,
    slug: plan.slug,
    name: plan.name,
    dailyLimit: plan.dailyLimit,
    monthlyLimit: plan.monthlyLimit,
    maxKeys: plan.maxKeys,
    perMinuteLimit: plan.perMinuteLimit,
  };
}

export async function getUserUsage(userId: string, now = new Date()) {
  const day = utcDay(now);
  const month = utcMonth(now);
  const [dayAgg, monthAgg] = await Promise.all([
    prisma.apiUsage.aggregate({ where: { userId, day }, _sum: { count: true } }),
    prisma.apiUsage.aggregate({ where: { userId, day: { startsWith: month } }, _sum: { count: true } }),
  ]);
  return { dayUsed: dayAgg._sum.count ?? 0, monthUsed: monthAgg._sum.count ?? 0 };
}

export interface QuotaResult {
  allowed: boolean;
  exceeded?: "minute" | "day" | "month";
  plan: PlanLimits;
  dayUsed: number;
  monthUsed: number;
  dayRemaining: number;
  monthRemaining: number;
  daySeconds: number;
  monthSeconds: number;
  minuteRemaining: number;
  minuteSeconds: number;
}

/**
 * Anlık istek sınırı (dakikalık kayan pencere). Günlük/aylık kota bir anahtarın
 * kotasını saniyeler içinde tüketmesini engellemez; bu pencere engeller.
 * Sayaç bellekte tutulur (tek sunucu). Birden çok sunucuda Redis gibi ortak bir depo gerekir.
 */
const MINUTE_MS = 60_000;
const minuteWindows = new Map<string, number[]>();
let lastSweep = Date.now();

function takeMinuteSlot(userId: string, limit: number, now: number) {
  // Bellek büyümesin diye ara sıra boş pencereleri temizle
  if (now - lastSweep > MINUTE_MS) {
    for (const [id, hits] of minuteWindows) {
      if (!hits.length || now - hits[hits.length - 1] >= MINUTE_MS) minuteWindows.delete(id);
    }
    lastSweep = now;
  }
  const hits = (minuteWindows.get(userId) ?? []).filter((t) => now - t < MINUTE_MS);
  if (hits.length >= limit) {
    minuteWindows.set(userId, hits);
    return { allowed: false, remaining: 0, seconds: Math.max(1, Math.ceil((hits[0] + MINUTE_MS - now) / 1000)) };
  }
  hits.push(now);
  minuteWindows.set(userId, hits);
  return { allowed: true, remaining: limit - hits.length, seconds: Math.ceil((hits[0] + MINUTE_MS - now) / 1000) };
}

/** Kota uygunsa sayacı bir artırır; aşılmışsa artırmadan reddeder. */
export async function consumeQuota(userId: string, apiKeyId: string): Promise<QuotaResult> {
  const now = new Date();
  const plan = await getUserPlan(userId);
  const { dayUsed, monthUsed } = await getUserUsage(userId, now);
  const { daySeconds, monthSeconds } = resetTimes(now);

  // Günlük/aylık kota dolmuşsa dakikalık sayaç boşuna harcanmasın
  const quotaFull = monthUsed >= plan.monthlyLimit || dayUsed >= plan.dailyLimit;
  const minute = quotaFull
    ? { allowed: true, remaining: plan.perMinuteLimit, seconds: 60 }
    : takeMinuteSlot(userId, plan.perMinuteLimit, now.getTime());

  const base = { plan, daySeconds, monthSeconds, minuteRemaining: minute.remaining, minuteSeconds: minute.seconds };

  if (!minute.allowed) {
    return {
      ...base,
      allowed: false,
      exceeded: "minute",
      dayUsed,
      monthUsed,
      dayRemaining: Math.max(0, plan.dailyLimit - dayUsed),
      monthRemaining: Math.max(0, plan.monthlyLimit - monthUsed),
    };
  }

  if (monthUsed >= plan.monthlyLimit) {
    return { ...base, allowed: false, exceeded: "month", dayUsed, monthUsed, dayRemaining: Math.max(0, plan.dailyLimit - dayUsed), monthRemaining: 0 };
  }
  if (dayUsed >= plan.dailyLimit) {
    return { ...base, allowed: false, exceeded: "day", dayUsed, monthUsed, dayRemaining: 0, monthRemaining: Math.max(0, plan.monthlyLimit - monthUsed) };
  }

  const day = utcDay(now);
  await prisma.apiUsage.upsert({
    where: { apiKeyId_day: { apiKeyId, day } },
    create: { userId, apiKeyId, day, count: 1 },
    update: { count: { increment: 1 } },
  });

  return {
    ...base,
    allowed: true,
    dayUsed: dayUsed + 1,
    monthUsed: monthUsed + 1,
    dayRemaining: Math.max(0, plan.dailyLimit - dayUsed - 1),
    monthRemaining: Math.max(0, plan.monthlyLimit - monthUsed - 1),
  };
}
