import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";

// Admin için koleksiyonu güncelle
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    const body = await request.json();
    const { title, description } = body;

    if (!title) {
      return NextResponse.json({ error: "Başlık gereklidir" }, { status: 400 });
    }

    // Koleksiyonun var olup olmadığını kontrol et
    const existingCollection = await prisma.collection.findUnique({
      where: { id }
    });

    if (!existingCollection) {
      return NextResponse.json({ error: "Koleksiyon bulunamadı" }, { status: 404 });
    }

    const collection = await prisma.collection.update({
      where: { id },
      data: { title, description },
    });

    // Log activity
    await logActivity({
      userId: session.user.id,
      action: "ADMIN_COLLECTION_EDIT",
      entityType: "COLLECTION",
      entityId: id,
      entityName: title,
      isAdmin: true,
    });

    return NextResponse.json(collection);
  } catch (error) {
    console.error("Koleksiyon güncelleme hatası:", error);
    return NextResponse.json({ error: "Koleksiyon güncellenemedi" }, { status: 500 });
  }
}
