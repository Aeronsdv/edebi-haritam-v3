import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { NotificationType } from "@prisma/client";

// İşbirlikçi ekle
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const currentUserId = session.user.id;

    const { id } = await context.params;
    const body = await request.json();
    const { email, userId } = body;

    // Koleksiyonun sahibi olup olmadığını kontrol et (Sadece sahibi işbirlikçi ekleyebilir)
    const collection = await prisma.collection.findFirst({
      where: {
        id: id,
        userId: currentUserId,
      },
    });

    if (!collection) {
      return NextResponse.json(
        { error: "Koleksiyon bulunamadı veya bu işlemi yapmak için yetkiniz yok." },
        { status: 404 }
      );
    }

    // Hedef kullanıcıyı bul
    let targetUser = null;
    if (userId) {
      targetUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, image: true }
      });
    } else if (email) {
      targetUser = await prisma.user.findUnique({
        where: { email: email.trim() },
        select: { id: true, name: true, email: true, image: true }
      });
    }

    if (!targetUser) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }

    // Koleksiyon sahibini işbirlikçi olarak eklemeyi engelle
    if (targetUser.id === collection.userId) {
      return NextResponse.json(
        { error: "Koleksiyon sahibini işbirlikçi olarak ekleyemezsiniz." },
        { status: 400 }
      );
    }

    // Kullanıcının zaten işbirlikçi olup olmadığını kontrol et
    const isAlreadyCollaborator = await prisma.collection.findFirst({
      where: {
        id: id,
        collaborators: {
          some: { id: targetUser.id }
        }
      }
    });

    if (isAlreadyCollaborator) {
      return NextResponse.json(
        { error: "Bu kullanıcı zaten işbirlikçi olarak eklenmiş." },
        { status: 400 }
      );
    }

    // İşbirlikçiyi bağla
    await prisma.collection.update({
      where: { id: id },
      data: {
        collaborators: {
          connect: { id: targetUser.id }
        }
      }
    });

    // Bildirim gönder
    await createNotification({
      userId: targetUser.id,
      type: NotificationType.ADMIN,
      title: "Koleksiyon İş Birliği Daveti",
      message: `"${collection.title}" koleksiyonuna işbirlikçi olarak eklendiniz.`,
      url: `/koleksiyonlar/${collection.id}/duzenle`
    });

    return NextResponse.json({
      success: true,
      user: targetUser
    });
  } catch (error) {
    console.error("İşbirlikçi ekleme hatası:", error);
    return NextResponse.json(
      { error: "İşbirlikçi eklenirken bir hata oluştu" },
      { status: 500 }
    );
  }
}

// İşbirlikçi çıkar / İş birliğinden ayrıl
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const currentUserId = session.user.id;

    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const targetUserId = searchParams.get("userId");

    if (!targetUserId) {
      return NextResponse.json(
        { error: "Kullanıcı ID'si gereklidir" },
        { status: 400 }
      );
    }

    // Koleksiyonu ve mevcut işbirlikçileri çek
    const collection = await prisma.collection.findUnique({
      where: { id: id },
      include: {
        collaborators: {
          select: { id: true }
        }
      }
    });

    if (!collection) {
      return NextResponse.json({ error: "Koleksiyon bulunamadı" }, { status: 404 });
    }

    const isOwner = collection.userId === currentUserId;
    const isSelfRemoval = targetUserId === currentUserId;
    const isCollaborator = collection.collaborators.some(c => c.id === currentUserId);

    // Yetki kontrolü: Sadece sahibi başkalarını çıkarabilir, ya da işbirlikçinin kendisi ayrılabilir.
    if (!isOwner && !(isSelfRemoval && isCollaborator)) {
      return NextResponse.json(
        { error: "Bu işlemi yapmak için yetkiniz yok." },
        { status: 403 }
      );
    }

    // İşbirlikçiyi çıkar
    await prisma.collection.update({
      where: { id: id },
      data: {
        collaborators: {
          disconnect: { id: targetUserId }
        }
      }
    });

    // Eğer sahibi bir başkasını çıkardıysa o kullanıcıya bildirim gönder
    if (isOwner && !isSelfRemoval) {
      await createNotification({
        userId: targetUserId,
        type: NotificationType.ADMIN,
        title: "Koleksiyon İş Birliği Sonlandırıldı",
        message: `"${collection.title}" koleksiyonundaki iş birliğiniz sonlandırıldı.`,
        url: `/koleksiyonlar`
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("İşbirlikçi çıkarma hatası:", error);
    return NextResponse.json(
      { error: "İşbirlikçi çıkarılırken bir hata oluştu" },
      { status: 500 }
    );
  }
}
