import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireBrowserSession } from "@/lib/api-gateway/session";
import { getUserPlan, getUserUsage, resetTimes, utcDay } from "@/lib/api-gateway/quota";

const HISTORY_DAYS = 30;

// Plan, kota kullanımı, günlük geçmiş ve son istekler
export async function GET() {
  const { session, error } = await requireBrowserSession();
  if (error) return error;
  const userId = session.user.id;

  const now = new Date();
  const since = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (HISTORY_DAYS - 1));
  const days = Array.from({ length: HISTORY_DAYS }, (_, i) => utcDay(new Date(since + i * 86_400_000)));

  const [plan, usage, rows, perKey, recent, plans, user] = await Promise.all([
    getUserPlan(userId),
    getUserUsage(userId, now),
    prisma.apiUsage.groupBy({ by: ["day"], where: { userId, day: { gte: days[0] } }, _sum: { count: true } }),
    prisma.apiUsage.groupBy({ by: ["apiKeyId"], where: { userId, day: { gte: days[0] } }, _sum: { count: true } }),
    prisma.apiRequestLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        method: true,
        path: true,
        status: true,
        errorCode: true,
        createdAt: true,
        apiKey: { select: { name: true, prefix: true } },
      },
    }),
    prisma.apiPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, slug: true, name: true, description: true, priceMonthly: true, dailyLimit: true, monthlyLimit: true, maxKeys: true, perMinuteLimit: true },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { apiPlanAssignedAt: true } }),
  ]);

  const byDay = new Map(rows.map((r) => [r.day, r._sum.count ?? 0]));
  const { dayResetAt, monthResetAt } = resetTimes(now);

  return NextResponse.json({
    plan: { ...plan, assignedAt: user?.apiPlanAssignedAt ?? null },
    usage: {
      day: { used: usage.dayUsed, limit: plan.dailyLimit, resetAt: dayResetAt },
      month: { used: usage.monthUsed, limit: plan.monthlyLimit, resetAt: monthResetAt },
    },
    history: days.map((day) => ({ day, count: byDay.get(day) ?? 0 })),
    perKey: perKey.map((p) => ({ apiKeyId: p.apiKeyId, count: p._sum.count ?? 0 })),
    recent,
    plans,
  });
}
