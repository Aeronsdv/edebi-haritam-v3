import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const userId = session.user.id;

    // Check if original post exists
    const originalPost = await prisma.communityPost.findUnique({
      where: { id }
    });

    if (!originalPost) {
      return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });
    }

    // Check if already reposted
    const existingRepost = await prisma.communityPost.findFirst({
      where: {
        authorId: userId,
        repostOfId: id
      }
    });

    if (existingRepost) {
      // Delete the repost (Undo repost)
      await prisma.communityPost.delete({
        where: { id: existingRepost.id }
      });
      return NextResponse.json({ success: true, isReposted: false, message: "Yeniden paylaşım iptal edildi." });
    } else {
      // Create the repost
      const newRepost = await prisma.communityPost.create({
        data: {
          content: "",
          category: "KESFET",
          authorId: userId,
          repostOfId: id
        }
      });
      return NextResponse.json({ success: true, isReposted: true, repost: newRepost, message: "Gönderi yeniden paylaşıldı." });
    }
  } catch (error) {
    console.error("Repost error:", error);
    return NextResponse.json({ error: "İşlem sırasında bir hata oluştu." }, { status: 500 });
  }
}
