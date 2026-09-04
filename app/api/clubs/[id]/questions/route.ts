import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ApplicationQuestionType } from "@prisma/client";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const questions = await prisma.clubApplicationQuestion.findMany({
      where: { clubId: id },
      orderBy: { order: "asc" }
    });
    return NextResponse.json({ questions });
  } catch (error) {
    console.error("Questions GET error:", error);
    return NextResponse.json({ error: "Sorular yüklenirken hata oluştu." }, { status: 500 });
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
    if (!isManager) {
      return NextResponse.json({ error: "Soru oluşturma yetkiniz yok." }, { status: 403 });
    }

    // Support batch questions replace or single question add
    if (Array.isArray(body.questions)) {
      const createdQuestions = await prisma.$transaction(async (tx) => {
        await tx.clubApplicationQuestion.deleteMany({ where: { clubId: id } });
        const created = [];
        for (let i = 0; i < body.questions.length; i++) {
          const q = body.questions[i];
          if (!q.prompt?.trim()) continue;
          if (!Object.values(ApplicationQuestionType).includes(q.type || "SHORT_TEXT")) {
            throw new Error("INVALID_QUESTION_TYPE");
          }
          created.push(await tx.clubApplicationQuestion.create({
            data: {
              clubId: id,
              prompt: q.prompt.trim(),
              type: q.type || "SHORT_TEXT",
              options: Array.isArray(q.options) ? JSON.stringify(q.options) : q.options || null,
              isRequired: q.isRequired !== undefined ? !!q.isRequired : true,
              order: i
            }
          }));
        }
        return created;
      });

      return NextResponse.json({ success: true, questions: createdQuestions });
    }

    const { prompt, type, options, isRequired, order } = body;
    if (!prompt?.trim()) {
      return NextResponse.json({ error: "Soru metni zorunludur." }, { status: 400 });
    }
    if (!Object.values(ApplicationQuestionType).includes(type || "SHORT_TEXT")) {
      return NextResponse.json({ error: "Geçersiz soru tipi." }, { status: 400 });
    }

    const question = await prisma.clubApplicationQuestion.create({
      data: {
        clubId: id,
        prompt: prompt.trim(),
        type: type || "SHORT_TEXT",
        options: Array.isArray(options) ? JSON.stringify(options) : options || null,
        isRequired: isRequired !== undefined ? !!isRequired : true,
        order: order || 0
      }
    });

    return NextResponse.json({ success: true, question });
  } catch (error) {
    console.error("Club questions POST error:", error);
    return NextResponse.json({ error: "Sorular kaydedilemedi." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const questionId = searchParams.get("questionId");

    if (!questionId) {
      return NextResponse.json({ error: "Soru ID gerekli." }, { status: 400 });
    }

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
    if (!isManager) {
      return NextResponse.json({ error: "Soru silme yetkiniz yok." }, { status: 403 });
    }

    const result = await prisma.clubApplicationQuestion.deleteMany({
      where: { id: questionId, clubId: id }
    });

    if (result.count === 0) {
      return NextResponse.json({ error: "Soru bulunamadı." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Questions DELETE error:", error);
    return NextResponse.json({ error: "Soru silinemedi." }, { status: 500 });
  }
}
