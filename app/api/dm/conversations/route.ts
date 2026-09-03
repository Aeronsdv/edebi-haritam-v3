import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function serializeConversation(conv: any, currentUserId: string) {
  const otherParticipant = conv.participants?.find((p: any) => p.userId !== currentUserId);
  const currentParticipant = conv.participants?.find((p: any) => p.userId === currentUserId);
  const otherUser = otherParticipant?.user || { id: "", name: "Kullanıcı", image: null, verified: false };

  const lastMessage = conv.messages?.[0] || null;

  return {
    id: conv.id,
    status: conv.status,
    isGroup: conv.isGroup,
    title: conv.title,
    lastMessageAt: conv.lastMessageAt || conv.updatedAt || conv.createdAt,
    createdAt: conv.createdAt,
    hasAccepted: currentParticipant ? currentParticipant.hasAccepted : true,
    isRequest: conv.status === "PENDING" && currentParticipant?.hasAccepted === false,
    otherUser: {
      id: otherUser.id,
      name: otherUser.name,
      image: otherUser.image,
      verified: otherUser.verified || false,
    },
    lastMessage: lastMessage
      ? {
          id: lastMessage.id,
          content: lastMessage.content,
          createdAt: lastMessage.createdAt,
          senderId: lastMessage.senderId,
          isSeen: lastMessage.isSeen,
          mediaType: lastMessage.mediaType || null,
          fileName: lastMessage.fileName || null,
        }
      : null,
    unreadCount: conv.unreadCount || 0,
  };
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const type = req.nextUrl.searchParams.get("type") || "chats";

    let whereClause: any = {};

    if (type === "requests") {
      // Incoming message requests where current user has NOT accepted yet
      whereClause = {
        status: "PENDING",
        participants: {
          some: {
            userId,
            hasAccepted: false,
          },
        },
      };
    } else {
      // Normal accepted chats OR chats initiated by current user
      whereClause = {
        OR: [
          {
            status: "ACCEPTED",
            participants: {
              some: { userId },
            },
          },
          {
            status: "PENDING",
            participants: {
              some: {
                userId,
                hasAccepted: true, // Sender sees their sent pending conversation in chats
              },
            },
          },
        ],
      };
    }

    const conversations = await prisma.conversation.findMany({
      where: whereClause,
      orderBy: { lastMessageAt: "desc" },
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
        messages: {
          take: 1,
          orderBy: { createdAt: "desc" },
        },
      },
    });

    // Calculate unread count for each conversation
    const conversationsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await prisma.directMessage.count({
          where: {
            conversationId: conv.id,
            senderId: { not: userId },
            isSeen: false,
          },
        });

        return serializeConversation({ ...conv, unreadCount }, userId);
      })
    );

    return NextResponse.json({ conversations: conversationsWithUnread });
  } catch (error) {
    console.error("DM conversations GET error:", error);
    return NextResponse.json({ error: "Sohbetler yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await req.json();
    const targetUserId = typeof body.targetUserId === "string" ? body.targetUserId.trim() : null;

    if (!targetUserId) {
      return NextResponse.json({ error: "Hedef kullanıcı ID'si gereklidir." }, { status: 400 });
    }

    if (targetUserId === userId) {
      return NextResponse.json({ error: "Kendinize mesaj gönderemezsiniz." }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, name: true, image: true, verified: true, isBanned: true },
    });

    if (!targetUser || targetUser.isBanned) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }

    // Check if a 1-on-1 conversation already exists between these 2 users
    const existing = await prisma.conversation.findFirst({
      where: {
        AND: [
          { participants: { some: { userId } } },
          { participants: { some: { userId: targetUserId } } },
        ],
      },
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
        messages: {
          take: 1,
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (existing) {
      const unreadCount = await prisma.directMessage.count({
        where: {
          conversationId: existing.id,
          senderId: { not: userId },
          isSeen: false,
        },
      });

      return NextResponse.json({
        conversation: serializeConversation({ ...existing, unreadCount }, userId),
      });
    }

    // Check follow relationship: Is the target user following current user?
    const targetFollowsSender = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: targetUserId,
          followingId: userId,
        },
      },
    });

    // If target follows sender, conversation is accepted directly.
    // If not, it becomes a "PENDING" message request where receiver hasAccepted: false.
    const isAcceptedDirectly = Boolean(targetFollowsSender);
    const initialStatus = isAcceptedDirectly ? "ACCEPTED" : "PENDING";

    const newConversation = await prisma.conversation.create({
      data: {
        status: initialStatus,
        participants: {
          create: [
            {
              userId,
              hasAccepted: true,
            },
            {
              userId: targetUserId,
              hasAccepted: isAcceptedDirectly,
            },
          ],
        },
      },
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
      },
    });

    return NextResponse.json({
      conversation: serializeConversation({ ...newConversation, unreadCount: 0 }, userId),
    }, { status: 201 });
  } catch (error) {
    console.error("DM conversations POST error:", error);
    return NextResponse.json({ error: "Sohbet başlatılırken bir hata oluştu." }, { status: 500 });
  }
}
