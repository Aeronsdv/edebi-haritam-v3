import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { getLevelInfo } from "@/lib/level";
import { prisma } from "@/lib/prisma";

type RankItem = {
  userId: string;
  name: string;
  image: string | null;
  points: number;
};

type OverallItem = RankItem & {
  level: number;
};

const PERIOD_ACTIONS = [
  "ADMIN_ARTIST_EDIT",
  "ADMIN_BOOK_EDIT",
  "ADMIN_ARTIST_EDIT_APPROVE",
  "ADMIN_ARTIST_EDIT_REJECT",
  "ADMIN_BOOK_EDIT_APPROVE",
  "ADMIN_BOOK_EDIT_REJECT",
] as const;

function normalizeName(name: string | null | undefined) {
  return name?.trim() || "İsimsiz Kullanıcı";
}

function toDateStart(source: Date) {
  const d = new Date(source);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getGoal(totalPoints: number) {
  const GOAL_STEP = 250;
  const current = Math.max(0, Math.floor(totalPoints));
  const nextGoal = Math.max(GOAL_STEP, Math.ceil((current + 1) / GOAL_STEP) * GOAL_STEP);
  const progressPercent = Math.min(100, Math.round((current / nextGoal) * 100));

  return {
    current,
    nextGoal,
    remaining: Math.max(0, nextGoal - current),
    progressPercent,
  };
}

function rankByPoints(map: Map<string, number>, users: Map<string, { name: string; image: string | null }>, limit = 10) {
  return Array.from(map.entries())
    .filter(([, points]) => points > 0)
    .map(([userId, points]) => {
      const info = users.get(userId);
      return {
        userId,
        name: normalizeName(info?.name),
        image: info?.image ?? null,
        points,
      } satisfies RankItem;
    })
    .sort((a, b) => b.points - a.points)
    .slice(0, limit);
}

function getPeriodRanks(
  from: Date,
  achievements: Array<{ userId: string; unlockedAt: Date; achievement: { points: number } }>,
  activities: Array<{ userId: string; createdAt: Date; action: string; metadata: unknown }>,
  users: Map<string, { name: string; image: string | null }>
) {
  const scoreMap = new Map<string, number>();

  for (const item of achievements) {
    if (item.unlockedAt < from) continue;
    scoreMap.set(item.userId, (scoreMap.get(item.userId) ?? 0) + item.achievement.points);
  }

  for (const activity of activities) {
    if (activity.createdAt < from) continue;

    let delta = 0;
    if (activity.action === "ADMIN_ARTIST_EDIT" || activity.action === "ADMIN_BOOK_EDIT") {
      delta = 5;
    } else {
      const metadata = activity.metadata as { pointsAdded?: unknown } | null;
      if (typeof metadata?.pointsAdded === "number" && Number.isFinite(metadata.pointsAdded)) {
        delta = metadata.pointsAdded;
      }
    }

    if (delta === 0) continue;
    scoreMap.set(activity.userId, (scoreMap.get(activity.userId) ?? 0) + delta);
  }

  return rankByPoints(scoreMap, users, 10);
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    const now = new Date();
    const dayStart = toDateStart(now);
    const weekStart = new Date(dayStart);
    weekStart.setDate(weekStart.getDate() - 6);
    const monthStart = new Date(dayStart);
    monthStart.setDate(monthStart.getDate() - 29);

    const [userStats, recentAchievements, recentActivities, sessionUser] = await Promise.all([
      prisma.userStat.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
        },
      }),
      prisma.userAchievement.findMany({
        where: {
          unlockedAt: { gte: monthStart },
        },
        select: {
          userId: true,
          unlockedAt: true,
          achievement: {
            select: {
              points: true,
            },
          },
        },
      }),
      prisma.activityLog.findMany({
        where: {
          createdAt: { gte: monthStart },
          action: { in: [...PERIOD_ACTIONS] },
        },
        select: {
          userId: true,
          createdAt: true,
          action: true,
          metadata: true,
        },
      }),
      session?.user?.id
        ? prisma.userStat.findUnique({
            where: { id: session.user.id },
            select: {
              score: true,
              achievementScore: true,
            },
          })
        : null,
    ]);

    const usersById = new Map<string, { name: string; image: string | null }>();
    for (const stat of userStats) {
      usersById.set(stat.id, {
        name: normalizeName(stat.user?.name),
        image: stat.user?.image ?? null,
      });
    }

    const fallbackIds = new Set<string>();
    for (const item of recentAchievements) fallbackIds.add(item.userId);
    for (const item of recentActivities) fallbackIds.add(item.userId);

    const missingIds = Array.from(fallbackIds).filter((id) => !usersById.has(id));
    if (missingIds.length > 0) {
      const missingUsers = await prisma.user.findMany({
        where: { id: { in: missingIds } },
        select: { id: true, name: true, image: true },
      });

      for (const user of missingUsers) {
        usersById.set(user.id, {
          name: normalizeName(user.name),
          image: user.image ?? null,
        });
      }
    }

    const overall: OverallItem[] = userStats
      .map((stat) => {
        const totalPoints = (stat.score || 0) + (stat.achievementScore || 0);
        return {
          userId: stat.id,
          name: normalizeName(stat.user?.name),
          image: stat.user?.image ?? null,
          points: totalPoints,
          level: getLevelInfo(totalPoints).level,
        } satisfies OverallItem;
      })
      .sort((a, b) => b.points - a.points)
      .slice(0, 25);

    const daily = getPeriodRanks(dayStart, recentAchievements, recentActivities, usersById);
    const weekly = getPeriodRanks(weekStart, recentAchievements, recentActivities, usersById);
    const monthly = getPeriodRanks(monthStart, recentAchievements, recentActivities, usersById);

    const myTotal = (sessionUser?.score || 0) + (sessionUser?.achievementScore || 0);

    return NextResponse.json({
      success: true,
      data: {
        overall,
        periods: {
          daily,
          weekly,
          monthly,
        },
        myGoal: getGoal(myTotal),
      },
    });
  } catch (error) {
    console.error("Leaderboard GET error:", error);
    return NextResponse.json(
      { error: "Liderlik tablosu alınırken bir hata oluştu" },
      { status: 500 }
    );
  }
}
