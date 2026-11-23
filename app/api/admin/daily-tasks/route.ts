import { NextRequest, NextResponse } from "next/server";
import { logAdminAction } from "@/lib/admin-log";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_TASK_TEMPLATES, ensureDefaultTemplates } from "@/lib/daily-tasks";

async function verifyAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, isAdmin: true },
  });

  if (!user?.isAdmin) {
    return null;
  }

  return user;
}

// GET: List all daily task templates
export async function GET(req: NextRequest) {
  try {
    const admin = await verifyAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
    }

    await ensureDefaultTemplates();

    const templates = await prisma.dailyTaskTemplate.findMany({
      orderBy: [{ isPinned: "desc" }, { order: "asc" }, { createdAt: "asc" }],
      include: {
        _count: {
          select: { userDailyTasks: true },
        },
      },
    });

    return NextResponse.json({ success: true, templates });
  } catch (error) {
    console.error("Admin daily tasks GET error:", error);
    return NextResponse.json({ error: "Görev şablonları yüklenirken hata oluştu." }, { status: 500 });
  }
}

// POST: Create a new template or seed defaults
export async function POST(req: NextRequest) {
  try {
    const admin = await verifyAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
    }

    const body = await req.json();

    // Check if reset/seed requested
    if (body.action === "seed_defaults") {
      for (const def of DEFAULT_TASK_TEMPLATES) {
        await prisma.dailyTaskTemplate.upsert({
          where: { taskKey: def.taskKey },
          update: {
            title: def.title,
            description: def.description,
            category: def.category,
            actionUrl: def.actionUrl,
            actionLabel: def.actionLabel,
            icon: def.icon,
            target: def.target,
            points: def.points,
            isPinned: def.isPinned,
            isActive: def.isActive,
            order: def.order,
          },
          create: def,
        });
      }
      await logAdminAction(req, { action: 'ADMIN_DAILY_TASK_EDIT', entityType: 'DAILY_TASK', entityName: 'Varsayılan şablonlar yüklendi' });
      return NextResponse.json({ success: true, message: "Varsayılan görev şablonları yüklendi." });
    }

    const {
      taskKey,
      title,
      description,
      category = "COMMUNITY",
      actionUrl = "/topluluk",
      actionLabel = "Göreve Git",
      icon = "Sparkles",
      target = 1,
      points = 20,
      isPinned = false,
      isActive = true,
      order = 0,
    } = body;

    if (!taskKey || !title || !description) {
      return NextResponse.json({ error: "Görev anahtarı, başlık ve açıklama zorunludur." }, { status: 400 });
    }

    // Check unique taskKey
    const existing = await prisma.dailyTaskTemplate.findUnique({
      where: { taskKey: taskKey.trim().toUpperCase() },
    });

    if (existing) {
      return NextResponse.json({ error: "Bu görev anahtarı (taskKey) zaten kullanımda." }, { status: 400 });
    }

    // Limit maximum 2 pinned tasks
    if (Boolean(isPinned)) {
      const currentPinnedCount = await prisma.dailyTaskTemplate.count({
        where: { isPinned: true },
      });
      if (currentPinnedCount >= 2) {
        return NextResponse.json(
          { error: "En fazla 2 görev sabitleyebilirsiniz (Ana Görev). Lütfen önce mevcut sabit görevlerden birini havuza alın." },
          { status: 400 }
        );
      }
    }

    const newTemplate = await prisma.dailyTaskTemplate.create({
      data: {
        taskKey: taskKey.trim().toUpperCase(),
        title: title.trim(),
        description: description.trim(),
        category,
        actionUrl: actionUrl.trim(),
        actionLabel: actionLabel.trim(),
        icon: icon.trim(),
        target: Math.max(1, parseInt(target, 10) || 1),
        points: Math.max(1, parseInt(points, 10) || 10),
        isPinned: Boolean(isPinned),
        isActive: Boolean(isActive),
        order: parseInt(order, 10) || 0,
      },
    });

    await logAdminAction(req, { action: 'ADMIN_DAILY_TASK_EDIT', entityType: 'DAILY_TASK', entityId: newTemplate.id, entityName: 'Şablon oluşturuldu' });
    return NextResponse.json({ success: true, template: newTemplate, message: "Görev şablonu oluşturuldu." });
  } catch (error) {
    console.error("Admin daily tasks POST error:", error);
    return NextResponse.json({ error: "Görev oluşturulurken hata oluştu." }, { status: 500 });
  }
}

// PUT: Update an existing template
export async function PUT(req: NextRequest) {
  try {
    const admin = await verifyAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
    }

    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json({ error: "Şablon ID'si zorunludur." }, { status: 400 });
    }

    // Limit maximum 2 pinned tasks
    if (updateData.isPinned === true) {
      const currentPinnedCount = await prisma.dailyTaskTemplate.count({
        where: { isPinned: true, id: { not: id } },
      });
      if (currentPinnedCount >= 2) {
        return NextResponse.json(
          { error: "En fazla 2 görev sabitleyebilirsiniz (Ana Görev). Lütfen önce mevcut sabit görevlerden birini havuza alın." },
          { status: 400 }
        );
      }
    }

    const sanitizedData: any = {};
    if (updateData.title !== undefined) sanitizedData.title = updateData.title.trim();
    if (updateData.description !== undefined) sanitizedData.description = updateData.description.trim();
    if (updateData.category !== undefined) sanitizedData.category = updateData.category;
    if (updateData.actionUrl !== undefined) sanitizedData.actionUrl = updateData.actionUrl.trim();
    if (updateData.actionLabel !== undefined) sanitizedData.actionLabel = updateData.actionLabel.trim();
    if (updateData.icon !== undefined) sanitizedData.icon = updateData.icon.trim();
    if (updateData.target !== undefined) sanitizedData.target = Math.max(1, parseInt(updateData.target, 10) || 1);
    if (updateData.points !== undefined) sanitizedData.points = Math.max(1, parseInt(updateData.points, 10) || 10);
    if (updateData.isPinned !== undefined) sanitizedData.isPinned = Boolean(updateData.isPinned);
    if (updateData.isActive !== undefined) sanitizedData.isActive = Boolean(updateData.isActive);
    if (updateData.order !== undefined) sanitizedData.order = parseInt(updateData.order, 10) || 0;

    const updated = await prisma.dailyTaskTemplate.update({
      where: { id },
      data: sanitizedData,
    });

    await logAdminAction(req, { action: 'ADMIN_DAILY_TASK_EDIT', entityType: 'DAILY_TASK', entityId: updated.id, entityName: 'Şablon güncellendi' });
    return NextResponse.json({ success: true, template: updated, message: "Görev şablonu güncellendi." });
  } catch (error) {
    console.error("Admin daily tasks PUT error:", error);
    return NextResponse.json({ error: "Görev güncellenirken hata oluştu." }, { status: 500 });
  }
}

// DELETE: Delete a template
export async function DELETE(req: NextRequest) {
  try {
    const admin = await verifyAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Şablon ID'si zorunludur." }, { status: 400 });
    }

    await prisma.dailyTaskTemplate.delete({
      where: { id },
    });

    await logAdminAction(req, { action: 'ADMIN_DAILY_TASK_EDIT', entityType: 'DAILY_TASK', entityId: id, entityName: 'Şablon silindi' });
    return NextResponse.json({ success: true, message: "Görev şablonu silindi." });
  } catch (error) {
    console.error("Admin daily tasks DELETE error:", error);
    return NextResponse.json({ error: "Görev silinirken hata oluştu." }, { status: 500 });
  }
}
