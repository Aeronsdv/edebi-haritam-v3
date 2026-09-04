import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClubRole, NotificationType, Prisma } from "@prisma/client";
import { createNotification } from "@/lib/notifications";
import { awardClubPointsTx } from "@/lib/club-points";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string; appId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }
    const reviewerId = session.user.id;

    const { id, appId } = await params;
    const body = await req.json();
    const { status, reviewNotes } = body;

    if (!["APPROVED", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "Geçersiz başvuru durumu (APPROVED veya REJECTED olmalı)." }, { status: 400 });
    }

    const club = await prisma.club.findUnique({
      where: { id },
      include: {
        _count: { select: { members: true } }
      }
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
      return NextResponse.json({ error: "Başvuru değerlendirme yetkiniz yok." }, { status: 403 });
    }

    const application = await prisma.clubJoinRequest.findUnique({
      where: { id: appId },
      include: { user: true }
    });

    if (!application || application.clubId !== id) {
      return NextResponse.json({ error: "Başvuru bulunamadı." }, { status: 404 });
    }

    if (application.status !== "PENDING") {
      return NextResponse.json({ error: "Bu başvuru zaten değerlendirilmiş." }, { status: 400 });
    }

    if (status === "APPROVED") {
      if (club._count.members >= club.capacity) {
        return NextResponse.json({ error: "Kulüp kontenjanı dolduğu için başvuru onaylanamaz." }, { status: 400 });
      }

      await prisma.$transaction(async (tx) => {
        const [freshClub, freshApplication] = await Promise.all([
          tx.club.findUnique({
            where: { id },
            select: { capacity: true, isActive: true, _count: { select: { members: true } } }
          }),
          tx.clubJoinRequest.findUnique({ where: { id: appId }, select: { status: true, clubId: true } })
        ]);
        if (!freshClub?.isActive || freshClub._count.members >= freshClub.capacity) {
          throw new Error("CLUB_CAPACITY_FULL");
        }
        if (!freshApplication || freshApplication.clubId !== id || freshApplication.status !== "PENDING") {
          throw new Error("APPLICATION_ALREADY_REVIEWED");
        }

        // Update request
        await tx.clubJoinRequest.update({
          where: { id: appId },
          data: {
            status: "APPROVED",
            reviewNotes: reviewNotes ? reviewNotes.trim() : null,
            reviewedBy: reviewerId,
            reviewedAt: new Date()
          }
        });

        // Add member
        await tx.clubMember.create({
          data: {
            clubId: id,
            userId: application.userId,
            role: ClubRole.MEMBER,
            points: 0
          }
        });

        // Award points
        await awardClubPointsTx(tx, {
          clubId: id,
          userId: application.userId,
          points: 5,
          source: "MEMBER_JOIN",
          reason: "Kulüp başvurusu onaylandı",
          sourceKey: `app_join_${appId}_${application.userId}`
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

      createNotification({
        userId: application.userId,
        type: NotificationType.CLUB_APPLICATION_APPROVED,
        title: "Başvurunuz Onaylandı! 🎉",
        message: `${club.name} kulübüne yaptığınız başvuru onaylandı. Kulübe hoş geldiniz!`,
        url: `/topluluk/kuluplerim/yonet/${id}`
      }).catch(() => {});
    } else {
      // REJECTED
      await prisma.clubJoinRequest.update({
        where: { id: appId },
        data: {
          status: "REJECTED",
          reviewNotes: reviewNotes ? reviewNotes.trim() : null,
          reviewedBy: reviewerId,
          reviewedAt: new Date()
        }
      });

      createNotification({
        userId: application.userId,
        type: NotificationType.CLUB_APPLICATION_REJECTED,
        title: "Başvuru Sonucu",
        message: `${club.name} kulübüne yaptığınız katılım başvurusu kabul edilmedi.${reviewNotes ? ` Not: ${reviewNotes}` : ""}`,
        url: `/topluluk/kulupler`
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, status });
  } catch (error) {
    console.error("Application review PUT error:", error);
    if (error instanceof Error && ["CLUB_CAPACITY_FULL", "APPLICATION_ALREADY_REVIEWED"].includes(error.message)) {
      return NextResponse.json({ error: "Başvuru durumu veya kulüp kapasitesi değişti. Lütfen listeyi yenileyin." }, { status: 409 });
    }
    return NextResponse.json({ error: "Başvuru değerlendirilemedi." }, { status: 500 });
  }
}
