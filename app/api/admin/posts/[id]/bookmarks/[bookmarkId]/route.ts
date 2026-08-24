import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// DELETE /api/admin/posts/[id]/bookmarks/[bookmarkId] - Delete single post bookmark as admin
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; bookmarkId: string }> }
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

    const { id: postId, bookmarkId } = await params;

    const bookmark = await (prisma as any).communityPostBookmark.findUnique({
      where: { id: bookmarkId },
    });

    if (!bookmark) {
      return NextResponse.json({ error: "Kaydetme bulunamadı." }, { status: 404 });
    }

    await (prisma as any).communityPostBookmark.delete({
      where: { id: bookmarkId },
    });

    return NextResponse.json({
      success: true,
      message: "Kaydetme kaydı başarıyla kaldırıldı.",
    });
  } catch (error) {
    console.error("Admin bookmark DELETE error:", error);
    return NextResponse.json(
      { error: "Kaydetme silinirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
