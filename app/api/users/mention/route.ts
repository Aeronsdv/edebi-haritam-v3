import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireBrowserSession } from "@/lib/api-gateway/session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const authCheck = await requireBrowserSession();
  if (authCheck.error) return authCheck.error;

  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() || "";

    const users = await prisma.user.findMany({
      where: q
        ? {
            name: { contains: q }
          }
        : undefined,
      select: {
        id: true,
        name: true,
        email: true,
        image: true
      },
      take: 6,
      orderBy: {
        createdAt: "desc"
      }
    });

    const serializedUsers = users.map((u) => {
      const fallbackUsername = u.email
        ? u.email.split("@")[0]
        : (u.name ? u.name.replace(/\s+/g, "").toLowerCase() : "uye");

      return {
        id: u.id,
        name: u.name || fallbackUsername,
        username: fallbackUsername,
        image: u.image
      };
    });

    return NextResponse.json({ users: serializedUsers });
  } catch (error) {
    console.error("User mention search error:", error);
    return NextResponse.json({ users: [] }, { status: 500 });
  }
}
