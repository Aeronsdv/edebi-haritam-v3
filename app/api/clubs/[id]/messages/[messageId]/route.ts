import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CLUB_CHAT_CHANNEL_PREFIX, CLUB_CHAT_MESSAGE_DELETED_EVENT, getPusherServer } from "@/lib/pusher";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; messageId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id: clubId, messageId } = await params;

    const message = await (prisma as any).clubMessage.findUnique({
      where: { id: messageId },
      include: { club: true },
    });

    if (!message || message.clubId !== clubId) {
      return NextResponse.json({ error: "Mesaj bulunamadı." }, { status: 404 });
    }

    const club = message.club;
    const isAuthor = message.authorId === session.user.id;
    const isOwner = club.ownerId === session.user.id;
    const isVicePresident = club.vicePresidentId === session.user.id;
    const isAdmin = Boolean((session.user as any)?.isAdmin);

    let isModerator = false;
    if (!isAuthor && !isOwner && !isVicePresident && !isAdmin) {
      const membership = await prisma.clubMember.findUnique({
        where: { clubId_userId: { clubId, userId: session.user.id } },
        select: { role: true },
      });
      isModerator = membership?.role === "MODERATOR";
    }

    const canDelete = isAuthor || isOwner || isVicePresident || isModerator || isAdmin;

    if (!canDelete) {
      return NextResponse.json({ error: "Bu mesajı veya medyayı silme yetkiniz yok." }, { status: 403 });
    }

    // Delete message from database
    await (prisma as any).clubMessage.delete({
      where: { id: messageId },
    });

    // Notify all active clients in real-time
    const pusher = getPusherServer();
    if (pusher) {
      try {
        await pusher.trigger(
          `${CLUB_CHAT_CHANNEL_PREFIX}${clubId}`,
          CLUB_CHAT_MESSAGE_DELETED_EVENT,
          { messageId }
        );
      } catch (err) {
        console.error("Pusher delete event error:", err);
      }
    }

    // Daily task rollback
    try {
      const { decrementDailyTask } = await import("@/lib/daily-tasks");
      await decrementDailyTask(message.authorId, "CLUB_MESSAGE");
    } catch (taskErr) {
      console.error("Daily task decrement error for CLUB_MESSAGE:", taskErr);
    }

    return NextResponse.json({ success: true, messageId });
  } catch (error) {
    console.error("Club message DELETE error:", error);
    return NextResponse.json(
      { error: "Mesaj silinirken bir hata oluştu: " + (error instanceof Error ? error.message : "Bilinmeyen hata") },
      { status: 500 }
    );
  }
}
