import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { logActivity } from '@/lib/activity-logger';

/**
 * GET /api/updates
 * Güncellemeleri listele (tarih, kategori veya tüm güncellemeler)
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const date = searchParams.get('date'); // YYYY-MM-DD formatında
    const category = searchParams.get('category');
    const slug = searchParams.get('slug');
    const month = searchParams.get('month'); // YYYY-MM formatında
    const year = searchParams.get('year'); // YYYY formatında
    const limit = parseInt(searchParams.get('limit') || '50');
    const pinned = searchParams.get('pinned') === 'true';
    const includeUnpublished = searchParams.get('includeUnpublished') === 'true';

    // Admin kontrolü - yayınlanmamış güncellemeler için
    const session = await getServerSession(authOptions);
    let isAdmin = false;
    if (session?.user?.email) {
      const user = await prisma.user.findUnique({
        where: { email: session.user.email }
      });
      isAdmin = user?.isAdmin || false;
    }

    // Tek bir güncelleme getir (slug ile)
    if (slug) {
      const decodedSlug = decodeURIComponent(slug);
      const update = await prisma.siteUpdate.findFirst({
        where: {
          OR: [
            { slug: decodedSlug },
            { id: decodedSlug }
          ]
        },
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

      // Admin değilse yayınlanmamış güncellemeleri gösterme
      if (!update || (!update.isPublished && !isAdmin)) {
        return NextResponse.json(
          { error: 'Güncelleme bulunamadı' },
          { status: 404 }
        );
      }

      // Görüntülenme sayısını artır
      await prisma.siteUpdate.update({
        where: { id: update.id },
        data: { views: { increment: 1 } }
      });

      return NextResponse.json({ update });
    }

    // Where koşulları
    const where: any = {};
    
    // Admin değilse sadece yayınlanmış güncellemeleri göster
    if (!isAdmin || !includeUnpublished) {
      where.isPublished = true;
    }

    // Öne çıkan güncellemeler
    if (pinned) {
      where.isPinned = true;
    }

    // Tarih filtresi (belirli bir gün)
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);

      where.publishedAt = {
        gte: startDate,
        lt: endDate
      };
    }

    // Ay filtresi
    if (month && !date) {
      const [yearStr, monthStr] = month.split('-');
      const startDate = new Date(parseInt(yearStr), parseInt(monthStr) - 1, 1);
      const endDate = new Date(parseInt(yearStr), parseInt(monthStr), 1);

      where.publishedAt = {
        gte: startDate,
        lt: endDate
      };
    }

    // Yıl filtresi
    if (year && !month && !date) {
      const startDate = new Date(parseInt(year), 0, 1);
      const endDate = new Date(parseInt(year) + 1, 0, 1);

      where.publishedAt = {
        gte: startDate,
        lt: endDate
      };
    }

    // Kategori filtresi
    if (category) {
      where.category = category;
    }

    // Güncellemeleri getir
    const updates = await prisma.siteUpdate.findMany({
      where,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
          }
        }
      },
      orderBy: [
        { isPinned: 'desc' },
        { publishedAt: 'desc' }
      ],
      take: limit
    });

    // Tarih bazlı gruplama için özet bilgisi
    if (month || year) {
      const groupedByDate = updates.reduce((acc: Record<string, typeof updates>, update) => {
        const date = update.publishedAt?.toISOString().split('T')[0];
        if (date) {
          if (!acc[date]) {
            acc[date] = [];
          }
          acc[date].push(update);
        }
        return acc;
      }, {});

      return NextResponse.json({
        updates,
        groupedByDate,
        total: updates.length
      });
    }

    return NextResponse.json({
      updates,
      total: updates.length
    });

  } catch (error) {
    console.error('Updates GET error:', error);
    return NextResponse.json(
      { error: 'Güncellemeler yüklenirken bir hata oluştu' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/updates
 * Yeni güncelleme oluştur (sadece admin)
 */
export async function POST(request: NextRequest) {
  try {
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
      isPublished = false,
      isPinned = false
    } = data;

    if (!title || !content || !category) {
      return NextResponse.json(
        { error: 'Başlık, içerik ve kategori gerekli' },
        { status: 400 }
      );
    }

    // Slug oluştur
    const baseSlug = title
      .toLowerCase()
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    // Benzersiz slug kontrolü
    let slug = baseSlug;
    let counter = 1;
    while (await prisma.siteUpdate.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    // Güncelleme oluştur
    const update = await prisma.siteUpdate.create({
      data: {
        title,
        slug,
        content,
        excerpt,
        category,
        version,
        tags,
        isPublished,
        isPinned,
        publishedAt: isPublished ? new Date() : null,
        authorId: user.id
      },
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
      action: "ADMIN_UPDATE_ADD",
      entityType: "UPDATE",
      entityId: update.id,
      entityName: update.title,
      isAdmin: true,
    });

    return NextResponse.json({
      success: true,
      update
    }, { status: 201 });

  } catch (error) {
    console.error('Updates POST error:', error);
    return NextResponse.json(
      { error: 'Güncelleme oluşturulurken bir hata oluştu' },
      { status: 500 }
    );
  }
}
