import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

    return NextResponse.json({ success: true, message: "Gönderi başarıyla silindi." });
  } catch (error) {
    console.error("Post DELETE error:", error);
    return NextResponse.json({ error: "Gönderi silinirken bir hata oluştu." }, { status: 500 });
  }
}
