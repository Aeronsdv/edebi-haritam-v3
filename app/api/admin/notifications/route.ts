import { NextRequest, NextResponse } from 'next/server';
import { logAdminAction } from "@/lib/admin-log";
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user?.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';

    // Bildirimleri gruplayarak çekiyoruz (admin paneli için)
    // SQLite'da distict on olmadığı için manuel gruplama veya özel bir sorgu gerekir.
    // Burada tüm bildirimleri çekip uygulama seviyesinde gruplayacağız (veya istatistik odaklı).
    // Ancak daha iyisi, oluşturulan "toplu" bildirimleri tek bir grup gibi temsil etmek.

    const notifications = await prisma.notification.findMany({
      where: {
        type: 'ADMIN',
        OR: [
          { title: { contains: search } },
          { message: { contains: search } }
        ]
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    // Gruplama mantığı: Aynı anda, aynı başlık ve mesajla gönderilenler
    const groupedNotifications: any[] = [];
    const groups = new Map();

    notifications.forEach(notif => {
      // Saniye hassasiyetinde gruplayalım (aynı toplu gönderim)
      const timeKey = Math.floor(notif.createdAt.getTime() / 1000);
      const key = `${notif.title}-${notif.message}-${timeKey}`;

      if (!groups.has(key)) {
        groups.set(key, {
          id: notif.id,
          title: notif.title,
          message: notif.message,
          url: notif.url,
          createdAt: notif.createdAt,
          recipientCount: 1,
          recipients: [notif.user.name || notif.user.email]
        });
        groupedNotifications.push(groups.get(key));
      } else {
        const group = groups.get(key);
        group.recipientCount++;
        if (group.recipients.length < 5) {
          group.recipients.push(notif.user.name || notif.user.email);
        }
      }
    });

    const total = groupedNotifications.length;
    const paginated = groupedNotifications.slice((page - 1) * limit, page * limit);

    return NextResponse.json({
      notifications: paginated,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user?.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { title, message, url, userIds } = await req.json();

    if (!title || !message) {
      return NextResponse.json(
        { error: 'Title and message are required' },
        { status: 400 }
      );
    }

    if (userIds && Array.isArray(userIds)) {
      await prisma.notification.createMany({
        data: userIds.map((userId) => ({
          title,
          message,
          url: url || null,
          userId,
          type: 'ADMIN',
        })),
      });
    } else {
      const users = await prisma.user.findMany({
        select: { id: true },
      });

      await prisma.notification.createMany({
        data: users.map((user) => ({
          title,
          message,
          url: url || null,
          userId: user.id,
          type: 'ADMIN',
        })),
      });
    }

    await logAdminAction(req, { action: 'ADMIN_NOTIFICATION_SEND', entityType: 'NOTIFICATION', entityName: title, metadata: { message, url, target: userIds?.length ? `${userIds.length} kullanıcı` : 'Herkes' } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error sending notifications:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user?.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await req.json(); // id as group base (will delete same title/msg/time)

    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

    const target = await prisma.notification.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Saniye hassasiyetinde silme (grubu siler)
    const timeStart = new Date(target.createdAt.getTime() - 1000);
    const timeEnd = new Date(target.createdAt.getTime() + 1000);

    await prisma.notification.deleteMany({
      where: {
        title: target.title,
        message: target.message,
        type: 'ADMIN',
        createdAt: {
          gte: timeStart,
          lte: timeEnd
        }
      }
    });

    await logAdminAction(req, { action: 'ADMIN_NOTIFICATION_SEND', entityType: 'NOTIFICATION', entityId: id, entityName: `Bildirim geri çekildi: ${target.title}` });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting notification:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
