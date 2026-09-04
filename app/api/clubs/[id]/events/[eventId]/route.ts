import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotificationsForUsers, notifyClubEventStarted } from "@/lib/notifications";
import { logActivity } from "@/lib/activity-logger";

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

  // Bitiş tarihi geçmişse kesinlikle tamamlanmıştır
  if (end && now >= end) return "completed";

  // Eser çağrısıysa ve son teslim geçmişse tamamlanmıştır
  if (isSubmissionCall && deadline && now >= deadline) return "completed";

  // Henüz başlamamışsa yaklaşandır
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

async function getEventForResponse(eventId: string, userId: string) {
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

async function getManagerAccess(clubId: string, eventId: string, userId: string) {
  const event = await (prisma as any).clubEvent.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      clubId: true,
      title: true,
      startsAt: true,
      endsAt: true,
      submissionDeadline: true,
      isSubmissionCall: true,
      club: {
        select: {
          name: true,
          ownerId: true,
          vicePresidentId: true,
          isActive: true,
        },
      },
    },
  });

  if (!event || event.clubId !== clubId || !event.club?.isActive) {
    return { ok: false as const, response: NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 }) };
  }

  const membership = await prisma.clubMember.findUnique({
    where: { clubId_userId: { clubId, userId } },
    select: { role: true },
  });
  const isModerator = membership?.role === "MODERATOR";

  if (event.club.ownerId !== userId && event.club.vicePresidentId !== userId && !isModerator) {
    return { ok: false as const, response: NextResponse.json({ error: "Bu işlem için yönetici veya moderatör olmalısınız." }, { status: 403 }) };
  }

  return { ok: true as const, event };
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string; eventId: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id, eventId } = await params;
    const userId = session.user.id;
    const access = await getManagerAccess(id, eventId, userId);
    if (!access.ok) return access.response;

    if (getEventStatus(access.event.startsAt, access.event.endsAt, access.event.submissionDeadline, access.event.isSubmissionCall) === "completed") {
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
      const participantCount = await (prisma as any).clubEventParticipant.count({
        where: { eventId },
      });

      if (capacity < participantCount) {
        return NextResponse.json({ error: `Kontenjan mevcut katılımcı sayısından düşük olamaz (${participantCount}).` }, { status: 400 });
      }
    }

    const isSubmissionCall = body.isSubmissionCall !== undefined
      ? Boolean(body.isSubmissionCall)
      : type.toLowerCase().includes("çağrı") || type.toLowerCase().includes("cagri");
    const submissionDeadline = body.submissionDeadline ? new Date(body.submissionDeadline) : undefined;
    const submissionGuidelines = typeof body.submissionGuidelines === "string" ? body.submissionGuidelines.trim() : undefined;
    const consentText = typeof body.consentText === "string" ? body.consentText.trim() : undefined;

    await (prisma as any).clubEvent.update({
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
        isSubmissionCall,
        ...(submissionDeadline !== undefined ? { submissionDeadline } : {}),
        ...(submissionGuidelines !== undefined ? { submissionGuidelines } : {}),
        ...(consentText !== undefined ? { consentText } : {}),
      },
    });

    const updated = await getEventForResponse(eventId, userId);
    if (!updated) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    // Log the activity
    await logActivity({
      userId,
      action: "USER_CLUB_EVENT_EDIT",
      entityType: "EVENT",
      entityId: eventId,
      entityName: title,
    });

    return NextResponse.json({ success: true, event: serializeEvent(updated, userId) });
  } catch (error) {
    console.error("Club event PUT error:", error);
    return NextResponse.json({ error: "Etkinlik güncellenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; eventId: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id, eventId } = await params;
    const userId = session.user.id;
    const access = await getManagerAccess(id, eventId, userId);
    if (!access.ok) return access.response;

    let body: any = {};
    try {
      body = await req.json();
    } catch {
      // Body can be empty
    }

    const action = body?.action === "start" ? "start" : "finish";

    if (action === "start") {
      const currentStatus = getEventStatus(access.event.startsAt, access.event.endsAt, access.event.submissionDeadline, access.event.isSubmissionCall);
      if (currentStatus === "completed") {
        return NextResponse.json({ error: "Tamamlanmış etkinlikler başlatılamaz." }, { status: 400 });
      }

      const now = new Date();
      let durationMs = 2 * 60 * 60 * 1000;
      if (access.event.endsAt && access.event.startsAt) {
        const originalDiff = new Date(access.event.endsAt).getTime() - new Date(access.event.startsAt).getTime();
        if (originalDiff > 0) durationMs = originalDiff;
      }
      const newEndsAt = new Date(now.getTime() + durationMs);

      await (prisma as any).clubEvent.update({
        where: { id: eventId },
        data: {
          startsAt: now,
          endsAt: newEndsAt,
        },
      });

      // Send notifications to all club members
      await notifyClubEventStarted({
        clubId: id,
        clubName: access.event.club?.name,
        eventId,
        eventTitle: access.event.title,
        startedByUserId: userId,
      });

      // Log the activity
      await logActivity({
        userId,
        action: "USER_CLUB_EVENT_EDIT",
        entityType: "EVENT",
        entityId: eventId,
        entityName: `${access.event.title} (Başlatıldı)`,
      });

      const updated = await getEventForResponse(eventId, userId);
      if (!updated) {
        return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
      }

      return NextResponse.json({ success: true, event: serializeEvent(updated, userId) });
    }

    if (getEventStatus(access.event.startsAt, access.event.endsAt, access.event.submissionDeadline, access.event.isSubmissionCall) !== "ongoing") {
      return NextResponse.json({ error: "Sadece devam eden etkinlikler bitirilebilir." }, { status: 400 });
    }

    const finishNow = new Date();
    await (prisma as any).clubEvent.update({
      where: { id: eventId },
      data: {
        endsAt: finishNow,
        submissionDeadline: access.event.isSubmissionCall ? finishNow : access.event.submissionDeadline,
      },
    });

    const updated = await getEventForResponse(eventId, userId);
    if (!updated) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    return NextResponse.json({ success: true, event: serializeEvent(updated, userId) });
  } catch (error) {
    console.error("Club event PATCH error:", error);
    return NextResponse.json({ error: "Etkinlik güncellenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; eventId: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id, eventId } = await params;
    const userId = session.user.id;
    const access = await getManagerAccess(id, eventId, userId);
    if (!access.ok) return access.response;

    if (getEventStatus(access.event.startsAt, access.event.endsAt, access.event.submissionDeadline, access.event.isSubmissionCall) !== "upcoming") {
      return NextResponse.json({ error: "Başlamış etkinlikler silinemez." }, { status: 400 });
    }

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
            where: { clubId: id, userId: participant.userId },
            data: { points: { decrement: participant.userPointsAwarded } },
          })
        ),
      ...(clubPointsToRemove > 0
        ? [
            prisma.club.update({
              where: { id },
              data: { points: { decrement: clubPointsToRemove } },
            }),
          ]
        : []),
      (prisma as any).clubEvent.delete({
        where: { id: eventId },
      }),
    ]);

    await createNotificationsForUsers({
      userIds: participants.map((participant: any) => participant.userId).filter((participantUserId: string) => participantUserId !== userId),
      title: `Etkinlik iptal edildi: ${access.event.title}`,
      message: "Katıldığın kulüp etkinliği iptal edildi.",
      url: `/topluluk/kuluplerim/${id}`
    });

    // Log the activity
    await logActivity({
      userId,
      action: "USER_CLUB_EVENT_DELETE",
      entityType: "EVENT",
      entityId: eventId,
      entityName: access.event.title,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Club event DELETE error:", error);
    return NextResponse.json({ error: "Etkinlik iptal edilirken bir hata oluştu." }, { status: 500 });
  }
}
