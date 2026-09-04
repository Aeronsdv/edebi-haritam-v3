import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";

// GET /api/admin/clubs/[id] - Get club details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });
  if (!user?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const club = await prisma.club.findUnique({
    where: { id },
    include: {
      owner: {
        select: { id: true, name: true, email: true, image: true },
      },
      vicePresident: {
        select: { id: true, name: true, email: true, image: true },
      },
      members: {
        include: {
          user: {
            select: { id: true, name: true, email: true, image: true },
          },
        },
        orderBy: { joinedAt: "asc" },
      },
      _count: {
        select: { members: true },
      },
    },
  });

  if (!club) {
    return NextResponse.json({ error: "Club not found" }, { status: 404 });
  }

  return NextResponse.json(club);
}

// PUT /api/admin/clubs/[id] - Update club
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });
  if (!user?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();

  const {
    name,
    description,
    rules,
    category,
    capacity,
    privacy,
    points,
    isActive,
    ownerId,
    vicePresidentId,
    logo,
    cover,
  } = body;

  try {
    // Validate owner exists
    if (ownerId) {
      const ownerExists = await prisma.user.findUnique({ where: { id: ownerId } });
      if (!ownerExists) {
        return NextResponse.json({ error: "Başkan olarak seçilen kullanıcı bulunamadı" }, { status: 400 });
      }
    }

    // Validate vice president exists
    if (vicePresidentId) {
      const vpExists = await prisma.user.findUnique({ where: { id: vicePresidentId } });
      if (!vpExists) {
        return NextResponse.json({ error: "Başkan yardımcısı olarak seçilen kullanıcı bulunamadı" }, { status: 400 });
      }
    }

    let derivedAdmissionMode = body.admissionMode;
    let normalizedPrivacy = privacy;

    if (privacy !== undefined) {
      if (privacy === "acik") derivedAdmissionMode = "DIRECT_JOIN";
      else if (privacy === "onayli") derivedAdmissionMode = "APPLICATION";
      else if (privacy === "davetli") derivedAdmissionMode = "INVITATION_ONLY";
      else if (privacy === "kapali") derivedAdmissionMode = "CLOSED";
    } else if (body.admissionMode !== undefined) {
      if (body.admissionMode === "DIRECT_JOIN") normalizedPrivacy = "acik";
      else if (body.admissionMode === "APPLICATION") normalizedPrivacy = "onayli";
      else if (body.admissionMode === "INVITATION_ONLY") normalizedPrivacy = "davetli";
      else if (body.admissionMode === "CLOSED") normalizedPrivacy = "kapali";
    }

    const updatedClub = await prisma.club.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(rules !== undefined && { rules }),
        ...(category !== undefined && { category }),
        ...(capacity !== undefined && { capacity: parseInt(capacity) || 50 }),
        ...(normalizedPrivacy !== undefined && { privacy: normalizedPrivacy }),
        ...(derivedAdmissionMode !== undefined && { admissionMode: derivedAdmissionMode }),
        ...(points !== undefined && { points: parseFloat(points) || 0 }),
        ...(isActive !== undefined && { isActive }),
        ...(ownerId !== undefined && { ownerId }),
        ...(vicePresidentId !== undefined && { vicePresidentId: vicePresidentId || null }),
        ...(logo !== undefined && { logo: logo || null }),
        ...(cover !== undefined && { cover: cover || null }),
      },
    });

    // If owner changed, update ClubMember roles
    if (ownerId) {
      // Remove old president role
      await prisma.clubMember.updateMany({
        where: { clubId: id, role: "PRESIDENT" },
        data: { role: "MEMBER" },
      });

      // Set new president
      await prisma.clubMember.upsert({
        where: { clubId_userId: { clubId: id, userId: ownerId } },
        update: { role: "PRESIDENT" },
        create: { clubId: id, userId: ownerId, role: "PRESIDENT" },
      });
    }

    // If vice president changed, update ClubMember roles
    if (vicePresidentId !== undefined) {
      // Remove old VP role
      await prisma.clubMember.updateMany({
        where: { clubId: id, role: "VICE_PRESIDENT" },
        data: { role: "MEMBER" },
      });

      if (vicePresidentId) {
        await prisma.clubMember.upsert({
          where: { clubId_userId: { clubId: id, userId: vicePresidentId } },
          update: { role: "VICE_PRESIDENT" },
          create: { clubId: id, userId: vicePresidentId, role: "VICE_PRESIDENT" },
        });
      }
    }

    // Log the activity
    await logActivity({
      userId: user.id,
      action: "ADMIN_CLUB_EDIT",
      entityType: "CLUB",
      entityId: id,
      entityName: updatedClub.name,
    });

    return NextResponse.json(updatedClub);
  } catch (error: unknown) {
    console.error("Club update error:", error);
    const message = error instanceof Error ? error.message : "Kulüp güncellenirken hata oluştu";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// DELETE /api/admin/clubs/[id] - Delete club
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });
  if (!user?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const club = await prisma.club.findUnique({
      where: { id },
      select: { name: true }
    });
    if (club) {
      await prisma.club.delete({ where: { id } });
      
      // Log the activity
      await logActivity({
        userId: user.id,
        action: "ADMIN_CLUB_DELETE",
        entityType: "CLUB",
        entityId: id,
        entityName: club.name,
      });
    }
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Club delete error:", error);
    return NextResponse.json({ error: "Kulüp silinirken hata oluştu" }, { status: 500 });
  }
}
