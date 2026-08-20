import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CLUB_CHAT_CHANNEL_PREFIX, CLUB_CHAT_MESSAGE_EVENT, getPusherServer } from "@/lib/pusher";

type ClubRole = "PRESIDENT" | "VICE_PRESIDENT" | "MODERATOR" | "MEMBER";

type ClubAccess =
  | { ok: true; role: ClubRole }
  | { ok: false; response: NextResponse };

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
    return { ok: false, response: NextResponse.json({ error: "Sohbet odasını kullanmak için kulüp üyesi olmalısınız." }, { status: 403 }) };
  }

  return { ok: true, role };
}

function serializeMessage(message: any) {
  return {
    id: message.id,
    content: message.content,
    createdAt: message.createdAt,
    author: message.author,
  };
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const access = await getClubAccess(id, session.user.id);
    if (!access.ok) return access.response;

    const messages = await (prisma as any).clubMessage.findMany({
      where: { clubId: id },
      take: 60,
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { id: true, name: true, image: true } },
      },
    });

    return NextResponse.json({ messages: messages.reverse().map(serializeMessage) });
  } catch (error) {
    console.error("Club messages GET error:", error);
    return NextResponse.json({ error: "Mesajlar yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id } = await params;
    const access = await getClubAccess(id, session.user.id);
    if (!access.ok) return access.response;

    const body = await req.json();
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const socketId = typeof body.socketId === "string" && /^\d+\.\d+$/.test(body.socketId) ? body.socketId : undefined;

    if (content.length < 1) {
      return NextResponse.json({ error: "Mesaj boş olamaz." }, { status: 400 });
    }

    if (content.length > 1000) {
      return NextResponse.json({ error: "Mesaj 1000 karakterden kısa olmalı." }, { status: 400 });
    }

    const message = await (prisma as any).clubMessage.create({
      data: {
        clubId: id,
        authorId: session.user.id,
        content,
      },
      include: {
        author: { select: { id: true, name: true, image: true } },
      },
    });

    const serializedMessage = serializeMessage(message);
    let realtimeDelivered = false;

    const pusher = getPusherServer();
    if (pusher) {
      try {
        await pusher.trigger(
          `${CLUB_CHAT_CHANNEL_PREFIX}${id}`,
          CLUB_CHAT_MESSAGE_EVENT,
          { message: serializedMessage },
          socketId ? { socket_id: socketId } : undefined
        );
        realtimeDelivered = true;
      } catch (error) {
        console.error("Club message realtime trigger error:", error);
      }
    }

    // Daily task progress
    try {
      const { progressDailyTask } = await import("@/lib/daily-tasks");
      await progressDailyTask(session.user.id, "CLUB_MESSAGE");
    } catch (taskErr) {
      console.error("Daily task progress error for CLUB_MESSAGE:", taskErr);
    }

    return NextResponse.json({ success: true, message: serializedMessage, realtimeDelivered }, { status: 201 });
  } catch (error) {
    console.error("Club messages POST error:", error);
    return NextResponse.json({ error: "Mesaj gönderilirken bir hata oluştu." }, { status: 500 });
  }
}
