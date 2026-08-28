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

    const post = await (prisma as any).communityPost.findUnique({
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
            content: true,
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
        club: {
          select: {
            id: true,
            name: true,
            logo: true,
          },
        },
        likes: {
          select: {
            userId: true,
          },
        },
        comments: {
          select: {
            id: true,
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
                  select: {
                    userId: true,
                  },
                },
              },
            },
          },
        },
        bookmarks: {
          select: {
            userId: true,
          },
        },
        reposts: {
          select: {
            authorId: true,
          },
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
            club: {
              select: {
                id: true,
                name: true,
                logo: true,
              },
            },
            likes: {
              select: {
                userId: true,
              },
            },
            comments: {
              select: {
                id: true,
              },
            },
            poll: {
              include: {
                options: {
                  include: {
                    votes: {
                      select: {
                        userId: true,
                      },
                    },
                  },
                },
              },
            },
            reposts: {
              select: {
                authorId: true,
              },
            },
          },
        },
      },
    });

    if (!post) {
      return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });
    }

    const totalVotes = post.poll
      ? post.poll.options.reduce((sum: number, opt: any) => sum + opt.votes.length, 0)
      : 0;
    const userVoteOptionId = post.poll
      ? post.poll.options.find((opt: any) => opt.votes.some((v: any) => v.userId === currentUserId))?.id
      : null;

    const serializedPost = {
      id: post.id,
      content: post.content,
      category: post.category,
      createdAt: post.createdAt,
      author: {
        id: post.author.id,
        name: post.author.name || "Edebi Haritam Üyesi",
        username: post.author.email ? post.author.email.split("@")[0] : "edebi_uye",
        image: post.author.image,
      },
      attachedWork: post.attachedWork,
      attachedEntry: post.attachedEntry,
      attachedArtist: post.attachedArtist,
      attachedBook: post.attachedBook,
      attachedRoute: post.attachedRoute ? {
        id: post.attachedRoute.id,
        title: post.attachedRoute.title,
        description: post.attachedRoute.description,
        user: post.attachedRoute.user,
        markerCount: post.attachedRoute.markers ? post.attachedRoute.markers.length : 0,
      } : null,
      attachedCollection: post.attachedCollection ? {
        id: post.attachedCollection.id,
        title: post.attachedCollection.title,
        description: post.attachedCollection.description,
        banner: post.attachedCollection.banner,
        user: post.attachedCollection.user,
        itemCount: post.attachedCollection._count
          ? (post.attachedCollection._count.books || 0) + (post.attachedCollection._count.artists || 0) + (post.attachedCollection._count.routes || 0)
          : 0,
      } : null,
      club: post.club,
      image: post.image,
      likesCount: post.likes.length,
      isLiked: currentUserId ? post.likes.some((l: any) => l.userId === currentUserId) : false,
      commentsCount: post.comments.length,
      tags: post.tags.map((t: any) => t.tag.name),
      poll: post.poll
        ? {
            id: post.poll.id,
            question: post.poll.question,
            expiresAt: post.poll.expiresAt,
            options: post.poll.options.map((opt: any) => ({
              id: opt.id,
              label: opt.text,
              percentage: totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0,
              voteCount: opt.votes.length,
            })),
            totalVotes,
            userVoteOptionId,
          }
        : null,
      isBookmarked: (currentUserId && post.bookmarks) ? post.bookmarks.some((b: any) => b.userId === currentUserId) : false,
      isReposted: (currentUserId && post.reposts) ? post.reposts.some((r: any) => r.authorId === currentUserId) : false,
      repostsCount: post.reposts ? post.reposts.length : 0,
      views: post.views || 0,
      repostOf: post.repostOf
        ? {
            id: post.repostOf.id,
            content: post.repostOf.content,
            category: post.repostOf.category,
            createdAt: post.repostOf.createdAt,
            image: post.repostOf.image,
            author: {
              id: post.repostOf.author.id,
              name: post.repostOf.author.name || "Edebi Haritam Üyesi",
              username: post.repostOf.author.email ? post.repostOf.author.email.split("@")[0] : "edebi_uye",
              image: post.repostOf.author.image,
            },
            attachedWork: post.repostOf.attachedWork,
            attachedEntry: post.repostOf.attachedEntry,
            attachedArtist: post.repostOf.attachedArtist,
            attachedBook: post.repostOf.attachedBook,
            attachedRoute: post.repostOf.attachedRoute ? {
              id: post.repostOf.attachedRoute.id,
              title: post.repostOf.attachedRoute.title,
              description: post.repostOf.attachedRoute.description,
              user: post.repostOf.attachedRoute.user,
              markerCount: post.repostOf.attachedRoute.markers ? post.repostOf.attachedRoute.markers.length : 0,
            } : null,
            attachedCollection: post.repostOf.attachedCollection ? {
              id: post.repostOf.attachedCollection.id,
              title: post.repostOf.attachedCollection.title,
              description: post.repostOf.attachedCollection.description,
              banner: post.repostOf.attachedCollection.banner,
              user: post.repostOf.attachedCollection.user,
              itemCount: post.repostOf.attachedCollection._count
                ? (post.repostOf.attachedCollection._count.books || 0) + (post.repostOf.attachedCollection._count.artists || 0) + (post.repostOf.attachedCollection._count.routes || 0)
                : 0,
            } : null,
            club: post.repostOf.club,
            likesCount: post.repostOf.likes ? post.repostOf.likes.length : 0,
            isLiked: (currentUserId && post.repostOf.likes) ? post.repostOf.likes.some((l: any) => l.userId === currentUserId) : false,
            commentsCount: post.repostOf.comments ? post.repostOf.comments.length : 0,
            repostsCount: post.repostOf.reposts ? post.repostOf.reposts.length : 0,
            isReposted: (currentUserId && post.repostOf.reposts) ? post.repostOf.reposts.some((r: any) => r.authorId === currentUserId) : false,
            views: post.repostOf.views || 0,
            poll: post.repostOf.poll
              ? {
                  id: post.repostOf.poll.id,
                  question: post.repostOf.poll.question,
                  expiresAt: post.repostOf.poll.expiresAt,
                  options: post.repostOf.poll.options.map((opt: any) => {
                    const rTotalVotes = post.repostOf.poll.options.reduce((sum: number, o: any) => sum + o.votes.length, 0);
                    return {
                      id: opt.id,
                      label: opt.text,
                      percentage: rTotalVotes > 0 ? Math.round((opt.votes.length / rTotalVotes) * 100) : 0,
                      voteCount: opt.votes.length,
                    };
                  }),
                  totalVotes: post.repostOf.poll.options.reduce((sum: number, o: any) => sum + o.votes.length, 0),
                  userVoteOptionId: (currentUserId && post.repostOf.poll.options)
                    ? post.repostOf.poll.options.find((opt: any) => opt.votes.some((v: any) => v.userId === currentUserId))?.id || null
                    : null,
                }
              : null,
          }
        : null,
    };

    return NextResponse.json({ success: true, post: serializedPost });
  } catch (error) {
    console.error("Post GET error:", error);
    return NextResponse.json({ error: "Gönderi yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const userId = session.user.id;
    const isAdmin = session.user.isAdmin || false;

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

    // Yetki kontrolü: Gönderi sahibi veya admin silebilir
    if (post.authorId !== userId && !isAdmin) {
      return NextResponse.json({ error: "Bu gönderiyi silme yetkiniz bulunmamaktadır." }, { status: 403 });
    }

    // Veritabanı silme işlemi (Etiket kullanım sayılarını azaltma dahil)
    await prisma.$transaction(async (tx) => {
      // Gönderideki etiketlerin kullanım sayısını azalt
      for (const postTag of post.tags) {
        if (postTag.tag.useCount <= 1) {
          await tx.communityTag.delete({
            where: { id: postTag.tagId },
          });
        } else {
          await tx.communityTag.update({
            where: { id: postTag.tagId },
            data: { useCount: { decrement: 1 } },
          });
        }
      }

      // 1. Gönderinin yorumlarını ve bu yorumlara ait tüm bağımlılıkları temizle
      const commentIds = (await tx.communityPostComment.findMany({
        where: { postId: id },
        select: { id: true }
      })).map((c: any) => c.id);

      if (commentIds.length > 0) {
        // Yorum beğenilerini sil
        await tx.communityPostCommentLike.deleteMany({
          where: { commentId: { in: commentIds } }
        });
        // Yorum yer işaretlerini sil
        await tx.communityPostCommentBookmark.deleteMany({
          where: { commentId: { in: commentIds } }
        });
        // Yorum repostlarını sil
        await tx.communityPostCommentRepost.deleteMany({
          where: { commentId: { in: commentIds } }
        });
        // Yorum anketlerini ve oylarını sil
        const commentPolls = await tx.communityPostCommentPoll.findMany({
          where: { commentId: { in: commentIds } },
          select: { id: true }
        });
        const commentPollIds = commentPolls.map((p: any) => p.id);
        if (commentPollIds.length > 0) {
          const commentPollOptions = await tx.communityPostCommentPollOption.findMany({
            where: { pollId: { in: commentPollIds } },
            select: { id: true }
          });
          const commentPollOptionIds = commentPollOptions.map((o: any) => o.id);
          if (commentPollOptionIds.length > 0) {
            await tx.communityPostCommentPollVote.deleteMany({
              where: { optionId: { in: commentPollOptionIds } }
            });
            await tx.communityPostCommentPollOption.deleteMany({
              where: { pollId: { in: commentPollIds } }
            });
          }
          await tx.communityPostCommentPoll.deleteMany({
            where: { commentId: { in: commentIds } }
          });
        }
        // Yorumlar arası parent ilişkilerini kopar (cascade çakışmasını önlemek için)
        await tx.communityPostComment.updateMany({
          where: { postId: id },
          data: { parentId: null }
        });
        // Yorumları sil
        await tx.communityPostComment.deleteMany({
          where: { postId: id }
        });
      }

      // 2. Gönderiye ait etkileşimleri ve diğer ilişkili verileri temizle
      await tx.communityPostLike.deleteMany({ where: { postId: id } });
      await tx.communityPostBookmark.deleteMany({ where: { postId: id } });
      await tx.userCommunityInteraction.deleteMany({ where: { postId: id } });
      await tx.communityPostTagMap.deleteMany({ where: { postId: id } });

      // Bu gönderiyi repost eden diğer gönderileri sil
      await tx.communityPost.deleteMany({ where: { repostOfId: id } });

      // Gönderi anketini ve oylarını sil
      const postPoll = await tx.communityPostPoll.findUnique({
        where: { postId: id },
        select: { id: true }
      });
      if (postPoll) {
        const postPollOptions = await tx.communityPostPollOption.findMany({
          where: { pollId: postPoll.id },
          select: { id: true }
        });
        const postPollOptionIds = postPollOptions.map((o: any) => o.id);
        if (postPollOptionIds.length > 0) {
          await tx.communityPostPollVote.deleteMany({
            where: { optionId: { in: postPollOptionIds } }
          });
          await tx.communityPostPollOption.deleteMany({
            where: { pollId: postPoll.id }
          });
        }
        await tx.communityPostPoll.delete({
          where: { postId: id }
        });
      }

      // Gönderiye ait resimleri veritabanından sil
      await tx.image.deleteMany({
        where: {
          entityId: id,
          entityType: "COMMUNITY_POST",
        },
      });

      // Gönderiyi sil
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
      console.error("Daily task decrement error on post delete:", taskErr);
    }

    return NextResponse.json({ success: true, message: "Gönderi başarıyla silindi." });
  } catch (error) {
    console.error("Post DELETE error:", error);
    return NextResponse.json({ error: "Gönderi silinirken bir hata oluştu." }, { status: 500 });
  }
}
