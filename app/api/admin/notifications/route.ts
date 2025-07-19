import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);

  // Check if user is authenticated and is an admin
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
      // Send to specific users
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
      // Send to all users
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

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error sending notifications:', error);
    return NextResponse.json(
      { error: 'Failed to send notifications' },
      { status: 500 }
    );
  }
}
