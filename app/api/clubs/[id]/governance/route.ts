import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getClubGovernanceSettings,
  auditClubGovernance,
  calculatePetitionThreshold
} from "@/lib/club-governance";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }
    const { id } = await params;

    const club = await prisma.club.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, image: true, email: true } },
        vicePresident: { select: { id: true, name: true, image: true, email: true } },
        governanceCases: {
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            petitions: {
              include: { user: { select: { id: true, name: true, image: true } } }
            },
            elections: {
              include: {
                candidates: { include: { user: { select: { id: true, name: true, image: true } } } },
                votes: true
              }
            }
          }
        },
        presidentTerms: {
          orderBy: { startedAt: "desc" },
          include: { user: { select: { id: true, name: true, image: true } } }
        },
        _count: { select: { members: true } }
      }
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const [member, currentUser] = await Promise.all([
      prisma.clubMember.findUnique({
        where: { clubId_userId: { clubId: id, userId } },
        select: { role: true }
      }),
      prisma.user.findUnique({ where: { id: userId }, select: { isAdmin: true } })
    ]);

    const isMember = !!member;
    const isManager =
      club.ownerId === userId ||
      club.vicePresidentId === userId ||
      member?.role === "MODERATOR" ||
      !!currentUser?.isAdmin;
    if (!isMember && !isManager) {
      return NextResponse.json({ error: "Bu kulübün yönetim bilgilerini görme yetkiniz yok." }, { status: 403 });
    }

    const settings = await getClubGovernanceSettings(id);
    const petitionThreshold = await calculatePetitionThreshold(id);

    const activeCase = club.governanceCases.find(
      c => !["RESOLVED", "HANDOVER_COMPLETED", "DISMISSED"].includes(c.status)
    );

    let hasSignedPetition = false;
    let hasVoted = false;
    if (activeCase) {
      hasSignedPetition = activeCase.petitions.some(p => p.userId === userId);
      const activeElection = activeCase.elections.find(e => e.stage === "VOTING");
      if (activeElection) {
        hasVoted = activeElection.votes.some(v => v.voterId === userId);
      }
    }

    const sanitizeCase = (governanceCase: (typeof club.governanceCases)[number]) => ({
      ...governanceCase,
      petitions: governanceCase.petitions.map(({ userId: _userId, ...petition }) =>
        isManager ? { ...petition, userId: _userId } : { id: petition.id, createdAt: petition.createdAt }
      ),
      elections: governanceCase.elections.map(({ votes: _votes, ...election }) => ({
        ...election,
        voteCount: _votes.length,
        ...(isManager ? { votes: _votes } : {})
      }))
    });

    return NextResponse.json({
      club: {
        id: club.id,
        name: club.name,
        slug: club.slug,
        owner: isManager ? club.owner : { ...club.owner, email: undefined },
        vicePresident: isManager && club.vicePresident
          ? club.vicePresident
          : club.vicePresident ? { ...club.vicePresident, email: undefined } : null,
        memberCount: club._count.members,
        createdAt: club.createdAt
      },
      settings,
      activeCase: activeCase ? sanitizeCase(activeCase) : null,
      pastCases: club.governanceCases.filter(c => c.id !== activeCase?.id).map(sanitizeCase),
      presidentTerms: club.presidentTerms,
      petitionThreshold,
      hasSignedPetition,
      hasVoted,
      isMember,
      isManager
    });
  } catch (error) {
    console.error("Governance GET error:", error);
    return NextResponse.json({ error: "Yönetim durumu yüklenemedi." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    const club = await prisma.club.findUnique({
      where: { id },
      select: { id: true, ownerId: true }
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isAdmin: true }
    });

    const isPresident = club.ownerId === session.user.id;
    const isAdmin = !!user?.isAdmin;

    if (!isPresident && !isAdmin) {
      return NextResponse.json({ error: "Yönetim ayarlarını sadece Kulüp Başkanı veya Admin değiştirebilir." }, { status: 403 });
    }

    const activityMinPoints = body.activityMinPoints !== undefined ? Number(body.activityMinPoints) : undefined;
    const activityWindowDays = body.activityWindowDays !== undefined ? Number(body.activityWindowDays) : undefined;
    const gracePeriodDays = body.gracePeriodDays !== undefined ? Number(body.gracePeriodDays) : undefined;
    if (
      (activityMinPoints !== undefined && (!Number.isFinite(activityMinPoints) || activityMinPoints < 0)) ||
      (activityWindowDays !== undefined && (!Number.isInteger(activityWindowDays) || activityWindowDays < 1 || activityWindowDays > 365)) ||
      (gracePeriodDays !== undefined && (!Number.isInteger(gracePeriodDays) || gracePeriodDays < 1 || gracePeriodDays > 365))
    ) {
      return NextResponse.json({ error: "Yönetim politikası değerleri geçersiz." }, { status: 400 });
    }

    const settings = await prisma.clubGovernanceSettings.upsert({
      where: { clubId: id },
      update: {
        ...(body.autoHandoverEnabled !== undefined ? { autoHandoverEnabled: !!body.autoHandoverEnabled } : {}),
        ...(activityMinPoints !== undefined ? { activityMinPoints } : {}),
        ...(activityWindowDays !== undefined ? { activityWindowDays } : {}),
        ...(gracePeriodDays !== undefined ? { gracePeriodDays } : {})
      },
      create: {
        clubId: id,
        autoHandoverEnabled: !!body.autoHandoverEnabled,
        activityMinPoints: activityMinPoints ?? 25,
        activityWindowDays: activityWindowDays ?? 30,
        gracePeriodDays: gracePeriodDays ?? 14
      }
    });

    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error("Governance settings PUT error:", error);
    return NextResponse.json({ error: "Ayarlar güncellenemedi." }, { status: 500 });
  }
}
