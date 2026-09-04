import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

    // Kulüp oluşturma başvuruları
    const creationRequests = await prisma.clubRequest.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        club: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            _count: { select: { members: true } },
          },
        },
      },
    });

    // Kulübe katılma başvuruları
    let joinRequests: any[] = [];
    try {
      joinRequests = await (prisma as any).clubJoinRequest.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        include: {
          club: {
            select: {
              id: true,
              name: true,
              slug: true,
              logo: true,
              category: true,
              privacy: true,
              admissionMode: true,
              _count: { select: { members: true } },
            },
          },
        },
      });
    } catch {
      // Model may not be generated yet
      joinRequests = [];
    }

    return NextResponse.json({
      creationRequests,
      joinRequests,
    });
  } catch (error) {
    console.error("My applications API error:", error);
    return NextResponse.json(
      { error: "Başvurular yüklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
