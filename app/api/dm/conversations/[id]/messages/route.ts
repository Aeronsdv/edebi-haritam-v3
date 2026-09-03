import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DM_CHAT_CHANNEL_PREFIX,
  USER_DM_CHANNEL_PREFIX,
  DM_MESSAGE_CREATED_EVENT,
  DM_CONVERSATION_UPDATED_EVENT,
  DM_UNREAD_COUNT_UPDATED_EVENT,
  getPusherServer,
} from "@/lib/pusher";
import { checkRateLimit } from "@/lib/rate-limiter";

function serializeDirectMessage(msg: any) {
  return {
    id: msg.id,
    conversationId: msg.conversationId,
    content: msg.content || "",
    mediaUrl: msg.mediaUrl || null,
    mediaType: msg.mediaType || null,
    fileName: msg.fileName || null,
    fileSize: msg.fileSize || null,
    fileExt: msg.fileExt || null,
    isSeen: Boolean(msg.isSeen),
    seenAt: msg.seenAt ? msg.seenAt.toISOString() : null,
    createdAt: msg.createdAt ? new Date(msg.createdAt).toISOString() : new Date().toISOString(),
    sender: {
      id: msg.sender?.id || msg.senderId,
      name: msg.sender?.name || "Kullanıcı",
      image: msg.sender?.image || null,
    },
    replyTo: msg.replyTo
      ? {
          id: msg.replyTo.id,
          content: msg.replyTo.content,
          mediaUrl: msg.replyTo.mediaUrl || null,
          mediaType: msg.replyTo.mediaType || null,
          sender: {
            id: msg.replyTo.sender?.id || msg.replyTo.senderId,
            name: msg.replyTo.sender?.name || "Kullanıcı",
          },
        }
      : null,
  };
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id } = await params;
    const userId = session.user.id;

    // Rate Limit Protection: Max 5 messages per 4s, min 200ms interval between requests
    const rateLimit = checkRateLimit(`dm-msg:${userId}`, {
      maxRequests: 5,
      windowMs: 4000,
      minIntervalMs: 200,
    });

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          error: rateLimit.error || "Çok hızlı mesaj gönderiyorsunuz. Lütfen biraz bekleyin.",
          resetSeconds: rateLimit.resetSeconds,
          isRateLimited: true,
        },
        {
          status: 429,
          headers: {
            "Retry-After": rateLimit.resetSeconds.toString(),
          },
        }
      );
    }
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        participants: {
          include: {
            user: {
              select: { id: true, name: true, image: true },
            },
          },
        },
      },
    });

    if (!conversation) {
      return NextResponse.json({ error: "Sohbet bulunamadı." }, { status: 404 });
    }

    const currentParticipant = conversation.participants.find((p) => p.userId === userId);
    if (!currentParticipant) {
      return NextResponse.json({ error: "Bu sohbete mesaj gönderme yetkiniz yok." }, { status: 403 });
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

    if (content.length > 3000) {
      return NextResponse.json({ error: "Mesaj 3000 karakterden kısa olmalı." }, { status: 400 });
    }

    // Verify replyTo message belongs to the same conversation if provided
    let verifiedReplyToId: string | null = null;
    if (replyToId) {
      const parentMessage = await prisma.directMessage.findUnique({
        where: { id: replyToId },
        select: { id: true, conversationId: true },
      });
      if (parentMessage && parentMessage.conversationId === id) {
        verifiedReplyToId = parentMessage.id;
      }
    }

    const now = new Date();

    // Create direct message and update conversation lastMessageAt
    const [message] = await prisma.$transaction([
      prisma.directMessage.create({
        data: {
          conversationId: id,
          senderId: userId,
          content,
          mediaUrl,
          mediaType,
          fileName,
          fileSize,
          fileExt,
          replyToId: verifiedReplyToId,
          isSeen: false,
        },
        include: {
          sender: {
            select: { id: true, name: true, image: true },
          },
          replyTo: {
            include: {
              sender: {
                select: { id: true, name: true },
              },
            },
          },
        },
      }),
      prisma.conversation.update({
        where: { id },
        data: { lastMessageAt: now },
      }),
    ]);

    const serializedMessage = serializeDirectMessage(message);

    // Broadcast in real-time via Pusher
    const pusher = getPusherServer();
    if (pusher) {
      try {
        // 1. Broadcast to conversation room presence channel
        await pusher.trigger(
          `${DM_CHAT_CHANNEL_PREFIX}${id}`,
          DM_MESSAGE_CREATED_EVENT,
          { message: serializedMessage }
        );

        // 2. Broadcast to other participants' personal channels to update conversation list and unread count
        const otherParticipants = conversation.participants.filter((p) => p.userId !== userId);
        for (const other of otherParticipants) {
          await pusher.trigger(
            `${USER_DM_CHANNEL_PREFIX}${other.userId}`,
            DM_UNREAD_COUNT_UPDATED_EVENT,
            {
              conversationId: id,
              message: serializedMessage,
            }
          );
          await pusher.trigger(
            `${USER_DM_CHANNEL_PREFIX}${other.userId}`,
            DM_CONVERSATION_UPDATED_EVENT,
            {
              conversationId: id,
              lastMessage: serializedMessage,
            }
          );
          await pusher.trigger(
            `${USER_DM_CHANNEL_PREFIX}${other.userId}`,
            DM_MESSAGE_CREATED_EVENT,
            {
              conversationId: id,
              message: serializedMessage,
            }
          );
        }

        // 3. Broadcast to sender as well to sync any other open tabs/windows
        await pusher.trigger(
          `${USER_DM_CHANNEL_PREFIX}${userId}`,
          DM_CONVERSATION_UPDATED_EVENT,
          {
            conversationId: id,
            lastMessage: serializedMessage,
          }
        );
      } catch (pusherErr) {
        console.error("DM message pusher trigger error:", pusherErr);
      }
    }

    return NextResponse.json({ success: true, message: serializedMessage }, { status: 201 });
  } catch (error) {
    console.error("DM messages POST error:", error);
    return NextResponse.json({ error: "Mesaj gönderilirken bir hata oluştu." }, { status: 500 });
  }
}
