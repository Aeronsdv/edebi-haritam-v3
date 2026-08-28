import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-logger";
import { notifyFollowersAboutPublish, notifyCommunityEventStarted } from "@/lib/notifications";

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

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;

    const events = await (prisma as any).communityEvent.findMany({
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
      orderBy: [{ startsAt: "desc" }],
    });

    return NextResponse.json({ events: events.map((event: any) => serializeEvent(event, userId)) });
  } catch (error) {
    console.error("Community events GET error:", error);
    return NextResponse.json({ error: "Etkinlikler yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;

    // Check admin status
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { isAdmin: true },
    });

    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Etkinlik oluşturmak için yönetici olmalısınız." }, { status: 403 });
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

    const event = await (prisma as any).communityEvent.create({
      data: {
        creatorId: userId,
        title,
        description: description || null,
        type,
        startsAt,
        endsAt,
        locationType,
        location: location || null,
        capacity,
      },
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

    // Log the activity
    await logActivity({
      userId,
      action: "ADMIN_EVENT_ADD",
      entityType: "EVENT",
      entityId: event.id,
      entityName: event.title,
    });

    // Notify followers and users
    try {
      const isImmediateStart = startsAt.getTime() <= Date.now();
      const creatorName = event.creator?.name || "Bir kullanıcı";

      if (isImmediateStart) {
        await notifyCommunityEventStarted({
          eventId: event.id,
          eventTitle: title,
          startedByUserId: userId,
        });
      }

      await notifyFollowersAboutPublish({
        creatorId: userId,
        creatorName,
        entityType: "event",
        entityTitle: isImmediateStart ? `🎉 ${title} (Başladı)` : title,
        url: `/topluluk/etkinlikler`
      });
    } catch (notifErr) {
      console.error("Failed to notify followers about event:", notifErr);
    }

    return NextResponse.json({ success: true, event: serializeEvent(event, userId) }, { status: 201 });
  } catch (error) {
    console.error("Community events POST error:", error);
    return NextResponse.json({ error: "Etkinlik oluşturulurken bir hata oluştu." }, { status: 500 });
  }
}
