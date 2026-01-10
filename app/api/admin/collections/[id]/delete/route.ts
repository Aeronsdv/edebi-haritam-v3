import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";

// Admin için koleksiyonu sil
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    // Admin kontrolü
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isAdmin: true }
    });

    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;

    // Koleksiyonun var olup olmadığını kontrol et
    const collection = await prisma.collection.findUnique({
      where: { id }
    });

    if (!collection) {
      return NextResponse.json({ error: "Koleksiyon bulunamadı" }, { status: 404 });
    }

    const collectionName = collection.title;

    await prisma.collection.delete({
      where: { id }
    });

    // Log activity
    await logActivity({
      userId: session.user.id,
      action: "ADMIN_COLLECTION_DELETE",
      entityType: "COLLECTION",
      entityId: id,
      entityName: collectionName,
      isAdmin: true,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Koleksiyon silme hatası:", error);
    return NextResponse.json({ error: "Koleksiyon silinemedi" }, { status: 500 });
  }
}
