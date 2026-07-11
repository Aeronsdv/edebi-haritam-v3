import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { ClubLibraryCategory } from "@prisma/client";
import { logActivity } from "@/lib/activity-logger";

// PUT /api/admin/library/works/[workId] - Update library work details
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ workId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, isAdmin: true },
    });
    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { workId } = await params;
    const body = await request.json();

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : null;
    const reviewedSubject = typeof body.reviewedSubject === "string" ? body.reviewedSubject.trim() : null;
    const category = body.category as ClubLibraryCategory;

    if (!title || title.length < 2) {
      return NextResponse.json({ error: "Başlık en az 2 karakter olmalıdır." }, { status: 400 });
    }

    const validCategories: ClubLibraryCategory[] = ["POETRY", "STORY", "NOVEL", "ESSAY", "REVIEW"];
    if (!validCategories.includes(category)) {
      return NextResponse.json({ error: "Geçersiz kategori." }, { status: 400 });
    }

    // Check if it's a ClubLibraryWork or CommunityLibraryWork
    const isClubWork = await prisma.clubLibraryWork.findUnique({
      where: { id: workId },
      select: { id: true },
    });

    if (isClubWork) {
      const updatedWork = await prisma.clubLibraryWork.update({
        where: { id: workId },
        data: {
          title,
          category,
          description: description || null,
          reviewedSubject: reviewedSubject || null,
        },
      });

      // Log the activity
      await logActivity({
        userId: user.id,
        action: "ADMIN_LIBRARY_WORK_EDIT",
        entityType: "LIBRARY_WORK",
        entityId: workId,
        entityName: title,
      });

      return NextResponse.json(updatedWork);
    }

    const isCommunityWork = await prisma.communityLibraryWork.findUnique({
      where: { id: workId },
      select: { id: true },
    });

    if (isCommunityWork) {
      const updatedWork = await prisma.communityLibraryWork.update({
        where: { id: workId },
        data: {
          title,
          category,
          description: description || null,
          reviewedSubject: reviewedSubject || null,
        },
      });

      // Log the activity
      await logActivity({
        userId: user.id,
        action: "ADMIN_LIBRARY_WORK_EDIT",
        entityType: "LIBRARY_WORK",
        entityId: workId,
        entityName: title,
      });

      return NextResponse.json(updatedWork);
    }

    return NextResponse.json({ error: "Kütüphane eseri bulunamadı." }, { status: 404 });
  } catch (error) {
    console.error("Admin library work PUT error:", error);
    return NextResponse.json({ error: "Kütüphane eseri güncellenirken bir hata oluştu." }, { status: 500 });
  }
}

// DELETE /api/admin/library/works/[workId] - Delete library work
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ workId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, isAdmin: true },
    });
    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { workId } = await params;

    // Check if it's a ClubLibraryWork or CommunityLibraryWork
    const isClubWork = await prisma.clubLibraryWork.findUnique({
      where: { id: workId },
      select: { id: true },
    });

    if (isClubWork) {
      const work = await prisma.clubLibraryWork.findUnique({
        where: { id: workId },
        select: { title: true }
      });
      await prisma.clubLibraryWork.delete({
        where: { id: workId },
      });

      if (work) {
        // Log the activity
        await logActivity({
          userId: user.id,
          action: "ADMIN_LIBRARY_WORK_DELETE",
          entityType: "LIBRARY_WORK",
          entityId: workId,
          entityName: work.title,
        });
      }

      return NextResponse.json({ success: true });
    }

    const isCommunityWork = await prisma.communityLibraryWork.findUnique({
      where: { id: workId },
      select: { id: true },
    });

    if (isCommunityWork) {
      const work = await prisma.communityLibraryWork.findUnique({
        where: { id: workId },
        select: { title: true }
      });
      await prisma.communityLibraryWork.delete({
        where: { id: workId },
      });

      if (work) {
        // Log the activity
        await logActivity({
          userId: user.id,
          action: "ADMIN_LIBRARY_WORK_DELETE",
          entityType: "LIBRARY_WORK",
          entityId: workId,
          entityName: work.title,
        });
      }

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Kütüphane eseri bulunamadı." }, { status: 404 });
  } catch (error) {
    console.error("Admin library work DELETE error:", error);
    return NextResponse.json({ error: "Kütüphane eseri silinirken bir hata oluştu." }, { status: 500 });
  }
}
