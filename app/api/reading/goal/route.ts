import { NextRequest, NextResponse } from "next/server";
import { requireBrowserSession } from "@/lib/api-gateway/session";
import { prisma } from "@/lib/prisma";
import { parseYear } from "@/lib/reading";

// Yıllık hedefi kaydet/güncelle: PUT { year, target }  —  target 0 ise hedef kaldırılır.
export async function PUT(request: NextRequest) {
  const auth = await requireBrowserSession();
  if (auth.error) return auth.error;
  const userId = auth.session.user.id;

  const body = (await request.json().catch(() => ({}))) as { year?: unknown; target?: unknown };
  const year = parseYear(body.year);
  const target = Number(body.target);
  if (!year) return NextResponse.json({ error: "Geçersiz yıl." }, { status: 400 });
  if (!Number.isInteger(target) || target < 0 || target > 1000) {
    return NextResponse.json({ error: "Hedef 1 ile 1000 kitap arasında olmalı." }, { status: 400 });
  }

  if (target === 0) {
    await prisma.readingGoal.deleteMany({ where: { userId, year } });
    return NextResponse.json({ year, target: null });
  }
  const goal = await prisma.readingGoal.upsert({
    where: { userId_year: { userId, year } },
    create: { userId, year, target },
    update: { target },
    select: { year: true, target: true },
  });
  return NextResponse.json(goal);
}
