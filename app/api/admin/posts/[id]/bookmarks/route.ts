import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// DELETE /api/admin/posts/[id]/bookmarks - Bulk delete bookmarks for a post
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
    const { bookmarkIds } = body;

    if (!Array.isArray(bookmarkIds) || bookmarkIds.length === 0) {
      return NextResponse.json(
        { error: "Kaldırılacak kaydetmeler belirtilmedi." },
        { status: 400 }
      );
    }

    const deleteResult = await (prisma as any).communityPostBookmark.deleteMany({
      where: {
        id: { in: bookmarkIds },
      },
    });

    return NextResponse.json({
      success: true,
      message: `${deleteResult.count || bookmarkIds.length} adet kaydetme kaldırıldı.`,
      deletedCount: deleteResult.count || bookmarkIds.length,
    });
  } catch (error) {
    console.error("Admin bookmarks bulk DELETE error:", error);
    return NextResponse.json(
      { error: "Kaydetmeler kaldırılırken bir hata oluştu." },
      { status: 500 }
    );
  }
}
