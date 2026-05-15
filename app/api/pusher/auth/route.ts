import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CLUB_CHAT_CHANNEL_PREFIX, getPusherServer } from "@/lib/pusher";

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

    const formData = await req.formData();
    const socketId = String(formData.get("socket_id") || "");
    const channelName = String(formData.get("channel_name") || "");

    if (!socketId || !channelName.startsWith(CLUB_CHAT_CHANNEL_PREFIX)) {
      return NextResponse.json({ error: "Geçersiz Pusher isteği." }, { status: 400 });
    }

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
  } catch (error) {
    console.error("Pusher auth error:", error);
    return NextResponse.json({ error: "Gerçek zamanlı bağlantı doğrulanamadı." }, { status: 500 });
  }
}
