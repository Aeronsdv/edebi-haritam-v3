import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor" }, { status: 401 });
    }

    const { id } = await params;
    const decodedId = decodeURIComponent(id).trim();

    const club = await prisma.club.findFirst({
      where: {
        OR: [
          { id: id },
          { id: decodedId },
          { slug: id },
          { slug: decodedId },
        ],
      },
      include: {
        owner: {
          select: { id: true, name: true, image: true },
        },
        vicePresident: {
          select: { id: true, name: true, image: true },
        },
        _count: {
          select: { members: true },
        },
        members: {
          orderBy: { points: "desc" },
          include: {
            user: {
              select: { id: true, name: true, image: true },
            },
          },
        },
      },
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı" }, { status: 404 });
    }

    const userMemberInfo = await prisma.clubMember.findUnique({
      where: {
        clubId_userId: {
          clubId: club.id,
          userId: session.user.id,
        },
      },
    });

    const derivedRole =
      club.ownerId === session.user.id
        ? "PRESIDENT"
        : club.vicePresidentId === session.user.id
          ? "VICE_PRESIDENT"
          : userMemberInfo?.role;

    if (!derivedRole && !userMemberInfo) {
      return NextResponse.json(
        { error: "Bu kulübün detaylarını görüntülemek için kulüp üyesi olmanız gerekiyor" },
        { status: 403 }
      );
    }

    const memberPoints = club.members.reduce((total, member) => total + member.points, 0);

    return NextResponse.json({
      club: {
        ...club,
        points: club.points + memberPoints,
      },
      isMember: !!userMemberInfo,
      userRole: derivedRole ?? null,
      userPoints: userMemberInfo?.points ?? 0,
      joinedAt: userMemberInfo?.joinedAt ?? null,
    });
  } catch (error) {
    console.error("Club details fetch error:", error);
    return NextResponse.json({ error: "Sunucu hatası oluştu" }, { status: 500 });
  }
}
