import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { ClubLibraryPublishStatus } from "@prisma/client";
import { logActivity } from "@/lib/activity-logger";

// PUT /api/admin/library/entries/[entryId] - Update entry details (Admin)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ entryId: string }> }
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

    const { entryId } = await params;
    const body = await request.json();

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : null;
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const status = body.status as ClubLibraryPublishStatus;
    const season = body.season === "" || body.season === null || body.season === undefined ? null : Number(body.season);
    const episode = body.episode === "" || body.episode === null || body.episode === undefined ? null : Number(body.episode);
    const pageNumber = body.pageNumber === "" || body.pageNumber === null || body.pageNumber === undefined ? null : Number(body.pageNumber);

    if (!title || title.length < 2) {
      return NextResponse.json({ error: "Başlık en az 2 karakter olmalıdır." }, { status: 400 });
    }

    if (!content || content.length < 10) {
      return NextResponse.json({ error: "İçerik en az 10 karakter olmalıdır." }, { status: 400 });
    }

    const validStatuses: ClubLibraryPublishStatus[] = ["DRAFT", "PUBLISHED", "SCHEDULED"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Geçersiz yayınlama durumu." }, { status: 400 });
    }

    // Check if it's a ClubLibraryEntry
    const isClubEntry = await prisma.clubLibraryEntry.findUnique({
      where: { id: entryId },
      select: { id: true },
    });

    if (isClubEntry) {
      const updatedEntry = await prisma.clubLibraryEntry.update({
        where: { id: entryId },
        data: {
          title,
          description: description || null,
          content,
          status,
          season,
          episode,
          pageNumber,
          publishedAt: status === "PUBLISHED" ? new Date() : null,
        },
      });

      // Log the activity
      await logActivity({
        userId: user.id,
        action: "ADMIN_LIBRARY_ENTRY_EDIT",
        entityType: "LIBRARY_ENTRY",
        entityId: entryId,
        entityName: title,
      });

      return NextResponse.json(updatedEntry);
    }

    // Check if it's a CommunityLibraryEntry
    const isCommunityEntry = await prisma.communityLibraryEntry.findUnique({
      where: { id: entryId },
      select: { id: true },
    });

    if (isCommunityEntry) {
      const updatedEntry = await prisma.communityLibraryEntry.update({
        where: { id: entryId },
        data: {
          title,
          description: description || null,
          content,
          status,
          season,
          episode,
          pageNumber,
          publishedAt: status === "PUBLISHED" ? new Date() : null,
        },
      });

      // Log the activity
      await logActivity({
        userId: user.id,
        action: "ADMIN_LIBRARY_ENTRY_EDIT",
        entityType: "LIBRARY_ENTRY",
        entityId: entryId,
        entityName: title,
      });

      return NextResponse.json(updatedEntry);
    }

    return NextResponse.json({ error: "Bölüm bulunamadı." }, { status: 404 });
  } catch (error) {
    console.error("Admin library entry PUT error:", error);
    return NextResponse.json({ error: "Kütüphane bölümü güncellenirken bir hata oluştu." }, { status: 500 });
  }
}

// DELETE /api/admin/library/entries/[entryId] - Delete library entry
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ entryId: string }> }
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

    const { entryId } = await params;

    // Check if it's a ClubLibraryEntry
    const isClubEntry = await prisma.clubLibraryEntry.findUnique({
      where: { id: entryId },
      select: { id: true },
    });

    if (isClubEntry) {
      const entry = await prisma.clubLibraryEntry.findUnique({
        where: { id: entryId },
        select: { title: true }
      });
      await prisma.clubLibraryEntry.delete({
        where: { id: entryId },
      });

      if (entry) {
        // Log the activity
        await logActivity({
          userId: user.id,
          action: "ADMIN_LIBRARY_ENTRY_DELETE",
          entityType: "LIBRARY_ENTRY",
          entityId: entryId,
          entityName: entry.title,
        });
      }

      return NextResponse.json({ success: true });
    }

    // Check if it's a CommunityLibraryEntry
    const isCommunityEntry = await prisma.communityLibraryEntry.findUnique({
      where: { id: entryId },
      select: { id: true },
    });

    if (isCommunityEntry) {
      const entry = await prisma.communityLibraryEntry.findUnique({
        where: { id: entryId },
        select: { title: true }
      });
      await prisma.communityLibraryEntry.delete({
        where: { id: entryId },
      });

      if (entry) {
        // Log the activity
        await logActivity({
          userId: user.id,
          action: "ADMIN_LIBRARY_ENTRY_DELETE",
          entityType: "LIBRARY_ENTRY",
          entityId: entryId,
          entityName: entry.title,
        });
      }

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Bölüm bulunamadı." }, { status: 404 });
  } catch (error) {
    console.error("Admin library entry DELETE error:", error);
    return NextResponse.json({ error: "Kütüphane bölümü silinirken bir hata oluştu." }, { status: 500 });
  }
}
