import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const userId = session.user.id;
    const { id: postId } = await params;

    // Gönderi var mı kontrol et
    const postExists = await (prisma as any).communityPost.findUnique({
      where: { id: postId },
    });

    if (!postExists) {
      return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });
    }

    // Beğeni durumunu kontrol et
    const existingLike = await (prisma as any).communityPostLike.findUnique({
      where: {
        postId_userId: {
          postId,
          userId,
        },
      },
    });

    if (existingLike) {
      // Beğeniyi kaldır
      await prisma.$transaction([
        (prisma as any).communityPostLike.delete({
          where: {
            postId_userId: {
              postId,
              userId,
            },
          },
        }),
        (prisma as any).userCommunityInteraction.deleteMany({
          where: {
            postId,
            userId,
            type: 'LIKE',
          },
        }),
      ]);
      return NextResponse.json({ success: true, liked: false });
    } else {
      // Beğeni ekle
      await prisma.$transaction([
        (prisma as any).communityPostLike.create({
          data: {
            postId,
            userId,
          },
        }),
        (prisma as any).userCommunityInteraction.create({
          data: {
            postId,
            userId,
            type: 'LIKE',
          },
        }),
      ]);
      return NextResponse.json({ success: true, liked: true });
    }
  } catch (error) {
    console.error("Post like POST error:", error);
    return NextResponse.json({ error: "İşlem gerçekleştirilirken bir hata oluştu." }, { status: 500 });
  }
}
