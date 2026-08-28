import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-logger";
import { notifyCommunityEventStarted } from "@/lib/notifications";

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

async function getEventForResponse(eventId: string) {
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

async function checkAdminStatus(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isAdmin: true },
  });
  return !!user?.isAdmin;
}

export async function PUT(req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { eventId } = await params;
    const userId = session.user.id;
    const isAdmin = await checkAdminStatus(userId);

    if (!isAdmin) {
      return NextResponse.json({ error: "Bu işlem için yönetici olmalısınız." }, { status: 403 });
    }

    const event = await (prisma as any).communityEvent.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    if (getEventStatus(event.startsAt, event.endsAt) === "completed") {
      return NextResponse.json({ error: "Tamamlanmış etkinlikler düzenlenemez." }, { status: 400 });
    }

    const body = await req.json();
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
      const participantCount = await (prisma as any).communityEventParticipant.count({
        where: { eventId },
      });

      if (capacity < participantCount) {
        return NextResponse.json({ error: `Kontenjan mevcut katılımcı sayısından düşük olamaz (${participantCount}).` }, { status: 400 });
      }
    }

    await (prisma as any).communityEvent.update({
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

    const updated = await getEventForResponse(eventId);
    if (!updated) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    // Log the activity
    await logActivity({
      userId,
      action: "ADMIN_EVENT_EDIT",
      entityType: "EVENT",
      entityId: eventId,
      entityName: title,
    });

    return NextResponse.json({ success: true, event: serializeEvent(updated, userId) });
  } catch (error) {
    console.error("Community event PUT error:", error);
    return NextResponse.json({ error: "Etkinlik güncellenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { eventId } = await params;
    const userId = session.user.id;
    const isAdmin = await checkAdminStatus(userId);

    if (!isAdmin) {
      return NextResponse.json({ error: "Bu işlem için yönetici olmalısınız." }, { status: 403 });
    }

    const event = await (prisma as any).communityEvent.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    let body: any = {};
    try {
      body = await req.json();
    } catch {
      // Body can be empty
    }

    const action = body?.action === "start" ? "start" : "finish";

    if (action === "start") {
      const currentStatus = getEventStatus(event.startsAt, event.endsAt);
      if (currentStatus === "completed") {
        return NextResponse.json({ error: "Tamamlanmış etkinlikler başlatılamaz." }, { status: 400 });
      }

      const now = new Date();
      let durationMs = 2 * 60 * 60 * 1000;
      if (event.endsAt && event.startsAt) {
        const originalDiff = new Date(event.endsAt).getTime() - new Date(event.startsAt).getTime();
        if (originalDiff > 0) durationMs = originalDiff;
      }
      const newEndsAt = new Date(now.getTime() + durationMs);

      await (prisma as any).communityEvent.update({
        where: { id: eventId },
        data: {
          startsAt: now,
          endsAt: newEndsAt,
        },
      });

      // Send notifications to registered participants and community
      await notifyCommunityEventStarted({
        eventId,
        eventTitle: event.title,
        startedByUserId: userId,
      });

      // Log the activity
      await logActivity({
        userId,
        action: "ADMIN_EVENT_EDIT",
        entityType: "EVENT",
        entityId: eventId,
        entityName: `${event.title} (Başlatıldı)`,
      });

      const updated = await getEventForResponse(eventId);
      if (!updated) {
        return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
      }

      return NextResponse.json({ success: true, event: serializeEvent(updated, userId) });
    }

    if (getEventStatus(event.startsAt, event.endsAt) !== "ongoing") {
      return NextResponse.json({ error: "Sadece devam eden etkinlikler bitirilebilir." }, { status: 400 });
    }

    await (prisma as any).communityEvent.update({
      where: { id: eventId },
      data: { endsAt: new Date() },
    });

    const updated = await getEventForResponse(eventId);
    if (!updated) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    return NextResponse.json({ success: true, event: serializeEvent(updated, userId) });
  } catch (error) {
    console.error("Community event PATCH error:", error);
    return NextResponse.json({ error: "Etkinlik güncellenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { eventId } = await params;
    const userId = session.user.id;
    const isAdmin = await checkAdminStatus(userId);

    if (!isAdmin) {
      return NextResponse.json({ error: "Bu işlem için yönetici olmalısınız." }, { status: 403 });
    }

    const event = await (prisma as any).communityEvent.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    if (getEventStatus(event.startsAt, event.endsAt) !== "upcoming") {
      return NextResponse.json({ error: "Başlamış etkinlikler silinemez." }, { status: 400 });
    }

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

    // Log the activity
    await logActivity({
      userId,
      action: "ADMIN_EVENT_DELETE",
      entityType: "EVENT",
      entityId: eventId,
      entityName: event.title,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Community event DELETE error:", error);
    return NextResponse.json({ error: "Etkinlik iptal edilirken bir hata oluştu." }, { status: 500 });
  }
}
