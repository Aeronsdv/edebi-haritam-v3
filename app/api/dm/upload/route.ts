import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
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

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const customType = formData.get("mediaType") as string | null;

    if (!file) {
      return NextResponse.json({ error: "Lütfen bir dosya veya resim seçin." }, { status: 400 });
    }

    // Max size: 25MB
    const MAX_SIZE = 25 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "Dosya boyutu çok büyük (Maksimum 25MB)." }, { status: 400 });
    }

    const originalName = file.name || "dosya";
    const fileExt = path.extname(originalName).toLowerCase().replace(".", "") || "bin";
    const fileBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(fileBuffer);

    // Determine media type
    const imageExtensions = ["jpg", "jpeg", "png", "webp", "gif", "svg", "bmp", "avif"];
    let mediaType: "IMAGE" | "GIF" | "STICKER" | "FILE" = "FILE";

    if (customType === "STICKER") {
      mediaType = "STICKER";
    } else if (fileExt === "gif") {
      mediaType = "GIF";
    } else if (imageExtensions.includes(fileExt)) {
      mediaType = "IMAGE";
    } else {
      mediaType = "FILE";
    }

    const uniqueFileName = `${Date.now()}-${uuidv4()}.${fileExt}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads", "dm");

    await ensureDirectoryExists(uploadDir);
    await writeFile(path.join(uploadDir, uniqueFileName), buffer);

    const fileUrl = `/uploads/dm/${uniqueFileName}`;

    return NextResponse.json({
      success: true,
      url: fileUrl,
      fileName: originalName,
      fileSize: file.size,
      fileExt,
      mediaType,
    });
  } catch (error) {
    console.error("DM upload error:", error);
    return NextResponse.json(
      { error: "Dosya yüklenirken bir hata oluştu: " + (error instanceof Error ? error.message : "Bilinmeyen hata") },
      { status: 500 }
    );
  }
}
