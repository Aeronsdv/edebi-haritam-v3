import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const userId = session.user.id;
    const { id: commentId } = await params;
    const body = await req.json();
    const { optionId } = body;

    if (!optionId) {
      return NextResponse.json({ error: "Seçenek ID'si gereklidir." }, { status: 400 });
    }

    // Yorumun anketini bul
    const poll = await (prisma as any).communityPostCommentPoll.findUnique({
      where: { commentId },
      include: {
        options: {
          include: {
            votes: true,
          },
        },
      },
    });

    if (!poll) {
      return NextResponse.json({ error: "Bu yoruma ait bir anket bulunamadı." }, { status: 404 });
    }

    // Kullanıcı bu ankette zaten oy kullanmış mı?
    const hasVoted = poll.options.some((opt: any) => opt.votes.some((v: any) => v.userId === userId));
    if (hasVoted) {
      return NextResponse.json({ error: "Bu ankette zaten oy kullandınız." }, { status: 400 });
    }

    // Seçeneğin bu ankete ait olup olmadığını doğrula
    const optionExists = poll.options.some((opt: any) => opt.id === optionId);
    if (!optionExists) {
      return NextResponse.json({ error: "Geçersiz anket seçeneği." }, { status: 400 });
    }

    // Oyu kaydet
    await (prisma as any).communityPostCommentPollVote.create({
      data: {
        optionId,
        userId,
      },
    });

    // Güncel anket durumunu hesapla ve dön
    const updatedPoll = await (prisma as any).communityPostCommentPoll.findUnique({
      where: { commentId },
      include: {
        options: {
          include: {
            votes: true,
          },
        },
      },
    });

    const totalVotes = updatedPoll.options.reduce((sum: number, opt: any) => sum + opt.votes.length, 0);

    const serializedPoll = {
      id: updatedPoll.id,
      question: updatedPoll.question,
      options: updatedPoll.options.map((opt: any) => ({
        id: opt.id,
        label: opt.text,
        percentage: totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0,
        voteCount: opt.votes.length,
      })),
      totalVotes,
      userVoteOptionId: optionId,
    };

    return NextResponse.json({ success: true, poll: serializedPoll });
  } catch (error) {
    console.error("Comment poll vote POST error:", error);
    return NextResponse.json({ error: "Oy kullanılırken bir hata oluştu." }, { status: 500 });
  }
}
