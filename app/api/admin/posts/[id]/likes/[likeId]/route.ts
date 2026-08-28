import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// DELETE /api/admin/posts/[id]/likes/[likeId] - Delete single post like as admin
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; likeId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, isAdmin: true },
    });

    if (!currentUser?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id: postId, likeId } = await params;

    const like = await (prisma as any).communityPostLike.findUnique({
      where: { id: likeId },
    });

    if (!like) {
      return NextResponse.json({ error: "Beğeni bulunamadı." }, { status: 404 });
    }

    await (prisma as any).communityPostLike.delete({
      where: { id: likeId },
    });

    // Daily task rollback
    try {
      const { decrementDailyTask } = await import("@/lib/daily-tasks");
      await decrementDailyTask(like.userId, "LIKE");
    } catch (taskErr) {
      console.error("Daily task decrement error for LIKE:", taskErr);
    }

    return NextResponse.json({
      success: true,
      message: "Beğeni başarıyla kaldırıldı.",
    });
  } catch (error) {
    console.error("Admin like DELETE error:", error);
    return NextResponse.json(
      { error: "Beğeni silinirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
