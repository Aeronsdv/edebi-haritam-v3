import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { prisma } from "@/lib/prisma";
import { authOptions } from '@/lib/auth';
import { sendEditNotification } from '@/lib/notifications';
import { logActivity } from '@/lib/activity-logger';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;

    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user?.isAdmin) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const formData = await request.formData();
    const status = formData.get('status') as 'APPROVED' | 'REJECTED' | 'PENDING';
    const reviewNotes = formData.get('reviewNotes') as string;
    const score = parseInt(formData.get('score') as string);
    const name = formData.get('name') as string;
    const content = formData.get('content') as string;
    const content_info = formData.get('content_info') as string;
    const content_summary = formData.get('content_summary') as string;
    const content_section = formData.get('content_section') as string;
    const content_critism = formData.get('content_critism') as string;
    const content_edb = formData.get('content_edb') as string;
    const book_type = formData.get('book_type') as string;
    const book_date = formData.get('book_date') as string;

    const edit = await prisma.bookEdit.findUnique({
      where: { id },
      include: { user: true }
    });

    if (!edit) {
      return new NextResponse("Edit not found", { status: 404 });
    }

    await prisma.bookEdit.update({
      where: { id },
      data: {
        status,
        reviewNotes,
        name,
        content,
        content_info,
        content_summary,
        content_section,
        content_critism,
        content_edb,
        book_type,
        book_date,
        reviewedBy: user.id,
        reviewedAt: new Date(),
      }
    });

    // Update user's score
    const pointsToAdd = status === 'APPROVED' ? score : -Math.floor(score / 2);
    await prisma.userStat.upsert({
      where: { id: edit.userId },
      create: {
        id: edit.userId,
        score: pointsToAdd,
      },
      update: {
        score: {
          increment: pointsToAdd
        },
        updatedAt: new Date()
      }
    });

    // If approved, update the book content
    if (status === 'APPROVED') {
      await prisma.book.update({
        where: { id: edit.bookId },
        data: {
          name,
          content,
          content_info,
          content_summary,
          content_section,
          content_critism,
          content_edb,
          book_type,
          book_date,
          updatedAt: new Date()
        }
      });
    }

    // Send notification to user
    await sendEditNotification({
      userId: edit.userId,
      type: 'book',
      entityName: name,
      entityId: edit.bookId,
      isApproved: status === 'APPROVED'
    });

    // Activity log
    await logActivity({
      userId: user.id,
      action: status === 'APPROVED' ? 'ADMIN_BOOK_EDIT_APPROVE' : 'ADMIN_BOOK_EDIT_REJECT',
      entityType: 'BOOK',
      entityId: edit.bookId,
      entityName: name,
      isAdmin: true,
      metadata: {
        editId: id,
        editUserId: edit.userId,
        editUserName: edit.user?.name,
        status,
        reviewNotes,
        pointsAdded: pointsToAdd
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[BOOK_EDIT_UPDATE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
