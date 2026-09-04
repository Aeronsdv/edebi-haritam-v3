import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { simulateRateLimitCheck, getClientIp } from "@/lib/rate-limiter";

export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const pathname = String(body.pathname || "/api/test/ping").trim();
    const method = String(body.method || "GET").toUpperCase();
    const clientIp = String(body.ip || getClientIp(request)).trim();

    const simulation = simulateRateLimitCheck(pathname, method, clientIp);

    return NextResponse.json({
      success: true,
      simulation,
    });
  } catch (error) {
    console.error("[AdminRateLimit Test] Hata:", error);
    return NextResponse.json(
      { error: "Simülasyon çalıştırılırken bir hata oluştu." },
      { status: 500 }
    );
  }
}
