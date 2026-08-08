import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { createNotificationsForUsers } from "@/lib/notifications";
import { logActivity } from "@/lib/activity-logger";

function getEventStatus(startsAt: Date | string, endsAt?: Date | string | null) {
  const now = Date.now();
  const start = new Date(startsAt).getTime();
  const end = endsAt ? new Date(endsAt).getTime() : start + 2 * 60 * 60 * 1000;

  if (now < start) return "upcoming";
  if (now >= end) return "completed";
  return "ongoing";
}

// GET /api/admin/events/[eventId] - Get single event details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { isAdmin: true },
    });
    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { eventId } = await params;

    // Try finding in ClubEvent
    let event = await (prisma as any).clubEvent.findUnique({
      where: { id: eventId },
      include: {
        club: { select: { id: true, name: true } },
        creator: { select: { id: true, name: true, image: true } },
        participants: {
          include: {
            user: { select: { id: true, name: true, image: true } },
          },
        },
        _count: { select: { participants: true } },
      },
    });

    if (event) {
      return NextResponse.json({ ...event, source: "club" });
    }

    // Try finding in CommunityEvent
    event = await (prisma as any).communityEvent.findUnique({
      where: { id: eventId },
      include: {
        creator: { select: { id: true, name: true, image: true } },
        participants: {
          include: {
            user: { select: { id: true, name: true, image: true } },
          },
        },
        _count: { select: { participants: true } },
      },
    });

    if (event) {
      return NextResponse.json({ ...event, source: "community" });
    }

    return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
  } catch (error) {
    console.error("Admin event GET error:", error);
    return NextResponse.json({ error: "Etkinlik yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

// PUT /api/admin/events/[eventId] - Edit event details (Admin)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, isAdmin: true },
    });
    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { eventId } = await params;
    const body = await request.json();

    // Check if it's a ClubEvent or CommunityEvent
    const isClubEvent = await (prisma as any).clubEvent.findUnique({
      where: { id: eventId },
      select: { id: true },
    });

    const isCommunityEvent = !isClubEvent && await (prisma as any).communityEvent.findUnique({
      where: { id: eventId },
      select: { id: true },
    });

    if (!isClubEvent && !isCommunityEvent) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const type = typeof body.type === "string" && body.type.trim() ? body.type.trim() : "Okuma Kulübü";
    const locationType = body.locationType === "physical" ? "physical" : "online";
    const location = typeof body.location === "string" ? body.location.trim() : "";
    const capacity = body.capacity === "" || body.capacity === null || body.capacity === undefined ? null : Number(body.capacity);
    const startsAt = new Date(body.startsAt);
    const endsAt = body.endsAt ? new Date(body.endsAt) : null;

    if (title.length < 3 || title.length > 120) {
      return NextResponse.json({ error: "Etkinlik adı 3-120 karakter arasında olmalı." }, { status: 400 });
    }

    if (Number.isNaN(startsAt.getTime())) {
      return NextResponse.json({ error: "Geçerli bir başlangıç tarihi seçmelisiniz." }, { status: 400 });
    }

    if (endsAt && (Number.isNaN(endsAt.getTime()) || endsAt <= startsAt)) {
      return NextResponse.json({ error: "Bitiş tarihi başlangıçtan sonra olmalı." }, { status: 400 });
    }

    if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000)) {
      return NextResponse.json({ error: "Kontenjan 1-10000 arasında olmalı." }, { status: 400 });
    }

    if (capacity !== null) {
      const participantCount = isClubEvent
        ? await (prisma as any).clubEventParticipant.count({ where: { eventId } })
        : await (prisma as any).communityEventParticipant.count({ where: { eventId } });

      if (capacity < participantCount) {
        return NextResponse.json({ error: `Kontenjan mevcut katılımcı sayısından düşük olamaz (${participantCount}).` }, { status: 400 });
      }
    }

    let updatedEvent;
    if (isClubEvent) {
      updatedEvent = await (prisma as any).clubEvent.update({
        where: { id: eventId },
        data: {
          title,
          description: description || null,
          type,
          startsAt,
          endsAt,
          locationType,
          location: location || null,
          capacity,
        },
      });
    } else {
      updatedEvent = await (prisma as any).communityEvent.update({
        where: { id: eventId },
        data: {
          title,
          description: description || null,
          type,
          startsAt,
          endsAt,
          locationType,
          location: location || null,
          capacity,
        },
      });
    }

    // Log the activity
    await logActivity({
      userId: user.id,
      action: "ADMIN_EVENT_EDIT",
      entityType: "EVENT",
      entityId: eventId,
      entityName: updatedEvent.title,
    });

    return NextResponse.json(updatedEvent);
  } catch (error) {
    console.error("Admin event PUT error:", error);
    return NextResponse.json({ error: "Etkinlik güncellenirken bir hata oluştu." }, { status: 500 });
  }
}

