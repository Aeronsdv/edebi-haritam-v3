import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CLUB_CHAT_CHANNEL_PREFIX, CLUB_CHAT_MESSAGE_EVENT, getPusherServer } from "@/lib/pusher";
import { notifyClubMessageReply, notifyClubMentions } from "@/lib/notifications";
import { checkRateLimit } from "@/lib/rate-limiter";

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
    content: message.content || "",
    createdAt: message.createdAt,
    mediaUrl: message.mediaUrl || null,
    mediaType: message.mediaType || null,
    fileName: message.fileName || null,
    fileSize: message.fileSize || null,
    fileExt: message.fileExt || null,
    author: message.author,
    replyTo: message.replyTo
      ? {
          id: message.replyTo.id,
          content: message.replyTo.content,
          mediaUrl: message.replyTo.mediaUrl || null,
          mediaType: message.replyTo.mediaType || null,
          author: message.replyTo.author,
        }
      : null,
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
        replyTo: {
          select: {
            id: true,
            content: true,
            mediaUrl: true,
            mediaType: true,
            author: { select: { id: true, name: true } },
          },
        },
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

    // Rate limit check: Max 5 messages per 3s, min 250ms interval
    const rateLimit = checkRateLimit(`club-msg:${session.user.id}`, {
      maxRequests: 5,
      windowMs: 3000,
      minIntervalMs: 250,
    });

    if (!rateLimit.success) {
      return NextResponse.json(
        { error: rateLimit.error || "Çok hızlı mesaj gönderiyorsunuz. Lütfen biraz bekleyin." },
        {
          status: 429,
          headers: {
            "Retry-After": Math.ceil(rateLimit.resetMs / 1000).toString(),
          },
        }
      );
    }

    const body = await req.json();
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const mediaUrl = typeof body.mediaUrl === "string" && body.mediaUrl.trim() ? body.mediaUrl.trim() : null;
    const mediaType = typeof body.mediaType === "string" && body.mediaType.trim() ? body.mediaType.trim() : null;
    const fileName = typeof body.fileName === "string" && body.fileName.trim() ? body.fileName.trim() : null;
    const fileSize = typeof body.fileSize === "number" ? body.fileSize : null;
    const fileExt = typeof body.fileExt === "string" && body.fileExt.trim() ? body.fileExt.trim() : null;
    const replyToId = typeof body.replyToId === "string" && body.replyToId.trim() ? body.replyToId.trim() : null;
    const socketId = typeof body.socketId === "string" && /^\d+\.\d+$/.test(body.socketId) ? body.socketId : undefined;

    if (!content && !mediaUrl) {
      return NextResponse.json({ error: "Mesaj veya medya boş olamaz." }, { status: 400 });
    }

    if (content.length > 2000) {
      return NextResponse.json({ error: "Mesaj 2000 karakterden kısa olmalı." }, { status: 400 });
    }

    // Verify replyTo message belongs to the same club if provided
    let replyTargetAuthorId: string | null = null;
    if (replyToId) {
      const parentMessage = await (prisma as any).clubMessage.findUnique({
        where: { id: replyToId },
        select: { id: true, clubId: true, authorId: true, content: true },
      });
      if (parentMessage && parentMessage.clubId === id) {
        replyTargetAuthorId = parentMessage.authorId;
      }
    }

    const message = await (prisma as any).clubMessage.create({
      data: {
        clubId: id,
        authorId: session.user.id,
        content,
        mediaUrl,
        mediaType,
        fileName,
        fileSize,
        fileExt,
        replyToId: replyTargetAuthorId ? replyToId : null,
      },
      include: {
        author: { select: { id: true, name: true, image: true } },
        replyTo: {
          select: {
            id: true,
            content: true,
            mediaUrl: true,
            mediaType: true,
            author: { select: { id: true, name: true } },
          },
        },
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

    // Send notifications for reply and mentions
    try {
      const clubInfo = await prisma.club.findUnique({
        where: { id },
        select: { name: true },
      });
      const clubName = clubInfo?.name || "Kulüp";
      const senderName = session.user.name || "Bir üye";

      // 1. Reply notification (if replying to someone else)
      if (replyTargetAuthorId && replyTargetAuthorId !== session.user.id) {
        notifyClubMessageReply({
          clubId: id,
          clubName,
          actorId: session.user.id,
          actorName: senderName,
          targetUserId: replyTargetAuthorId,
          replyContent: content,
        }).catch((e) => console.error("Club message reply notification error:", e));
      }

      // 2. Mentions notification
      notifyClubMentions({
        clubId: id,
        clubName,
        actorId: session.user.id,
        actorName: senderName,
        content,
        excludeUserIds: replyTargetAuthorId ? [replyTargetAuthorId] : [],
      }).catch((e) => console.error("Club mention notification error:", e));
    } catch (notifErr) {
      console.error("Club notification dispatch error:", notifErr);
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

