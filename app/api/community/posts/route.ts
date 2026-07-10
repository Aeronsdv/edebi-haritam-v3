import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Metinden etiketleri ayıklama fonksiyonu
function extractTags(text: string): string[] {
  const matches = text.match(/#([a-zA-Z0-9ığüşöçİĞÜŞÖÇ_]+)/g);
  if (!matches) return [];
  // Başlarındaki # işaretini kaldır ve tekilleştir
  return Array.from(new Set(matches.map((tag) => tag.substring(1))));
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

    const whereClause: any = {};
    if (category && category !== "all") {
      whereClause.category = category;
    }

    const posts = await (prisma as any).communityPost.findMany({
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
    });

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
        club: post.club,
        image: post.image,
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
              club: post.repostOf.club,
              likesCount: post.repostOf.likes ? post.repostOf.likes.length : 0,
              isLiked: post.repostOf.likes ? post.repostOf.likes.some((l: any) => l.userId === currentUserId) : false,
              commentsCount: post.repostOf.comments ? post.repostOf.comments.length : 0,
              repostsCount: post.repostOf.reposts ? post.repostOf.reposts.length : 0,
              isReposted: post.repostOf.reposts ? post.repostOf.reposts.some((r: any) => r.authorId === currentUserId) : false,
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
      });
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
    allPosts.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({ posts: allPosts });
  } catch (error) {
    console.error("Posts GET error:", error);
    return NextResponse.json({ error: "Gönderiler yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await req.json();
    const { content, category, attachedWorkId, attachedEntryId, clubId, poll, image } = body;

    if (!content && !poll && !image) {
      return NextResponse.json({ error: "Gönderi içeriği, görsel veya anket alanı gereklidir." }, { status: 400 });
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
          clubId: clubId || null,
          image: image || null,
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

      // 4. Eğer bir resim eklenmişse, Image tablosundaki kaydının entityId'sini gerçek post.id ile güncelle
      if (image) {
        await tx.image.updateMany({
          where: {
            url: image,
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

    return NextResponse.json({ post: newPost, success: true });
  } catch (error) {
    console.error("Posts POST error:", error);
    return NextResponse.json({ error: "Gönderi paylaşılırken bir hata oluştu." }, { status: 500 });
  }
}