// DELETE /api/admin/events/[eventId] - Cancel/Delete event (Admin)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, isAdmin: true },
    });
    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { eventId } = await params;

    // Check ClubEvent
    const existingClubEvent = await (prisma as any).clubEvent.findUnique({
      where: { id: eventId },
      select: { id: true, clubId: true, title: true },
    });

    if (existingClubEvent) {
      const participants = await (prisma as any).clubEventParticipant.findMany({
        where: { eventId },
        select: { userId: true, userPointsAwarded: true, clubPointsAwarded: true },
      });
      const clubPointsToRemove = participants.reduce((total: number, participant: any) => total + participant.clubPointsAwarded, 0);

      await prisma.$transaction([
        ...participants
          .filter((participant: any) => participant.userPointsAwarded > 0)
          .map((participant: any) =>
            prisma.clubMember.updateMany({
              where: { clubId: existingClubEvent.clubId, userId: participant.userId },
              data: { points: { decrement: participant.userPointsAwarded } },
            })
          ),
        ...(clubPointsToRemove > 0
          ? [
              prisma.club.update({
                where: { id: existingClubEvent.clubId },
                data: { points: { decrement: clubPointsToRemove } },
              }),
            ]
          : []),
        (prisma as any).clubEvent.delete({
          where: { id: eventId },
        }),
      ]);

      // Send notifications to participants
      const notifiedUserIds = participants
        .map((p: any) => p.userId)
        .filter((uid: string) => uid !== user.id);

      if (notifiedUserIds.length > 0) {
        await createNotificationsForUsers({
          userIds: notifiedUserIds,
          title: `Etkinlik iptal edildi: ${existingClubEvent.title}`,
          message: "Katıldığın bir kulüp etkinliği yönetici tarafından iptal edildi.",
          url: `/topluluk/kuluplerim/${existingClubEvent.clubId}`
        });
      }

      // Log the activity
      await logActivity({
        userId: user.id,
        action: "ADMIN_EVENT_DELETE",
        entityType: "EVENT",
        entityId: eventId,
        entityName: existingClubEvent.title,
      });

      return NextResponse.json({ success: true });
    }

    // Check CommunityEvent
    const existingCommunityEvent = await (prisma as any).communityEvent.findUnique({
      where: { id: eventId },
      select: { id: true, title: true },
    });

    if (existingCommunityEvent) {
      const participants = await (prisma as any).communityEventParticipant.findMany({
        where: { eventId },
        select: { userId: true, userPointsAwarded: true },
      });

      await prisma.$transaction([
        ...participants
          .filter((participant: any) => participant.userPointsAwarded > 0)
          .map((participant: any) =>
            prisma.userStat.update({
              where: { id: participant.userId },
              data: {
                communityScore: { decrement: participant.userPointsAwarded },
                score: { decrement: participant.userPointsAwarded },
              },
            })
          ),
        (prisma as any).communityEvent.delete({
          where: { id: eventId },
        }),
      ]);

      // Send notifications to participants
      const notifiedUserIds = participants
        .map((p: any) => p.userId)
        .filter((uid: string) => uid !== user.id);

      if (notifiedUserIds.length > 0) {
        await createNotificationsForUsers({
          userIds: notifiedUserIds,
          title: `Etkinlik iptal edildi: ${existingCommunityEvent.title}`,
          message: "Katıldığın bir topluluk etkinliği yönetici tarafından iptal edildi.",
          url: `/topluluk`
        });
      }

      // Log the activity
      await logActivity({
        userId: user.id,
        action: "ADMIN_EVENT_DELETE",
        entityType: "EVENT",
        entityId: eventId,
        entityName: existingCommunityEvent.title,
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
  } catch (error) {
    console.error("Admin event DELETE error:", error);
    return NextResponse.json({ error: "Etkinlik silinirken bir hata oluştu." }, { status: 500 });
  }
}
