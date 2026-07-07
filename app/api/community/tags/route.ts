import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") || "";

    const tags = await (prisma as any).communityTag.findMany({
      where: query
        ? {
            name: {
              contains: query,
            },
          }
        : undefined,
      orderBy: {
        useCount: "desc",
      },
      take: 10,
    });

    return NextResponse.json({ tags });
  } catch (error) {
    console.error("Tags GET error:", error);
    return NextResponse.json({ error: "Etiketler yüklenirken bir hata oluştu." }, { status: 500 });
  }
}
