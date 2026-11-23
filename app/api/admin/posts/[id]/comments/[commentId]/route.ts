import { NextRequest, NextResponse } from "next/server";
import { logAdminAction } from "@/lib/admin-log";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// DELETE /api/admin/posts/[id]/comments/[commentId] - Delete single comment as admin
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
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

    const { id: postId, commentId } = await params;

    const comment = await (prisma as any).communityPostComment.findUnique({
      where: { id: commentId },
    });

    if (!comment) {
      return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      // Find all nested child replies
      const childComments = await tx.communityPostComment.findMany({
        where: { parentId: commentId },
        select: { id: true },
      });
      const allCommentIds = [commentId, ...childComments.map((c: any) => c.id)];

      // 1. Delete likes, bookmarks, and reposts of the comment & replies
      await tx.communityPostCommentLike.deleteMany({
        where: { commentId: { in: allCommentIds } },
      });
      await tx.communityPostCommentBookmark.deleteMany({
        where: { commentId: { in: allCommentIds } },
      });
      await tx.communityPostCommentRepost.deleteMany({
        where: { commentId: { in: allCommentIds } },
      });

      // 2. Delete polls associated with the comment & replies
      const commentPolls = await tx.communityPostCommentPoll.findMany({
        where: { commentId: { in: allCommentIds } },
        select: { id: true },
      });
      const pollIds = commentPolls.map((p: any) => p.id);

      if (pollIds.length > 0) {
        const options = await tx.communityPostCommentPollOption.findMany({
          where: { pollId: { in: pollIds } },
          select: { id: true },
        });
        const optionIds = options.map((o: any) => o.id);

        if (optionIds.length > 0) {
          await tx.communityPostCommentPollVote.deleteMany({
            where: { optionId: { in: optionIds } },
          });
          await tx.communityPostCommentPollOption.deleteMany({
            where: { pollId: { in: pollIds } },
          });
        }
        await tx.communityPostCommentPoll.deleteMany({
          where: { commentId: { in: allCommentIds } },
        });
      }

      // 3. Delete child replies
      if (childComments.length > 0) {
        await tx.communityPostComment.deleteMany({
          where: { parentId: commentId },
        });
      }

      // 4. Delete the comment itself
      await tx.communityPostComment.delete({
        where: { id: commentId },
      });
    });

    // Daily task rollback
    try {
      const { decrementDailyTask } = await import("@/lib/daily-tasks");
      await decrementDailyTask(comment.authorId, "COMMENT");
    } catch (taskErr) {
      console.error("Daily task decrement error for COMMENT:", taskErr);
    }

    await logAdminAction(request, { action: 'ADMIN_COMMENT_DELETE', entityType: 'COMMENT', entityId: commentId, entityName: String(comment?.content ?? '').slice(0, 80), metadata: { postId, authorId: comment?.authorId } });
    return NextResponse.json({
      success: true,
      message: "Yorum başarıyla silindi.",
    });
  } catch (error) {
    console.error("Admin comment DELETE error:", error);
    return NextResponse.json(
      { error: "Yorum silinirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
