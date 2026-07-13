import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id } = await params;
    const userId = session.user.id;

    // Check if post exists
    const post = await prisma.communityPost.findUnique({
      where: { id }
    });

    if (!post) {
      return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });
    }

    // Check if already bookmarked
    const existingBookmark = await prisma.communityPostBookmark.findUnique({
      where: {
        postId_userId: {
          postId: id,
          userId: userId
        }
      }
    });

    if (existingBookmark) {
      // Remove bookmark
      await prisma.$transaction([
        prisma.communityPostBookmark.delete({
          where: {
            id: existingBookmark.id
          }
        }),
        (prisma as any).userCommunityInteraction.deleteMany({
          where: {
            postId: id,
            userId,
            type: 'BOOKMARK'
          }
        })
      ]);
      return NextResponse.json({ success: true, isBookmarked: false, message: "Kaydedilenlerden çıkarıldı." });
    } else {
      // Add bookmark
      await prisma.$transaction([
        prisma.communityPostBookmark.create({
          data: {
            postId: id,
            userId: userId
          }
        }),
        (prisma as any).userCommunityInteraction.create({
          data: {
            postId: id,
            userId,
            type: 'BOOKMARK'
          }
        })
      ]);
      return NextResponse.json({ success: true, isBookmarked: true, message: "Gönderi kaydedildi." });
    }
  } catch (error) {
    console.error("Bookmark error:", error);
    return NextResponse.json({ error: "İşlem sırasında bir hata oluştu." }, { status: 500 });
  }
}
