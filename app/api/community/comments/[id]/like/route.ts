import { NextRequest, NextResponse } from "next/server";
import { verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }
 
    const userId = session.user.id;
    const { id: commentId } = await params;

    // Yorum var mı kontrol et
    const commentExists = await (prisma as any).communityPostComment.findUnique({
      where: { id: commentId },
    });

    if (!commentExists) {
      return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
    }

    // Beğeni durumunu kontrol et
    const existingLike = await (prisma as any).communityPostCommentLike.findUnique({
      where: {
        commentId_userId: {
          commentId,
          userId,
        },
      },
    });

    if (existingLike) {
      // Beğeniyi kaldır
      await (prisma as any).communityPostCommentLike.delete({
        where: {
          commentId_userId: {
            commentId,
            userId,
          },
        },
      });
      return NextResponse.json({ success: true, liked: false });
    } else {
      // Beğeni ekle
      await (prisma as any).communityPostCommentLike.create({
        data: {
          commentId,
          userId,
        },
      });
      return NextResponse.json({ success: true, liked: true });
    }
  } catch (error) {
    console.error("Comment like POST error:", error);
    return NextResponse.json({ error: "İşlem gerçekleştirilirken bir hata oluştu." }, { status: 500 });
  }
}
