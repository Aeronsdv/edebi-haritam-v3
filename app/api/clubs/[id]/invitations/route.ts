import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createClubInvitation } from "@/lib/club-invitations";
import { ClubInvitationType } from "@prisma/client";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const club = await prisma.club.findUnique({
      where: { id },
      select: { id: true, ownerId: true, vicePresidentId: true }
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId: session.user.id } },
      select: { role: true },
    });

    const isManager =
      club.ownerId === session.user.id ||
      club.vicePresidentId === session.user.id ||
      membership?.role === "MODERATOR";
    if (!isManager) {
      return NextResponse.json({ error: "Davetleri görüntüleme yetkiniz yok." }, { status: 403 });
    }

    const invitations = await prisma.clubInvitation.findMany({
      where: { clubId: id },
      orderBy: { createdAt: "desc" },
      include: {
        creator: { select: { id: true, name: true, image: true } },
        targetUser: { select: { id: true, name: true, image: true } }
      }
    });

    return NextResponse.json({ invitations });
  } catch (error) {
    console.error("Invitations GET error:", error);
    return NextResponse.json({ error: "Davetler yüklenirken hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { type, targetUserId, maxUses, expiresInDays } = body;

    const club = await prisma.club.findUnique({
      where: { id },
      select: { id: true, ownerId: true, vicePresidentId: true }
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId: session.user.id } },
      select: { role: true },
    });

    const isManager =
      club.ownerId === session.user.id ||
      club.vicePresidentId === session.user.id ||
      membership?.role === "MODERATOR";
    if (!isManager) {
      return NextResponse.json({ error: "Davet oluşturma yetkiniz yok." }, { status: 403 });
    }

    const result = await createClubInvitation({
      clubId: id,
      creatorId: session.user.id,
      type: type === "USER_SPECIFIC" ? ClubInvitationType.USER_SPECIFIC : ClubInvitationType.SHAREABLE_LINK,
      targetUserId: targetUserId || null,
      maxUses: maxUses ? parseInt(maxUses, 10) : undefined,
      expiresInDays: expiresInDays ? parseInt(expiresInDays, 10) : undefined
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    console.error("Invitation POST error:", error);
    return NextResponse.json({ error: error.message || "Davet oluşturulamadı." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const invitationId = searchParams.get("invitationId");

    if (!invitationId) {
      return NextResponse.json({ error: "Davet ID gerekli." }, { status: 400 });
    }

    const club = await prisma.club.findUnique({
      where: { id },
      select: { id: true, ownerId: true, vicePresidentId: true }
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId: session.user.id } },
      select: { role: true },
    });

    const isManager =
      club.ownerId === session.user.id ||
      club.vicePresidentId === session.user.id ||
      membership?.role === "MODERATOR";
    if (!isManager) {
      return NextResponse.json({ error: "Davet iptal etme yetkiniz yok." }, { status: 403 });
    }

    const result = await prisma.clubInvitation.updateMany({
      where: { id: invitationId, clubId: id },
      data: { isRevoked: true }
    });

    if (result.count === 0) {
      return NextResponse.json({ error: "Davet bulunamadı." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Invitation DELETE error:", error);
    return NextResponse.json({ error: "Davet iptal edilemedi." }, { status: 500 });
  }
}
