import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyClubMembers, notifyClubEventStarted, notifyClubSubmissionCallStarted } from "@/lib/notifications";
import { logActivity } from "@/lib/activity-logger";

type ClubAccess =
  | { ok: true; role: "PRESIDENT" | "VICE_PRESIDENT" | "MODERATOR" | "MEMBER" }
  | { ok: false; response: NextResponse };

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

async function getClubAccess(clubId: string, userId: string): Promise<ClubAccess> {
  const club = await prisma.club.findUnique({
    where: { id: clubId },
    select: { id: true, ownerId: true, vicePresidentId: true, isActive: true },
  });

  if (!club || !club.isActive) {
    return { ok: false, response: NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 }) };
  }

  const membership = await prisma.clubMember.findUnique({
    where: { clubId_userId: { clubId, userId } },
    select: { role: true },
  });

  const role =
    club.ownerId === userId
      ? "PRESIDENT"
      : club.vicePresidentId === userId
        ? "VICE_PRESIDENT"
        : membership?.role;

  if (!role) {
    return { ok: false, response: NextResponse.json({ error: "Bu kulübün etkinliklerini görmek için üye olmalısınız." }, { status: 403 }) };
  }

  return { ok: true, role };
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const { id } = await params;
    const access = await getClubAccess(id, userId);
    if (!access.ok) return access.response;

    const events = await (prisma as any).clubEvent.findMany({
      where: { clubId: id },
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
      orderBy: [{ createdAt: "desc" }],
    });

    return NextResponse.json({ events: events.map((event: any) => serializeEvent(event, userId)) });
  } catch (error) {
    console.error("Club events GET error:", error);
    return NextResponse.json({ error: "Etkinlikler yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }
 
    const userId = session.user.id;
    const { id } = await params;
    const access = await getClubAccess(id, userId);
    if (!access.ok) return access.response;

    if (access.role !== "PRESIDENT" && access.role !== "VICE_PRESIDENT" && access.role !== "MODERATOR") {
      return NextResponse.json({ error: "Etkinlik oluşturmak için yönetici veya moderatör olmalısınız." }, { status: 403 });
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

    const isSubmissionCall = Boolean(body.isSubmissionCall) || type.toLowerCase().includes("çağrı") || type.toLowerCase().includes("cagri");
    const submissionDeadline = body.submissionDeadline ? new Date(body.submissionDeadline) : null;
    const submissionGuidelines = typeof body.submissionGuidelines === "string" ? body.submissionGuidelines.trim() : null;
    const consentText = typeof body.consentText === "string" ? body.consentText.trim() : null;

    const event = await (prisma as any).clubEvent.create({
      data: {
        clubId: id,
        creatorId: userId,
        title,
        description: description || null,
        type,
        startsAt,
        endsAt,
        locationType,
        location: location || null,
        capacity,
        isSubmissionCall,
        submissionDeadline,
        submissionGuidelines,
        consentText,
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

    const isImmediateStart = startsAt.getTime() <= Date.now();

    if (isSubmissionCall) {
      await notifyClubSubmissionCallStarted({
        clubId: id,
        eventId: event.id,
        callTitle: title,
        deadline: submissionDeadline || endsAt,
        startedByUserId: userId,
      });
    } else if (isImmediateStart) {
      await notifyClubEventStarted({
        clubId: id,
        eventId: event.id,
        eventTitle: title,
        startedByUserId: userId,
      });
    } else {
      await notifyClubMembers({
        clubId: id,
        excludeUserIds: [userId],
        title: `Yeni kulüp etkinliği: ${title}`,
        message: "Kulübünde yeni bir etkinlik oluşturuldu.",
        url: `/topluluk/kuluplerim/${id}?tab=events`
      });
    }

    // Log the activity
    await logActivity({
      userId,
      action: "USER_CLUB_EVENT_CREATE",
      entityType: "EVENT",
      entityId: event.id,
      entityName: event.title,
    });

    return NextResponse.json({ success: true, event: serializeEvent(event, userId) }, { status: 201 });
  } catch (error) {
    console.error("Club events POST error:", error);
    return NextResponse.json({ error: "Etkinlik oluşturulurken bir hata oluştu." }, { status: 500 });
  }
}
