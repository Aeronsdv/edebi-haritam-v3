import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SubmissionStatus } from "@prisma/client";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get("eventId");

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

    const where: any = {
      event: { clubId: id }
    };

    if (eventId) {
      where.eventId = eventId;
    }

    if (!isManager) {
      // Non-managers only see their own submissions or published ones
      where.OR = [
        { userId: session.user.id },
        { status: SubmissionStatus.PUBLISHED }
      ];
    }

    const submissions = await prisma.clubSubmission.findMany({
      where,
      orderBy: { submittedAt: "desc" },
      include: {
        user: { select: { id: true, name: true, image: true } },
        event: { select: { id: true, title: true, submissionDeadline: true } },
        revisions: { orderBy: { createdAt: "desc" } },
        libraryEntry: { select: { id: true, title: true, workId: true } }
      }
    });

    return NextResponse.json({ submissions, isManager });
  } catch (error) {
    console.error("Submissions GET error:", error);
    return NextResponse.json({ error: "Eserler yüklenirken hata oluştu." }, { status: 500 });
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
    const { eventId, title, content, category, consentGiven } = body;

    if (!eventId || !title || !content) {
      return NextResponse.json({ error: "Çağrı seçimi, eser başlığı ve içeriği zorunludur." }, { status: 400 });
    }

    if (!consentGiven) {
      return NextResponse.json({ error: "Eserin yayınlanabilmesi için yayın onayını kabul etmelisiniz." }, { status: 400 });
    }

    // Check club membership
    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId } }
    });

    if (!membership) {
      return NextResponse.json({ error: "Eser göndermek için kulüp üyesi olmalısınız." }, { status: 403 });
    }

    // Check event
    const event = await prisma.clubEvent.findUnique({
      where: { id: eventId }
    });

    if (!event || event.clubId !== id || !event.isSubmissionCall) {
      return NextResponse.json({ error: "Geçerli bir eser çağrısı bulunamadı." }, { status: 404 });
    }

    // Check deadline
    const deadline = event.submissionDeadline || event.endsAt;
    if (deadline && new Date() > new Date(deadline)) {
      return NextResponse.json({ error: "Bu eser çağrısının son teslim süresi dolmuştur. Artık eser kabul edilmemektedir." }, { status: 400 });
    }

    // Enforce call's specific category if defined
    let submissionCategory = category ? String(category).trim() : null;
    if (event.type) {
      const match = event.type.match(/\(([^)]+)\)/);
      if (match && match[1]) {
        const rawCat = match[1].trim();
        const catMap: Record<string, string> = {
          POETRY: "Şiir",
          STORY: "Öykü",
          ESSAY: "Deneme",
          REVIEW: "İnceleme",
          NOVEL: "Roman Bölümü",
          ŞİİR: "Şiir",
          Şiir: "Şiir",
          ÖYKÜ: "Öykü",
          Öykü: "Öykü",
          DENEME: "Deneme",
          Deneme: "Deneme",
          İNCELEME: "İnceleme",
          İnceleme: "İnceleme",
        };
        submissionCategory = catMap[rawCat] || catMap[rawCat.toUpperCase()] || rawCat;
      }
    }

    const submission = await prisma.clubSubmission.create({
      data: {
        eventId,
        userId,
        title: title.trim(),
        content: content.trim(),
        category: submissionCategory || null,
        status: SubmissionStatus.SUBMITTED,
        consentGiven: true
      }
    });

    return NextResponse.json({ success: true, submission });
  } catch (error) {
    console.error("Submission POST error:", error);
    return NextResponse.json({ error: "Eser gönderilemedi." }, { status: 500 });
  }
}
