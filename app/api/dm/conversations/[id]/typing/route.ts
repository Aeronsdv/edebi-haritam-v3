import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getPusherServer,
  DM_CHAT_CHANNEL_PREFIX,
  USER_DM_CHANNEL_PREFIX,
  DM_TYPING_EVENT,
} from "@/lib/pusher";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, context: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id: conversationId } = await context.params;
    if (!conversationId) {
      return NextResponse.json({ error: "Geçersiz sohbet ID'si." }, { status: 400 });
    }

    // Verify participation
    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId: session.user.id,
        },
      },
    });

    if (!participant) {
      return NextResponse.json({ error: "Bu sohbete erişim yetkiniz yok." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const isTyping = typeof body.isTyping === "boolean" ? body.isTyping : true;
    const socketId = req.headers.get("x-socket-id") || body.socketId || undefined;

    // Find other participant to also notify their personal channel for conversation list view
    const otherParticipant = await prisma.conversationParticipant.findFirst({
      where: {
        conversationId,
        userId: { not: session.user.id },
      },
      select: { userId: true },
    });

    const pusher = getPusherServer();
    if (pusher) {
      const payload = {
        conversationId,
        userId: session.user.id,
        userName: session.user.name ?? "Kullanıcı",
        isTyping,
      };

      const triggers: Promise<any>[] = [
        pusher.trigger(
          `${DM_CHAT_CHANNEL_PREFIX}${conversationId}`,
          DM_TYPING_EVENT,
          payload,
          socketId ? { socket_id: socketId } : undefined
        ),
      ];

      if (otherParticipant?.userId) {
        triggers.push(
          pusher.trigger(
            `${USER_DM_CHANNEL_PREFIX}${otherParticipant.userId}`,
            DM_TYPING_EVENT,
            payload,
            socketId ? { socket_id: socketId } : undefined
          )
        );
      }

      await Promise.allSettled(triggers);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Typing indicator error:", error);
    return NextResponse.json({ error: "Yazıyor durumu iletilemedi." }, { status: 500 });
  }
}
