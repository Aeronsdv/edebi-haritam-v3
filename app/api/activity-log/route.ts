import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getRecentActivities, getUserActivities } from "@/lib/activity-logger";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "20");
    const adminOnly = searchParams.get("adminOnly") === "true";
    const userId = searchParams.get("userId");

    // Eğer admin değilse sadece kendi aktivitelerini görebilir
    if (!session.user.isAdmin && userId !== session.user.id) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    let activities;

    if (userId) {
      activities = await getUserActivities(userId, limit);
    } else {
      // Sadece adminler tüm aktiviteleri görebilir
      if (!session.user.isAdmin) {
        return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
      }
      activities = await getRecentActivities(limit, adminOnly);
    }

    return NextResponse.json({ activities });
  } catch (error) {
    console.error("Activity log API error:", error);
    return NextResponse.json(
      { error: "Aktiviteler yüklenirken bir hata oluştu" },
      { status: 500 }
    );
  }
}
