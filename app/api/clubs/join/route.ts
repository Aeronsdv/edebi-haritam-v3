import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotificationsForUsers } from "@/lib/notifications";
import { logActivity } from "@/lib/activity-logger";
import { AchievementManager } from "@/lib/achievements/manager";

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
      select: { id: true, name: true, ownerId: true, vicePresidentId: true, privacy: true },
    });

    if (!club) {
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

    // Kulüp açıksa direkt üye yap
    if (club.privacy === "acik") {
      await prisma.clubMember.create({
        data: {
          clubId,
          userId,
          role: "MEMBER",
        },
      });

      // Başvurularım'da gözükmesi için otomatik onaylı kayıt
      try {
        await (prisma as any).clubJoinRequest.create({
          data: {
            clubId,
            userId,
            message: message?.trim() || null,
            status: "APPROVED",
            reviewedAt: new Date(),
          },
        });
      } catch {
        // Model henüz generate edilmemişse sessizce geç
      }

      await createNotificationsForUsers({
        userIds: [club.ownerId, club.vicePresidentId].filter((id): id is string => !!id && id !== userId),
        title: `${club.name} kulübüne yeni üye katıldı`,
        message: "Açık kulübe yeni bir üye katıldı.",
        url: `/topluluk/kuluplerim/yonet/${clubId}`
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
    }

    // Kapalı/davetli kulüp — başvuru oluştur
    let existingRequest = null;
    try {
      existingRequest = await (prisma as any).clubJoinRequest.findUnique({
        where: { clubId_userId: { clubId, userId } },
      });
    } catch {
      // Model not generated yet
    }

    if (existingRequest) {
      return NextResponse.json({ error: "Bu kulübe zaten başvurunuz bulunuyor." }, { status: 400 });
    }

    try {
      await (prisma as any).clubJoinRequest.create({
        data: {
          clubId,
          userId,
          message: message?.trim() || null,
        },
      });
    } catch {
      return NextResponse.json({ error: "Başvuru oluşturulamadı. Lütfen daha sonra tekrar deneyin." }, { status: 500 });
    }

    await createNotificationsForUsers({
      userIds: [club.ownerId, club.vicePresidentId].filter((id): id is string => !!id && id !== userId),
      title: `${club.name} için yeni başvuru`,
      message: "Kulübüne yeni bir katılma başvurusu geldi.",
      url: `/topluluk/kuluplerim/yonet/${clubId}`
    });

    // Log the activity
    await logActivity({
      userId,
      action: "USER_CLUB_JOIN_REQUEST",
      entityType: "CLUB",
      entityId: clubId,
      entityName: club.name,
    });

    return NextResponse.json({
      success: true,
      joined: false,
      message: "Başvurunuz başarıyla gönderildi.",
    });
  } catch (error) {
    console.error("Club join request API error:", error);
    return NextResponse.json(
      { error: "Başvuru gönderilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
