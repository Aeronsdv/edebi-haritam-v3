import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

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

    const serializedComments = comments.map((comment: any) => ({
      id: comment.id,
      content: comment.content,
      createdAt: comment.createdAt,
      image: comment.image,
      author: {
        id: comment.author.id,
        name: comment.author.name || "Edebi Haritam Üyesi",
        username: comment.author.email ? comment.author.email.split("@")[0] : "edebi_uye",
        image: comment.author.image,
      },
      attachedWork: comment.attachedWork,
      attachedEntry: comment.attachedEntry,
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
      likesCount: comment.likes.length,
      isLiked: currentUserId ? comment.likes.some((l: any) => l.userId === currentUserId) : false,
      bookmarksCount: comment.bookmarks.length,
      isBookmarked: currentUserId ? comment.bookmarks.some((b: any) => b.userId === currentUserId) : false,
      repostsCount: comment.reposts.length,
      isReposted: currentUserId ? comment.reposts.some((r: any) => r.userId === currentUserId) : false,
      repliesCount: comment._count.replies,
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
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const { id: postId } = await params;
    const body = await req.json();
    const { content, image, attachedWorkId, attachedEntryId, poll, parentId } = body;

    if ((!content || content.trim() === "") && !image && !poll) {
      return NextResponse.json({ error: "Yorum içeriği, görsel veya anket gereklidir." }, { status: 400 });
    }

    // Gönderi var mı kontrol et
    const postExists = await (prisma as any).communityPost.findUnique({
      where: { id: postId },
    });

    if (!postExists) {
      return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });
    }

    // Yorum ve alt-ilişkilerini oluştur
    const newComment = await prisma.$transaction(async (tx) => {
      const comment = await (tx as any).communityPostComment.create({
        data: {
          postId,
          content: content || "",
          authorId: userId,
          image: image || null,
          attachedWorkId: attachedWorkId || null,
          attachedEntryId: attachedEntryId || null,
          parentId: parentId || null,
        },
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

    const serializedComment = {
      id: newComment.id,
      content: newComment.content,
      createdAt: newComment.createdAt,
      image: newComment.image,
      author: {
        id: newComment.author.id,
        name: newComment.author.name || "Edebi Haritam Üyesi",
        username: newComment.author.email ? newComment.author.email.split("@")[0] : "edebi_uye",
        image: newComment.author.image,
      },
      attachedWork: newComment.attachedWork,
      attachedEntry: newComment.attachedEntry,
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

    return NextResponse.json({ success: true, comment: serializedComment });
  } catch (error) {
    console.error("Comments POST error:", error);
    return NextResponse.json({ error: "Yorum eklenirken bir hata oluştu." }, { status: 500 });
  }
}
