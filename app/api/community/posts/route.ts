import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyFollowersAboutPublish, notifyMentionedUsers } from "@/lib/notifications";
import { progressDailyTask } from "@/lib/daily-tasks";
import { AchievementManager } from "@/lib/achievements/manager";

export const dynamic = "force-dynamic";

// Metinden etiketleri ayıklama fonksiyonu
function extractTags(text: string): string[] {
  const matches = text.match(/#([a-zA-Z0-9ığüşöçİĞÜŞÖÇ_]+)/g);
  if (!matches) return [];
  // Başlarındaki # işaretini kaldır ve tekilleştir
  return Array.from(new Set(matches.map((tag) => tag.substring(1))));
}

export function parseImages(rawImage: string | null): string[] {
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

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const currentUserId = session.user.id;
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category"); // "KESFET", "PROJE", "DUYURU"
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");

    // Takip edilen kullanıcıların ID'lerini al
    const following = await prisma.follow.findMany({
      where: { followerId: currentUserId },
      select: { followingId: true }
    });
    const followedUserIds = new Set(following.map((f: any) => f.followingId));

    // Kullanıcının en çok etkileşime girdiği (beğendiği) ilk 3 etiketi bul (Faz 3)
    const userLikes = await prisma.communityPostLike.findMany({
      where: { userId: currentUserId },
      include: {
        post: {
          include: {
            tags: {
              include: { tag: true }
            }
          }
        }
      },
      take: 20
    });

    const tagCounts: { [key: string]: number } = {};
    userLikes.forEach((like: any) => {
      if (like.post?.tags) {
        like.post.tags.forEach((t: any) => {
          if (t.tag?.name) {
            tagCounts[t.tag.name] = (tagCounts[t.tag.name] || 0) + 1;
          }
        });
      }
    });

    const topTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name]) => name);

    // Kategoriye göre filtreleme
    const whereClause: any = {};
    if (category && category !== "all") {
      whereClause.category = category;
    }

    // Tazelik filtresi (Son 7 gün)
    const cutoffDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const timeFilteredWhereClause = {
      ...whereClause,
      createdAt: { gte: cutoffDate }
    };

    // Gönderileri çek
    let posts = await (prisma as any).communityPost.findMany({
      where: timeFilteredWhereClause,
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

    // Fallback: Son 7 günde yeterli gönderi yoksa, son 100 gönderiyi çek
    if (posts.length < 30) {
      posts = await (prisma as any).communityPost.findMany({
        where: whereClause,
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
        orderBy: {
          createdAt: "desc",
        },
        take: 100,
      });
    }

    const serializedPosts = posts.map((post: any) => {
      const totalVotes = post.poll
        ? post.poll.options.reduce((sum: number, opt: any) => sum + opt.votes.length, 0)
        : 0;
      const userVoteOptionId = post.poll
        ? post.poll.options.find((opt: any) => opt.votes.some((v: any) => v.userId === currentUserId))?.id
        : null;

      return {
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
        images: parseImages(post.image),
        likesCount: post.likes.length,
        isLiked: post.likes.some((l: any) => l.userId === currentUserId),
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
        isBookmarked: post.bookmarks ? post.bookmarks.some((b: any) => b.userId === currentUserId) : false,
        isReposted: post.reposts ? post.reposts.some((r: any) => r.authorId === currentUserId) : false,
        repostsCount: post.reposts ? post.reposts.length : 0,
        views: post.views,
        repostOf: post.repostOf
          ? {
            id: post.repostOf.id,
            content: post.repostOf.content,
            category: post.repostOf.category,
            createdAt: post.repostOf.createdAt,
            image: post.repostOf.image,
            images: parseImages(post.repostOf.image),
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
            isLiked: post.repostOf.likes ? post.repostOf.likes.some((l: any) => l.userId === currentUserId) : false,
            commentsCount: post.repostOf.comments ? post.repostOf.comments.length : 0,
            repostsCount: post.repostOf.reposts ? post.repostOf.reposts.length : 0,
            isReposted: post.repostOf.reposts ? post.repostOf.reposts.some((r: any) => r.authorId === currentUserId) : false,
            views: post.repostOf.views,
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
                userVoteOptionId: post.repostOf.poll.options.find((opt: any) => opt.votes.some((v: any) => v.userId === currentUserId))?.id || null,
              }
              : null,
          }
          : null,
      };
    });

    let commentReposts: any[] = [];
    if (!category || category === "all" || category === "KESFET") {
      commentReposts = await (prisma as any).communityPostCommentRepost.findMany({
        where: {
          createdAt: { gte: cutoffDate }
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
          comment: {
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
              likes: {
                select: {
                  userId: true,
                },
              },
              bookmarks: {
                select: {
                  userId: true,
                },
              },
              reposts: {
                select: {
                  userId: true,
                },
              },
              replies: {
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
              parent: {
                include: {
                  author: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                    },
                  },
                },
              },
              post: {
                include: {
                  author: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (commentReposts.length < 15) {
        commentReposts = await (prisma as any).communityPostCommentRepost.findMany({
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
              },
            },
            comment: {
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
                likes: {
                  select: {
                    userId: true,
                  },
                },
                bookmarks: {
                  select: {
                    userId: true,
                  },
                },
                reposts: {
                  select: {
                    userId: true,
                  },
                },
                replies: {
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
                parent: {
                  include: {
                    author: {
                      select: {
                        id: true,
                        name: true,
                        email: true,
                      },
                    },
                  },
                },
                post: {
                  include: {
                    author: {
                      select: {
                        id: true,
                        name: true,
                        email: true,
                      },
                    },
                  },
                },
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 50,
        });
      }
    }

    const serializedCommentReposts = commentReposts.map((repost: any) => {
      const comment = repost.comment;
      if (!comment) return null;
      const totalVotes = comment.poll
        ? comment.poll.options.reduce((sum: number, opt: any) => sum + opt.votes.length, 0)
        : 0;
      const userVoteOptionId = comment.poll
        ? comment.poll.options.find((opt: any) => opt.votes.some((v: any) => v.userId === currentUserId))?.id
        : null;

      const replyToAuthor = comment.parent
        ? comment.parent.author
        : comment.post?.author;
      const replyToUsername = replyToAuthor?.email
        ? replyToAuthor.email.split("@")[0]
        : (replyToAuthor?.name || "uye");

      return {
        id: `comment-repost-${repost.id}`,
        content: "",
        category: "KESFET",
        createdAt: repost.createdAt,
        isCommentRepost: true,
        author: {
          id: repost.user.id,
          name: repost.user.name || "Edebi Haritam Üyesi",
          username: repost.user.email ? repost.user.email.split("@")[0] : "edebi_uye",
          image: repost.user.image,
        },
        attachedWork: null,
        attachedEntry: null,
        club: null,
        image: null,
        images: [],
        likesCount: 0,
        isLiked: false,
        commentsCount: 0,
        tags: [],
        poll: null,
        isBookmarked: false,
        isReposted: comment.reposts.some((r: any) => r.userId === currentUserId),
        repostsCount: comment.reposts.length,
        repostOf: {
          id: comment.id,
          content: comment.content,
          category: "KESFET",
          createdAt: comment.createdAt,
          image: comment.image,
          images: parseImages(comment.image),
          isComment: true,
          postId: comment.postId,
          replyToUsername,
          replyToUserId: replyToAuthor?.id || null,
          author: {
            id: comment.author.id,
            name: comment.author.name || "Edebi Haritam Üyesi",
            username: comment.author.email ? comment.author.email.split("@")[0] : "edebi_uye",
            image: comment.author.image,
          },
          attachedWork: comment.attachedWork,
          attachedEntry: comment.attachedEntry,
          club: null,
          likesCount: comment.likes.length,
          isLiked: comment.likes.some((l: any) => l.userId === currentUserId),
          commentsCount: comment.replies.length,
          repostsCount: comment.reposts.length,
          isReposted: comment.reposts.some((r: any) => r.userId === currentUserId),
          poll: comment.poll
            ? {
              id: comment.poll.id,
              question: comment.poll.question,
              options: comment.poll.options.map((opt: any) => ({
                id: opt.id,
                label: opt.text,
                percentage: totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0,
                voteCount: opt.votes.length,
              })),
              totalVotes,
              userVoteOptionId,
            }
            : null,
        },
      };
    }).filter(Boolean);

    const allPosts = [...serializedPosts, ...serializedCommentReposts];

    // Akış algoritmasına göre skorlama yap (Faz 2 & Faz 3)
    allPosts.forEach((item: any) => {
      const hoursPassed = (Date.now() - new Date(item.createdAt).getTime()) / (1000 * 60 * 60);
      const likesCount = item.likesCount || 0;
      const commentsCount = item.commentsCount || 0;
      const repostsCount = item.repostsCount || 0;

      const targetLikes = item.repostOf ? (item.repostOf.likesCount || 0) : likesCount;
      const targetComments = item.repostOf ? (item.repostOf.commentsCount || 0) : commentsCount;
      const targetReposts = item.repostOf ? (item.repostOf.repostsCount || 0) : repostsCount;

      const rawScore = targetLikes * 2 + targetComments * 5 + targetReposts * 3;

      // Takip etme durumuna göre bonus (Tümü sekmesinde takip edilenler öne çıkar)
      const followBoost = (category === "all" && followedUserIds.has(item.author.id)) ? 1.8 : 1.0;

      // Kullanıcının en çok etkileşime girdiği etiketlere göre bonus (Faz 3)
      const hasMatchingTag = item.tags && topTags.length > 0 && item.tags.some((t: string) => topTags.includes(t));
      const tagBoost = hasMatchingTag ? 1.3 : 1.0;

      // Skor = (Etkileşimler * Boostlar) / (Geçen Saat + 2)
      item.score = (rawScore * followBoost * tagBoost) / (hoursPassed + 2);
    });

    // Skorlara göre azalan sırada sırala
    allPosts.sort((a: any, b: any) => b.score - a.score);

    // Yorgunluk (Fatigue) Filtresini Uygula (Peş peşe en fazla 2 kez aynı yazar)
    let filteredPosts: any[] = [];
    if (allPosts.length > 2) {
      const pool = [...allPosts];
      while (pool.length > 0) {
        const nextItem = pool[0];
        const authorId = nextItem.author.id;

        if (
          filteredPosts.length >= 2 &&
          filteredPosts[filteredPosts.length - 1].author.id === authorId &&
          filteredPosts[filteredPosts.length - 2].author.id === authorId
        ) {
          const alternativeIndex = pool.findIndex(item => item.author.id !== authorId);
          if (alternativeIndex !== -1) {
            const [alternativeItem] = pool.splice(alternativeIndex, 1);
            filteredPosts.push(alternativeItem);
          } else {
            const [item] = pool.splice(0, 1);
            filteredPosts.push(item);
          }
        } else {
          const [item] = pool.splice(0, 1);
          filteredPosts.push(item);
        }
      }
    } else {
      filteredPosts = allPosts;
    }

    // Sayfalama (Pagination)
    const paginatedPosts = filteredPosts.slice((page - 1) * limit, page * limit);
    const hasMore = filteredPosts.length > page * limit;

    return NextResponse.json({ posts: paginatedPosts, hasMore });
  } catch (error) {
    console.error("Posts GET error:", error);
    return NextResponse.json({ error: "Gönderiler yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const userId = session.user.id;
    const body = await req.json();
    const {
      content,
      category,
      attachedWorkId,
      attachedEntryId,
      attachedArtistId,
      attachedBookId,
      attachedRouteId,
      attachedCollectionId,
      clubId,
      poll,
      image,
      images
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

    if (!content && !poll && !finalImage && !attachedWorkId && !attachedArtistId && !attachedBookId && !attachedRouteId && !attachedCollectionId) {
      return NextResponse.json({ error: "Gönderi içeriği, görsel, anket veya edebi içerik gereklidir." }, { status: 400 });
    }

    // Yetki Kontrolleri
    if (category === "DUYURU") {
      if (!session.user.isAdmin) {
        return NextResponse.json({ error: "Duyuru paylaşımlarını yalnızca yöneticiler yapabilir." }, { status: 403 });
      }
    } else if (category === "PROJE") {
      if (!clubId) {
        return NextResponse.json({ error: "Proje paylaşımı için bir kulüp seçilmelidir." }, { status: 400 });
      }
      // Kulüp başkanı veya yardımcı olup olmadığı kontrol edilir
      const clubManager = await prisma.club.findFirst({
        where: {
          id: clubId,
          isActive: true,
          OR: [
            { ownerId: userId },
            { vicePresidentId: userId },
          ],
        },
      });
      if (!clubManager) {
        return NextResponse.json(
          { error: "Seçili kulüpte proje paylaşımı yapmaya yetkiniz bulunmamaktadır." },
          { status: 403 }
        );
      }
    } else if (category !== "KESFET") {
      return NextResponse.json({ error: "Geçersiz kategori." }, { status: 400 });
    }

    // Metinden etiketleri ayıkla
    const parsedTags = extractTags(content || "");

    // Veritabanı işlemi (Transaction)
    const newPost = await prisma.$transaction(async (tx) => {
      // 1. Gönderiyi oluştur
      const post = await tx.communityPost.create({
        data: {
          content: content || "",
          category,
          authorId: userId,
          attachedWorkId: attachedWorkId || null,
          attachedEntryId: attachedEntryId || null,
          attachedArtistId: attachedArtistId || null,
          attachedBookId: attachedBookId || null,
          attachedRouteId: attachedRouteId || null,
          attachedCollectionId: attachedCollectionId || null,
          clubId: clubId || null,
          image: finalImage,
        },
      });

      // 2. Anket varsa oluştur
      if (poll && poll.question && Array.isArray(poll.options) && poll.options.length > 0) {
        await tx.communityPostPoll.create({
          data: {
            postId: post.id,
            question: poll.question,
            options: {
              create: poll.options.filter((opt: string) => opt.trim() !== "").map((opt: string) => ({
                text: opt,
              })),
            },
          },
        });
      }

      // 3. Etiketleri işle ve gönderiye bağla
      for (const tagName of parsedTags) {
        // Etiketi bul veya oluştur, useCount arttır
        const tag = await tx.communityTag.upsert({
          where: { name: tagName },
          update: { useCount: { increment: 1 } },
          create: { name: tagName, useCount: 1 },
        });

        // Gönderiyle eşle
        await tx.communityPostTagMap.create({
          data: {
            postId: post.id,
            tagId: tag.id,
          },
        });
      }

      // 4. Görseller Image tablosunda varsa entityId'sini post.id ile güncelle
      const imagesToUpdate = Array.isArray(images) && images.length > 0 ? images : image ? [image] : [];
      if (imagesToUpdate.length > 0) {
        await tx.image.updateMany({
          where: {
            url: { in: imagesToUpdate },
            entityType: "COMMUNITY_POST",
            purpose: "POST_IMAGE",
          },
          data: {
            entityId: post.id,
          },
        });
      }

      return post;
    });

    // Notify followers
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true }
      });
      const creatorName = user?.name || session.user.name || "Bir kullanıcı";
      const shortTitle = content && content.length > 30 ? content.substring(0, 30) + "..." : content || "Yeni gönderi";
      await notifyFollowersAboutPublish({
        creatorId: userId,
        creatorName,
        entityType: "post",
        entityTitle: shortTitle,
        url: `/topluluk/${newPost.id}`
      });

      // Etiketlenen kullanıcılara (@mention) bildirim gönder
      await notifyMentionedUsers({
        content,
        postId: newPost.id,
        actorId: userId,
        actorName: creatorName,
        entityType: 'post'
      });
    } catch (notifErr) {
      console.error("Failed to notify followers / mentioned users about post:", notifErr);
    }

    // Daily task progress
    try {
      await progressDailyTask(userId, "POST");

      const lowerContent = (content || "").toLowerCase();
      const hasPoemTag = parsedTags.some((t: string) => ["şiir", "siir", "deneme", "edebiyat", "dize", "koşuk"].includes(t.toLowerCase())) ||
        lowerContent.includes("#şiir") || lowerContent.includes("#siir") || lowerContent.includes("#deneme");
      const hasQuoteTag =
        parsedTags.some((t: string) =>
          ["alıntı", "alinti", "vecize", "söz", "soz", "pasaj", "kitapsozu", "kitapsözü", "quote"].includes(t.toLowerCase())
        ) ||
        lowerContent.includes("#alıntı") ||
        lowerContent.includes("#alinti") ||
        lowerContent.includes("#söz") ||
        lowerContent.includes("#soz") ||
        lowerContent.includes("#pasaj") ||
        lowerContent.includes("#vecize") ||
        lowerContent.includes("alıntı") ||
        lowerContent.includes("alinti") ||
        content.includes('"') ||
        content.includes('“') ||
        content.includes('”') ||
        content.includes('«') ||
        content.includes('»') ||
        content.trim().startsWith('>');

      const hasReviewTag =
        parsedTags.some((t: string) =>
          ["inceleme", "elestiri", "eleştiri", "tavsiye", "degerlendirme", "değerlendirme", "kitapincelemesi", "kitapdeğerlendirmesi", "kitaptavsiyesi", "okudumbitti", "okudum"].includes(t.toLowerCase())
        ) ||
        lowerContent.includes("#inceleme") ||
        lowerContent.includes("#eleştiri") ||
        lowerContent.includes("#elestiri") ||
        lowerContent.includes("#değerlendirme") ||
        lowerContent.includes("#degerlendirme") ||
        lowerContent.includes("#tavsiye") ||
        lowerContent.includes("#okudumbitti") ||
        lowerContent.includes("inceleme") ||
        lowerContent.includes("eleştiri") ||
        lowerContent.includes("değerlendirme") ||
        lowerContent.includes("tavsiye") ||
        lowerContent.includes("puanım") ||
        lowerContent.includes("yıldız");

      let attachedWorkCategory: string | null = null;
      if (attachedWorkId) {
        try {
          const w = await (prisma as any).communityLibraryWork.findUnique({
            where: { id: attachedWorkId },
            select: { category: true }
          });
          if (w) attachedWorkCategory = w.category;
        } catch {}
      } else if (attachedEntryId) {
        try {
          const e = await (prisma as any).communityLibraryEntry.findUnique({
            where: { id: attachedEntryId },
            include: { work: { select: { category: true } } }
          });
          if (e?.work) attachedWorkCategory = e.work.category;
        } catch {}
      }

      if (
        attachedWorkCategory === "POETRY" ||
        attachedWorkCategory === "ESSAY" ||
        hasPoemTag
      ) {
        await progressDailyTask(userId, "POST_POEM");
      }

      if (
        hasQuoteTag ||
        attachedArtistId
      ) {
        await progressDailyTask(userId, "POST_QUOTE");
      }

      if (
        attachedWorkCategory === "REVIEW" ||
        hasReviewTag ||
        attachedBookId
      ) {
        await progressDailyTask(userId, "POST_REVIEW");
      }
    } catch (taskErr) {
      console.error("Daily task progress error for POST:", taskErr);
    }

    // Achievement tracking
    try {
      await AchievementManager.trackEvent(userId, 'CREATE_POST');
    } catch (achErr) {
      console.error("Achievement track error for POST:", achErr);
    }

    return NextResponse.json({ post: newPost, success: true });
  } catch (error) {
    console.error("Posts POST error:", error);
    return NextResponse.json({ error: "Gönderi paylaşılırken bir hata oluştu." }, { status: 500 });
  }
}
