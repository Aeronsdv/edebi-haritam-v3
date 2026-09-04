import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditClubGovernance } from "@/lib/club-governance";

async function verifyAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { authorized: false, error: "Giriş yapmalısınız." };

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true }
  });

  if (!user?.isAdmin) return { authorized: false, error: "Bu alana yalnızca yöneticiler erişebilir." };
  return { authorized: true, userId: session.user.id };
}

export async function GET() {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: 403 });
    }

    const cases = await prisma.clubGovernanceCase.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        club: {
          select: {
            id: true,
            name: true,
            slug: true,
            createdAt: true,
            points: true,
            owner: { select: { id: true, name: true, image: true, email: true } },
            vicePresident: { select: { id: true, name: true, image: true, email: true } },
            _count: { select: { members: true } }
          }
        },
        petitions: {
          include: { user: { select: { id: true, name: true, image: true } } }
        },
        elections: {
          include: {
            candidates: { include: { user: { select: { id: true, name: true } } } },
            _count: { select: { votes: true } }
          }
        }
      }
    });

    const clubs = await prisma.club.findMany({
      where: { isActive: true },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        governanceSettings: true,
        _count: { select: { members: true } }
      }
    });

    return NextResponse.json({
      cases,
      clubs,
      summary: {
        totalClubs: clubs.length,
        openWarnings: cases.filter(c => c.status === "OPEN_WARNING").length,
        petitionsPending: cases.filter(c => c.status === "PETITION_PENDING").length,
        votesInProgress: cases.filter(c => c.status === "VOTE_IN_PROGRESS").length,
        electionsInProgress: cases.filter(c => c.status === "ELECTION_IN_PROGRESS").length,
        handoverCompleted: cases.filter(c => c.status === "HANDOVER_COMPLETED").length
      }
    });
  } catch (error) {
    console.error("Admin governance GET error:", error);
    return NextResponse.json({ error: "Yönetim verileri yüklenemedi." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { clubId } = body;

    if (clubId) {
      const result = await auditClubGovernance(clubId);
      return NextResponse.json({ success: true, result });
    }

    // Run audit on all active clubs
    const clubs = await prisma.club.findMany({
      where: { isActive: true },
      select: { id: true, name: true }
    });

    const results = [];
    for (const club of clubs) {
      const res = await auditClubGovernance(club.id);
      results.push({ clubId: club.id, name: club.name, ...res });
    }

    return NextResponse.json({ success: true, results });
  } catch (error) {
    console.error("Admin governance audit trigger error:", error);
    return NextResponse.json({ error: "Denetim tetiklenemedi." }, { status: 500 });
  }
}
