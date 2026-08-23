import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const gifs = await (prisma as any).userCustomGif.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({ gifs });
  } catch (error) {
    console.error("Saved GIFs GET error:", error);
    return NextResponse.json({ error: "Kaydedilen GIF'ler yüklenemedi." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const body = await request.json();
    const { title, url, previewUrl } = body;

    const gifUrl = typeof url === "string" && url.trim() ? url.trim() : null;
    if (!gifUrl) {
      return NextResponse.json({ error: "Geçerli bir GIF URL gereklidir." }, { status: 400 });
    }

    // Check if user already saved this gif
    const existing = await (prisma as any).userCustomGif.findFirst({
      where: {
        userId: session.user.id,
        url: gifUrl,
      },
    });

    if (existing) {
      return NextResponse.json({ success: true, gif: existing, alreadySaved: true });
    }

    const gif = await (prisma as any).userCustomGif.create({
      data: {
        userId: session.user.id,
        title: title ? String(title).slice(0, 80) : "Kaydedilen GIF",
        url: gifUrl,
        previewUrl: previewUrl || gifUrl,
      },
    });

    return NextResponse.json({ success: true, gif }, { status: 201 });
  } catch (error) {
    console.error("Saved GIF create error:", error);
    return NextResponse.json({ error: "GIF kaydedilemedi." }, { status: 500 });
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
      return NextResponse.json({ error: "GIF ID gereklidir." }, { status: 400 });
    }

    const gif = await (prisma as any).userCustomGif.findUnique({
      where: { id },
    });

    if (!gif || gif.userId !== session.user.id) {
      return NextResponse.json({ error: "GIF bulunamadı veya silme yetkiniz yok." }, { status: 404 });
    }

    await (prisma as any).userCustomGif.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "GIF silindi." });
  } catch (error) {
    console.error("Saved GIF DELETE error:", error);
    return NextResponse.json({ error: "GIF silinirken hata oluştu." }, { status: 500 });
  }
}
