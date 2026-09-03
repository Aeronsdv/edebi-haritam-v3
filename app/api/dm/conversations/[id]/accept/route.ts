import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  USER_DM_CHANNEL_PREFIX,
  DM_CONVERSATION_UPDATED_EVENT,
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

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: { participants: true },
    });

    if (!conversation) {
      return NextResponse.json({ error: "Sohbet bulunamadı." }, { status: 404 });
    }

    const participant = conversation.participants.find((p) => p.userId === userId);
    if (!participant) {
      return NextResponse.json({ error: "Bu sohbete erişim yetkiniz yok." }, { status: 403 });
    }

    // Update conversation status to ACCEPTED and user's hasAccepted to true
    await prisma.$transaction([
      prisma.conversation.update({
        where: { id },
        data: { status: "ACCEPTED" },
      }),
      prisma.conversationParticipant.update({
        where: {
          conversationId_userId: {
            conversationId: id,
            userId,
          },
        },
        data: { hasAccepted: true },
      }),
    ]);

    // Notify participants via Pusher
    const pusher = getPusherServer();
    if (pusher) {
      for (const p of conversation.participants) {
        try {
          await pusher.trigger(
            `${USER_DM_CHANNEL_PREFIX}${p.userId}`,
            DM_CONVERSATION_UPDATED_EVENT,
            { conversationId: id, status: "ACCEPTED" }
          );
          await pusher.trigger(
            `${USER_DM_CHANNEL_PREFIX}${p.userId}`,
            DM_UNREAD_COUNT_UPDATED_EVENT,
            {}
          );
        } catch (err) {
          console.error("Pusher accept trigger error:", err);
        }
      }
    }

    return NextResponse.json({ success: true, message: "Mesaj isteği kabul edildi." });
  } catch (error) {
    console.error("DM accept POST error:", error);
    return NextResponse.json({ error: "İstek kabul edilirken bir hata oluştu." }, { status: 500 });
  }
}
