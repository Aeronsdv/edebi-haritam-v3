import { NextRequest, NextResponse } from "next/server";
import { logAdminAction } from "@/lib/admin-log";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/admin/posts/[id] - Get single post with all user interaction details
export async function GET(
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
      select: { isAdmin: true },
    });

    if (!currentUser?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    const post = await (prisma as any).communityPost.findUnique({
      where: { id },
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
    });

    if (!post) {
      return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });
    }

    return NextResponse.json({ post });
  } catch (error) {
    console.error("Admin post GET error:", error);
    return NextResponse.json({ error: "Gönderi alınamadı." }, { status: 500 });
  }
}

// PUT /api/admin/posts/[id] - Update post content & category
export async function PUT(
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

    const { id } = await params;
    const body = await request.json();
    const { content, category } = body;

    if (!content || typeof content !== "string" || content.trim().length === 0) {
      return NextResponse.json({ error: "Gönderi içeriği boş bırakılamaz." }, { status: 400 });
    }

    const validCategories = ["KESFET", "DUYURU", "PROJE"];
    const chosenCategory = validCategories.includes(category) ? category : "KESFET";

    const updatedPost = await (prisma as any).communityPost.update({
      where: { id },
      data: {
        content: content.trim(),
        category: chosenCategory,
      },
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
    });

    await logAdminAction(request, { action: 'ADMIN_POST_EDIT', entityType: 'POST', entityId: id });
    return NextResponse.json({
      success: true,
      message: "Gönderi başarıyla güncellendi.",
      post: updatedPost,
    });
  } catch (error) {
    console.error("Admin post PUT error:", error);
    return NextResponse.json({ error: "Gönderi güncellenirken bir hata oluştu." }, { status: 500 });
  }
}

// DELETE /api/admin/posts/[id] - Delete single post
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

    const { id } = await params;

    const post = await (prisma as any).communityPost.findUnique({
      where: { id },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    if (!post) {
      return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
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

      // 2. Yorumları ve bağımlılıklarını temizle
      const comments = await tx.communityPostComment.findMany({
        where: { postId: id },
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
          where: { postId: id },
          data: { parentId: null },
        });
        await tx.communityPostComment.deleteMany({
          where: { postId: id },
        });
      }

      // 3. Etkileşimler
      await tx.communityPostLike.deleteMany({ where: { postId: id } });
      await tx.communityPostBookmark.deleteMany({ where: { postId: id } });
      await tx.userCommunityInteraction.deleteMany({ where: { postId: id } });
      await tx.communityPostTagMap.deleteMany({ where: { postId: id } });

      // 4. Repostlar
      await tx.communityPost.deleteMany({ where: { repostOfId: id } });

      // 5. Anketler
      const postPoll = await tx.communityPostPoll.findUnique({
        where: { postId: id },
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
          where: { postId: id },
        });
      }

      // 6. Görseller
      await tx.image.deleteMany({
        where: {
          entityId: id,
          entityType: "COMMUNITY_POST",
        },
      }).catch(() => {});

      // 7. Postun kendisi
      await tx.communityPost.delete({
        where: { id },
      });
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
      console.error("Daily task decrement error on admin post delete:", taskErr);
    }

    await logAdminAction(request, { action: 'ADMIN_POST_DELETE', entityType: 'POST', entityId: id, entityName: String(post?.content ?? '').slice(0, 80), metadata: { authorId: post?.authorId } });
    return NextResponse.json({
      success: true,
      message: "Gönderi başarıyla silindi.",
    });
  } catch (error) {
    console.error("Admin post DELETE error:", error);
    return NextResponse.json({ error: "Gönderi silinirken bir hata oluştu." }, { status: 500 });
  }
}
