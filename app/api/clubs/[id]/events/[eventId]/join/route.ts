import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function getEventStatus(startsAt: Date | string, endsAt?: Date | string | null) {
  const now = Date.now();
  const start = new Date(startsAt).getTime();
  const end = endsAt ? new Date(endsAt).getTime() : start + 2 * 60 * 60 * 1000;

  if (now < start) return "upcoming";
  if (now > end) return "completed";
  return "ongoing";
}

function serializeEvent(event: any) {
  const { _count, participants, ...rest } = event;

  return {
    ...rest,
    participantCount: _count?.participants ?? 0,
    isJoined: Array.isArray(participants) && participants.length > 0,
    status: getEventStatus(event.startsAt, event.endsAt),
  };
}

async function getUpdatedEvent(eventId: string, userId: string) {
  return (prisma as any).clubEvent.findUnique({
    where: { id: eventId },
    include: {
      creator: { select: { id: true, name: true, image: true } },
      participants: {
        where: { userId },
        select: { id: true },
      },
      _count: { select: { participants: true } },
    },
  });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; eventId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id, eventId } = await params;
    const userId = session.user.id;
    const body = await req.json().catch(() => ({}));
    const action = body.action === "leave" ? "leave" : "join";

    const event = await (prisma as any).clubEvent.findUnique({
      where: { id: eventId },
      select: {
        id: true,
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

    if (getEventStatus(event.startsAt, event.endsAt) === "completed") {
      return NextResponse.json({ error: "Tamamlanmış etkinliklerde katılım değiştirilemez." }, { status: 400 });
    }

    if (action === "leave") {
      await (prisma as any).clubEventParticipant.deleteMany({
        where: { eventId, userId },
      });
    } else {
      const existing = await (prisma as any).clubEventParticipant.findUnique({
        where: { eventId_userId: { eventId, userId } },
        select: { id: true },
      });

      if (!existing) {
        if (event.capacity) {
          const participantCount = await (prisma as any).clubEventParticipant.count({
            where: { eventId },
          });

          if (participantCount >= event.capacity) {
            return NextResponse.json({ error: "Etkinlik kontenjanı dolu." }, { status: 400 });
          }
        }

        await (prisma as any).clubEventParticipant.create({
          data: { eventId, userId },
        });
      }
    }

    const updatedEvent = await getUpdatedEvent(eventId, userId);
    if (!updatedEvent) {
      return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
    }

    return NextResponse.json({ success: true, event: serializeEvent(updatedEvent) });
  } catch (error) {
    console.error("Club event join error:", error);
    return NextResponse.json({ error: "Etkinlik katılımı güncellenirken bir hata oluştu." }, { status: 500 });
  }
}
