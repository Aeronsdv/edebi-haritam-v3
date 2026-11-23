import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { logAdminAction } from "@/lib/admin-log";

/** Etiketi yeniden adlandırır. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim().replace(/^#/, "").toLocaleLowerCase("tr") : "";
  if (!name || name.length > 50) {
    return NextResponse.json({ error: "Geçerli bir etiket adı girin (en fazla 50 karakter)" }, { status: 400 });
  }
  const clash = await prisma.communityTag.findUnique({ where: { name } });
  if (clash && clash.id !== id) {
    return NextResponse.json({ error: "Bu adda bir etiket zaten var" }, { status: 409 });
  }
  const before = await prisma.communityTag.findUnique({ where: { id }, select: { name: true } });
  const tag = await prisma.communityTag.update({ where: { id }, data: { name } });
  await logAdminAction(req, { action: "ADMIN_TAG_EDIT", entityType: "TAG", entityId: id, entityName: `#${before?.name} → #${name}` });
  return NextResponse.json(tag);
}

/** Etiketi ve gönderilerle olan bağlantılarını siler. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  try {
    const tag = await prisma.communityTag.findUnique({ where: { id }, select: { name: true } });
    await prisma.$transaction([
      prisma.communityPostTagMap.deleteMany({ where: { tagId: id } }),
      prisma.communityTag.delete({ where: { id } }),
    ]);
    await logAdminAction(req, { action: "ADMIN_TAG_DELETE", entityType: "TAG", entityId: id, entityName: tag ? `#${tag.name}` : id });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Etiket bulunamadı" }, { status: 404 });
  }
}
