import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClubRole, NotificationType, Prisma } from "@prisma/client";
import { createNotification } from "@/lib/notifications";
import { awardClubPointsTx } from "@/lib/club-points";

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
      return NextResponse.json({ error: "Başvuruları görüntüleme yetkiniz yok." }, { status: 403 });
    }

    const applications = await prisma.clubJoinRequest.findMany({
      where: { clubId: id },
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            email: true,
            verified: true,
            createdAt: true,
            userStats: true
          }
        },
        answers: {
          include: {
            question: true
          }
        }
      }
    });

    return NextResponse.json({ applications });
  } catch (error) {
    console.error("Applications GET error:", error);
    return NextResponse.json({ error: "Başvurular yüklenirken hata oluştu." }, { status: 500 });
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
    const { message, answers } = body;

    const club = await prisma.club.findFirst({
      where: {
        OR: [
          { id },
          { slug: id }
        ]
      },
      include: {
        questions: true,
        _count: { select: { members: true } }
      }
    });

    if (!club || !club.isActive) {
      return NextResponse.json({ error: "Kulüp aktif değil veya bulunamadı." }, { status: 404 });
    }

    if (club._count.members >= club.capacity) {
      return NextResponse.json({ error: "Kulübün üye kontenjanı dolmuştur." }, { status: 400 });
    }

    // Ban check
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { userStats: true }
    });

    if (!user || user.isBanned) {
      return NextResponse.json({ error: "Hesabınız askıya alındığı için başvuru yapamazsınız." }, { status: 403 });
    }

    // Existing membership check
    const existingMember = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: club.id, userId } }
    });
    if (existingMember) {
      return NextResponse.json({ error: "Zaten bu kulübün üyesisiniz." }, { status: 400 });
    }

    // Pending application check
    const existingApp = await prisma.clubJoinRequest.findFirst({
      where: { clubId: club.id, userId, status: "PENDING" }
    });
    if (existingApp) {
      return NextResponse.json({ error: "Zaten değerlendirmede olan bir başvurunuz bulunmaktadır." }, { status: 400 });
    }

    // Mode check
    if (club.admissionMode === "CLOSED" || club.privacy === "kapali") {
      return NextResponse.json({ error: "Bu kulüp şu anda yeni üye alımına kapalıdır." }, { status: 400 });
    }

    if (club.admissionMode === "INVITATION_ONLY" || club.privacy === "davetli") {
      return NextResponse.json({ error: "Bu kulübe yalnızca özel davet bağlantısı ile katılabilirsiniz." }, { status: 400 });
    }

    // Check automated criteria
    let criteria = {
      minAccountAgeDays: 0,
      minUserPoints: 0,
      requireVerifiedProfile: false,
      requireCompleteProfile: false
    };
    if (club.admissionCriteria) {
      try {
        criteria = { ...criteria, ...JSON.parse(club.admissionCriteria) };
      } catch {}
    }

    const accountAgeDays = Math.floor((Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24));
    const userScore = user.userStats?.[0]?.score || 0;
    const isVerified = user.verified;
    const isComplete = !!(user.name && user.image && user.bio);

    if (accountAgeDays < (criteria.minAccountAgeDays || 0)) {
      return NextResponse.json({
        error: `Hesap yaşınız en az ${criteria.minAccountAgeDays} gün olmalıdır (Şu anki: ${accountAgeDays} gün).`
      }, { status: 400 });
    }

    if (userScore < (criteria.minUserPoints || 0)) {
      return NextResponse.json({
        error: `Edebi Haritam puanınız en az ${criteria.minUserPoints} olmalıdır (Şu anki: ${userScore}).`
      }, { status: 400 });
    }

    if (criteria.requireVerifiedProfile && !isVerified) {
      return NextResponse.json({
        error: "Bu kulübe katılmak için doğrulanmış profile sahip olmalısınız."
      }, { status: 400 });
    }

    if (criteria.requireCompleteProfile && !isComplete) {
      return NextResponse.json({
        error: "Bu kulübe katılmak için profil bilgilerinizi (isim, fotoğraf ve biyografi) eksiksiz doldurmalısınız."
      }, { status: 400 });
    }

    // If DIRECT_JOIN -> join immediately
    if (club.admissionMode === "DIRECT_JOIN" || club.privacy === "acik") {
      const member = await prisma.$transaction(async (tx) => {
        const freshClub = await tx.club.findUnique({
          where: { id: club.id },
          select: { capacity: true, isActive: true, admissionMode: true, privacy: true, _count: { select: { members: true } } }
        });
        if (!freshClub?.isActive || freshClub._count.members >= freshClub.capacity) {
          throw new Error("CLUB_NOT_AVAILABLE");
        }
        if (freshClub.admissionMode !== "DIRECT_JOIN" && freshClub.privacy !== "acik") {
          throw new Error("ADMISSION_MODE_CHANGED");
        }

        const m = await tx.clubMember.create({
          data: {
            clubId: club.id,
            userId,
            role: ClubRole.MEMBER,
            points: 0
          }
        });
        await awardClubPointsTx(tx, {
          clubId: club.id,
          userId,
          points: 5,
          source: "MEMBER_JOIN",
          reason: "Kulübe doğrudan katılım",
          sourceKey: `direct_join_${club.id}_${userId}`
        });
        return m;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

      return NextResponse.json({ success: true, directJoin: true, member });
    }

    // Validate required questions
    const answerEntries: { questionId: string; value: string }[] = [];
    const submittedAnswers = Array.isArray(answers) ? answers : [];
    for (const q of club.questions) {
      const provided = submittedAnswers.find((a: any) => a?.questionId === q.id);
      const isEmptyArray = Array.isArray(provided?.value) && provided.value.length === 0;
      if (q.isRequired && (!provided || provided.value === undefined || provided.value === null || isEmptyArray || (typeof provided.value === "string" && !provided.value.trim()))) {
        return NextResponse.json({ error: `"${q.prompt}" sorusu zorunludur.` }, { status: 400 });
      }
      if (provided && provided.value !== undefined) {
        answerEntries.push({
          questionId: q.id,
          value: typeof provided.value === "string" ? provided.value.trim() : JSON.stringify(provided.value)
        });
      }
    }

    // Create or Upsert Application
    const application = await prisma.$transaction(async (tx) => {
      const app = await tx.clubJoinRequest.upsert({
        where: { clubId_userId: { clubId: club.id, userId } },
        create: {
          clubId: club.id,
          userId,
          message: message ? message.trim() : null,
          status: "PENDING",
          criteriaSnapshot: JSON.stringify({
            criteria,
            userStats: {
              accountAgeDays,
              userScore,
              isVerified,
              isComplete
            }
          })
        },
        update: {
          message: message ? message.trim() : null,
          status: "PENDING",
          reviewNotes: null,
          reviewedBy: null,
          reviewedAt: null,
          createdAt: new Date(),
          criteriaSnapshot: JSON.stringify({
            criteria,
            userStats: {
              accountAgeDays,
              userScore,
              isVerified,
              isComplete
            }
          })
        }
      });

      // Clear any previous answers for this request
      await tx.clubApplicationAnswer.deleteMany({
        where: { requestId: app.id }
      });

      for (const ans of answerEntries) {
        await tx.clubApplicationAnswer.create({
          data: {
            requestId: app.id,
            questionId: ans.questionId,
            value: ans.value
          }
        });
      }

      return app;
    });

    // Notify President & Vice President
    const managers = [club.ownerId, club.vicePresidentId].filter(Boolean) as string[];
    for (const mId of managers) {
      createNotification({
        userId: mId,
        type: NotificationType.CLUB_APPLICATION_RECEIVED,
        title: "Yeni Kulüp Başvurusu!",
        message: `${user.name || "Bir kullanıcı"} ${club.name} kulübüne katılmak için başvurdu.`,
        url: `/topluluk/kuluplerim/yonet/${club.id}?tab=applications`
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, application });
  } catch (error) {
    console.error("Application submit POST error:", error);
    if (error instanceof Error && ["CLUB_NOT_AVAILABLE", "ADMISSION_MODE_CHANGED"].includes(error.message)) {
      return NextResponse.json({ error: "Kulüp kapasitesi veya üyelik ayarları değişti. Lütfen sayfayı yenileyin." }, { status: 409 });
    }
    return NextResponse.json({ error: "Başvuru gönderilemedi." }, { status: 500 });
  }
}
