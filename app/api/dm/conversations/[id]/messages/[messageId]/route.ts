import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getPusherServer,
  DM_CHAT_CHANNEL_PREFIX,
  USER_DM_CHANNEL_PREFIX,
  DM_MESSAGE_DELETED_EVENT,
  DM_CONVERSATION_UPDATED_EVENT,
} from "@/lib/pusher";

interface RouteParams {
  params: Promise<{ id: string; messageId: string }>;
}

function serializeDirectMessage(msg: any) {
  return {
    id: msg.id,
    conversationId: msg.conversationId,
    content: msg.isDeleted ? "Bu mesaj silindi" : msg.content || "",
    mediaUrl: msg.isDeleted ? null : msg.mediaUrl || null,
    mediaType: msg.isDeleted ? null : msg.mediaType || null,
    fileName: msg.isDeleted ? null : msg.fileName || null,
    fileSize: msg.isDeleted ? null : msg.fileSize || null,
    fileExt: msg.isDeleted ? null : msg.fileExt || null,
    isSeen: Boolean(msg.isSeen),
    isDeleted: Boolean(msg.isDeleted),
    deletedFor: msg.deletedFor || null,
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
          content: msg.replyTo.isDeleted ? "Bu mesaj silindi" : msg.replyTo.content,
          mediaUrl: msg.replyTo.isDeleted ? null : msg.replyTo.mediaUrl || null,
          mediaType: msg.replyTo.isDeleted ? null : msg.replyTo.mediaType || null,
          isDeleted: Boolean(msg.replyTo.isDeleted),
          sender: {
            id: msg.replyTo.sender?.id || msg.replyTo.senderId,
            name: msg.replyTo.sender?.name || "Kullanıcı",
          },
        }
      : null,
  };
}

export async function DELETE(req: NextRequest, context: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id: conversationId, messageId } = await context.params;
    const userId = session.user.id;

    // Check query param or body for delete type: "everyone" | "me"
    const searchParams = req.nextUrl.searchParams;
    let deleteType = searchParams.get("type") || "everyone";

    try {
      const body = await req.json();
      if (body?.type) deleteType = body.type;
    } catch {
      // Body is optional for DELETE
    }

    const message = await prisma.directMessage.findUnique({
      where: { id: messageId },
      include: {
        conversation: {
          include: {
            participants: true,
          },
        },
      },
    });

    if (!message || message.conversationId !== conversationId) {
      return NextResponse.json({ error: "Mesaj bulunamadı." }, { status: 404 });
    }

    const isParticipant = message.conversation.participants.some((p) => p.userId === userId);
    if (!isParticipant) {
      return NextResponse.json({ error: "Bu mesaja erişim yetkiniz yok." }, { status: 403 });
    }

    if (deleteType === "everyone") {
      // Only sender can delete for everyone
      if (message.senderId !== userId) {
        return NextResponse.json(
          { error: "Yalnızca kendi gönderdiğiniz mesajları herkesten silebilirsiniz." },
          { status: 403 }
        );
      }

      // Mark message as deleted in DB
      const updatedMessage = await prisma.directMessage.update({
        where: { id: messageId },
        data: {
          isDeleted: true,
          content: "Bu mesaj silindi",
          mediaUrl: null,
          mediaType: null,
          fileName: null,
          fileSize: null,
          fileExt: null,
        },
        include: {
          sender: {
            select: { id: true, name: true, image: true },
          },
        },
      });

      // Broadcast real-time event to room presence channel
      const pusher = getPusherServer();
      if (pusher) {
        try {
          await pusher.trigger(`${DM_CHAT_CHANNEL_PREFIX}${conversationId}`, DM_MESSAGE_DELETED_EVENT, {
            messageId,
            conversationId,
            isDeleted: true,
            deleteType: "everyone",
            message: serializeDirectMessage(updatedMessage),
          });

          // Also notify participants' private channels so conversation list updates
          for (const participant of message.conversation.participants) {
            await pusher.trigger(
              `${USER_DM_CHANNEL_PREFIX}${participant.userId}`,
              DM_CONVERSATION_UPDATED_EVENT,
              { conversationId }
            );
          }
        } catch (pusherErr) {
          console.error("Pusher DM message delete trigger error:", pusherErr);
        }
      }

      return NextResponse.json({
        success: true,
        deleteType: "everyone",
        message: serializeDirectMessage(updatedMessage),
      });
    } else {
      // "me" (Benden Sil)
      const currentDeletedFor = message.deletedFor ? message.deletedFor.split(",").filter(Boolean) : [];
      if (!currentDeletedFor.includes(userId)) {
        currentDeletedFor.push(userId);
      }

      await prisma.directMessage.update({
        where: { id: messageId },
        data: {
          deletedFor: currentDeletedFor.join(","),
        },
      });

      return NextResponse.json({
        success: true,
        deleteType: "me",
        messageId,
      });
    }
  } catch (error) {
    console.error("DM delete message error:", error);
    return NextResponse.json({ error: "Mesaj silinirken bir hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, context: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id: conversationId, messageId } = await context.params;
    const userId = session.user.id;

    // Undo delete for me
    const message = await prisma.directMessage.findUnique({
      where: { id: messageId },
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
    });

    if (!message || message.conversationId !== conversationId) {
      return NextResponse.json({ error: "Mesaj bulunamadı." }, { status: 404 });
    }

    const currentDeletedFor = message.deletedFor ? message.deletedFor.split(",").filter(Boolean) : [];
    const updated = currentDeletedFor.filter((uid) => uid !== userId);

    const restoredMessage = await prisma.directMessage.update({
      where: { id: messageId },
      data: {
        deletedFor: updated.length > 0 ? updated.join(",") : null,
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
    });

    return NextResponse.json({
      success: true,
      action: "undo",
      message: serializeDirectMessage(restoredMessage),
    });
  } catch (error) {
    console.error("DM undo delete message error:", error);
    return NextResponse.json({ error: "Mesaj geri alınırken bir hata oluştu." }, { status: 500 });
  }
}
