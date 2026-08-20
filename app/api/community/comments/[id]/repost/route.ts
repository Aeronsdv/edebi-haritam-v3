import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyCommentReposted } from "@/lib/notifications";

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

    // Repost durumunu kontrol et
    const existingRepost = await (prisma as any).communityPostCommentRepost.findUnique({
      where: {
        commentId_userId: {
          commentId,
          userId,
        },
      },
    });

    if (existingRepost) {
      // Repost kaldır
      await (prisma as any).communityPostCommentRepost.delete({
        where: {
          commentId_userId: {
            commentId,
            userId,
          },
        },
      });
      return NextResponse.json({ success: true, isReposted: false, message: "Yeniden paylaşım geri alındı." });
    } else {
      // Repost ekle
      await (prisma as any).communityPostCommentRepost.create({
        data: {
          commentId,
          userId,
        },
      });

      // Yorum sahibine bildirim gönder
      try {
        const actorUser = await prisma.user.findUnique({
          where: { id: userId },
          select: { name: true, email: true }
        });
        const actorName = actorUser?.name || session.user.name || (actorUser?.email ? actorUser.email.split('@')[0] : "Bir kullanıcı");
        await notifyCommentReposted({
          commentId,
          postId: commentExists.postId,
          commentAuthorId: commentExists.authorId,
          actorId: userId,
          actorName,
          commentContent: commentExists.content
        });
      } catch (notifErr) {
        console.error("Failed to notify for comment repost:", notifErr);
      }

      return NextResponse.json({ success: true, isReposted: true, message: "Yorum yeniden paylaşıldı." });
    }
  } catch (error) {
    console.error("Comment repost POST error:", error);
    return NextResponse.json({ error: "İşlem gerçekleştirilirken bir hata oluştu." }, { status: 500 });
  }
}
