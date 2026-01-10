import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-logger";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();
    
    const { title, category, content, name, email } = body;

    // Validation
    if (!title?.trim() || !category || !content?.trim() || !name?.trim() || !email?.trim()) {
      return NextResponse.json(
        { error: "Tüm alanlar zorunludur" },
        { status: 400 }
      );
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Geçerli bir e-posta adresi giriniz" },
        { status: 400 }
      );
    }

    // Valid categories
    const validCategories = ["FEEDBACK", "COMPLAINT", "REQUEST", "GENERAL"];
    if (!validCategories.includes(category)) {
      return NextResponse.json(
        { error: "Geçersiz kategori" },
        { status: 400 }
      );
    }

    // Create contact record
    const contact = await prisma.contact.create({
      data: {
        title: title.trim(),
        category,
        content: content.trim(),
        name: name.trim(),
        email: email.trim(),
        userId: session?.user?.id || null,
      },
    });

    // Log activity
    if (session?.user?.id) {
      await logActivity({
        userId: session.user.id,
        action: "USER_CONTACT_SEND",
        entityType: "CONTACT",
        entityId: contact.id,
        entityName: title.trim(),
      });
    }

    return NextResponse.json({
      success: true,
      id: contact.id,
      message: "İletişim mesajınız başarıyla kaydedildi",
    });

  } catch (error) {
    console.error("Contact API error:", error);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    // Get user's contacts
    const contacts = await prisma.contact.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        messages: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(contacts);

  } catch (error) {
    console.error("Get contacts error:", error);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu" },
      { status: 500 }
    );
  }
}
