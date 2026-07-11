import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const currentUserId = session?.user?.id;

    let whereClause: any = {};
    if (currentUserId) {
      // Exclude self and already followed users
      whereClause = {
        id: { not: currentUserId },
        followers: {
          none: {
            followerId: currentUserId
          }
        }
      };
    }

    // Fetch recommended users
    const users = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        verified: true,
        _count: {
          select: {
            followers: true
          }
        }
      },
      orderBy: [
        { verified: "desc" },
        { createdAt: "desc" }
      ],
      take: 4
    });

    // Format output
    const recommendedUsers = users.map(user => ({
      id: user.id,
      name: user.name || "Edebi Haritam Üyesi",
      username: user.email ? user.email.split("@")[0] : "edebi_uye",
      image: user.image,
      verified: user.verified,
      followerCount: user._count.followers
    }));

    return NextResponse.json({
      success: true,
      users: recommendedUsers
    });
  } catch (error) {
    console.error("Error fetching recommended users:", error);
    return NextResponse.json(
      { error: "Önerilen kullanıcılar listelenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
