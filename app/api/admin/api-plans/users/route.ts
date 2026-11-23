import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/api-gateway/session";
import { utcDay, utcMonth } from "@/lib/api-gateway/quota";

// Kullanıcı ara: plan, etkin anahtar sayısı ve bu ayki kullanım
export async function GET(request: NextRequest) {
  const { error } = await requireAdminSession();
  if (error) return error;

  const q = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 80);
  const onlyApi = request.nextUrl.searchParams.get("onlyApi") === "1";
  const now = new Date();

  const users = await prisma.user.findMany({
    where: {
      AND: [
        q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { id: q }] } : {},
        onlyApi ? { OR: [{ apiKeys: { some: {} } }, { apiPlanId: { not: null } }] } : {},
      ],
    },
    take: 20,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      apiPlanId: true,
      apiPlanAssignedAt: true,
      _count: { select: { apiKeys: { where: { revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] } } } },
    },
  });

  const ids = users.map((u) => u.id);
  const [dayRows, monthRows] = await Promise.all([
    prisma.apiUsage.groupBy({ by: ["userId"], where: { userId: { in: ids }, day: utcDay(now) }, _sum: { count: true } }),
    prisma.apiUsage.groupBy({ by: ["userId"], where: { userId: { in: ids }, day: { startsWith: utcMonth(now) } }, _sum: { count: true } }),
  ]);
  const dayMap = new Map(dayRows.map((r) => [r.userId, r._sum.count ?? 0]));
  const monthMap = new Map(monthRows.map((r) => [r.userId, r._sum.count ?? 0]));

  return NextResponse.json({
    users: users.map(({ _count, ...u }) => ({
      ...u,
      activeKeys: _count.apiKeys,
      usedToday: dayMap.get(u.id) ?? 0,
      usedThisMonth: monthMap.get(u.id) ?? 0,
    })),
  });
}

// Kullanıcıya plan ata (planId: null → varsayılan plana döner)
export async function PATCH(request: NextRequest) {
  const { error } = await requireAdminSession();
  if (error) return error;

  const body = (await request.json().catch(() => ({}))) as { userId?: unknown; planId?: unknown };
  if (typeof body.userId !== "string") {
    return NextResponse.json({ error: "Kullanıcı belirtilmedi.", code: "VALIDATION" }, { status: 400 });
  }
  const planId = typeof body.planId === "string" && body.planId ? body.planId : null;
  if (planId) {
    const plan = await prisma.apiPlan.findUnique({ where: { id: planId } });
    if (!plan) return NextResponse.json({ error: "Plan bulunamadı.", code: "NOT_FOUND" }, { status: 404 });
  }

  const user = await prisma.user
    .update({
      where: { id: body.userId },
      data: { apiPlanId: planId, apiPlanAssignedAt: planId ? new Date() : null },
      select: { id: true, apiPlanId: true, apiPlanAssignedAt: true },
    })
    .catch(() => null);
  if (!user) return NextResponse.json({ error: "Kullanıcı bulunamadı.", code: "NOT_FOUND" }, { status: 404 });
  return NextResponse.json({ user });
}
