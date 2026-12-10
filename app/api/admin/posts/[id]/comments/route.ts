import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// DELETE /api/admin/posts/[id]/comments - Bulk delete comments for a post
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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

    const { id: postId } = await params;
    const body = await request.json();
    const { commentIds } = body;

    if (!Array.isArray(commentIds) || commentIds.length === 0) {
      return NextResponse.json(
        { error: "Silinecek yorumlar belirtilmedi." },
        { status: 400 }
      );
    }

    const deletedComments = await prisma.$transaction(async (tx) => {
      // Find all child replies under any of these comments
      const childReplies = await tx.communityPostComment.findMany({
        where: { parentId: { in: commentIds } },
        select: { id: true },
      });
      const allCommentIds = Array.from(
        new Set([...commentIds, ...childReplies.map((c: any) => c.id)])
      );

      // 1. Delete likes, bookmarks, reposts for these comments
      await tx.communityPostCommentLike.deleteMany({
        where: { commentId: { in: allCommentIds } },
      });
      await tx.communityPostCommentBookmark.deleteMany({
        where: { commentId: { in: allCommentIds } },
      });
      await tx.communityPostCommentRepost.deleteMany({
        where: { commentId: { in: allCommentIds } },
      });

      // 2. Delete polls associated with these comments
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
      if (childReplies.length > 0) {
        await tx.communityPostComment.deleteMany({
          where: { parentId: { in: commentIds } },
        });
      }

      // 4. Delete the selected comments
      const commentsToDelete = await tx.communityPostComment.findMany({
        where: { id: { in: commentIds } },
        select: { authorId: true },
      });

      await tx.communityPostComment.deleteMany({
        where: { id: { in: commentIds } },
      });

      return commentsToDelete;
    }, { timeout: 20000 });

    // Günlük görev geri alma işlemi SQLite yazma kilidi çakışmasını önlemek için transaction dışında yapılır.
    try {
      const { decrementDailyTask } = await import("@/lib/daily-tasks");
      for (const c of deletedComments) {
        if (c.authorId) {
          await decrementDailyTask(c.authorId, "COMMENT");
        }
      }
    } catch (taskErr) {
      console.error("Daily task decrement error on bulk comments delete:", taskErr);
    }

    return NextResponse.json({
      success: true,
      message: `${commentIds.length} adet yorum başarıyla silindi.`,
      deletedCount: commentIds.length,
    });
  } catch (error) {
    console.error("Admin comments bulk DELETE error:", error);
    return NextResponse.json(
      { error: "Yorumlar silinirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
