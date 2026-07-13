import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { prisma } from "@/lib/prisma";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error, status } = await verifyUserSession();
  const { id } = await context.params;
 
  if (error || !session?.user?.id) {
    return new NextResponse(error || "Unauthorized", { status: status || 401 });
  }

  const formData = await request.formData();
  const content_tr = formData.get("content_tr") as string;
  const content_en = formData.get("content_en") as string;
  const content_edb = formData.get("content_edb") as string;
  const content_edb_en = formData.get("content_edb_en") as string;
  const userNotes = formData.get("userNotes") as string;

  try {
    const artist = await prisma.artist.findUnique({
      where: { id },
      select: { name: true },
    });

    if (!artist) {
      return new NextResponse("Artist not found", { status: 404 });
    }

    const artistEdit = await prisma.artistEdit.create({
      data: {
        artistId: id,
        userId: session.user.id,
        name: artist.name,
        content_tr,
        content_en,
        content_edb,
        content_edb_en,
        userNotes,
      },
    });

    // Log activity
    await logActivity({
      userId: session.user.id,
      action: "USER_ARTIST_EDIT",
      entityType: "ARTIST",
      entityId: id,
      entityName: artist.name,
    });

    return NextResponse.json(artistEdit);
  } catch (error) {
    console.error("Error creating artist edit:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
