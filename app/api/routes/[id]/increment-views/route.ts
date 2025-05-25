import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    
    // Get the current user from session
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Oturum açmanız gerekiyor' },
        { status: 401 }
      );
    }

    // Get user ID
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Kullanıcı bulunamadı' },
        { status: 404 }
      );
    }

    // Check if user has already viewed this route today
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const existingView = await prisma.routeView.findFirst({
      where: {
        routeId: id,
        userId: user.id,
        viewedAt: {
          gte: startOfDay,
          lte: endOfDay
        }
      }
    });

    if (existingView) {
      return NextResponse.json(
        { message: 'Bu rotayı bugün zaten görüntülediniz' },
        { status: 200 }
      );
    }

    // Create view record and increment count in a transaction
    const [, updatedRoute] = await prisma.$transaction([
      prisma.routeView.create({
        data: {
          routeId: id,
          userId: user.id
        }
      }),
      prisma.route.update({
        where: { id },
        data: {
          views: {
            increment: 1
          }
        }
      })
    ]);

    return NextResponse.json(updatedRoute, { status: 200 });
  } catch (error) {
    console.error('Görüntülenme sayısı güncellenirken hata oluştu:', error);
    return NextResponse.json(
      { error: 'Görüntülenme sayısı güncellenirken hata oluştu' },
      { status: 500 }
    );
  }
}