import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { logActivity } from '@/lib/activity-logger';

/**
 * GET /api/updates/[slug]
 * Tek bir güncelleme detayı
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const update = await prisma.siteUpdate.findUnique({
      where: { slug },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          }
        }
      }
    });

    if (!update || !update.isPublished) {
      return NextResponse.json(
        { error: 'Güncelleme bulunamadı' },
        { status: 404 }
      );
    }

    return NextResponse.json({ update });

  } catch (error) {
    console.error('Update GET error:', error);
    return NextResponse.json(
      { error: 'Güncelleme yüklenirken bir hata oluştu' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/updates/[slug]
 * Güncelleme düzenle (sadece admin)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: 'Giriş yapmalısınız' },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email! }
    });

    if (!user?.isAdmin) {
      return NextResponse.json(
        { error: 'Bu işlem için yetkiniz yok' },
        { status: 403 }
      );
    }

    const data = await request.json();
    const {
      title,
      content,
      excerpt,
      category,
      version,
      tags,
      isPublished,
      isPinned
    } = data;

    // Mevcut güncellemeyi bul
    const existingUpdate = await prisma.siteUpdate.findUnique({
      where: { slug }
    });

    if (!existingUpdate) {
      return NextResponse.json(
        { error: 'Güncelleme bulunamadı' },
        { status: 404 }
      );
    }

    // Güncelle
    const updateData: any = {
      updatedAt: new Date()
    };

    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (excerpt !== undefined) updateData.excerpt = excerpt;
    if (category !== undefined) updateData.category = category;
    if (version !== undefined) updateData.version = version;
    if (tags !== undefined) updateData.tags = tags;
    if (isPinned !== undefined) updateData.isPinned = isPinned;
    
    // Yayın durumu değişikliği
    if (isPublished !== undefined) {
      updateData.isPublished = isPublished;
      if (isPublished && !existingUpdate.publishedAt) {
        updateData.publishedAt = new Date();
      }
    }

    const update = await prisma.siteUpdate.update({
      where: { slug },
      data: updateData,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
          }
        }
      }
    });

    // Log activity
    await logActivity({
      userId: user.id,
      action: "ADMIN_UPDATE_EDIT",
      entityType: "UPDATE",
      entityId: update.id,
      entityName: update.title,
      isAdmin: true,
    });

    return NextResponse.json({
      success: true,
      update
    });

  } catch (error) {
    console.error('Update PUT error:', error);
    return NextResponse.json(
      { error: 'Güncelleme düzenlenirken bir hata oluştu' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/updates/[slug]
 * Güncelleme sil (sadece admin)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: 'Giriş yapmalısınız' },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email! }
    });

    if (!user?.isAdmin) {
      return NextResponse.json(
        { error: 'Bu işlem için yetkiniz yok' },
        { status: 403 }
      );
    }

    // Get update info before delete
    const updateToDelete = await prisma.siteUpdate.findUnique({
      where: { slug },
      select: { id: true, title: true }
    });

    await prisma.siteUpdate.delete({
      where: { slug }
    });

    // Log activity
    if (updateToDelete) {
      await logActivity({
        userId: user.id,
        action: "ADMIN_UPDATE_DELETE",
        entityType: "UPDATE",
        entityId: updateToDelete.id,
        entityName: updateToDelete.title,
        isAdmin: true,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Güncelleme silindi'
    });

  } catch (error) {
    console.error('Update DELETE error:', error);
    return NextResponse.json(
      { error: 'Güncelleme silinirken bir hata oluştu' },
      { status: 500 }
    );
  }
}
