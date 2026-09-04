import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotificationsForUsers } from "@/lib/notifications";
import { logActivity } from "@/lib/activity-logger";
import { AchievementManager } from "@/lib/achievements/manager";
import { Prisma } from "@prisma/client";
import { awardClubPointsTx } from "@/lib/club-points";

export async function POST(req: NextRequest) {
  try {
    const { session, error, status } = await verifyUserSession();
 
    if (error || !session?.user?.id) {
      return NextResponse.json(
        { error: error || "Başvuru yapabilmek için giriş yapmalısınız." },
        { status: status || 401 }
      );
    }

    const body = await req.json();
    const { clubId, message } = body;

    if (!clubId) {
      return NextResponse.json(
        { error: "Kulüp bilgisi eksik." },
        { status: 400 }
      );
    }

    const userId = session.user.id;

    // Kulüp var mı ve aktif mi?
    const club = await prisma.club.findUnique({
      where: { id: clubId },
      select: {
        id: true,
        name: true,
        slug: true,
        ownerId: true,
        vicePresidentId: true,
        privacy: true,
        admissionMode: true,
        capacity: true,
        admissionCriteria: true,
        isActive: true,
        _count: { select: { members: true } }
      },
    });

    if (!club || !club.isActive) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    // Kulüp yöneticisi mi?
    if (club.ownerId === userId || club.vicePresidentId === userId) {
      return NextResponse.json({ error: "Zaten bu kulübün yöneticisisiniz." }, { status: 400 });
    }

    // Zaten üye mi?
    const existingMember = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId, userId } },
    });

    if (existingMember) {
      return NextResponse.json({ error: "Zaten bu kulübün üyesisiniz." }, { status: 400 });
    }

    // Kapasite kontrolü
    if (club.capacity && club._count.members >= club.capacity) {
      return NextResponse.json({ error: "Kulübün üye kontenjanı dolmuştur." }, { status: 400 });
    }

    // Kapalı kulüp kontrolü
    if (club.admissionMode === "CLOSED" || club.privacy === "kapali") {
      return NextResponse.json({ error: "Bu kulüp şu anda yeni üye alımına kapalıdır." }, { status: 400 });
    }

    // Yalnızca davetli kulüp kontrolü
    if (club.admissionMode === "INVITATION_ONLY" || club.privacy === "davetli") {
      return NextResponse.json({ error: "Bu kulübe yalnızca geçerli bir davet bağlantısı ile katılabilirsiniz." }, { status: 400 });
    }

    // Başvuru gerektiren kulüp kontrolü -> Kullanıcıyı başvuru sayfasına yönlendir
    if (club.admissionMode === "APPLICATION" || club.privacy === "onayli") {
      return NextResponse.json({
        error: "Bu kulüp başvuru formu gerektirmektedir. Lütfen başvuru sayfasından form doldurunuz.",
        requiresApplication: true,
        redirectUrl: `/topluluk/kulupler/${club.slug || club.id}/basvuru`
      }, { status: 400 });
    }

    // Kulüp doğrudan katılıma açık ise kriterleri kontrol et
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

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { userStats: true }
    });

    if (!user || user.isBanned) {
      return NextResponse.json({ error: "Hesabınız askıya alındığı için katılamazsınız." }, { status: 403 });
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

    // Üyelik, kapasite kontrolü, puan ve başvuru kaydı tek atomik işlemde tutulur.
    await prisma.$transaction(async (tx) => {
      const freshClub = await tx.club.findUnique({
        where: { id: clubId },
        select: { capacity: true, isActive: true, admissionMode: true, privacy: true, _count: { select: { members: true } } }
      });
      if (!freshClub?.isActive) throw new Error("CLUB_NOT_ACTIVE");
      if (freshClub.admissionMode !== "DIRECT_JOIN" || freshClub.privacy !== "acik") {
        throw new Error("ADMISSION_MODE_CHANGED");
      }
      if (freshClub._count.members >= freshClub.capacity) throw new Error("CLUB_CAPACITY_FULL");

      await tx.clubMember.create({
        data: { clubId, userId, role: "MEMBER", points: 0 }
      });

      await awardClubPointsTx(tx, {
        clubId,
        userId,
        points: 5,
        source: "MEMBER_JOIN",
        reason: "Kulübe doğrudan katılım",
        sourceKey: `direct_join_${clubId}_${userId}`
      });

      await tx.clubJoinRequest.upsert({
        where: { clubId_userId: { clubId, userId } },
        create: {
          clubId,
          userId,
          message: message?.trim() || null,
          status: "APPROVED",
          reviewedAt: new Date(),
        },
        update: {
          message: message?.trim() || null,
          status: "APPROVED",
          reviewedAt: new Date(),
        }
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    await createNotificationsForUsers({
      userIds: [club.ownerId, club.vicePresidentId].filter((id): id is string => !!id && id !== userId),
      title: `${club.name} kulübüne yeni üye katıldı`,
      message: "Açık kulübe yeni bir üye katıldı.",
      url: `/topluluk/kuluplerim/${clubId}`
    });

    // Log the activity
    await logActivity({
      userId,
      action: "USER_CLUB_JOIN",
      entityType: "CLUB",
      entityId: clubId,
      entityName: club.name,
    });

    // Daily task progress
    try {
      const { progressDailyTask } = await import("@/lib/daily-tasks");
      await progressDailyTask(userId, "JOIN_CLUB");
    } catch (taskErr) {
      console.error("Daily task progress error for JOIN_CLUB:", taskErr);
    }

    // Achievement tracking
    let unlockedAchievements: any[] = [];
    try {
      unlockedAchievements = await AchievementManager.trackEvent(userId, 'JOIN_CLUB');
    } catch (achErr) {
      console.error("Achievement track error for JOIN_CLUB:", achErr);
    }

    return NextResponse.json({
      success: true,
      joined: true,
      unlockedAchievements,
      message: "Kulübe başarıyla katıldın!",
    });
  } catch (error) {
    console.error("Club join request API error:", error);
    if (error instanceof Error) {
      if (error.message === "CLUB_CAPACITY_FULL") {
        return NextResponse.json({ error: "Kulübün üye kontenjanı dolmuştur." }, { status: 409 });
      }
      if (error.message === "CLUB_NOT_ACTIVE" || error.message === "ADMISSION_MODE_CHANGED") {
        return NextResponse.json({ error: "Kulübün üyelik ayarları değişti. Lütfen sayfayı yenileyin." }, { status: 409 });
      }
    }
    return NextResponse.json(
      { error: "İşlem sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}
