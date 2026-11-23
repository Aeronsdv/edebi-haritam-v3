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
        attachedArtist: {
          select: {
            id: true,
            name: true,
            image: true,
            content_tr: true,
          },
        },
        attachedBook: {
          select: {
            id: true,
            name: true,
            image: true,
            artist: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        attachedRoute: {
          select: {
            id: true,
            title: true,
            description: true,
            user: {
              select: {
                id: true,
                name: true,
              },
            },
            markers: {
              select: {
                id: true,
              },
            },
          },
        },
        attachedCollection: {
          select: {
            id: true,
            title: true,
            description: true,
            banner: true,
            user: {
              select: {
                id: true,
                name: true,
              },
            },
            _count: {
              select: {
                books: true,
                artists: true,
                routes: true,
              },
            },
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

    // Recursively fetch parent comments (ancestors)
    const ancestors = [];
    let currentParentId = comment.parentId;
    while (currentParentId) {
      const parentComment = await (prisma as any).communityPostComment.findUnique({
        where: { id: currentParentId },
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
          attachedArtist: {
            select: {
              id: true,
              name: true,
              image: true,
              content_tr: true,
            },
          },
          attachedBook: {
            select: {
              id: true,
              name: true,
              image: true,
              artist: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          attachedRoute: {
            select: {
              id: true,
              title: true,
              description: true,
              user: {
                select: {
                  id: true,
                  name: true,
                },
              },
              markers: {
                select: {
                  id: true,
                },
              },
            },
          },
          attachedCollection: {
            select: {
              id: true,
              title: true,
              description: true,
              banner: true,
              user: {
                select: {
                  id: true,
                  name: true,
                },
              },
              _count: {
                select: {
                  books: true,
                  artists: true,
                  routes: true,
                },
              },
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

      if (!parentComment) break;

      const parentAuthor = {
        id: parentComment.author.id,
        name: parentComment.author.name || "Edebi Haritam Üyesi",
        username: parentComment.author.email ? parentComment.author.email.split("@")[0] : "edebi_uye",
        image: parentComment.author.image,
      };

      let pIsLiked = false;
      let pIsBookmarked = false;
      let pIsReposted = false;

      if (currentUserId) {
        const [likeExists, bookmarkExists, repostExists] = await Promise.all([
          (prisma as any).communityPostCommentLike.findFirst({
            where: { commentId: parentComment.id, userId: currentUserId },
          }),
          (prisma as any).communityPostCommentBookmark.findFirst({
            where: { commentId: parentComment.id, userId: currentUserId },
          }),
          (prisma as any).communityPostCommentRepost.findFirst({
            where: { commentId: parentComment.id, userId: currentUserId },
          }),
        ]);
        pIsLiked = !!likeExists;
        pIsBookmarked = !!bookmarkExists;
        pIsReposted = !!repostExists;
      }

      let pPollData = null;
      if (parentComment.poll) {
        const totalVotes = parentComment.poll.options.reduce(
          (sum: number, opt: any) => sum + opt.votes.length,
          0
        );
        pPollData = {
          id: parentComment.poll.id,
          question: parentComment.poll.question,
          totalVotes,
          options: parentComment.poll.options.map((opt: any) => ({
            id: opt.id,
            label: opt.text,
            votes: opt.votes.length,
            percentage: totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0,
            isVoted: currentUserId ? opt.votes.some((v: any) => v.userId === currentUserId) : false,
          })),
        };
      }

      ancestors.unshift({
        id: parentComment.id,
        content: parentComment.content,
        image: parentComment.image,
        createdAt: parentComment.createdAt,
        postId: parentComment.postId,
        parentId: parentComment.parentId,
        author: parentAuthor,
        attachedWork: parentComment.attachedWork,
        attachedEntry: parentComment.attachedEntry,
        attachedArtist: parentComment.attachedArtist,
        attachedBook: parentComment.attachedBook,
        attachedRoute: parentComment.attachedRoute
          ? {
              id: parentComment.attachedRoute.id,
              title: parentComment.attachedRoute.title,
              description: parentComment.attachedRoute.description,
              markerCount: parentComment.attachedRoute.markers ? parentComment.attachedRoute.markers.length : 0,
              user: parentComment.attachedRoute.user,
            }
          : null,
        attachedCollection: parentComment.attachedCollection
          ? {
              id: parentComment.attachedCollection.id,
              title: parentComment.attachedCollection.title,
              description: parentComment.attachedCollection.description,
              banner: parentComment.attachedCollection.banner,
              itemCount: parentComment.attachedCollection._count
                ? (parentComment.attachedCollection._count.books || 0) +
                  (parentComment.attachedCollection._count.artists || 0) +
                  (parentComment.attachedCollection._count.routes || 0)
                : 0,
              user: parentComment.attachedCollection.user,
            }
          : null,
        poll: pPollData,
        repliesCount: parentComment._count.replies,
        likesCount: parentComment._count.likes,
        repostsCount: parentComment._count.reposts,
        bookmarksCount: parentComment._count.bookmarks,
        isLiked: pIsLiked,
        isBookmarked: pIsBookmarked,
        isReposted: pIsReposted,
      });

      currentParentId = parentComment.parentId;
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
          label: opt.text,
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
        attachedArtist: comment.attachedArtist,
        attachedBook: comment.attachedBook,
        attachedRoute: comment.attachedRoute
          ? {
              id: comment.attachedRoute.id,
              title: comment.attachedRoute.title,
              description: comment.attachedRoute.description,
              markerCount: comment.attachedRoute.markers ? comment.attachedRoute.markers.length : 0,
              user: comment.attachedRoute.user,
            }
          : null,
        attachedCollection: comment.attachedCollection
          ? {
              id: comment.attachedCollection.id,
              title: comment.attachedCollection.title,
              description: comment.attachedCollection.description,
              banner: comment.attachedCollection.banner,
              itemCount: comment.attachedCollection._count
                ? (comment.attachedCollection._count.books || 0) +
                  (comment.attachedCollection._count.artists || 0) +
                  (comment.attachedCollection._count.routes || 0)
                : 0,
              user: comment.attachedCollection.user,
            }
          : null,
        poll: pollData,
        repliesCount: comment._count.replies,
        likesCount: comment._count.likes,
        repostsCount: comment._count.reposts,
        bookmarksCount: comment._count.bookmarks,
        isLiked,
        isBookmarked,
        isReposted,
      },
      ancestors,
    });
  } catch (error) {
    console.error("Comment GET error:", error);
    return NextResponse.json({ error: "Yorum yüklenirken hata oluştu." }, { status: 500 });
  }
}

// DELETE /api/community/comments/[id] - Kullanıcı kendi yanıtını siler (admin her yanıtı silebilir).
// Yanıtın altındaki tüm yanıtlar ve bunlara bağlı beğeni/kaydetme/repost/anket kayıtları da silinir.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const { id } = await params;
    const db = prisma as any;

    const comment = await db.communityPostComment.findUnique({
      where: { id },
      select: { id: true, authorId: true },
    });
    if (!comment) {
      return NextResponse.json({ error: "Yanıt bulunamadı." }, { status: 404 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { isAdmin: true } });
    if (comment.authorId !== userId && !user?.isAdmin) {
      return NextResponse.json({ error: "Bu yanıtı silme yetkiniz yok." }, { status: 403 });
    }

    // Tüm alt yanıt ağacını topla
    const allIds: string[] = [id];
    let frontier: string[] = [id];
    while (frontier.length > 0) {
      const children = await db.communityPostComment.findMany({
        where: { parentId: { in: frontier } },
        select: { id: true },
      });
      frontier = children.map((c: { id: string }) => c.id);
      allIds.push(...frontier);
    }

    await prisma.$transaction(async (tx: any) => {
      await tx.communityPostCommentLike.deleteMany({ where: { commentId: { in: allIds } } });
      await tx.communityPostCommentBookmark.deleteMany({ where: { commentId: { in: allIds } } });
      await tx.communityPostCommentRepost.deleteMany({ where: { commentId: { in: allIds } } });

      const polls = await tx.communityPostCommentPoll.findMany({
        where: { commentId: { in: allIds } },
        select: { id: true },
      });
      const pollIds = polls.map((p: { id: string }) => p.id);
      if (pollIds.length > 0) {
        const options = await tx.communityPostCommentPollOption.findMany({
          where: { pollId: { in: pollIds } },
          select: { id: true },
        });
        const optionIds = options.map((o: { id: string }) => o.id);
        if (optionIds.length > 0) {
          await tx.communityPostCommentPollVote.deleteMany({ where: { optionId: { in: optionIds } } });
          await tx.communityPostCommentPollOption.deleteMany({ where: { pollId: { in: pollIds } } });
        }
        await tx.communityPostCommentPoll.deleteMany({ where: { commentId: { in: allIds } } });
      }

      // En alttan yukarı doğru sil (ebeveyn ilişkisi nedeniyle ters sırada)
      for (const cid of [...allIds].reverse()) {
        await tx.communityPostComment.delete({ where: { id: cid } });
      }
    });

    // Günlük görev sayacını geri al (yalnızca yanıtın sahibi için)
    try {
      const { decrementDailyTask } = await import("@/lib/daily-tasks");
      await decrementDailyTask(comment.authorId, "COMMENT");
    } catch (taskErr) {
      console.error("Daily task decrement error for COMMENT:", taskErr);
    }

    return NextResponse.json({ success: true, deletedCount: allIds.length });
  } catch (error) {
    console.error("Community comment DELETE error:", error);
    return NextResponse.json({ error: "Yanıt silinirken bir hata oluştu." }, { status: 500 });
  }
}
