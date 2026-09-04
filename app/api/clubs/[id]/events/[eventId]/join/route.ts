import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-logger";
import { awardClubPointsTx, cancelClubPointsTx } from "@/lib/club-points";
import { Prisma } from "@prisma/client";

const EVENT_USER_POINTS = 5;
const EVENT_CLUB_POINTS = 2.5;

function getEventStatus(
  startsAt: Date | string,
  endsAt?: Date | string | null,
  submissionDeadline?: Date | string | null,
  isSubmissionCall?: boolean
) {
  const now = Date.now();
  const start = new Date(startsAt).getTime();
  const end = endsAt ? new Date(endsAt).getTime() : null;
  const deadline = submissionDeadline ? new Date(submissionDeadline).getTime() : null;

  if (end && now >= end) return "completed";
  if (isSubmissionCall && deadline && now >= deadline) return "completed";
  if (now < start) return "upcoming";

  const effectiveEnd = end || (isSubmissionCall && deadline) || (start + 2 * 60 * 60 * 1000);
  if (now >= effectiveEnd) return "completed";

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
    status: getEventStatus(event.startsAt, event.endsAt, event.submissionDeadline, event.isSubmissionCall),
  };
}

async function getUpdatedEvent(eventId: string, userId: string) {
  return (prisma as any).clubEvent.findUnique({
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

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; eventId: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id, eventId } = await params;
    const userId = session.user.id;
    const body = await req.json().catch(() => ({}));
    const action = body.action === "leave" ? "leave" : "join";

    const event = await (prisma as any).clubEvent.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        title: true,
        clubId: true,
        startsAt: true,
        endsAt: true,
        capacity: true,
        club: { select: { ownerId: true, vicePresidentId: true, isActive: true } },
      },
    });

    if (!event || event.clubId !== id || !event.club?.isActive) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId } },
      select: { id: true, role: true },
    });

    const role =
      event.club.ownerId === userId
        ? "PRESIDENT"
        : event.club.vicePresidentId === userId
          ? "VICE_PRESIDENT"
          : membership?.role;

    if (!role) {
      return NextResponse.json({ error: "Etkinliğe katılmak için kulüp üyesi olmalısınız." }, { status: 403 });
    }

    const eventStatus = getEventStatus(event.startsAt, event.endsAt);

    if (eventStatus !== "upcoming") {
      return NextResponse.json({ error: "Etkinlik başladıktan sonra katılım değiştirilemez." }, { status: 400 });
    }

    let userPointsDelta = 0;
    let clubPointsDelta = 0;

    if (action === "leave") {
      const existing = await prisma.clubEventParticipant.findUnique({
        where: { eventId_userId: { eventId, userId } },
        select: { id: true, userPointsAwarded: true, clubPointsAwarded: true },
      });

      if (existing) {
        userPointsDelta = -existing.userPointsAwarded;
        clubPointsDelta = -existing.clubPointsAwarded;

        await prisma.$transaction(async (tx) => {
          await tx.clubEventParticipant.delete({
            where: { id: existing.id },
          });

          // Cancel the ledger entry if exists
          const ledger = await tx.clubPointLedger.findUnique({
            where: { sourceKey: `event_rsvp_${eventId}_${userId}` }
          });
          if (ledger && !ledger.isCancelled) {
            await cancelClubPointsTx(tx, ledger.id, "Etkinlik katılımından ayrıldı");
          }
        });

        // Log the activity
        await logActivity({
          userId,
          action: "USER_EVENT_LEAVE",
          entityType: "EVENT",
          entityId: eventId,
          entityName: event.title,
        });
      }
    } else {
      const existing = await prisma.clubEventParticipant.findUnique({
        where: { eventId_userId: { eventId, userId } },
        select: { id: true },
      });

      if (!existing) {
        if (event.capacity) {
          const participantCount = await prisma.clubEventParticipant.count({
            where: { eventId },
          });

          if (participantCount >= event.capacity) {
            return NextResponse.json({ error: "Etkinlik kontenjanı dolu." }, { status: 400 });
          }
        }
        userPointsDelta = EVENT_USER_POINTS;
        clubPointsDelta = EVENT_CLUB_POINTS;

        await prisma.$transaction(async (tx) => {
          if (event.capacity) {
            const freshParticipantCount = await tx.clubEventParticipant.count({ where: { eventId } });
            if (freshParticipantCount >= event.capacity) throw new Error("EVENT_CAPACITY_FULL");
          }

          await tx.clubEventParticipant.create({
            data: {
              eventId,
              userId,
              userPointsAwarded: EVENT_USER_POINTS,
              clubPointsAwarded: EVENT_CLUB_POINTS,
            },
          });

          await awardClubPointsTx(tx, {
            clubId: id,
            userId,
            points: EVENT_USER_POINTS,
            clubPoints: EVENT_CLUB_POINTS,
            source: "EVENT_ATTENDANCE",
            reason: `Etkinlik Katılımı: ${event.title}`,
            sourceKey: `event_rsvp_${eventId}_${userId}`
          });
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

        // Log the activity
        await logActivity({
          userId,
          action: "USER_EVENT_JOIN",
          entityType: "EVENT",
          entityId: eventId,
          entityName: event.title,
        });
      }
    }

    const updatedEvent = await getUpdatedEvent(eventId, userId);
    if (!updatedEvent) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    return NextResponse.json({ success: true, event: serializeEvent(updatedEvent, userId), userPointsDelta, clubPointsDelta });
  } catch (error) {
    console.error("Club event join error:", error);
    if (error instanceof Error && error.message === "EVENT_CAPACITY_FULL") {
      return NextResponse.json({ error: "Etkinlik kontenjanı dolu." }, { status: 409 });
    }
    return NextResponse.json({ error: "Etkinlik katılımı güncellenirken bir hata oluştu." }, { status: 500 });
  }
}
