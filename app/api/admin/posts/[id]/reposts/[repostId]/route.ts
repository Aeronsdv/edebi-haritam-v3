import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// DELETE /api/admin/posts/[id]/reposts/[repostId] - Delete single repost as admin
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; repostId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, isAdmin: true },
    });

    if (!currentUser?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id: postId, repostId } = await params;

    // Repost is a CommunityPost row where id = repostId (and repostOfId = postId)
    const repost = await (prisma as any).communityPost.findUnique({
      where: { id: repostId },
    });

    if (!repost) {
      return NextResponse.json({ error: "Repost bulunamadı." }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      // 1. Clean comments on this repost if any
      const comments = await tx.communityPostComment.findMany({
        where: { postId: repostId },
        select: { id: true },
      });
      const commentIds = comments.map((c: any) => c.id);
      if (commentIds.length > 0) {
        await tx.communityPostCommentLike.deleteMany({
          where: { commentId: { in: commentIds } },
        });
        await tx.communityPostCommentBookmark.deleteMany({
          where: { commentId: { in: commentIds } },
        });
        await tx.communityPostCommentRepost.deleteMany({
          where: { commentId: { in: commentIds } },
        });
        await tx.communityPostComment.deleteMany({
          where: { postId: repostId },
        });
      }

      // 2. Clean interactions, likes, bookmarks, and tag maps on the repost
      await tx.communityPostLike.deleteMany({ where: { postId: repostId } });
      await tx.communityPostBookmark.deleteMany({ where: { postId: repostId } });
      await tx.userCommunityInteraction.deleteMany({ where: { postId: repostId } });
      await tx.communityPostTagMap.deleteMany({ where: { postId: repostId } });

      // 3. Delete the repost CommunityPost record
      await tx.communityPost.delete({
        where: { id: repostId },
      });
    });

    // Daily task rollback
    try {
      const { decrementDailyTask } = await import("@/lib/daily-tasks");
      await decrementDailyTask(repost.authorId, "REPOST");
    } catch (taskErr) {
      console.error("Daily task decrement error for REPOST:", taskErr);
    }

    return NextResponse.json({
      success: true,
      message: "Repost başarıyla silindi.",
    });
  } catch (error) {
    console.error("Admin repost DELETE error:", error);
    return NextResponse.json(
      { error: "Repost silinirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
