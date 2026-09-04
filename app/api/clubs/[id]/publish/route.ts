import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SubmissionStatus, ClubPointSource, ClubLibraryCategory, ClubLibraryPublishStatus } from "@prisma/client";
import { awardClubPointsTx } from "@/lib/club-points";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }
    const currentUserId = session.user.id;

    const { id } = await params;
    const body = await req.json();
    const { submissionIds, anthologyTitle, anthologyDescription, category = "ESSAY" } = body;

    if (!Array.isArray(submissionIds) || submissionIds.length === 0) {
      return NextResponse.json({ error: "Yayınlanacak eserler seçilmelidir." }, { status: 400 });
    }

    const club = await prisma.club.findUnique({
      where: { id },
      select: { id: true, name: true, ownerId: true, vicePresidentId: true }
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId: currentUserId } },
      select: { role: true },
    });

    const isManager =
      club.ownerId === currentUserId ||
      club.vicePresidentId === currentUserId ||
      membership?.role === "MODERATOR";
    if (!isManager) {
      return NextResponse.json({ error: "Eser yayınlama yetkiniz yok." }, { status: 403 });
    }

    const submissions = await prisma.clubSubmission.findMany({
      where: {
        id: { in: submissionIds },
        event: { clubId: id },
        status: { in: [SubmissionStatus.APPROVED, SubmissionStatus.ACCEPTED_BY_AUTHOR] }
      },
      include: {
        user: true,
        event: true
      }
    });

    if (submissions.length === 0) {
      return NextResponse.json({ error: "Yayınlanmaya hazır onaylı eser bulunamadı." }, { status: 400 });
    }

    // Map category
    const validCat: ClubLibraryCategory = ["POETRY", "STORY", "NOVEL", "ESSAY", "REVIEW"].includes(category)
      ? (category as ClubLibraryCategory)
      : "ESSAY";

    const result = await prisma.$transaction(async (tx) => {
      // Create Anthology Work
      const workTitle = anthologyTitle?.trim() || `${submissions[0].event.title} - Seçki`;
      const work = await tx.clubLibraryWork.create({
        data: {
          clubId: id,
          authorId: currentUserId,
          category: validCat,
          title: workTitle,
          description: anthologyDescription?.trim() || `Bu eser "${submissions[0].event.title}" çağrısına katılan kulüp üyelerinin seçkilerinden oluşmaktadır.`,
          isAnthology: true
        }
      });

      const publishedEntries: any[] = [];

      for (let i = 0; i < submissions.length; i++) {
        const sub = submissions[i];

        // Create Library Entry
        const entry = await tx.clubLibraryEntry.create({
          data: {
            workId: work.id,
            authorId: sub.userId,
            title: sub.title,
            content: sub.content,
            pageNumber: i + 1,
            status: ClubLibraryPublishStatus.PUBLISHED,
            publishedAt: new Date(),
            submissionId: sub.id
          }
        });

        // Update submission status
        await tx.clubSubmission.update({
          where: { id: sub.id },
          data: {
            status: SubmissionStatus.PUBLISHED
          }
        });

        // Award points with idempotent key
        await awardClubPointsTx(tx, {
          clubId: id,
          userId: sub.userId,
          points: 15,
          source: ClubPointSource.CONTENT_PUBLISH,
          reason: `Antoloji Yayını: ${sub.title} ("${workTitle}")`,
          sourceKey: `sub_pub_${sub.id}`
        });

        publishedEntries.push(entry);
      }

      // Award bonus points to the club for publishing an anthology
      await awardClubPointsTx(tx, {
        clubId: id,
        points: 10,
        source: ClubPointSource.GOVERNANCE_BONUS,
        reason: `Kulüp Antolojisi Yayınlandı: ${workTitle}`,
        sourceKey: `anthology_bonus_${work.id}`
      });

      return { work, entries: publishedEntries };
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("Publish anthology POST error:", error);
    return NextResponse.json({ error: "Eserler yayınlanırken hata oluştu." }, { status: 500 });
  }
}
