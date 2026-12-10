import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// DELETE /api/admin/posts/[id]/reposts - Bulk delete reposts for a post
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
    const { repostIds } = body;

    if (!Array.isArray(repostIds) || repostIds.length === 0) {
      return NextResponse.json(
        { error: "Kaldırılacak repostlar belirtilmedi." },
        { status: 400 }
      );
    }

    const deletedReposts = await prisma.$transaction(async (tx) => {
      // Clean comments on these reposts if any
      const comments = await tx.communityPostComment.findMany({
        where: { postId: { in: repostIds } },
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
          where: { postId: { in: repostIds } },
        });
      }

      await tx.communityPostLike.deleteMany({
        where: { postId: { in: repostIds } },
      });
      await tx.communityPostBookmark.deleteMany({
        where: { postId: { in: repostIds } },
      });
      await tx.userCommunityInteraction.deleteMany({
        where: { postId: { in: repostIds } },
      });
      await tx.communityPostTagMap.deleteMany({
        where: { postId: { in: repostIds } },
      });

      // Delete the repost CommunityPost records
      const repostsToDelete = await tx.communityPost.findMany({
        where: { id: { in: repostIds } },
        select: { authorId: true },
      });

      await tx.communityPost.deleteMany({
        where: { id: { in: repostIds } },
      });

      return repostsToDelete;
    }, { timeout: 20000 });

    // Günlük görev geri alma işlemi SQLite yazma kilidi çakışmasını önlemek için transaction dışında yapılır.
    try {
      const { decrementDailyTask } = await import("@/lib/daily-tasks");
      for (const r of deletedReposts) {
        if (r.authorId) {
          await decrementDailyTask(r.authorId, "REPOST");
        }
      }
    } catch (taskErr) {
      console.error("Daily task decrement error on bulk reposts delete:", taskErr);
    }

    return NextResponse.json({
      success: true,
      message: `${repostIds.length} adet repost başarıyla silindi.`,
      deletedCount: repostIds.length,
    });
  } catch (error) {
    console.error("Admin reposts bulk DELETE error:", error);
    return NextResponse.json(
      { error: "Repostlar silinirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
