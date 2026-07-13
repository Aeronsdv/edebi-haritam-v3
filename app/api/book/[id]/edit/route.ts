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
      where: { id },
      select: { name: true }
    });

    if (!book) {
      return new NextResponse("Book not found", { status: 404 });
    }

    const bookEdit = await prisma.bookEdit.create({
      data: {
        bookId: id,
        userId: session.user.id,
        name: book.name,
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

    // Log activity
    await logActivity({
      userId: session.user.id,
      action: "USER_BOOK_EDIT",
      entityType: "BOOK",
      entityId: id,
      entityName: book.name,
    });

    return NextResponse.json(bookEdit);
  } catch (error) {
    console.error("Error creating book edit:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
