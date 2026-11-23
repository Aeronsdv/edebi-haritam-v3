import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/api-gateway/session";
import { getDefaultPlan, utcDay, utcMonth } from "@/lib/api-gateway/quota";
import { parsePlanInput, type PlanInput } from "@/lib/api-gateway/plans";

// Planlar + kullanıcı sayıları + genel kullanım özeti
export async function GET() {
  const { error } = await requireAdminSession();
  if (error) return error;

  const now = new Date();
  const day = utcDay(now);
  const month = utcMonth(now);

  const [plans, defaultPlan, unassigned, dayAgg, monthAgg, activeKeys, topUsers, recentDenied] = await Promise.all([
    prisma.apiPlan.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { users: true } } } }),
    getDefaultPlan(),
    prisma.user.count({ where: { apiPlanId: null } }),
    prisma.apiUsage.aggregate({ where: { day }, _sum: { count: true } }),
    prisma.apiUsage.aggregate({ where: { day: { startsWith: month } }, _sum: { count: true } }),
    prisma.apiKey.count({ where: { revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] } }),
    prisma.apiUsage.groupBy({
      by: ["userId"],
      where: { day: { startsWith: month } },
      _sum: { count: true },
      orderBy: { _sum: { count: "desc" } },
      take: 5,
    }),
    prisma.apiRequestLog.findMany({
      where: { status: { gte: 400 } },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: { id: true, method: true, path: true, status: true, errorCode: true, createdAt: true, user: { select: { id: true, name: true } } },
    }),
  ]);

  const topUserRecords = await prisma.user.findMany({
    where: { id: { in: topUsers.map((t) => t.userId) } },
    select: { id: true, name: true, image: true, apiPlan: { select: { name: true } } },
  });

  return NextResponse.json({
    plans: plans.map(({ _count, ...p }) => ({
      ...p,
      userCount: _count.users + (defaultPlan?.id === p.id ? unassigned : 0),
    })),
    stats: {
      requestsToday: dayAgg._sum.count ?? 0,
      requestsThisMonth: monthAgg._sum.count ?? 0,
      activeKeys,
    },
    topUsers: topUsers.map((t) => ({
      user: topUserRecords.find((u) => u.id === t.userId) ?? { id: t.userId, name: null, image: null, apiPlan: null },
      count: t._sum.count ?? 0,
    })),
    recentDenied,
  });
}

// Yeni plan oluştur
export async function POST(request: NextRequest) {
  const { error } = await requireAdminSession();
  if (error) return error;

  const body = (await request.json().catch(() => ({}))) as PlanInput;
  const parsed = parsePlanInput(body, false);
  if (parsed.data === null) return NextResponse.json({ error: parsed.error, code: "VALIDATION" }, { status: 400 });

  const exists = await prisma.apiPlan.findUnique({ where: { slug: parsed.data.slug as string } });
  if (exists) return NextResponse.json({ error: "Bu kısa ada sahip bir plan zaten var.", code: "CONFLICT" }, { status: 409 });

  const plan = await prisma.$transaction(async (tx) => {
    if (parsed.data.isDefault) await tx.apiPlan.updateMany({ data: { isDefault: false } });
    return tx.apiPlan.create({ data: parsed.data as Parameters<typeof tx.apiPlan.create>[0]["data"] });
  });
  return NextResponse.json({ plan }, { status: 201 });
}
