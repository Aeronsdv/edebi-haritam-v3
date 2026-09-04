import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { performAtomicHandover } from "@/lib/club-governance";

async function verifyAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { authorized: false, error: "Giriş yapmalısınız." };

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true }
  });

  if (!user?.isAdmin) return { authorized: false, error: "Yetkisiz işlem." };
  return { authorized: true, userId: session.user.id };
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const { action, caseId, newPresidentId, extendDays, notes } = body;

    const club = await prisma.club.findUnique({
      where: { id }
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    // Action 1: DISMISS CASE
    if (action === "DISMISS" && caseId) {
      const dismissed = await prisma.clubGovernanceCase.update({
        where: { id: caseId },
        data: {
          status: "DISMISSED",
          resolvedAt: new Date(),
          summary: notes ? `Admin tarafından kapatıldı: ${notes}` : "Admin tarafından kapatıldı."
        }
      });
      return NextResponse.json({ success: true, case: dismissed });
    }

    // Action 2: EXTEND DEADLINE
    if (action === "EXTEND" && caseId) {
      const days = extendDays ? parseInt(extendDays, 10) : 14;
      const currentCase = await prisma.clubGovernanceCase.findUnique({ where: { id: caseId } });
      if (!currentCase) return NextResponse.json({ error: "Süreç bulunamadı." }, { status: 404 });

      const newDeadline = new Date(new Date(currentCase.deadlineAt).getTime() + days * 24 * 60 * 60 * 1000);
      const extended = await prisma.clubGovernanceCase.update({
        where: { id: caseId },
        data: {
          deadlineAt: newDeadline,
          summary: `${currentCase.summary || ""} [Admin +${days} gün uzattı]`
        }
      });
      return NextResponse.json({ success: true, case: extended });
    }

    // Action 3: FORCE HANDOVER
    if (action === "FORCE_HANDOVER" && newPresidentId) {
      const result = await performAtomicHandover({
        clubId: id,
        newPresidentId,
        transitionReason: "MANUAL_APPOINTMENT",
        caseId: caseId || null
      });
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
  } catch (error: any) {
    console.error("Admin club governance action error:", error);
    return NextResponse.json({ error: error.message || "İşlem gerçekleştirilemedi." }, { status: 500 });
  }
}
