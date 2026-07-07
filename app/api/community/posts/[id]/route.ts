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

      // Gönderiye ait resimleri veritabanından sil (Orphan kalmaması için)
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
