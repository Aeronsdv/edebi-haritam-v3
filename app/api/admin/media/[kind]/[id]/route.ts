import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { logAdminAction } from "@/lib/admin-log";

/** Kullanıcının yüklediği sticker veya GIF kaydını siler. */
export async function DELETE(req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { kind, id } = await params;
  try {
    if (kind === "sticker") await prisma.userCustomSticker.delete({ where: { id } });
    else if (kind === "gif") await prisma.userCustomGif.delete({ where: { id } });
    else return NextResponse.json({ error: "Geçersiz tür" }, { status: 400 });
    await logAdminAction(req, { action: "ADMIN_MEDIA_DELETE", entityType: "MEDIA", entityId: id, entityName: kind === "gif" ? "GIF" : "Sticker" });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });
  }
}
