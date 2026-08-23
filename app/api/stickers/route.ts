import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeFile, mkdir, unlink } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import fs from "fs";

async function ensureDirectoryExists(dirPath: string) {
  try {
    await fs.promises.access(dirPath);
  } catch {
    await mkdir(dirPath, { recursive: true });
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const stickers = await (prisma as any).userCustomSticker.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({ stickers });
  } catch (error) {
    console.error("Stickers GET error:", error);
    return NextResponse.json({ error: "Çıkartmalar yüklenemedi." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const body = await request.json();
    const { name, dataUrl, url } = body;

    let stickerUrl = typeof url === "string" && url.trim() ? url.trim() : null;

    if (dataUrl && typeof dataUrl === "string" && dataUrl.startsWith("data:image/")) {
      // Convert base64 dataUrl to buffer and save
      const base64Data = dataUrl.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");

      const uniqueFileName = `sticker-${Date.now()}-${uuidv4()}.png`;
      const uploadDir = path.join(process.cwd(), "public", "uploads", "stickers");

      await ensureDirectoryExists(uploadDir);
      await writeFile(path.join(uploadDir, uniqueFileName), buffer);

      stickerUrl = `/uploads/stickers/${uniqueFileName}`;
    } else if (!stickerUrl) {
      return NextResponse.json({ error: "Geçerli bir çıkartma görseli gereklidir." }, { status: 400 });
    }

    // Check if user already has this sticker saved
    const existing = await (prisma as any).userCustomSticker.findFirst({
      where: {
        userId: session.user.id,
        url: stickerUrl,
      },
    });

    if (existing) {
      return NextResponse.json({ success: true, sticker: existing, alreadySaved: true });
    }

    const sticker = await (prisma as any).userCustomSticker.create({
      data: {
        userId: session.user.id,
        name: name ? String(name).slice(0, 50) : "Özel Çıkartma",
        url: stickerUrl,
      },
    });

    return NextResponse.json({ success: true, sticker }, { status: 201 });
  } catch (error) {
    console.error("Sticker create error:", error);
    return NextResponse.json({ error: "Çıkartma kaydedilemedi." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Çıkartma ID gereklidir." }, { status: 400 });
    }

    const sticker = await (prisma as any).userCustomSticker.findUnique({
      where: { id },
    });

    if (!sticker || sticker.userId !== session.user.id) {
      return NextResponse.json({ error: "Çıkartma bulunamadı veya silme yetkiniz yok." }, { status: 404 });
    }

    await (prisma as any).userCustomSticker.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "Çıkartma silindi." });
  } catch (error) {
    console.error("Sticker DELETE error:", error);
    return NextResponse.json({ error: "Çıkartma silinirken hata oluştu." }, { status: 500 });
  }
}
