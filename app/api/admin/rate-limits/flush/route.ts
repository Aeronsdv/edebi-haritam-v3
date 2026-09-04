import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clearRateLimitStore, getRateLimitStats } from "@/lib/rate-limiter";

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

    const previousStats = getRateLimitStats();
    clearRateLimitStore();
    const stats = getRateLimitStats();

    return NextResponse.json({
      success: true,
      message: "Hız sınırı bellek havuzu (tüm geçici IP sayaçları) başarıyla temizlendi.",
      flushedKeysCount: previousStats.activeTrackedKeys,
      stats,
    });
  } catch (error) {
    console.error("[AdminRateLimit Flush] Hata:", error);
    return NextResponse.json(
      { error: "Bellek havuzu temizlenirken hata oluştu." },
      { status: 500 }
    );
  }
}
