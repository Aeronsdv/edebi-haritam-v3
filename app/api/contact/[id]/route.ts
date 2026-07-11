import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendContactReplyNotification } from "@/lib/notifications";
import { logActivity } from "@/lib/activity-logger";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { content, isFromUser = false } = body;
    const contactId = id;

    if (!content?.trim()) {
      return NextResponse.json(
        { error: "Mesaj içeriği boş olamaz" },
        { status: 400 }
      );
    }

    // Check if contact exists
    const contact = await prisma.contact.findUnique({
      where: { id: contactId },
      include: { user: true },
    });

    if (!contact) {
      return NextResponse.json(
        { error: "İletişim kaydı bulunamadı" },
        { status: 404 }
      );
    }

    // Check if user is admin or owner of the contact
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    const isOwner = contact.userId === session.user.id;
    const isAdmin = user?.isAdmin;

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: "Bu iletişim kaydına erişim yetkiniz yok" },
        { status: 403 }
      );
    }

    // Create message
    const message = await prisma.contactMessage.create({
      data: {
        contactId,
        content: content.trim(),
        isFromUser: isAdmin ? false : true, // Admin ise false, user ise true
        authorId: session.user.id,
        authorName: session.user.name || "Anonim",
        authorEmail: session.user.email || "",
      },
    });

    // Update contact status if needed
    if (contact.status === "OPEN" && !isFromUser) {
      await prisma.contact.update({
        where: { id: contactId },
        data: { status: "IN_PROGRESS" },
      });
    } else if (contact.status === "IN_PROGRESS" && isFromUser) {
      await prisma.contact.update({
        where: { id: contactId },
        data: { status: "OPEN" },
      });
    }

    // Send notification to the contact owner if they are registered (for any admin reply)
    if (contact.userId && !isFromUser) {
      await sendContactReplyNotification({
        userId: contact.userId,
        contactId,
        contactTitle: contact.title
      });
    }

    // Log the activity if sent by an admin
    if (isAdmin) {
      await logActivity({
        userId: session.user.id,
        action: "ADMIN_CONTACT_REPLY",
        entityType: "CONTACT",
        entityId: contactId,
        entityName: contact.title,
      });
    }

    return NextResponse.json({
      success: true,
      message,
    });

  } catch (error) {
    console.error("Contact message API error:", error);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu" },
      { status: 500 }
    );
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const contactId = id;

    // Get contact with messages
    const contact = await prisma.contact.findUnique({
      where: { id: contactId },
      include: {
        user: true,
        messages: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!contact) {
      return NextResponse.json(
        { error: "İletişim kaydı bulunamadı" },
        { status: 404 }
      );
    }

    // Check if user is admin or owner of the contact
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    const isOwner = contact.userId === session.user.id;
    const isAdmin = user?.isAdmin;

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: "Bu iletişim kaydına erişim yetkiniz yok" },
        { status: 403 }
      );
    }

    return NextResponse.json(contact);

  } catch (error) {
    console.error("Get contact messages error:", error);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user?.isAdmin) {
      return NextResponse.json(
        { error: "Admin yetkisi gereklidir" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { status } = body;
    const contactId = id;

    if (!["OPEN", "IN_PROGRESS", "CLOSED"].includes(status)) {
      return NextResponse.json(
        { error: "Geçersiz durum" },
        { status: 400 }
      );
    }

    // Update contact status
    const contact = await prisma.contact.update({
      where: { id: contactId },
      data: { status },
    });

    return NextResponse.json({
      success: true,
      contact,
    });

  } catch (error) {
    console.error("Update contact status error:", error);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu" },
      { status: 500 }
    );
  }
}
