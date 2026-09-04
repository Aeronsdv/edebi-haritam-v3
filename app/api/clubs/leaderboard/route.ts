import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClubLevel, getPersonalRank } from "@/lib/club-ranks";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") === "monthly" ? "monthly" : "all";

    const clubs = await prisma.club.findMany({
      where: { isActive: true },
      include: {
        owner: { select: { id: true, name: true, image: true } },
        vicePresident: { select: { id: true, name: true, image: true } },
        _count: { select: { members: true } },
        members: {
          select: {
            userId: true,
            role: true,
            points: true,
            user: { select: { id: true, name: true, image: true } }
          }
        }
      }
    });

    let leaderboardData: any[] = [];

    if (period === "monthly") {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      // Aggregate points from ClubPointLedger
      const recentPoints = await prisma.clubPointLedger.groupBy({
        by: ["clubId"],
        where: {
          isCancelled: false,
          createdAt: { gte: thirtyDaysAgo }
        },
        _sum: { points: true }
      });

      const pointsMap = new Map<string, number>();
      recentPoints.forEach(p => {
        pointsMap.set(p.clubId, p._sum.points || 0);
      });

      leaderboardData = clubs.map(club => {
        const points = pointsMap.get(club.id) || 0;
        const rankInfo = getClubLevel(points);

        let userStatus: string | null = null;
        if (userId) {
          if (club.owner.id === userId) {
            userStatus = "OWNER";
          } else if (club.vicePresident?.id === userId) {
            userStatus = "VICE_PRESIDENT";
          } else if (club.members?.some((member: any) => member.userId === userId)) {
            userStatus = "MEMBER";
          }
        }

        return {
          id: club.id,
          name: club.name,
          slug: club.slug,
          logo: club.logo,
          cover: club.cover,
          description: club.description,
          category: club.category,
          rules: club.rules,
          capacity: club.capacity,
          privacy: club.privacy,
          admissionMode: club.admissionMode,
          isActive: club.isActive,
          owner: club.owner,
          vicePresident: club.vicePresident,
          _count: { members: club._count.members },
          memberCount: club._count.members,
          points,
          rankInfo,
          userStatus,
          members: club.members
        };
      });
    } else {
      leaderboardData = clubs.map(club => {
        const points = club.points;
        const rankInfo = getClubLevel(points);

        let userStatus: string | null = null;
        if (userId) {
          if (club.owner.id === userId) {
            userStatus = "OWNER";
          } else if (club.vicePresident?.id === userId) {
            userStatus = "VICE_PRESIDENT";
          } else if (club.members?.some((member: any) => member.userId === userId)) {
            userStatus = "MEMBER";
          }
        }

        return {
          id: club.id,
          name: club.name,
          slug: club.slug,
          logo: club.logo,
          cover: club.cover,
          description: club.description,
          category: club.category,
          rules: club.rules,
          capacity: club.capacity,
          privacy: club.privacy,
          admissionMode: club.admissionMode,
          isActive: club.isActive,
          owner: club.owner,
          vicePresident: club.vicePresident,
          _count: { members: club._count.members },
          memberCount: club._count.members,
          points,
          rankInfo,
          userStatus,
          members: club.members
        };
      });
    }

    // Sort descending by points
    leaderboardData.sort((a, b) => b.points - a.points);

    // Assign rank positions
    const rankedClubs = leaderboardData.map((c, index) => ({
      ...c,
      rank: index + 1
    }));

    // If userId, determine user's personal ranks in their clubs and user's clubs' positions
    let userSummary: any = null;
    if (userId) {
      const userClubs = rankedClubs.filter(c =>
        c.members?.some((m: any) => m.userId === userId)
      );

      const userClubsWithPersonalRank = userClubs.map(c => {
        const member = c.members.find((m: any) => m.userId === userId);
        const memberPoints = member?.points || 0;
        const personalRank = getPersonalRank(memberPoints);
        return {
          clubId: c.id,
          clubName: c.name,
          clubSlug: c.slug,
          clubLogo: c.logo,
          clubLeaderboardRank: c.rank,
          clubPoints: c.points,
          clubLevel: c.rankInfo,
          memberRole: member?.role,
          memberPoints,
          personalRank
        };
      });

      userSummary = {
        clubs: userClubsWithPersonalRank,
        totalClubs: userClubs.length,
        bestClubRank: userClubs.length > 0 ? Math.min(...userClubs.map(c => c.rank)) : null
      };
    }

    // Clean up internal members array from the public response
    const sanitizedClubs = rankedClubs.map(({ members, ...rest }) => rest);

    return NextResponse.json({
      period,
      clubs: sanitizedClubs,
      top5: sanitizedClubs.slice(0, 5),
      userSummary
    });
  } catch (error) {
    console.error("Leaderboard API error:", error);
    return NextResponse.json({ error: "Sıralama yüklenirken hata oluştu." }, { status: 500 });
  }
}
