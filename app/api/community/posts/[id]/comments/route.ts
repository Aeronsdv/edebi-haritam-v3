import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { progressDailyTask } from "@/lib/daily-tasks";
import { notifyPostComment, notifyMentionedUsers } from "@/lib/notifications";
import { AchievementManager } from "@/lib/achievements/manager";

export const dynamic = "force-dynamic";

function parseImages(rawImage: string | null): string[] {
  if (!rawImage) return [];
  if (rawImage.startsWith("[") && rawImage.endsWith("]")) {
    try {
      const parsed = JSON.parse(rawImage);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      return [rawImage];
    }
  }
  return [rawImage];
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    const currentUserId = session?.user?.id;

    const { id: postId } = await params;
    const parentIdParam = req.nextUrl.searchParams.get("parentId");
    const parentId = parentIdParam === "null" || !parentIdParam ? null : parentIdParam;

    const comments = await (prisma as any).communityPostComment.findMany({
      where: { 
        postId,
        parentId: parentId
      },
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
                votes: {
                  select: {
                    userId: true,
                  },
                },
              },
            },
          },
        },
        likes: true,
        bookmarks: true,
        reposts: true,
        _count: {
          select: {
            replies: true,
          }
        }
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Takip edilen kullanıcıları çek
    let followedUserIds = new Set<string>();
    if (currentUserId) {
      const followed = await prisma.follow.findMany({
        where: { followerId: currentUserId },
        select: { followingId: true }
      });
      followedUserIds = new Set(followed.map((f: any) => f.followingId));
    }

    // Yorumları skorla
    const scoredComments = comments.map((comment: any) => {
      const likesVal = comment.likes ? comment.likes.length : 0;
      const repostsVal = comment.reposts ? comment.reposts.length : 0;
      const repliesVal = comment._count ? comment._count.replies : 0;
      const interactionScore = (likesVal * 2) + (repliesVal * 5) + (repostsVal * 3);

      let followBoost = 1.0;
      if (followedUserIds.has(comment.authorId)) {
        followBoost = 1.8;
      }

      const hoursSinceCreation = Math.max(0, (Date.now() - new Date(comment.createdAt).getTime()) / (1000 * 60 * 60));
      const score = (interactionScore * followBoost) / (hoursSinceCreation + 2);

      return {
        comment,
        score
      };
    });

    // Skora göre azalan sırada sırala
    scoredComments.sort((a: any, b: any) => b.score - a.score);

    const serializedComments = scoredComments.map(({ comment }: { comment: any }) => ({
      id: comment.id,
      content: comment.content,
      createdAt: comment.createdAt,
      image: comment.image,
      images: parseImages(comment.image),
      author: {
        id: comment.author.id,
        name: comment.author.name || "Edebi Haritam Üyesi",
        username: comment.author.email ? comment.author.email.split("@")[0] : "edebi_uye",
        image: comment.author.image,
      },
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
      poll: comment.poll
        ? {
            id: comment.poll.id,
            question: comment.poll.question,
            options: comment.poll.options.map((opt: any) => {
              const rTotalVotes = comment.poll.options.reduce((sum: number, o: any) => sum + o.votes.length, 0);
              return {
                id: opt.id,
                label: opt.text,
                percentage: rTotalVotes > 0 ? Math.round((opt.votes.length / rTotalVotes) * 100) : 0,
                voteCount: opt.votes.length,
              };
            }),
            totalVotes: comment.poll.options.reduce((sum: number, o: any) => sum + o.votes.length, 0),
            userVoteOptionId: currentUserId
              ? comment.poll.options.find((opt: any) => opt.votes.some((v: any) => v.userId === currentUserId))?.id || null
              : null,
          }
        : null,
      likesCount: comment.likes ? comment.likes.length : 0,
      isLiked: currentUserId && comment.likes ? comment.likes.some((l: any) => l.userId === currentUserId) : false,
      bookmarksCount: comment.bookmarks ? comment.bookmarks.length : 0,
      isBookmarked: currentUserId && comment.bookmarks ? comment.bookmarks.some((b: any) => b.userId === currentUserId) : false,
      repostsCount: comment.reposts ? comment.reposts.length : 0,
      isReposted: currentUserId && comment.reposts ? comment.reposts.some((r: any) => r.userId === currentUserId) : false,
      repliesCount: comment._count ? comment._count.replies : 0,
      parentId: comment.parentId,
    }));

    return NextResponse.json({ comments: serializedComments });
  } catch (error) {
    console.error("Comments GET error:", error);
    return NextResponse.json({ error: "Yorumlar yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const userId = session.user.id;
    const { id: postId } = await params;
    const body = await req.json();
    const {
      content,
      image,
      images,
      attachedWorkId,
      attachedEntryId,
      attachedArtistId,
      attachedBookId,
      attachedRouteId,
      attachedCollectionId,
      poll,
      parentId,
    } = body;

    let finalImage: string | null = null;
    if (Array.isArray(images) && images.length > 0) {
      const validImages = images.filter((img: any) => typeof img === "string" && img.trim() !== "");
      if (validImages.length === 1) {
        finalImage = validImages[0];
      } else if (validImages.length > 1) {
        finalImage = JSON.stringify(validImages);
      }
    } else if (image && typeof image === "string" && image.trim() !== "") {
      finalImage = image;
    }

    if (
      (!content || content.trim() === "") &&
      !finalImage &&
      !poll &&
      !attachedWorkId &&
      !attachedEntryId &&
      !attachedArtistId &&
      !attachedBookId &&
      !attachedRouteId &&
      !attachedCollectionId
    ) {
      return NextResponse.json({ error: "Yorum içeriği, görsel, anket veya edebi içerik gereklidir." }, { status: 400 });
    }

    // Gönderi var mı kontrol et
    const postExists = await (prisma as any).communityPost.findUnique({
      where: { id: postId },
    });

    if (!postExists) {
      return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });
    }

    // Ebeveyn yorum var mı kontrol et
    let parentCommentAuthorId: string | null = null;
    if (parentId) {
      const parentComment = await (prisma as any).communityPostComment.findUnique({
        where: { id: parentId },
        select: { authorId: true }
      });
      if (parentComment) {
        parentCommentAuthorId = parentComment.authorId;
      }
    }

    // Yorum ve alt-ilişkilerini oluştur
    const newComment = await prisma.$transaction(async (tx) => {
      const comment = await (tx as any).communityPostComment.create({
        data: {
          postId,
          content: content || "",
          authorId: userId,
          image: finalImage,
          attachedWorkId: attachedWorkId || null,
          attachedEntryId: attachedEntryId || null,
          attachedArtistId: attachedArtistId || null,
          attachedBookId: attachedBookId || null,
          attachedRouteId: attachedRouteId || null,
          attachedCollectionId: attachedCollectionId || null,
          parentId: parentId || null,
        },
      });

      // Log interaction
      await (tx as any).userCommunityInteraction.create({
        data: {
          postId,
          userId,
          type: 'COMMENT'
        }
      });

      if (poll && poll.question && Array.isArray(poll.options) && poll.options.length > 0) {
        await (tx as any).communityPostCommentPoll.create({
          data: {
            commentId: comment.id,
            question: poll.question,
            options: {
              create: poll.options.filter((opt: string) => opt.trim() !== "").map((opt: string) => ({
                text: opt,
              })),
            },
          },
        });
      }

      return (tx as any).communityPostComment.findUnique({
        where: { id: comment.id },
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
                  votes: {
                    select: {
                      userId: true,
                    },
                  },
                },
              },
            },
          },
          likes: true,
          bookmarks: true,
          reposts: true,
          _count: {
            select: {
              replies: true,
            }
          }
        },
      });
    });

    if (!newComment) {
      return NextResponse.json({ error: "Yorum oluşturulamadı." }, { status: 500 });
    }

    // Gönderi veya yorum sahibine bildirim gönder
    try {
      const actorUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true }
      });
      const actorName = actorUser?.name || session.user.name || (actorUser?.email ? actorUser.email.split('@')[0] : "Bir kullanıcı");
      await notifyPostComment({
        postId,
        postAuthorId: postExists.authorId,
        actorId: userId,
        actorName,
        commentContent: content,
        parentCommentId: parentId || null,
        parentCommentAuthorId
      });

      // Etiketlenen kullanıcılara (@mention) bildirim gönder
      await notifyMentionedUsers({
        content,
        postId,
        actorId: userId,
        actorName,
        entityType: 'comment'
      });
    } catch (notifErr) {
      console.error("Failed to notify for post comment / mentions:", notifErr);
    }

    const serializedComment = {
      id: newComment.id,
      content: newComment.content,
      createdAt: newComment.createdAt,
      image: newComment.image,
      images: parseImages(newComment.image),
      author: {
        id: newComment.author.id,
        name: newComment.author.name || "Edebi Haritam Üyesi",
        username: newComment.author.email ? newComment.author.email.split("@")[0] : "edebi_uye",
        image: newComment.author.image,
      },
      attachedWork: newComment.attachedWork,
      attachedEntry: newComment.attachedEntry,
      attachedArtist: newComment.attachedArtist,
      attachedBook: newComment.attachedBook,
      attachedRoute: newComment.attachedRoute
        ? {
            id: newComment.attachedRoute.id,
            title: newComment.attachedRoute.title,
            description: newComment.attachedRoute.description,
            markerCount: newComment.attachedRoute.markers ? newComment.attachedRoute.markers.length : 0,
            user: newComment.attachedRoute.user,
          }
        : null,
      attachedCollection: newComment.attachedCollection
        ? {
            id: newComment.attachedCollection.id,
            title: newComment.attachedCollection.title,
            description: newComment.attachedCollection.description,
            banner: newComment.attachedCollection.banner,
            itemCount: newComment.attachedCollection._count
              ? (newComment.attachedCollection._count.books || 0) +
                (newComment.attachedCollection._count.artists || 0) +
                (newComment.attachedCollection._count.routes || 0)
              : 0,
            user: newComment.attachedCollection.user,
          }
        : null,
      poll: newComment.poll
        ? {
            id: newComment.poll.id,
            question: newComment.poll.question,
            options: newComment.poll.options.map((opt: any) => {
              const rTotalVotes = newComment.poll.options.reduce((sum: number, o: any) => sum + o.votes.length, 0);
              return {
                id: opt.id,
                label: opt.text,
                percentage: rTotalVotes > 0 ? Math.round((opt.votes.length / rTotalVotes) * 100) : 0,
                voteCount: opt.votes.length,
              };
            }),
            totalVotes: newComment.poll.options.reduce((sum: number, o: any) => sum + o.votes.length, 0),
            userVoteOptionId: null,
          }
        : null,
      likesCount: newComment.likes.length,
      isLiked: false,
      bookmarksCount: newComment.bookmarks.length,
      isBookmarked: false,
      repostsCount: newComment.reposts.length,
      isReposted: false,
      repliesCount: newComment._count.replies,
      parentId: newComment.parentId,
    };

    // Daily task progress
    try {
      await progressDailyTask(userId, "COMMENT");
    } catch (taskErr) {
      console.error("Daily task progress error for COMMENT:", taskErr);
    }

    // Achievement tracking
    try {
      await AchievementManager.trackEvent(userId, 'CREATE_COMMENT');
    } catch (achErr) {
      console.error("Achievement track error for COMMENT:", achErr);
    }

    return NextResponse.json({ success: true, comment: serializedComment });
  } catch (error) {
    console.error("Comments POST error:", error);
    return NextResponse.json({ error: "Yorum eklenirken bir hata oluştu." }, { status: 500 });
  }
}
