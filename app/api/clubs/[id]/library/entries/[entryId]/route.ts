import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deductClubLibraryUserPointsTx, getClubAccess, getPublishData, LIBRARY_WORK_DELETE_USER_POINTS, saveLibraryFile } from "@/lib/club-library";
import { logActivity } from "@/lib/activity-logger";

function toPositiveInt(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 999) return null;
  return parsed;
}

async function getEditableEntry(entryId: string, clubId: string, userId: string, isManager: boolean) {
  const entry = await (prisma as any).clubLibraryEntry.findUnique({
    where: { id: entryId },
    include: {
      work: { select: { id: true, clubId: true, authorId: true, category: true } },
    },
  });

  if (!entry || entry.work?.clubId !== clubId) {
    return { ok: false as const, response: NextResponse.json({ error: "İçerik bulunamadı." }, { status: 404 }) };
  }

  if (!isManager && entry.authorId !== userId) {
    return { ok: false as const, response: NextResponse.json({ error: "Bu içerik üzerinde yetkiniz yok." }, { status: 403 }) };
  }

  return { ok: true as const, entry };
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string; entryId: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id, entryId } = await params;
    const access = await getClubAccess(id, session.user.id);
    if (!access.ok) return access.response;

    const editable = await getEditableEntry(entryId, id, session.user.id, access.isManager);
    if (!editable.ok) return editable.response;

    const formData = await req.formData();
    const title = typeof formData.get("title") === "string" ? String(formData.get("title")).trim() : "";
    const description = typeof formData.get("description") === "string" ? String(formData.get("description")).trim() : "";
    const content = typeof formData.get("content") === "string" ? String(formData.get("content")).trim() : "";
    const season = toPositiveInt(formData.get("season"));
    const episode = toPositiveInt(formData.get("episode"));
    const publishData = getPublishData(formData.get("status"), formData.get("publishedAt"));

    if ("error" in publishData) {
      return NextResponse.json({ error: publishData.error }, { status: 400 });
    }

    if (title.length < 3 || title.length > 120) {
      return NextResponse.json({ error: "Başlık 3-120 karakter arasında olmalı." }, { status: 400 });
    }

    if (description.length > 280) {
      return NextResponse.json({ error: "Açıklama en fazla 280 karakter olabilir." }, { status: 400 });
    }

    if (content.length < 20 || content.length > 12000) {
      return NextResponse.json({ error: "İçerik 20-12000 karakter arasında olmalı." }, { status: 400 });
    }

    const category = editable.entry.work.category;
    if ((category === "STORY" || category === "NOVEL") && (!season || !episode)) {
      return NextResponse.json({ error: "Hikaye ve roman için sezon ve bölüm numarası gerekli." }, { status: 400 });
    }

    if (category === "STORY" || category === "NOVEL") {
      const duplicateEpisode = await (prisma as any).clubLibraryEntry.findFirst({
        where: {
          workId: editable.entry.workId,
          season,
          episode,
          NOT: { id: entryId },
        },
        select: { id: true },
      });

      if (duplicateEpisode) {
        return NextResponse.json({ error: "Bu sezon ve bölüm numarası başka bir bölümde kullanılıyor." }, { status: 409 });
      }
    }

    const file = formData.get("file");
    const fileMeta = await saveLibraryFile(file instanceof File ? file : null);

    const entry = await (prisma as any).clubLibraryEntry.update({
      where: { id: entryId },
      data: {
        title,
        description: description || null,
        content,
        season: category === "STORY" || category === "NOVEL" ? season : null,
        episode: category === "STORY" || category === "NOVEL" ? episode : null,
        status: publishData.status,
        publishedAt: publishData.publishedAt,
        ...(fileMeta || {}),
      },
      include: {
        author: { select: { id: true, name: true, image: true } },
      },
    });

    await (prisma as any).clubLibraryWork.update({
      where: { id: editable.entry.workId },
      data: { updatedAt: new Date() },
    });

    // Log the activity
    await logActivity({
      userId: session.user.id,
      action: "USER_LIBRARY_ENTRY_EDIT",
      entityType: "LIBRARY_ENTRY",
      entityId: entryId,
      entityName: title,
    });

    return NextResponse.json({ success: true, entry });
  } catch (error) {
    console.error("Club library entry PUT error:", error);
    const message = error instanceof Error ? error.message : "İçerik güncellenirken bir hata oluştu.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; entryId: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id, entryId } = await params;
    const access = await getClubAccess(id, session.user.id);
    if (!access.ok) return access.response;

    const editable = await getEditableEntry(entryId, id, session.user.id, access.isManager);
    if (!editable.ok) return editable.response;

    const result = await (prisma as any).$transaction(async (tx: any) => {
      await tx.clubLibraryEntry.delete({ where: { id: entryId } });

      const remainingEntries = await tx.clubLibraryEntry.count({
        where: { workId: editable.entry.workId },
      });

      if (remainingEntries === 0) {
        await tx.clubLibraryWork.delete({
          where: { id: editable.entry.workId },
        });

        await deductClubLibraryUserPointsTx(tx, id, editable.entry.work.authorId, LIBRARY_WORK_DELETE_USER_POINTS);

        return { workDeleted: true, pointsDeducted: LIBRARY_WORK_DELETE_USER_POINTS };
      }

      await tx.clubLibraryWork.update({
        where: { id: editable.entry.workId },
        data: { updatedAt: new Date() },
      });

      return { workDeleted: false, pointsDeducted: 0 };
    });

    // Log the activity
    await logActivity({
      userId: session.user.id,
      action: "USER_LIBRARY_ENTRY_DELETE",
      entityType: "LIBRARY_ENTRY",
      entityId: entryId,
      entityName: editable.entry.title,
    });

    // Daily task rollback
    try {
      const { decrementDailyTask } = await import("@/lib/daily-tasks");
      await decrementDailyTask(editable.entry.authorId, "POST");
      if (editable.entry.work?.category === "POETRY" || editable.entry.work?.category === "ESSAY") {
        await decrementDailyTask(editable.entry.authorId, "POST_POEM");
      } else if (editable.entry.work?.category === "REVIEW") {
        await decrementDailyTask(editable.entry.authorId, "POST_REVIEW");
      }
    } catch (taskErr) {
      console.error("Daily task decrement error for club entry delete:", taskErr);
    }

    return NextResponse.json({ success: true, workDeleted: result.workDeleted, pointsDeducted: result.pointsDeducted });
  } catch (error) {
    console.error("Club library entry DELETE error:", error);
    return NextResponse.json({ error: "İçerik silinirken bir hata oluştu." }, { status: 500 });
  }
}
