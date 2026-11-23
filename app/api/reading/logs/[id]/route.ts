import { NextResponse } from "next/server";
import { requireBrowserSession } from "@/lib/api-gateway/session";
import { prisma } from "@/lib/prisma";

// Kendi okuma kaydını sil: DELETE /api/reading/logs/[id]
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireBrowserSession();
  if (auth.error) return auth.error;
  const { id } = await context.params;

  const { count } = await prisma.readingLog.deleteMany({ where: { id, userId: auth.session.user.id } });
  if (!count) return NextResponse.json({ error: "Kayıt bulunamadı." }, { status: 404 });
  return NextResponse.json({ success: true });
}
