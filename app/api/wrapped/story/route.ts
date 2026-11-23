import { NextRequest, NextResponse } from "next/server";
import { requireBrowserSession } from "@/lib/api-gateway/session";
import { currentYear, getReadingYear, parseYear } from "@/lib/reading";
import { getSiteYear } from "@/lib/wrapped-stats";
import { getWrappedMode, isWrappedOpen } from "@/lib/wrapped";

export const dynamic = "force-dynamic";

// Hikâye modu için kullanıcının yıllık özet verisi: GET /api/wrapped/story?year=2026
// Özet kapalıysa yalnızca adminler (önizleme) alabilir.
export async function GET(request: NextRequest) {
  const auth = await requireBrowserSession();
  if (auth.error) return auth.error;
  const { user } = auth.session;

  const year = parseYear(request.nextUrl.searchParams.get("year") ?? currentYear());
  if (!year) return NextResponse.json({ error: "Geçersiz yıl." }, { status: 400 });
  if (!isWrappedOpen(year, await getWrappedMode()) && !user.isAdmin) {
    return NextResponse.json({ error: "Yıllık özet henüz açılmadı." }, { status: 403 });
  }

  const reading = await getReadingYear(user.id, year);
  const site = await getSiteYear(user.id, year, reading);
  return NextResponse.json({ year, name: user.name ?? null, reading, site }, { headers: { "Cache-Control": "no-store" } });
}
