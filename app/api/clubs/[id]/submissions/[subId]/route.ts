import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SubmissionStatus, NotificationType } from "@prisma/client";
import { createNotification } from "@/lib/notifications";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string; subId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id, subId } = await params;
    const submission = await prisma.clubSubmission.findUnique({
      where: { id: subId },
      include: {
        user: { select: { id: true, name: true, image: true, email: true } },
        event: { select: { id: true, title: true, consentText: true, clubId: true } },
        revisions: {
          include: { requestedBy: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" }
        },
        libraryEntry: true
      }
    });

    if (!submission || submission.event.clubId !== id) {
      return NextResponse.json({ error: "Eser bulunamadı." }, { status: 404 });
    }

    const club = await prisma.club.findUnique({
      where: { id },
      select: { ownerId: true, vicePresidentId: true }
    });

    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId: session.user.id } },
      select: { role: true },
    });

    const isManager =
      club?.ownerId === session.user.id ||
      club?.vicePresidentId === session.user.id ||
      membership?.role === "MODERATOR";
    const isAuthor = submission.userId === session.user.id;

    if (!isManager && !isAuthor) {
      return NextResponse.json({ error: "Bu eseri görüntüleme yetkiniz yok." }, { status: 403 });
    }

    return NextResponse.json({ submission, isManager, isAuthor });
  } catch (error) {
    console.error("Submission GET error:", error);
    return NextResponse.json({ error: "Eser yüklenemedi." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string; subId: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const { id, subId } = await params;
    const body = await req.json();
    const { action, editorialNotes, revisionNote, revisedContent, title, content } = body;

    const submission = await prisma.clubSubmission.findUnique({
      where: { id: subId },
      include: {
        event: { select: { clubId: true, title: true } },
        user: { select: { id: true, name: true } }
      }
    });

    if (!submission || submission.event.clubId !== id) {
      return NextResponse.json({ error: "Eser bulunamadı." }, { status: 404 });
    }

    const club = await prisma.club.findUnique({
      where: { id },
      select: { id: true, name: true, ownerId: true, vicePresidentId: true }
    });

    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId } },
      select: { role: true },
    });

    const isManager =
      club?.ownerId === userId ||
      club?.vicePresidentId === userId ||
      membership?.role === "MODERATOR";
    const isAuthor = submission.userId === userId;

    // Action: Manager Review (APPROVED, REJECTED, REVISION_REQUESTED)
    if (["APPROVE", "REJECT", "REQUEST_REVISION"].includes(action)) {
      if (!isManager) {
        return NextResponse.json({ error: "Editör değerlendirmesi yapma yetkiniz yok." }, { status: 403 });
      }

      if (action === "APPROVE") {
        // Default 7 days approval window for author
        const approvalDeadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const updated = await prisma.clubSubmission.update({
          where: { id: subId },
          data: {
            status: SubmissionStatus.APPROVED,
            editorialNotes: editorialNotes?.trim() || null,
            reviewedAt: new Date(),
            reviewedById: userId,
            approvalDeadline
          }
        });

        createNotification({
          userId: submission.userId,
          type: NotificationType.CLUB_SUBMISSION_APPROVED,
          title: "Eseriniz Onaylandı! 📜",
          message: `"${submission.title}" başlıklı eseriniz ${club?.name} editörleri tarafından onaylandı. Lütfen yayın onayınızı iletiniz.`,
          url: `/topluluk/kuluplerim/yonet/${id}?tab=submissions`
        }).catch(() => {});

        return NextResponse.json({ success: true, submission: updated });
      }

      if (action === "REJECT") {
        const updated = await prisma.clubSubmission.update({
          where: { id: subId },
          data: {
            status: SubmissionStatus.REJECTED,
            editorialNotes: editorialNotes?.trim() || null,
            reviewedAt: new Date(),
            reviewedById: userId
          }
        });

        createNotification({
          userId: submission.userId,
          type: NotificationType.CLUB_SUBMISSION_REJECTED,
          title: "Eser Değerlendirme Sonucu",
          message: `"${submission.title}" başlıklı eseriniz bu çağrı için uygun bulunamadı.${editorialNotes ? ` Not: ${editorialNotes}` : ""}`,
          url: `/topluluk/kuluplerim/yonet/${id}?tab=submissions`
        }).catch(() => {});

        return NextResponse.json({ success: true, submission: updated });
      }

      if (action === "REQUEST_REVISION") {
        if (!revisionNote) {
          return NextResponse.json({ error: "Revizyon notu belirtmelisiniz." }, { status: 400 });
        }

        const updated = await prisma.$transaction(async (tx) => {
          const sub = await tx.clubSubmission.update({
            where: { id: subId },
            data: {
              status: SubmissionStatus.REVISION_REQUESTED,
              editorialNotes: editorialNotes?.trim() || null,
              reviewedAt: new Date(),
              reviewedById: userId
            }
          });

          await tx.clubSubmissionRevision.create({
            data: {
              submissionId: subId,
              requestedById: userId,
              requestedNote: revisionNote.trim(),
              status: "PENDING"
            }
          });

          return sub;
        });

        createNotification({
          userId: submission.userId,
          type: NotificationType.CLUB_SUBMISSION_REVISION,
          title: "Eser Revizyon Talebi ✏️",
          message: `"${submission.title}" başlıklı eseriniz için editör notu iletildi: ${revisionNote}`,
          url: `/topluluk/kuluplerim/yonet/${id}?tab=submissions`
        }).catch(() => {});

        return NextResponse.json({ success: true, submission: updated });
      }
    }

    // Action: Author response (SUBMIT_REVISION, ACCEPT_TERMS)
    if (action === "SUBMIT_REVISION") {
      if (!isAuthor) {
        return NextResponse.json({ error: "Sadece eser sahibi revizyon gönderebilir." }, { status: 403 });
      }

      const updated = await prisma.$transaction(async (tx) => {
        // Find latest pending revision
        const rev = await tx.clubSubmissionRevision.findFirst({
          where: { submissionId: subId, status: "PENDING" },
          orderBy: { createdAt: "desc" }
        });

        if (rev) {
          await tx.clubSubmissionRevision.update({
            where: { id: rev.id },
            data: {
              status: "RESOLVED",
              authorResponse: editorialNotes || "Revizyon tamamlandı.",
              revisedContent: revisedContent || content || null,
              resolvedAt: new Date()
            }
          });
        }

        return await tx.clubSubmission.update({
          where: { id: subId },
          data: {
            status: SubmissionStatus.SUBMITTED,
            title: title ? title.trim() : submission.title,
            content: revisedContent ? revisedContent.trim() : (content ? content.trim() : submission.content)
          }
        });
      });

      return NextResponse.json({ success: true, submission: updated });
    }

    if (action === "ACCEPT_TERMS") {
      if (!isAuthor) {
        return NextResponse.json({ error: "Sadece eser sahibi yayın onayını verebilir." }, { status: 403 });
      }

      const updated = await prisma.clubSubmission.update({
        where: { id: subId },
        data: {
          status: SubmissionStatus.ACCEPTED_BY_AUTHOR,
          consentGiven: true
        }
      });

      return NextResponse.json({ success: true, submission: updated });
    }

    return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
  } catch (error) {
    console.error("Submission review PUT error:", error);
    return NextResponse.json({ error: "Eser güncellenemedi." }, { status: 500 });
  }
}
