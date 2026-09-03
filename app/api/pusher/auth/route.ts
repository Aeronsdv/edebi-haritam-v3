import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  CLUB_CHAT_CHANNEL_PREFIX,
  DM_CHAT_CHANNEL_PREFIX,
  GLOBAL_SITE_PRESENCE_CHANNEL,
  USER_DM_CHANNEL_PREFIX,
  getPusherServer,
} from "@/lib/pusher";

type ClubRole = "PRESIDENT" | "VICE_PRESIDENT" | "MODERATOR" | "MEMBER";

async function getClubAccess(clubId: string, userId: string): Promise<ClubRole | null> {
  const club = await prisma.club.findUnique({
    where: { id: clubId },
    select: { id: true, ownerId: true, vicePresidentId: true, isActive: true },
  });

  if (!club || !club.isActive) return null;

  const membership = await prisma.clubMember.findUnique({
    where: { clubId_userId: { clubId, userId } },
    select: { role: true },
  });

  if (club.ownerId === userId) return "PRESIDENT";
  if (club.vicePresidentId === userId) return "VICE_PRESIDENT";
  return membership?.role ?? null;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const pusher = getPusherServer();
    if (!pusher) {
      return NextResponse.json({ error: "Gerçek zamanlı bağlantı yapılandırılmamış." }, { status: 503 });
    }

    let socketId = "";
    let channelName = "";

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const json = await req.json();
      socketId = String(json.socket_id || "");
      channelName = String(json.channel_name || "");
    } else {
      try {
        const formData = await req.formData();
        socketId = String(formData.get("socket_id") || "");
        channelName = String(formData.get("channel_name") || "");
      } catch {
        const text = await req.text();
        const params = new URLSearchParams(text);
        socketId = params.get("socket_id") || "";
        channelName = params.get("channel_name") || "";
      }
    }

    if (!socketId || !channelName) {
      return NextResponse.json({ error: "Geçersiz Pusher isteği." }, { status: 400 });
    }

    // 1. Handle Global Site Presence channel (for tracking platform-wide online status)
    if (channelName === GLOBAL_SITE_PRESENCE_CHANNEL) {
      const authResponse = pusher.authorizeChannel(socketId, channelName, {
        user_id: session.user.id,
        user_info: {
          name: session.user.name ?? "İsimsiz kullanıcı",
          image: session.user.image ?? null,
        },
      });

      return NextResponse.json(authResponse);
    }

    // 2. Handle Club Chat presence channel
    if (channelName.startsWith(CLUB_CHAT_CHANNEL_PREFIX)) {
      const clubId = channelName.slice(CLUB_CHAT_CHANNEL_PREFIX.length);
      if (!clubId || !/^[A-Za-z0-9_\-=@,.;]+$/.test(clubId)) {
        return NextResponse.json({ error: "Geçersiz kanal." }, { status: 400 });
      }

      const role = await getClubAccess(clubId, session.user.id);
      if (!role) {
        return NextResponse.json({ error: "Bu sohbet odasına katılmak için kulüp üyesi olmalısınız." }, { status: 403 });
      }

      const authResponse = pusher.authorizeChannel(socketId, channelName, {
        user_id: session.user.id,
        user_info: {
          name: session.user.name ?? "İsimsiz kullanıcı",
          image: session.user.image ?? null,
          role,
        },
      });

      return NextResponse.json(authResponse);
    }

    // 3. Handle Direct Message (DM) Chat presence channel
    if (channelName.startsWith(DM_CHAT_CHANNEL_PREFIX)) {
      const conversationId = channelName.slice(DM_CHAT_CHANNEL_PREFIX.length);
      if (!conversationId || !/^[A-Za-z0-9_\-=@,.;]+$/.test(conversationId)) {
        return NextResponse.json({ error: "Geçersiz DM kanalı." }, { status: 400 });
      }

      // Check if user is a participant of this conversation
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

      const authResponse = pusher.authorizeChannel(socketId, channelName, {
        user_id: session.user.id,
        user_info: {
          name: session.user.name ?? "İsimsiz kullanıcı",
          image: session.user.image ?? null,
        },
      });

      return NextResponse.json(authResponse);
    }

    // 4. Handle Private User DM channel (for receiving global unread count & new message notifications)
    if (channelName.startsWith(USER_DM_CHANNEL_PREFIX)) {
      const targetUserId = channelName.slice(USER_DM_CHANNEL_PREFIX.length);
      if (targetUserId !== session.user.id) {
        return NextResponse.json({ error: "Yetkisiz kanal erişimi." }, { status: 403 });
      }

      const authResponse = pusher.authorizeChannel(socketId, channelName);
      return NextResponse.json(authResponse);
    }

    return NextResponse.json({ error: "Desteklenmeyen kanal türü." }, { status: 400 });
  } catch (error) {
    console.error("Pusher auth error:", error);
    return NextResponse.json({ error: "Gerçek zamanlı bağlantı doğrulanamadı." }, { status: 500 });
  }
}
