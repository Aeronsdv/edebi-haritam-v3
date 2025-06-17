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
      select: { isAdmin: true, id: true }
    });

    if (!adminUser?.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Kendini admin'den çıkaramaz
    if (userId === adminUser.id) {
      return NextResponse.json({ error: 'Cannot modify your own admin status' }, { status: 400 });
    }

    // Kullanıcının mevcut admin durumunu al
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { isAdmin: true, isBanned: true }
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Yasaklı kullanıcılar admin olamaz
    if (targetUser.isBanned && !targetUser.isAdmin) {
      return NextResponse.json({ error: 'Cannot make banned users admin' }, { status: 400 });
    }

    // Admin durumunu değiştir
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { 
        isAdmin: !targetUser.isAdmin,
        // Admin yapılırken ban kaldırılır
        isBanned: targetUser.isAdmin ? targetUser.isBanned : false
      },
      select: {
        id: true,
        name: true,
        email: true,
        isAdmin: true,
        isBanned: true
      }
    });

    return NextResponse.json({ 
      user: updatedUser,
      action: updatedUser.isAdmin ? 'promoted' : 'demoted'
    });
  } catch (error) {
    console.error('Error toggling user admin:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
