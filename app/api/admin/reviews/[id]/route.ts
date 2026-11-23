import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { logAdminAction } from "@/lib/admin-log";

/** Profil yorumunu (UserReview) siler. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  try {
    const review = await prisma.userReview.delete({ where: { id }, include: { reviewer: { select: { name: true } }, user: { select: { name: true } } } });
    await logAdminAction(req, { action: "ADMIN_REVIEW_DELETE", entityType: "REVIEW", entityId: id, entityName: `${review.reviewer.name ?? "?"} → ${review.user.name ?? "?"}`, metadata: { content: review.content.slice(0, 200), rating: review.rating } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Yorum bulunamadı" }, { status: 404 });
  }
}
