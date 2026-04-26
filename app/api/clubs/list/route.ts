import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    const clubs = await prisma.club.findMany({
      where: { isActive: true },
      orderBy: { points: "desc" },
      include: {
        owner: { select: { id: true, name: true, image: true } },
        vicePresident: { select: { id: true, name: true, image: true } },
        _count: { select: { members: true } },
        ...(userId
          ? { members: { where: { userId }, select: { id: true, role: true } } }
          : {}),
      },
    });

    // Her kulüp için kullanıcının durumunu ekle
    const clubsWithUserStatus = clubs.map((club: any) => {
      let userStatus: string | null = null;

      if (userId) {
        if (club.owner.id === userId) {
          userStatus = "OWNER";
        } else if (club.vicePresident?.id === userId) {
          userStatus = "VICE_PRESIDENT";
        } else if (club.members && club.members.length > 0) {
          userStatus = "MEMBER";
        }
      }

      // members dizisini kaldır (sadece userStatus yeterli)
      const { members, ...rest } = club;
      return { ...rest, userStatus };
    });

    return NextResponse.json({ clubs: clubsWithUserStatus });
  } catch (error) {
    console.error("Clubs list API error:", error);
    return NextResponse.json(
      { error: "Kulüpler yüklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
