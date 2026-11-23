import { getServerSession } from "next-auth";
import type { NextRequest } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limiter";

/**
 * Analitik uçları herkese açıktır (ziyaretçiler de izlenir), bu yüzden
 * istemciden gelen hiçbir kimlik bilgisine güvenilmez:
 * - userId gövdeden değil, oturumdan alınır
 * - IP istek başlıklarından alınır
 * - metinler kısaltılır, zaman damgası makul aralığa çekilir
 */

const SESSION_ID_RX = /^[A-Za-z0-9_.:-]{8,100}$/;

export function cleanSessionId(value: unknown): string | null {
  return typeof value === "string" && SESSION_ID_RX.test(value) ? value : null;
}

export function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  return v ? v.slice(0, max) : null;
}

/** Gelen zaman damgası geçersizse veya şu andan 1 günden fazla saparsa şu anki zamanı döner. */
export function cleanTimestamp(value: unknown): Date {
  const now = Date.now();
  const t = typeof value === "string" || typeof value === "number" ? new Date(value).getTime() : NaN;
  return Number.isFinite(t) && Math.abs(t - now) < 24 * 60 * 60 * 1000 ? new Date(t) : new Date(now);
}

export function cleanDeviceType(value: unknown): "DESKTOP" | "MOBILE" | "TABLET" | "UNKNOWN" {
  return value === "DESKTOP" || value === "MOBILE" || value === "TABLET" ? value : "UNKNOWN";
}

/** Ek veri JSON olarak en fazla 4 KB olabilir; daha büyükse kaydedilmez. */
export function cleanJson(value: unknown): object | null {
  if (!value || typeof value !== "object") return null;
  try {
    return JSON.stringify(value).length <= 4096 ? (value as object) : null;
  } catch {
    return null;
  }
}

export async function analyticsUserId(): Promise<string | null> {
  try {
    const session = await getServerSession(authOptions);
    return session?.user?.id ?? null;
  } catch {
    return null;
  }
}

export function analyticsIp(request: NextRequest): string | null {
  const ip = getClientIp(request);
  return ip && ip !== "unknown" ? ip.slice(0, 64) : null;
}

/** JSON veya sendBeacon'dan gelen düz metin gövdeyi güvenle çözer. */
export async function readAnalyticsBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    if (!text || text.length > 16 * 1024) return null;
    const data = JSON.parse(text);
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

interface SessionSeed {
  sessionId: string;
  userId: string | null;
  userAgent?: string | null;
  ip?: string | null;
  deviceType?: "DESKTOP" | "MOBILE" | "TABLET" | "UNKNOWN";
  browser?: string | null;
  os?: string | null;
  startTime?: Date;
}

/**
 * Oturum kaydını yarışa dayanıklı biçimde garanti eder.
 * track ve event uçları aynı anda ilk kez geldiğinde ikisi birden oluşturmaya çalışabilir;
 * benzersizlik hatası alınırsa kayıt zaten oluşmuştur ve güncellemeyle devam edilir.
 * Kullanıcı kimliği yalnızca boş bir oturuma yazılır; oturum başka birine devredilemez.
 */
export async function ensureAnalyticsSession(
  seed: SessionSeed,
  update: { pageViewCount?: { increment: number } } = {}
) {
  const updateData = { isActive: true, ...update };
  try {
    await prisma.analyticsSession.upsert({
      where: { sessionId: seed.sessionId },
      create: { ...seed, startTime: seed.startTime ?? new Date(), isActive: true },
      update: updateData,
    });
  } catch (err) {
    if ((err as { code?: string })?.code !== "P2002") throw err;
    await prisma.analyticsSession.update({ where: { sessionId: seed.sessionId }, data: updateData });
  }
  if (seed.userId) {
    await prisma.analyticsSession.updateMany({
      where: { sessionId: seed.sessionId, userId: null },
      data: { userId: seed.userId },
    });
  }
}
