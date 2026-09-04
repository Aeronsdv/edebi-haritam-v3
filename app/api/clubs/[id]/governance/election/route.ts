import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ElectionStage } from "@prisma/client";
import { concludeElection } from "@/lib/club-governance";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    const { id } = await params;

    if (!userId) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const [clubAccess, currentUser] = await Promise.all([
      prisma.club.findUnique({
        where: { id },
        select: {
          ownerId: true,
          vicePresidentId: true,
          members: { where: { userId }, take: 1, select: { id: true } }
        }
      }),
      prisma.user.findUnique({ where: { id: userId }, select: { isAdmin: true } })
    ]);
    const canView = !!clubAccess && (
      clubAccess.ownerId === userId ||
      clubAccess.vicePresidentId === userId ||
      clubAccess.members.length > 0 ||
      !!currentUser?.isAdmin
    );
    if (!canView) {
      return NextResponse.json({ error: "Bu kulübün seçim bilgilerini görme yetkiniz yok." }, { status: 403 });
    }

    const election = await prisma.clubElection.findFirst({
      where: {
        clubId: id,
        stage: { in: [ElectionStage.NOMINATION, ElectionStage.VOTING] }
      },
      include: {
        candidates: {
          include: {
            user: { select: { id: true, name: true, image: true, bio: true } },
            _count: { select: { votes: true } }
          }
        },
        votes: {
          select: { voterId: true, isYes: true, candidateId: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    if (!election) {
      return NextResponse.json({ election: null });
    }

    // Check if stage should automatically transition or conclude
    const now = new Date();
    if (election.stage === ElectionStage.NOMINATION && election.nominationEndsAt && now >= election.nominationEndsAt) {
      await prisma.clubElection.update({
        where: { id: election.id },
        data: { stage: ElectionStage.VOTING }
      });
      election.stage = ElectionStage.VOTING;
    } else if (election.stage === ElectionStage.VOTING && now >= election.votingEndsAt) {
      await concludeElection(election.id);
      return NextResponse.json({ election: null, message: "Seçim süresi dolduğu için sonuçlandırıldı." });
    }

    const hasVoted = userId ? election.votes.some(v => v.voterId === userId) : false;
    const isCandidate = userId ? election.candidates.some(c => c.userId === userId) : false;

    // Sanitize vote data for non-manager voters
    const totalVotes = election.votes.length;
    const yesVotes = election.votes.filter(v => v.isYes === true).length;
    const noVotes = election.votes.filter(v => v.isYes === false).length;

    return NextResponse.json({
      election: {
        id: election.id,
        isConfidenceVote: election.isConfidenceVote,
        targetUserId: election.targetUserId,
        stage: election.stage,
        nominationEndsAt: election.nominationEndsAt,
        votingEndsAt: election.votingEndsAt,
        candidates: election.candidates.map(c => ({
          id: c.id,
          userId: c.userId,
          name: c.user.name,
          image: c.user.image,
          bio: c.user.bio,
          statement: c.statement,
          voteCount: c._count.votes
        })),
        totalVotes,
        yesVotes,
        noVotes
      },
      hasVoted,
      isCandidate
    });
  } catch (error) {
    console.error("Election GET error:", error);
    return NextResponse.json({ error: "Seçim bilgileri yüklenemedi." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const { id } = await params;
    const body = await req.json();
    const { action, electionId, statement, candidateId, isYes } = body;

    // Check club membership
    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId } }
    });

    if (!membership) {
      return NextResponse.json({ error: "Yalnızca kulüp üyeleri seçim işlemlerine katılabilir." }, { status: 403 });
    }

    const election = await prisma.clubElection.findUnique({
      where: { id: electionId },
      include: {
        candidates: true,
        votes: true
      }
    });

    if (!election || election.clubId !== id) {
      return NextResponse.json({ error: "Seçim bulunamadı." }, { status: 404 });
    }

    // Action 1: NOMINATE
    if (action === "NOMINATE") {
      if (election.stage !== ElectionStage.NOMINATION) {
        return NextResponse.json({ error: "Adaylık süreci açık değil." }, { status: 400 });
      }

      if (election.nominationEndsAt && new Date() >= election.nominationEndsAt) {
        return NextResponse.json({ error: "Adaylık süresi dolmuştur." }, { status: 400 });
      }

      const existingCandidate = election.candidates.find(c => c.userId === userId);
      if (existingCandidate) {
        return NextResponse.json({ error: "Zaten adaysınız." }, { status: 400 });
      }

      const candidate = await prisma.clubElectionCandidate.create({
        data: {
          electionId,
          userId,
          statement: statement?.trim() || null
        }
      });

      return NextResponse.json({ success: true, candidate });
    }

    // Action 2: VOTE
    if (action === "VOTE") {
      if (election.stage !== ElectionStage.VOTING) {
        return NextResponse.json({ error: "Oylama aşaması aktif değil." }, { status: 400 });
      }

      if (new Date() >= election.votingEndsAt) {
        return NextResponse.json({ error: "Oylama süresi dolmuştur." }, { status: 400 });
      }

      const alreadyVoted = election.votes.some(v => v.voterId === userId);
      if (alreadyVoted) {
        return NextResponse.json({ error: "Bu seçimde zaten oy kullandınız." }, { status: 400 });
      }

      if (election.isConfidenceVote) {
        if (typeof isYes !== "boolean") {
          return NextResponse.json({ error: "Güven oylaması için Evet veya Hayır tercihi yapılmalıdır." }, { status: 400 });
        }

        await prisma.clubElectionVote.create({
          data: {
            electionId,
            voterId: userId,
            isYes
          }
        });
      } else {
        if (!candidateId) {
          return NextResponse.json({ error: "Oy vermek için bir aday seçmelisiniz." }, { status: 400 });
        }

        const candidateExists = election.candidates.some(c => c.id === candidateId);
        if (!candidateExists) {
          return NextResponse.json({ error: "Geçersiz aday seçimi." }, { status: 400 });
        }

        await prisma.clubElectionVote.create({
          data: {
            electionId,
            voterId: userId,
            candidateId
          }
        });
      }

      return NextResponse.json({ success: true, message: "Oyunuz başarıyla kaydedildi." });
    }

    // Action 3: CONCLUDE (can be triggered once voting ends)
    if (action === "CONCLUDE") {
      if (election.stage !== ElectionStage.VOTING) {
        return NextResponse.json({ error: "Seçim yalnızca oylama aşamasında sonuçlandırılabilir." }, { status: 400 });
      }

      if (new Date() < election.votingEndsAt) {
        return NextResponse.json({ error: "Oylama süresi henüz dolmadı." }, { status: 400 });
      }

      await concludeElection(electionId);
      return NextResponse.json({ success: true, message: "Seçim sonuçlandırıldı." });
    }

    return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
  } catch (error) {
    console.error("Election action POST error:", error);
    return NextResponse.json({ error: "Seçim işlemi gerçekleştirilemedi." }, { status: 500 });
  }
}
