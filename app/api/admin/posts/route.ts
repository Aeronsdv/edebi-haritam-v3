import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Helper function to safely delete a single post and its relations
async function deleteSinglePostWithRelations(tx: any, postId: string) {
  const post = await tx.communityPost.findUnique({
    where: { id: postId },
    include: {
      tags: {
        include: {
          tag: true,
        },
      },
    },
  });

  if (!post) return;

  // 1. Etiket kullanım sayılarını azalt/sil
  for (const postTag of post.tags) {
    if (postTag.tag.useCount <= 1) {
      await tx.communityTag.delete({
        where: { id: postTag.tagId },
      }).catch(() => {});
    } else {
      await tx.communityTag.update({
        where: { id: postTag.tagId },
        data: { useCount: { decrement: 1 } },
      }).catch(() => {});
    }
  }

  // 2. Gönderinin yorumlarını ve bağımlılıklarını temizle
  const comments = await tx.communityPostComment.findMany({
    where: { postId },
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

    const commentPolls = await tx.communityPostCommentPoll.findMany({
      where: { commentId: { in: commentIds } },
      select: { id: true },
    });
    const commentPollIds = commentPolls.map((p: any) => p.id);

    if (commentPollIds.length > 0) {
      const commentPollOptions = await tx.communityPostCommentPollOption.findMany({
        where: { pollId: { in: commentPollIds } },
        select: { id: true },
      });
      const optionIds = commentPollOptions.map((o: any) => o.id);

      if (optionIds.length > 0) {
        await tx.communityPostCommentPollVote.deleteMany({
          where: { optionId: { in: optionIds } },
        });
        await tx.communityPostCommentPollOption.deleteMany({
          where: { pollId: { in: commentPollIds } },
        });
      }
      await tx.communityPostCommentPoll.deleteMany({
        where: { commentId: { in: commentIds } },
      });
    }

    await tx.communityPostComment.updateMany({
      where: { postId },
      data: { parentId: null },
    });
    await tx.communityPostComment.deleteMany({
      where: { postId },
    });
  }

  // 3. Etkileşimler
  await tx.communityPostLike.deleteMany({ where: { postId } });
  await tx.communityPostBookmark.deleteMany({ where: { postId } });
  await tx.userCommunityInteraction.deleteMany({ where: { postId } });
  await tx.communityPostTagMap.deleteMany({ where: { postId } });

  // 4. Repostlar
  await tx.communityPost.deleteMany({ where: { repostOfId: postId } });

  // 5. Anketler
  const postPoll = await tx.communityPostPoll.findUnique({
    where: { postId },
    select: { id: true },
  });
  if (postPoll) {
    const postPollOptions = await tx.communityPostPollOption.findMany({
      where: { pollId: postPoll.id },
      select: { id: true },
    });
    const postPollOptionIds = postPollOptions.map((o: any) => o.id);
    if (postPollOptionIds.length > 0) {
      await tx.communityPostPollVote.deleteMany({
        where: { optionId: { in: postPollOptionIds } },
      });
      await tx.communityPostPollOption.deleteMany({
        where: { pollId: postPoll.id },
      });
    }
    await tx.communityPostPoll.delete({
      where: { postId },
    });
  }

  // 6. Görsel kayıtları
  await tx.image.deleteMany({
    where: {
      entityId: postId,
      entityType: "COMMUNITY_POST",
    },
  }).catch(() => {});

  // 7. Postun kendisini sil
  await tx.communityPost.delete({
    where: { id: postId },
  });

  // Daily task rollback
  try {
    const { decrementDailyTask, detectPostTaskTypes } = await import("@/lib/daily-tasks");
    if (post.repostOfId) {
      await decrementDailyTask(post.authorId, "REPOST");
    } else {
      await decrementDailyTask(post.authorId, "POST");

      let attachedWorkCategory: string | null = null;
      if (post.attachedWorkId) {
        try {
          const w = await (prisma as any).communityLibraryWork.findUnique({
            where: { id: post.attachedWorkId },
            select: { category: true }
          });
          if (w) attachedWorkCategory = w.category;
        } catch {}
      } else if (post.attachedEntryId) {
        try {
          const e = await (prisma as any).communityLibraryEntry.findUnique({
            where: { id: post.attachedEntryId },
            include: { work: { select: { category: true } } }
          });
          if (e?.work) attachedWorkCategory = e.work.category;
        } catch {}
      }

      const postTagNames = (post.tags || []).map((t: any) => t.tag?.name || "").filter(Boolean);
      const { isPoem, isQuote, isReview } = detectPostTaskTypes(post.content || "", postTagNames, {
        workCategory: attachedWorkCategory,
        hasArtist: Boolean(post.attachedArtistId),
        hasBook: Boolean(post.attachedBookId),
      });

      if (isPoem) {
        await decrementDailyTask(post.authorId, "POST_POEM");
      }
      if (isQuote) {
        await decrementDailyTask(post.authorId, "POST_QUOTE");
      }
      if (isReview) {
        await decrementDailyTask(post.authorId, "POST_REVIEW");
      }
    }
  } catch (taskErr) {
    console.error("Daily task decrement error on admin bulk post delete:", taskErr);
  }
}

// GET /api/admin/posts - Fetch all posts for admin management with rich user interactions
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { isAdmin: true },
    });

    if (!currentUser?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const posts = await (prisma as any).communityPost.findMany({
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            isAdmin: true,
            verified: true,
            isBanned: true,
          },
        },
        attachedWork: {
          select: {
            id: true,
            title: true,
            category: true,
            description: true,
            reviewedSubject: true,
          },
        },
        attachedEntry: {
          select: {
            id: true,
            title: true,
            content: true,
            season: true,
            episode: true,
            pageNumber: true,
          },
        },
        club: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
        poll: {
          include: {
            options: {
              include: {
                votes: {
                  include: {
                    user: {
                      select: {
                        id: true,
                        name: true,
                        email: true,
                        image: true,
                        isAdmin: true,
                        verified: true,
                      },
                    },
                  },
                },
                _count: {
                  select: { votes: true },
                },
              },
            },
          },
        },
        likes: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                isAdmin: true,
                verified: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        comments: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                isAdmin: true,
                verified: true,
              },
            },
            _count: {
              select: {
                likes: true,
                replies: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        reposts: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                isAdmin: true,
                verified: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        bookmarks: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                isAdmin: true,
                verified: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        communityInteractions: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                isAdmin: true,
                verified: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        repostOf: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
              },
            },
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
            bookmarks: true,
            reposts: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ posts });
  } catch (error) {
    console.error("Admin posts GET error:", error);
    return NextResponse.json({ error: "Gönderiler alınamadı." }, { status: 500 });
  }
}

// DELETE /api/admin/posts - Bulk delete posts
export async function DELETE(request: NextRequest) {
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

    const body = await request.json();
    const { postIds } = body;

    if (!Array.isArray(postIds) || postIds.length === 0) {
      return NextResponse.json({ error: "Silinecek gönderi ID listesi gereklidir." }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      for (const postId of postIds) {
        await deleteSinglePostWithRelations(tx, postId);
      }
    });

    return NextResponse.json({
      success: true,
      message: `${postIds.length} adet gönderi başarıyla silindi.`,
    });
  } catch (error) {
    console.error("Admin posts bulk DELETE error:", error);
    return NextResponse.json({ error: "Gönderiler silinirken bir hata oluştu." }, { status: 500 });
  }
}
