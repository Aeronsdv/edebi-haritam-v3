import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    const currentUserId = session?.user?.id;
    const { id } = await params;

    const comment = await (prisma as any).communityPostComment.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        attachedWork: {
          select: {
            id: true,
            title: true,
            category: true,
            description: true,
          },
        },
        attachedEntry: {
          select: {
            id: true,
            title: true,
            season: true,
            episode: true,
            pageNumber: true,
          },
        },
        poll: {
          include: {
            options: {
              include: {
                votes: true,
              },
            },
          },
        },
        _count: {
          select: {
            replies: true,
            likes: true,
            reposts: true,
            bookmarks: true,
          },
        },
      },
    });

    if (!comment) {
      return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
    }

    const author = {
      ...comment.author,
      username: comment.author.email?.split("@")[0] || comment.author.name?.toLowerCase().replace(/\s+/g, ""),
    };

    let isLiked = false;
    let isBookmarked = false;
    let isReposted = false;

    if (currentUserId) {
      const [likeExists, bookmarkExists, repostExists] = await Promise.all([
        (prisma as any).communityPostCommentLike.findFirst({
          where: { commentId: id, userId: currentUserId },
        }),
        (prisma as any).communityPostCommentBookmark.findFirst({
          where: { commentId: id, userId: currentUserId },
        }),
        (prisma as any).communityPostCommentRepost.findFirst({
          where: { commentId: id, userId: currentUserId },
        }),
      ]);
      isLiked = !!likeExists;
      isBookmarked = !!bookmarkExists;
      isReposted = !!repostExists;
    }

    let pollData = null;
    if (comment.poll) {
      const totalVotes = comment.poll.options.reduce(
        (sum: number, opt: any) => sum + opt.votes.length,
        0
      );
      pollData = {
        id: comment.poll.id,
        question: comment.poll.question,
        totalVotes,
        options: comment.poll.options.map((opt: any) => ({
          id: opt.id,
          label: opt.label,
          votes: opt.votes.length,
          percentage: totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0,
          isVoted: currentUserId ? opt.votes.some((v: any) => v.userId === currentUserId) : false,
        })),
      };
    }

    return NextResponse.json({
      success: true,
      comment: {
        id: comment.id,
        content: comment.content,
        image: comment.image,
        createdAt: comment.createdAt,
        postId: comment.postId,
        parentId: comment.parentId,
        author,
        attachedWork: comment.attachedWork,
        attachedEntry: comment.attachedEntry,
        poll: pollData,
        repliesCount: comment._count.replies,
        likesCount: comment._count.likes,
        repostsCount: comment._count.reposts,
        bookmarksCount: comment._count.bookmarks,
        isLiked,
        isBookmarked,
        isReposted,
      },
    });
  } catch (error) {
    console.error("Comment GET error:", error);
    return NextResponse.json({ error: "Yorum yüklenirken hata oluştu." }, { status: 500 });
  }
}
