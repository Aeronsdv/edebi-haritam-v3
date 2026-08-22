import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CLUB_DESCRIPTION_MAX_LENGTH, CLUB_NAME_MAX_LENGTH } from "@/lib/club-limits";
import { logActivity } from "@/lib/activity-logger";

export async function POST(req: NextRequest) {
  try {
    const { session, error, status } = await verifyUserSession();
 
    if (error || !session?.user?.id) {
      return NextResponse.json(
        { error: error || "Talebinizi iletebilmek için giriş yapmalısınız." },
        { status: status || 401 }
      );
    }

    const body = await req.json();
    const { isim, kategori, amac, kurallar, kapasite, gizlilik, logo } = body;
    const trimmedName = typeof isim === "string" ? isim.trim() : "";
    const trimmedDescription = typeof amac === "string" ? amac.trim() : "";

    // Validation
    if (!trimmedName || !trimmedDescription) {
      return NextResponse.json(
        { error: "Lütfen kulüp adını ve amacını doldurun." },
        { status: 400 }
      );
    }

    if (trimmedName.length > CLUB_NAME_MAX_LENGTH) {
      return NextResponse.json(
        { error: `Kulüp adı en fazla ${CLUB_NAME_MAX_LENGTH} karakter olabilir.` },
        { status: 400 }
      );
    }

    if (trimmedDescription.length > CLUB_DESCRIPTION_MAX_LENGTH) {
      return NextResponse.json(
        { error: `Kulüp açıklaması en fazla ${CLUB_DESCRIPTION_MAX_LENGTH} karakter olabilir.` },
        { status: 400 }
      );
    }

    // Create club request record
    const clubRequest = await prisma.clubRequest.create({
      data: {
        name: trimmedName,
        category: kategori?.trim(),
        description: trimmedDescription,
        rules: kurallar?.trim(),
        capacity: kapasite,
        privacy: gizlilik,
        logo: logo,
        userId: session.user.id,
      },
    });

    // Log the activity
    await logActivity({
      userId: session.user.id,
      action: "USER_CLUB_REQUEST",
      entityType: "CLUB",
      entityId: clubRequest.id,
      entityName: clubRequest.name,
    });

    // Achievement tracking for club creation
    let unlockedAchievements: any[] = [];
    try {
      const { AchievementManager } = await import("@/lib/achievements/manager");
      unlockedAchievements = await AchievementManager.trackEvent(session.user.id, 'CREATE_CLUB');
    } catch (achErr) {
      console.error("Achievement error for CREATE_CLUB:", achErr);
    }

    return NextResponse.json({
      success: true,
      id: clubRequest.id,
      unlockedAchievements,
      message: "Kulüp talebiniz başarıyla alındı.",
    });

  } catch (error) {
    console.error("Club request API error:", error);
    return NextResponse.json(
      { error: "Talebiniz kaydedilirken bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
