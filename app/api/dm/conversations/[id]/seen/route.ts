import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DM_CHAT_CHANNEL_PREFIX,
  USER_DM_CHANNEL_PREFIX,
  DM_MESSAGE_SEEN_EVENT,
  DM_UNREAD_COUNT_UPDATED_EVENT,
  getPusherServer,
} from "@/lib/pusher";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const userId = session.user.id;

    // Check conversation participation
    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId: id,
          userId,
        },
      },
    });

    if (!participant) {
      return NextResponse.json({ error: "Bu sohbete erişim yetkiniz yok." }, { status: 403 });
    }

    const now = new Date();

    // Mark unread messages sent by others as seen
    const updateResult = await prisma.directMessage.updateMany({
      where: {
        conversationId: id,
        senderId: { not: userId },
        isSeen: false,
      },
      data: {
        isSeen: true,
        seenAt: now,
      },
    });

    // Update participant lastReadAt
    await prisma.conversationParticipant.update({
      where: {
        conversationId_userId: {
          conversationId: id,
          userId,
        },
      },
      data: {
        lastReadAt: now,
      },
    });

    // Broadcast real-time seen event
    if (updateResult.count > 0) {
      const pusher = getPusherServer();
      if (pusher) {
        try {
          await pusher.trigger(
            `${DM_CHAT_CHANNEL_PREFIX}${id}`,
            DM_MESSAGE_SEEN_EVENT,
            {
              conversationId: id,
              seenByUserId: userId,
              seenAt: now.toISOString(),
            }
          );

          await pusher.trigger(
            `${USER_DM_CHANNEL_PREFIX}${userId}`,
            DM_UNREAD_COUNT_UPDATED_EVENT,
            {}
          );
        } catch (pusherErr) {
          console.error("Pusher seen event error:", pusherErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      markedCount: updateResult.count,
      seenAt: now.toISOString(),
    });
  } catch (error) {
    console.error("DM seen POST error:", error);
    return NextResponse.json({ error: "Görüldü işlenirken bir hata oluştu." }, { status: 500 });
  }
}
