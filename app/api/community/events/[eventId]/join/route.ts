import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { progressDailyTask, decrementDailyTask } from "@/lib/daily-tasks";
import { logActivity } from "@/lib/activity-logger";
import { AchievementManager } from "@/lib/achievements/manager";

const EVENT_USER_POINTS = 15;

function getEventStatus(startsAt: Date | string, endsAt?: Date | string | null) {
  const now = Date.now();
  const start = new Date(startsAt).getTime();
  const end = endsAt ? new Date(endsAt).getTime() : start + 2 * 60 * 60 * 1000;

  if (now < start) return "upcoming";
  if (now >= end) return "completed";
  return "ongoing";
}

function serializeEvent(event: any, currentUserId?: string) {
  const { _count, participants, ...rest } = event;
  const participantUsers = Array.isArray(participants)
    ? participants
        .map((participant) =>
          participant.user
            ? {
                ...participant.user,
                joinedAt: participant.joinedAt,
              }
            : null
        )
        .filter(Boolean)
    : [];

  return {
    ...rest,
    participantCount: _count?.participants ?? 0,
    isJoined: currentUserId ? participantUsers.some((user) => user.id === currentUserId) : false,
    participantUsers,
    status: getEventStatus(event.startsAt, event.endsAt),
  };
}

async function getUpdatedEvent(eventId: string) {
  return (prisma as any).communityEvent.findUnique({
    where: { id: eventId },
    include: {
      creator: { select: { id: true, name: true, image: true } },
      participants: {
        include: {
          user: { select: { id: true, name: true, image: true } },
        },
        orderBy: { joinedAt: "asc" },
      },
      _count: { select: { participants: true } },
    },
  });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { eventId } = await params;
    const userId = session.user.id;
    const body = await req.json().catch(() => ({}));
    const action = body.action === "leave" ? "leave" : "join";

    const event = await (prisma as any).communityEvent.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        title: true,
        startsAt: true,
        endsAt: true,
        capacity: true,
      },
    });

    if (!event) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    const eventStatus = getEventStatus(event.startsAt, event.endsAt);

    if (eventStatus !== "upcoming") {
      return NextResponse.json({ error: "Etkinlik başladıktan sonra katılım değiştirilemez." }, { status: 400 });
    }

    let userPointsDelta = 0;

    if (action === "leave") {
      const existing = await (prisma as any).communityEventParticipant.findUnique({
        where: { eventId_userId: { eventId, userId } },
        select: { id: true, userPointsAwarded: true },
      });

      if (existing) {
        userPointsDelta = -existing.userPointsAwarded;

        await prisma.$transaction([
          (prisma as any).communityEventParticipant.delete({
            where: { id: existing.id },
          }),
          prisma.userStat.update({
            where: { id: userId },
            data: {
              communityScore: { decrement: existing.userPointsAwarded },
              score: { decrement: existing.userPointsAwarded },
            },
          }),
        ]);

        // Log the activity
        await logActivity({
          userId,
          action: "USER_EVENT_LEAVE",
          entityType: "EVENT",
          entityId: eventId,
          entityName: event.title,
        });

        // Daily task rollback
        try {
          await decrementDailyTask(userId, "EVENT");
        } catch (err) {
          console.error("Error decrementing daily task EVENT:", err);
        }
      }
    } else {
      const existing = await (prisma as any).communityEventParticipant.findUnique({
        where: { eventId_userId: { eventId, userId } },
        select: { id: true },
      });

      if (!existing) {
        if (event.capacity) {
          const participantCount = await (prisma as any).communityEventParticipant.count({
            where: { eventId },
          });

          if (participantCount >= event.capacity) {
            return NextResponse.json({ error: "Etkinlik kontenjanı dolu." }, { status: 400 });
          }
        }
        userPointsDelta = EVENT_USER_POINTS;

        await prisma.$transaction([
          (prisma as any).communityEventParticipant.create({
            data: {
              eventId,
              userId,
              userPointsAwarded: EVENT_USER_POINTS,
            },
          }),
          prisma.userStat.upsert({
            where: { id: userId },
            update: {
              communityScore: { increment: EVENT_USER_POINTS },
              score: { increment: EVENT_USER_POINTS },
            },
            create: {
              id: userId,
              communityScore: EVENT_USER_POINTS,
              score: EVENT_USER_POINTS,
            },
          }),
        ]);

        // Progress daily task
        try {
          await progressDailyTask(userId, "EVENT");
        } catch (err) {
          console.error("Error progressing daily task EVENT:", err);
        }

        // Log the activity
        await logActivity({
          userId,
          action: "USER_EVENT_JOIN",
          entityType: "EVENT",
          entityId: eventId,
          entityName: event.title,
        });

        // Achievement tracking
        try {
          await AchievementManager.trackEvent(userId, 'JOIN_EVENT');
        } catch (achErr) {
          console.error("Achievement track error for JOIN_EVENT:", achErr);
        }
      }
    }

    const updatedEvent = await getUpdatedEvent(eventId);
    if (!updatedEvent) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      event: serializeEvent(updatedEvent, userId),
      userPointsDelta,
    });
  } catch (error) {
    console.error("Community event join error:", error);
    return NextResponse.json({ error: "Etkinlik katılımı güncellenirken bir hata oluştu." }, { status: 500 });
  }
}
