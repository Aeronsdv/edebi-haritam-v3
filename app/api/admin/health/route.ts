import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/api-gateway/session";
import { runServerChecks } from "@/lib/health/server-checks";

export const dynamic = "force-dynamic";

// Admin sağlık kontrolü: sunucu tarafı denetimleri çalıştırır (veri değiştirmez).
export async function GET() {
  const authCheck = await requireAdminSession();
  if (authCheck.error) return authCheck.error;

  const startedAt = Date.now();
  const checks = await runServerChecks();
  return NextResponse.json(
    { checks, ranAt: new Date().toISOString(), durationMs: Date.now() - startedAt },
    { headers: { "Cache-Control": "no-store" } }
  );
}
