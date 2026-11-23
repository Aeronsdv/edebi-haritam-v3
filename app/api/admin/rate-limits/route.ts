import { NextRequest, NextResponse } from "next/server";
import { logAdminAction } from "@/lib/admin-log";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getRateLimitStats,
  getRateLimiterSettings,
  updateRateLimiterSettings,
  getEffectiveRules,
  getClientIp,
  RateLimiterSettings,
} from "@/lib/rate-limiter";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function verifyAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return { isAdmin: false, error: "Giriş yapmalısınız.", status: 401 };
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true, isAdmin: true },
  });

  if (!user?.isAdmin) {
    return { isAdmin: false, error: "Bu işlem için yönetici yetkisi gereklidir.", status: 403 };
  }

  return { isAdmin: true, user };
}

// GET - Ayarları, kuralları ve istatistikleri getir
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAdmin();
    if (!auth.isAdmin) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const settings = getRateLimiterSettings();
    const stats = getRateLimitStats();
    const rules = getEffectiveRules();
    const currentIp = getClientIp(request);

    // Kural pattern'larını JSON serileştirilebilir hale getir
    const serializedRules = rules.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      pattern: typeof r.pattern === "string" ? r.pattern : r.pattern.toString(),
      methods: r.methods || ["TÜMÜ"],
      maxRequests: r.maxRequests,
      windowMs: r.windowMs,
      windowSeconds: Math.round(r.windowMs / 1000),
      minIntervalMs: r.minIntervalMs || 0,
      errorMessage: r.errorMessage || "",
      isCritical: !!r.isCritical,
      enabled: r.enabled !== false,
      isCustom: !!r.isCustom,
    }));

    return NextResponse.json(
      {
        success: true,
        currentIp,
        settings,
        stats,
        rules: serializedRules,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("[AdminRateLimit GET] Hata:", error);
    return NextResponse.json(
      { error: "Hız sınırı ayarları yüklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

// PUT - Ayarları güncelle
export async function PUT(request: NextRequest) {
  try {
    const auth = await verifyAdmin();
    if (!auth.isAdmin) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const {
      enabled,
      mode,
      whitelistedIps,
      whitelistedPaths,
      ruleOverrides,
      customRules,
      blockAutomatedWrites,
    } = body as Partial<RateLimiterSettings>;

    const updatePayload: Partial<RateLimiterSettings> = {};

    if (typeof enabled === "boolean") {
      updatePayload.enabled = enabled;
    }

    if (mode === "enforce" || mode === "monitor_only") {
      updatePayload.mode = mode;
    }

    if (typeof blockAutomatedWrites === "boolean") {
      updatePayload.blockAutomatedWrites = blockAutomatedWrites;
    }

    if (Array.isArray(whitelistedIps)) {
      updatePayload.whitelistedIps = whitelistedIps
        .map((ip) => String(ip).trim())
        .filter((ip) => ip.length > 0);
    }

    if (Array.isArray(whitelistedPaths)) {
      updatePayload.whitelistedPaths = whitelistedPaths
        .map((p) => String(p).trim())
        .filter((p) => p.length > 0);
    }

    if (ruleOverrides && typeof ruleOverrides === "object") {
      for (const override of Object.values(ruleOverrides)) {
        if (
          !override || typeof override !== "object" ||
          (override.maxRequests !== undefined && (!Number.isInteger(override.maxRequests) || override.maxRequests < 1)) ||
          (override.windowMs !== undefined && (!Number.isFinite(override.windowMs) || override.windowMs < 1000)) ||
          (override.minIntervalMs !== undefined && (!Number.isFinite(override.minIntervalMs) || override.minIntervalMs < 0))
        ) {
          return NextResponse.json({ error: "Kural limitleri pozitif ve geçerli sayılar olmalıdır." }, { status: 400 });
        }
      }
      updatePayload.ruleOverrides = ruleOverrides;
    }

    if (Array.isArray(customRules)) {
      for (const rule of customRules) {
        if (
          !rule || typeof rule.id !== "string" || !rule.id.trim() ||
          typeof rule.pattern !== "string" || !rule.pattern.trim() ||
          !Number.isInteger(rule.maxRequests) || rule.maxRequests < 1 ||
          !Number.isFinite(rule.windowMs) || rule.windowMs < 1000 ||
          (rule.minIntervalMs !== undefined && (!Number.isFinite(rule.minIntervalMs) || rule.minIntervalMs < 0))
        ) {
          return NextResponse.json({ error: "Özel rate-limit kuralı geçersiz değerler içeriyor." }, { status: 400 });
        }
        try {
          if (rule.pattern.startsWith("^") || rule.pattern.includes("*") || rule.pattern.includes("(")) {
            new RegExp(rule.pattern);
          }
        } catch {
          return NextResponse.json({ error: `Geçersiz düzenli ifade: ${rule.pattern}` }, { status: 400 });
        }
      }
      updatePayload.customRules = customRules;
    }

    const newSettings = updateRateLimiterSettings(updatePayload);
    const stats = getRateLimitStats();
    const rules = getEffectiveRules();

    const serializedRules = rules.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      pattern: typeof r.pattern === "string" ? r.pattern : r.pattern.toString(),
      methods: r.methods || ["TÜMÜ"],
      maxRequests: r.maxRequests,
      windowMs: r.windowMs,
      windowSeconds: Math.round(r.windowMs / 1000),
      minIntervalMs: r.minIntervalMs || 0,
      errorMessage: r.errorMessage || "",
      isCritical: !!r.isCritical,
      enabled: r.enabled !== false,
      isCustom: !!r.isCustom,
    }));

    await logAdminAction(request, { action: 'ADMIN_RATE_LIMIT_EDIT', entityType: 'SYSTEM', entityName: 'Hız limitleri güncellendi' });
    return NextResponse.json({
      success: true,
      message: "Hız sınırı ayarları başarıyla kaydedildi.",
      settings: newSettings,
      stats,
      rules: serializedRules,
    });
  } catch (error) {
    console.error("[AdminRateLimit PUT] Hata:", error);
    return NextResponse.json(
      { error: "Ayarlar kaydedilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
