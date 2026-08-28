import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-logger";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor" }, { status: status || 401 });
    }

    const { id } = await params;
    const userId = session.user.id;

    const club = await prisma.club.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        ownerId: true,
        vicePresidentId: true,
      },
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı" }, { status: 404 });
    }

    const membership = await prisma.clubMember.findUnique({
      where: {
        clubId_userId: {
          clubId: club.id,
          userId,
        },
      },
      select: { id: true },
    });

    if (!membership) {
      return NextResponse.json({ error: "Bu kulübün üyesi değilsiniz" }, { status: 404 });
    }

    if (club.ownerId === userId) {
      if (!club.vicePresidentId) {
        return NextResponse.json(
          { error: "Kulüpten ayrılmak için önce bir başkan yardımcısı atamanız gerekir." },
          { status: 400 }
        );
      }

      await prisma.$transaction([
        prisma.club.update({
          where: { id: club.id },
          data: {
            ownerId: club.vicePresidentId,
            vicePresidentId: null,
          },
        }),
        prisma.clubMember.updateMany({
          where: { clubId: club.id, userId: club.vicePresidentId },
          data: { role: "PRESIDENT" },
        }),
        prisma.clubMember.delete({
          where: { id: membership.id },
        }),
        (prisma as any).clubJoinRequest.deleteMany({
          where: { clubId: club.id, userId },
        }),
      ]);

      // Log the activity
      await logActivity({
        userId,
        action: "USER_CLUB_LEAVE",
        entityType: "CLUB",
        entityId: club.id,
        entityName: club.name,
      });

      return NextResponse.json({ success: true, promotedUserId: club.vicePresidentId });
    }

    await prisma.$transaction([
      prisma.clubMember.delete({
        where: { id: membership.id },
      }),
      (prisma as any).clubJoinRequest.deleteMany({
        where: { clubId: club.id, userId },
      }),
      ...(club.vicePresidentId === userId
        ? [
            prisma.club.update({
              where: { id: club.id },
              data: { vicePresidentId: null },
            }),
          ]
        : []),
    ]);

    // Log the activity
    await logActivity({
      userId,
      action: "USER_CLUB_LEAVE",
      entityType: "CLUB",
      entityId: club.id,
      entityName: club.name,
    });

    // Daily task rollback
    try {
      const { decrementDailyTask } = await import("@/lib/daily-tasks");
      await decrementDailyTask(userId, "JOIN_CLUB");
    } catch (taskErr) {
      console.error("Daily task decrement error for JOIN_CLUB:", taskErr);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Club leave error:", error);
    return NextResponse.json({ error: "Kulüpten ayrılırken bir hata oluştu" }, { status: 500 });
  }
}
