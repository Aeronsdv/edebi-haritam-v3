import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  resetRateLimiterToDefaults,
  getRateLimitStats,
  getEffectiveRules,
} from "@/lib/rate-limiter";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { isAdmin: true },
    });

    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Yönetici yetkisi gereklidir." }, { status: 403 });
    }

    const settings = resetRateLimiterToDefaults();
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

    return NextResponse.json({
      success: true,
      message: "Tüm hız sınırı ayarları ve kuralları fabrika varsayılanlarına döndürüldü.",
      settings,
      stats,
      rules: serializedRules,
    });
  } catch (error) {
    console.error("[AdminRateLimit ResetDefaults] Hata:", error);
    return NextResponse.json(
      { error: "Varsayılan ayarlara dönülürken hata oluştu." },
      { status: 500 }
    );
  }
}
