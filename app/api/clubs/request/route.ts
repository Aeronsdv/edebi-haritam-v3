import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Talebinizi iletebilmek için giriş yapmalısınız." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { isim, kategori, amac, kurallar, kapasite, gizlilik, logo } = body;

    // Validation
    if (!isim?.trim() || !amac?.trim()) {
      return NextResponse.json(
        { error: "Lütfen kulüp adını ve amacını doldurun." },
        { status: 400 }
      );
    }

    // Create club request record
    const clubRequest = await prisma.clubRequest.create({
      data: {
        name: isim.trim(),
        category: kategori?.trim(),
        description: amac.trim(),
        rules: kurallar?.trim(),
        capacity: kapasite,
        privacy: gizlilik,
        logo: logo,
        userId: session.user.id,
      },
    });

    return NextResponse.json({
      success: true,
      id: clubRequest.id,
      message: "Kulüp talebiniz başarıyla alındı.",
    });

  } catch (error) {
    console.error("Club request API error:", error);
    return NextResponse.json(
      { error: "Talebiniz kaydedilirken bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
