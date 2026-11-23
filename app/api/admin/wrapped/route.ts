import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/api-gateway/session";
import { prisma } from "@/lib/prisma";
import { currentYear } from "@/lib/reading";
import { getWrappedStatus, setWrappedMode, type WrappedMode } from "@/lib/wrapped";

async function summary() {
  const year = currentYear();
  const range = { gte: new Date(year, 0, 1), lt: new Date(year + 1, 0, 1) };
  const [status, readers, books, goals] = await Promise.all([
    getWrappedStatus(),
    prisma.readingLog.groupBy({ by: ["userId"], where: { finishedAt: range } }).then((r) => r.length),
    prisma.readingLog.count({ where: { finishedAt: range } }),
    prisma.readingGoal.count({ where: { year } }),
  ]);
  return { ...status, readers, books, goals };
}

// Yıllık okuma özeti ayarı: GET durum, PUT { mode: "auto" | "on" | "off" }
export async function GET() {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;
  return NextResponse.json(await summary());
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;
  const body = (await request.json().catch(() => ({}))) as { mode?: unknown };
  if (!["auto", "on", "off"].includes(body.mode as string)) {
    return NextResponse.json({ error: 'mode "auto", "on" veya "off" olmalı.' }, { status: 400 });
  }
  await setWrappedMode(body.mode as WrappedMode, auth.session.user.id);
  return NextResponse.json(await summary());
}
