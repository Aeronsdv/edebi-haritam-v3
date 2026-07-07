import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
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

    // Bookmark durumunu kontrol et
    const existingBookmark = await (prisma as any).communityPostCommentBookmark.findUnique({
      where: {
        commentId_userId: {
          commentId,
          userId,
        },
      },
    });

    if (existingBookmark) {
      // Bookmark kaldır
      await (prisma as any).communityPostCommentBookmark.delete({
        where: {
          commentId_userId: {
            commentId,
            userId,
          },
        },
      });
      return NextResponse.json({ success: true, isBookmarked: false, message: "Yorum kaydedilenlerden çıkarıldı." });
    } else {
      // Bookmark ekle
      await (prisma as any).communityPostCommentBookmark.create({
        data: {
          commentId,
          userId,
        },
      });
      return NextResponse.json({ success: true, isBookmarked: true, message: "Yorum kaydedildi." });
    }
  } catch (error) {
    console.error("Comment bookmark POST error:", error);
    return NextResponse.json({ error: "İşlem gerçekleştirilirken bir hata oluştu." }, { status: 500 });
  }
}
