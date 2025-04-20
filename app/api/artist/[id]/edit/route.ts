import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const formData = await request.formData();
  const content_tr = formData.get("content_tr") as string;
  const content_en = formData.get("content_en") as string;
  const content_edb = formData.get("content_edb") as string;
  const content_edb_en = formData.get("content_edb_en") as string;
  const userNotes = formData.get("userNotes") as string;

  try {    const artist = await prisma.artist.findUnique({
      where: { id: params.id },
      select: { name: true }
    });

    if (!artist) {
      return new NextResponse("Artist not found", { status: 404 });
    }

    const artistEdit = await prisma.artistEdit.create({
      data: {
        artistId: params.id,
        userId: session.user.id,
        name: artist.name, // Use existing name
        content_tr,
        content_en,
        content_edb,
        content_edb_en,
        userNotes,
      },
    });

    return NextResponse.json(artistEdit);
  } catch (error) {
    console.error("Error creating artist edit:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
