import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const adminUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { isAdmin: true }
    });

    if (!adminUser?.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Kullanıcının mevcut ban durumunu al
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { isBanned: true, isAdmin: true }
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Admin kullanıcıları yasaklanamaz
    if (targetUser.isAdmin) {
      return NextResponse.json({ error: 'Admin yetkisi olan kullanıcılar yasaklanamaz.' }, { status: 400 });
    }

    // Ban durumunu değiştir
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { isBanned: !targetUser.isBanned },
      select: {
        id: true,
        name: true,
        email: true,
        isBanned: true
      }
    });

    return NextResponse.json({ 
      user: updatedUser,
      action: updatedUser.isBanned ? 'banned' : 'unbanned'
    });
  } catch (error) {
    console.error('Error toggling user ban:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
