import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DM_CHAT_CHANNEL_PREFIX,
  USER_DM_CHANNEL_PREFIX,
  DM_CONVERSATION_UPDATED_EVENT,
  DM_UNREAD_COUNT_UPDATED_EVENT,
  getPusherServer,
} from "@/lib/pusher";

function serializeDirectMessage(msg: any) {
  const isDel = Boolean(msg.isDeleted);
  return {
    id: msg.id,
    conversationId: msg.conversationId,
    content: isDel ? "Bu mesaj silindi" : msg.content || "",
    mediaUrl: isDel ? null : msg.mediaUrl || null,
    mediaType: isDel ? null : msg.mediaType || null,
    fileName: isDel ? null : msg.fileName || null,
    fileSize: isDel ? null : msg.fileSize || null,
    fileExt: isDel ? null : msg.fileExt || null,
    isSeen: Boolean(msg.isSeen),
    isDeleted: isDel,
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

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const userId = session.user.id;

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true,
                verified: true,
              },
            },
          },
        },
        // En yeni 100 mesaj (aşağıda eskiden yeniye çevrilir). Eskiden "asc + take" ile en ESKİ 100 mesaj
        // geliyordu; sohbet 100 mesajı geçince yeni gönderilenler hiç görünmüyordu.
        messages: {
          take: 100,
          orderBy: { createdAt: "desc" },
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                image: true,
              },
            },
            replyTo: {
              include: {
                sender: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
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
      return NextResponse.json({ error: "Bu sohbete erişim yetkiniz yok." }, { status: 403 });
    }

    const otherParticipant = conversation.participants.find((p) => p.userId !== userId);
    const otherUser = otherParticipant?.user || { id: "", name: "Kullanıcı", image: null, verified: false };

    // Check if other user is followed by current user and vice versa
    const [iFollowOther, otherFollowsMe] = await Promise.all([
      prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: userId, followingId: otherUser.id } },
      }),
      prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: otherUser.id, followingId: userId } },
      }),
    ]);

    return NextResponse.json({
      conversation: {
        id: conversation.id,
        status: conversation.status,
        isGroup: conversation.isGroup,
        title: conversation.title,
        createdAt: conversation.createdAt,
        lastMessageAt: conversation.lastMessageAt,
        hasAccepted: currentParticipant.hasAccepted,
        isRequest: conversation.status === "PENDING" && currentParticipant.hasAccepted === false,
        otherUser: {
          id: otherUser.id,
          name: otherUser.name,
          image: otherUser.image,
          verified: otherUser.verified || false,
          isFollowing: Boolean(iFollowOther),
          isFollower: Boolean(otherFollowsMe),
        },
        messages: [...conversation.messages]
          .reverse()
          .filter((m) => !m.deletedFor || !m.deletedFor.split(",").includes(userId))
          .map(serializeDirectMessage),
      },
    });
  } catch (error) {
    console.error("DM conversation GET error:", error);
    return NextResponse.json({ error: "Sohbet yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const userId = session.user.id;

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: { participants: true },
    });

    if (!conversation) {
      return NextResponse.json({ error: "Sohbet bulunamadı." }, { status: 404 });
    }

    const isParticipant = conversation.participants.some((p) => p.userId === userId);
    if (!isParticipant) {
      return NextResponse.json({ error: "Bu sohbete erişim yetkiniz yok." }, { status: 403 });
    }

    // Delete conversation and messages
    await prisma.conversation.delete({
      where: { id },
    });

    // Notify other participant via pusher
    const otherParticipant = conversation.participants.find((p) => p.userId !== userId);
    const pusher = getPusherServer();
    if (pusher && otherParticipant) {
      try {
        await pusher.trigger(
          `${USER_DM_CHANNEL_PREFIX}${otherParticipant.userId}`,
          DM_CONVERSATION_UPDATED_EVENT,
          { conversationId: id, deleted: true }
        );
        await pusher.trigger(
          `${USER_DM_CHANNEL_PREFIX}${otherParticipant.userId}`,
          DM_UNREAD_COUNT_UPDATED_EVENT,
          {}
        );
      } catch (err) {
        console.error("Pusher delete notification error:", err);
      }
    }

    return NextResponse.json({ success: true, message: "Sohbet silindi." });
  } catch (error) {
    console.error("DM conversation DELETE error:", error);
    return NextResponse.json({ error: "Sohbet silinirken bir hata oluştu." }, { status: 500 });
  }
}
