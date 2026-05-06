import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function withDerivedClubPoints(club: any) {
  const memberPoints = club.members?.reduce((total: number, member: any) => total + member.points, 0) ?? 0;
  const { members, ...rest } = club;
  return { ...rest, points: rest.points + memberPoints };
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Giriş yapmalısınız." },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    // Kullanıcının sahip olduğu (başkanlık yaptığı) kulüpler
    const ownedClubs = await prisma.club.findMany({
      where: {
        ownerId: userId,
        isActive: true,
      },
      include: {
        owner: { select: { id: true, name: true, image: true } },
        vicePresident: { select: { id: true, name: true, image: true } },
        _count: { select: { members: true } },
        members: { select: { points: true } },
      },
      orderBy: { points: "desc" },
    });

    // Kullanıcının başkan yardımcısı olduğu kulüpler
    const vicePresidentClubs = await prisma.club.findMany({
      where: {
        vicePresidentId: userId,
        isActive: true,
        NOT: { ownerId: userId }, // Zaten owned'da var, tekrar listelenmesin
      },
      include: {
        owner: { select: { id: true, name: true, image: true } },
        vicePresident: { select: { id: true, name: true, image: true } },
        _count: { select: { members: true } },
        members: { select: { points: true } },
      },
      orderBy: { points: "desc" },
    });

    // Kullanıcının üye olduğu kulüpler (tümü)
    const memberships = await prisma.clubMember.findMany({
      where: {
        userId: userId,
        club: {
          isActive: true,
        },
      },
      include: {
        club: {
          include: {
            owner: { select: { id: true, name: true, image: true } },
            vicePresident: { select: { id: true, name: true, image: true } },
            _count: { select: { members: true } },
            members: { select: { points: true } },
          },
        },
      },
      orderBy: { joinedAt: "desc" },
    });

    // Yönettiği kulüpler = sahip olduğu + başkan yardımcısı olduğu
    const managedClubs = [
      ...ownedClubs.map((club) => ({
        ...withDerivedClubPoints(club),
        userRole: "PRESIDENT" as const,
      })),
      ...vicePresidentClubs.map((club) => ({
        ...withDerivedClubPoints(club),
        userRole: "VICE_PRESIDENT" as const,
      })),
    ];

    // Yönettiği kulüplerin ID'leri
    const managedClubIds = new Set([
      ...ownedClubs.map((c) => c.id),
      ...vicePresidentClubs.map((c) => c.id),
    ]);

    // Üye olduğu kulüpler (yönetici olmadıkları)
    const joinedClubs = memberships
      .filter((m) => !managedClubIds.has(m.club.id))
      .map((m) => ({
        ...withDerivedClubPoints(m.club),
        userRole: m.role,
        userPoints: m.points,
        joinedAt: m.joinedAt,
      }));

    return NextResponse.json({
      managed: managedClubs,
      joined: joinedClubs,
      totalCount: managedClubs.length + joinedClubs.length,
    });
  } catch (error) {
    console.error("My clubs API error:", error);
    return NextResponse.json(
      { error: "Kulüpler yüklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
