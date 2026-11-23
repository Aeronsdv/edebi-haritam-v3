import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * API rotalarında yönetici yetkisini doğrular.
 * Başarılıysa `{ admin }`, değilse hazır bir hata yanıtı `{ error }` döner.
 */
export async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) } as const;
  }
  const admin = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true, isAdmin: true, name: true },
  });
  if (!admin?.isAdmin) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) } as const;
  }
  return { admin } as const;
}
