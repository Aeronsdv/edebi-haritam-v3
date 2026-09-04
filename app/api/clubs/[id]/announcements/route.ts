import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyClubMembers } from "@/lib/notifications";

async function getClubAccess(clubId: string, userId: string) {
  const club = await prisma.club.findUnique({
    where: { id: clubId },
    select: { id: true, name: true, ownerId: true, vicePresidentId: true, isActive: true },
  });

  if (!club || !club.isActive) {
    return { ok: false as const, response: NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 }) };
  }

  const membership = await prisma.clubMember.findUnique({
    where: { clubId_userId: { clubId, userId } },
    select: { role: true },
  });

  const role =
    club.ownerId === userId
      ? "PRESIDENT"
      : club.vicePresidentId === userId
        ? "VICE_PRESIDENT"
        : membership?.role;

  if (!role) {
    return { ok: false as const, response: NextResponse.json({ error: "Duyuruları görmek için kulüp üyesi olmalısınız." }, { status: 403 }) };
  }

  return { ok: true as const, role, club };
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const access = await getClubAccess(id, session.user.id);
    if (!access.ok) return access.response;

    const announcements = await (prisma as any).clubAnnouncement.findMany({
      where: { clubId: id },
      include: {
        creator: { select: { id: true, name: true, image: true } },
      },
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ announcements });
  } catch (error) {
    console.error("Club announcements GET error:", error);
    return NextResponse.json({ error: "Duyurular yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id } = await params;
    const userId = session.user.id;
    const access = await getClubAccess(id, userId);
    if (!access.ok) return access.response;

    if (access.role !== "PRESIDENT" && access.role !== "VICE_PRESIDENT" && access.role !== "MODERATOR") {
      return NextResponse.json({ error: "Duyuru eklemek için yönetici veya moderatör olmalısınız." }, { status: 403 });
    }

    const body = await req.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const isPinned = !!body.isPinned;

    if (title.length < 3 || title.length > 120) {
      return NextResponse.json({ error: "Duyuru başlığı 3-120 karakter arasında olmalı." }, { status: 400 });
    }

    if (content.length < 5 || content.length > 4000) {
      return NextResponse.json({ error: "Duyuru metni 5-4000 karakter arasında olmalı." }, { status: 400 });
    }

    const announcement = await (prisma as any).clubAnnouncement.create({
      data: { clubId: id, creatorId: userId, title, content, isPinned },
      include: {
        creator: { select: { id: true, name: true, image: true } },
      },
    });

    await notifyClubMembers({
      clubId: id,
      excludeUserIds: [userId],
      title: `${access.club.name} kulübünde yeni duyuru`,
      message: title,
      url: `/topluluk/kuluplerim/${id}`
    });

    return NextResponse.json({ success: true, announcement }, { status: 201 });
  } catch (error) {
    console.error("Club announcements POST error:", error);
    return NextResponse.json({ error: "Duyuru oluşturulurken bir hata oluştu." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id } = await params;
    const userId = session.user.id;
    const access = await getClubAccess(id, userId);
    if (!access.ok) return access.response;

    if (access.role !== "PRESIDENT" && access.role !== "VICE_PRESIDENT" && access.role !== "MODERATOR") {
      return NextResponse.json({ error: "Duyuru silmek için yönetici veya moderatör olmalısınız." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    let announcementId = searchParams.get("announcementId");

    if (!announcementId) {
      try {
        const body = await req.json();
        announcementId = body?.announcementId;
      } catch {
        // no body
      }
    }

    if (!announcementId) {
      return NextResponse.json({ error: "Duyuru ID gerekli." }, { status: 400 });
    }

    const existing = await (prisma as any).clubAnnouncement.findUnique({
      where: { id: announcementId },
      select: { id: true, clubId: true },
    });

    if (!existing || existing.clubId !== id) {
      return NextResponse.json({ error: "Duyuru bulunamadı." }, { status: 404 });
    }

    await (prisma as any).clubAnnouncement.delete({
      where: { id: announcementId },
    });

    return NextResponse.json({ success: true, message: "Duyuru başarıyla silindi." });
  } catch (error) {
    console.error("Club announcements DELETE error:", error);
    return NextResponse.json({ error: "Duyuru silinirken bir hata oluştu." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Oturum açmanız gerekiyor." }, { status: status || 401 });
    }

    const { id } = await params;
    const userId = session.user.id;
    const access = await getClubAccess(id, userId);
    if (!access.ok) return access.response;

    if (access.role !== "PRESIDENT" && access.role !== "VICE_PRESIDENT") {
      return NextResponse.json({ error: "Duyuru güncellemek için yönetici olmalısınız." }, { status: 403 });
    }

    const body = await req.json();
    const { announcementId, isPinned, title, content } = body;

    if (!announcementId) {
      return NextResponse.json({ error: "Duyuru ID gerekli." }, { status: 400 });
    }

    const existing = await (prisma as any).clubAnnouncement.findUnique({
      where: { id: announcementId },
      select: { id: true, clubId: true },
    });

    if (!existing || existing.clubId !== id) {
      return NextResponse.json({ error: "Duyuru bulunamadı." }, { status: 404 });
    }

    const updateData: any = {};
    if (typeof isPinned === "boolean") updateData.isPinned = isPinned;
    if (typeof title === "string" && title.trim()) updateData.title = title.trim();
    if (typeof content === "string" && content.trim()) updateData.content = content.trim();

    const updated = await (prisma as any).clubAnnouncement.update({
      where: { id: announcementId },
      data: updateData,
    });

    return NextResponse.json({ success: true, announcement: updated });
  } catch (error) {
    console.error("Club announcements PATCH error:", error);
    return NextResponse.json({ error: "Duyuru güncellenirken bir hata oluştu." }, { status: 500 });
  }
}

