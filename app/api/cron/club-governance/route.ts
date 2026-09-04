import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditClubGovernance } from "@/lib/club-governance";

export async function GET(req: NextRequest) {
  return handleAudit(req, false);
}

export async function POST(req: NextRequest) {
  return handleAudit(req, true);
}

async function handleAudit(req: NextRequest, allowAdminSession: boolean) {
  try {
    // 1. Authorization: check CRON_SECRET or Admin Session
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;
    const isSecretValid = !!cronSecret && authHeader === `Bearer ${cronSecret}`;

    if (!isSecretValid) {
      if (!allowAdminSession) {
        return NextResponse.json({ error: "Geçerli cron yetkilendirmesi gerekli." }, { status: 401 });
      }

      const session = await getServerSession(authOptions);
      if (!session?.user?.id) {
        return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
      }
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { isAdmin: true }
      });
      if (!user?.isAdmin) {
        return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
      }
    }

    // 2. Fetch all active clubs
    const clubs = await prisma.club.findMany({
      where: { isActive: true },
      select: { id: true, name: true, createdAt: true }
    });

    const results: any[] = [];

    for (const club of clubs) {
      try {
        const auditResult = await auditClubGovernance(club.id);
        results.push({
          clubId: club.id,
          name: club.name,
          ...auditResult
        });
      } catch (err: any) {
        results.push({
          clubId: club.id,
          name: club.name,
          status: "ERROR",
          error: err.message
        });
      }
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      totalClubs: clubs.length,
      audits: results
    });
  } catch (error: any) {
    console.error("Cron governance audit error:", error);
    return NextResponse.json({ error: error.message || "Denetim sırasında hata oluştu." }, { status: 500 });
  }
}
