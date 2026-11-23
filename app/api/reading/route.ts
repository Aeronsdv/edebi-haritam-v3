import { NextRequest, NextResponse } from "next/server";
import { requireBrowserSession } from "@/lib/api-gateway/session";
import { prisma } from "@/lib/prisma";
import { currentYear, getReadingYear, parseYear } from "@/lib/reading";

// Okuma hedefi, okunanlar ve yıl istatistikleri: GET /api/reading?year=2026
// ?bookId=… verilirse yalnızca o eserin bu yıl okunup okunmadığı döner (eser sayfasındaki buton için).
export async function GET(request: NextRequest) {
  const auth = await requireBrowserSession();
  if (auth.error) return auth.error;
  const userId = auth.session.user.id;
  const { searchParams } = request.nextUrl;

  const bookId = searchParams.get("bookId");
  if (bookId) {
    const year = currentYear();
    const log = await prisma.readingLog.findFirst({
      where: { userId, bookId, finishedAt: { gte: new Date(year, 0, 1), lt: new Date(year + 1, 0, 1) } },
      select: { id: true, finishedAt: true },
    });
    return NextResponse.json({ read: !!log, logId: log?.id ?? null, finishedAt: log?.finishedAt ?? null });
  }

  const year = parseYear(searchParams.get("year") ?? currentYear());
  if (!year) return NextResponse.json({ error: "Geçersiz yıl." }, { status: 400 });
  return NextResponse.json(await getReadingYear(userId, year));
}
