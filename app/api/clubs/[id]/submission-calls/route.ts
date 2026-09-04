import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyClubSubmissionCallStarted } from "@/lib/notifications";

function getEventStatus(
  startsAt: Date | string,
  endsAt?: Date | string | null,
  submissionDeadline?: Date | string | null,
  isSubmissionCall?: boolean
) {
  const now = Date.now();
  const start = new Date(startsAt).getTime();
  const end = endsAt ? new Date(endsAt).getTime() : null;
  const deadline = submissionDeadline ? new Date(submissionDeadline).getTime() : null;

  // Bitiş tarihi geçmişse kesinlikle tamamlanmıştır
  if (end && now >= end) return "completed";

  // Eser çağrısıysa ve son teslim geçmişse tamamlanmıştır
  if (isSubmissionCall && deadline && now >= deadline) return "completed";

  // Henüz başlamamışsa yaklaşandır
  if (now < start) return "upcoming";

  const effectiveEnd = end || (isSubmissionCall && deadline) || (start + 2 * 60 * 60 * 1000);
  if (now >= effectiveEnd) return "completed";

  return "ongoing";
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const rawCalls = await prisma.clubEvent.findMany({
      where: {
        clubId: id,
        isSubmissionCall: true
      },
      orderBy: { createdAt: "desc" },
      include: {
        creator: { select: { id: true, name: true, image: true } },
        _count: { select: { submissions: true } }
      }
    });

    const calls = rawCalls.map((call) => ({
      ...call,
      status: getEventStatus(call.startsAt, call.endsAt, call.submissionDeadline, call.isSubmissionCall)
    }));

    return NextResponse.json({ calls });
  } catch (error) {
    console.error("Submission calls GET error:", error);
    return NextResponse.json({ error: "Eser çağrıları yüklenirken hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const {
      title,
      description,
      startsAt,
      endsAt,
      submissionDeadline,
      submissionGuidelines,
      consentText,
      category
    } = body;

    // Sadece bitiş tarihi (submissionDeadline / endsAt) zorunludur
    const rawDeadline = submissionDeadline || endsAt;
    const effectiveDeadline = rawDeadline ? new Date(rawDeadline) : null;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: "Çağrı başlığı zorunludur." }, { status: 400 });
    }

    if (!effectiveDeadline || Number.isNaN(effectiveDeadline.getTime())) {
      return NextResponse.json({ error: "Lütfen geçerli bir bitiş (son teslim) tarihi seçin." }, { status: 400 });
    }

    const club = await prisma.club.findUnique({
      where: { id },
      select: { id: true, name: true, ownerId: true, vicePresidentId: true }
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
      return NextResponse.json({ error: "Eser çağrısı oluşturma yetkiniz yok." }, { status: 403 });
    }

    const now = new Date();
    const effectiveStartsAt = startsAt && !Number.isNaN(new Date(startsAt).getTime())
      ? new Date(startsAt)
      : now;
    const effectiveEndsAt = endsAt && !Number.isNaN(new Date(endsAt).getTime())
      ? new Date(endsAt)
      : effectiveDeadline;

    const event = await prisma.clubEvent.create({
      data: {
        clubId: id,
        creatorId: session.user.id,
        title: title.trim(),
        description: description?.trim() || null,
        type: category ? `Eser Çağrısı (${category})` : "Eser Çağrısı",
        startsAt: effectiveStartsAt,
        endsAt: effectiveEndsAt,
        isSubmissionCall: true,
        submissionDeadline: effectiveDeadline,
        submissionGuidelines: submissionGuidelines?.trim() || null,
        consentText: consentText?.trim() || "Bu eserin kulüp kütüphanesinde ve antolojisinde yayımlanmasına izin veriyorum."
      }
    });

    // Kulüp üyelerine yeni eser çağrısı bildirimi gönder
    await notifyClubSubmissionCallStarted({
      clubId: id,
      clubName: club.name,
      eventId: event.id,
      callTitle: event.title,
      category,
      deadline: event.submissionDeadline,
      startedByUserId: session.user.id
    });

    return NextResponse.json({
      success: true,
      event: {
        ...event,
        status: getEventStatus(event.startsAt, event.endsAt, event.submissionDeadline, event.isSubmissionCall)
      }
    });
  } catch (error) {
    console.error("Submission call POST error:", error);
    return NextResponse.json({ error: "Eser çağrısı oluşturulamadı." }, { status: 500 });
  }
}
