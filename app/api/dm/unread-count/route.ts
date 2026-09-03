import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ totalUnread: 0, chatsUnread: 0, requestsCount: 0 });
    }

    const userId = session.user.id;

    // 1. Calculate unread messages in accepted chats
    const unreadChats = await prisma.directMessage.count({
      where: {
        senderId: { not: userId },
        isSeen: false,
        conversation: {
          status: "ACCEPTED",
          participants: {
            some: { userId, hasAccepted: true },
          },
        },
      },
    });

    // 2. Calculate pending requests count for current user
    const pendingRequests = await prisma.conversation.count({
      where: {
        status: "PENDING",
        participants: {
          some: {
            userId,
            hasAccepted: false,
          },
        },
      },
    });

    // Total unread = unread messages in chats + pending requests
    const totalUnread = unreadChats + pendingRequests;

    return NextResponse.json({
      totalUnread,
      chatsUnread: unreadChats,
      requestsCount: pendingRequests,
    });
  } catch (error) {
    console.error("DM unread count GET error:", error);
    return NextResponse.json({ totalUnread: 0, chatsUnread: 0, requestsCount: 0 }, { status: 500 });
  }
}
