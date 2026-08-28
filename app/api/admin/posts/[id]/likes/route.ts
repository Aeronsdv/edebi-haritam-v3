import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// DELETE /api/admin/posts/[id]/likes - Bulk delete likes for a post
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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

    const { id: postId } = await params;
    const body = await request.json();
    const { likeIds } = body;

    if (!Array.isArray(likeIds) || likeIds.length === 0) {
      return NextResponse.json(
        { error: "Kaldırılacak beğeniler belirtilmedi." },
        { status: 400 }
      );
    }

    const likesToDelete = await (prisma as any).communityPostLike.findMany({
      where: { id: { in: likeIds } },
      select: { userId: true },
    });

    const deleteResult = await (prisma as any).communityPostLike.deleteMany({
      where: {
        id: { in: likeIds },
      },
    });

    // Daily task rollback
    try {
      const { decrementDailyTask } = await import("@/lib/daily-tasks");
      for (const l of likesToDelete) {
        if (l.userId) {
          await decrementDailyTask(l.userId, "LIKE");
        }
      }
    } catch (taskErr) {
      console.error("Daily task decrement error on bulk likes delete:", taskErr);
    }

    return NextResponse.json({
      success: true,
      message: `${deleteResult.count || likeIds.length} adet beğeni kaldırıldı.`,
      deletedCount: deleteResult.count || likeIds.length,
    });
  } catch (error) {
    console.error("Admin likes bulk DELETE error:", error);
    return NextResponse.json(
      { error: "Beğeniler kaldırılırken bir hata oluştu." },
      { status: 500 }
    );
  }
}
