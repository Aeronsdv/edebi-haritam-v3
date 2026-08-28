import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyPostReposted } from "@/lib/notifications";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id } = await params;
    const userId = session.user.id;

    // Check if original post exists
    const originalPost = await prisma.communityPost.findUnique({
      where: { id }
    });

    if (!originalPost) {
      return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });
    }

    // Check if already reposted
    const existingRepost = await prisma.communityPost.findFirst({
      where: {
        authorId: userId,
        repostOfId: id
      }
    });

    if (existingRepost) {
      // Delete the repost (Undo repost)
      await prisma.$transaction([
        prisma.communityPost.delete({
          where: { id: existingRepost.id }
        }),
        (prisma as any).userCommunityInteraction.deleteMany({
          where: {
            postId: id,
            userId,
            type: 'REPOST'
          }
        })
      ]);

      // Daily task rollback
      try {
        const { decrementDailyTask } = await import("@/lib/daily-tasks");
        await decrementDailyTask(userId, "REPOST");
      } catch (taskErr) {
        console.error("Daily task decrement error for REPOST:", taskErr);
      }

      return NextResponse.json({ success: true, isReposted: false, message: "Yeniden paylaşım iptal edildi." });
    } else {
      // Create the repost
      const newRepost = await prisma.$transaction(async (tx) => {
        const p = await tx.communityPost.create({
          data: {
            content: "",
            category: originalPost.category,
            authorId: userId,
            repostOfId: id
          }
        });
        await (tx as any).userCommunityInteraction.create({
          data: {
            postId: id,
            userId,
            type: 'REPOST'
          }
        });
        return p;
      });

      // Gönderi sahibine bildirim gönder
      try {
        const actorUser = await prisma.user.findUnique({
          where: { id: userId },
          select: { name: true, email: true }
        });
        const actorName = actorUser?.name || session.user.name || (actorUser?.email ? actorUser.email.split('@')[0] : "Bir kullanıcı");
        await notifyPostReposted({
          postId: id,
          postAuthorId: originalPost.authorId,
          actorId: userId,
          actorName,
          postContent: originalPost.content
        });
      } catch (notifErr) {
        console.error("Failed to notify for post repost:", notifErr);
      }

      // Daily task progress
      try {
        const { progressDailyTask } = await import("@/lib/daily-tasks");
        await progressDailyTask(userId, "REPOST");
      } catch (taskErr) {
        console.error("Daily task progress error for REPOST:", taskErr);
      }

      return NextResponse.json({ success: true, isReposted: true, repost: newRepost, message: "Gönderi yeniden paylaşıldı." });
    }
  } catch (error) {
    console.error("Repost error:", error);
    return NextResponse.json({ error: "İşlem sırasında bir hata oluştu." }, { status: 500 });
  }
}
