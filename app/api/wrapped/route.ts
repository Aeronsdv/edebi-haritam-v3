import { NextResponse } from "next/server";
import { getWrappedStatus } from "@/lib/wrapped";

export const dynamic = "force-dynamic";

// Bu yılın okuma özeti açık mı? (duyuru bildirimi ve okuma sayfası için)
export async function GET() {
  const { year, open, opensOn } = await getWrappedStatus();
  return NextResponse.json({ year, open, opensOn }, { headers: { "Cache-Control": "no-store" } });
}
