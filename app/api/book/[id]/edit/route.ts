import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);

  if (!session?.user || typeof session.user.id !== 'string') {
    return new NextResponse("Unauthorized", { status: 401 });
  }const formData = await request.formData();
  const content = formData.get("content") as string;
  const content_info = formData.get("content_info") as string;
  const content_summary = formData.get("content_summary") as string;
  const content_section = formData.get("content_section") as string;
  const content_critism = formData.get("content_critism") as string;
  const content_edb = formData.get("content_edb") as string;
  const book_type = formData.get("book_type") as string;
  const book_date = formData.get("book_date") as string;
  const userNotes = formData.get("userNotes") as string;

  try {
    const book = await prisma.book.findUnique({
      where: { id: params.id },
      select: { name: true }
    });

    if (!book) {
      return new NextResponse("Book not found", { status: 404 });
    }

    const bookEdit = await prisma.bookEdit.create({
      data: {
        bookId: params.id,
        userId: session.user.id,
        name: book.name, // Use existing name
        content,
        content_info,
        content_summary,
        content_section,
        content_critism,
        content_edb,
        book_type,
        book_date,
        userNotes,
      },
    });

    return NextResponse.json(bookEdit);
  } catch (error) {
    console.error("Error creating book edit:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
