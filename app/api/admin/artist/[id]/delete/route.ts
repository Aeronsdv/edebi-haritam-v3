import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

// Artist silme
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params; // params'ı await ile bekle

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    const data = await prisma.artist.findUnique({
      where: { id }
    });

    // Admin kontrolü
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: { userStats: true }
    });

    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Bu işlem için admin yetkisi gereklidir' }, { status: 403 });
    }

    // İlişkili kitapları önce sil
    await prisma.book.deleteMany({
      where: { artistId: id }
    });

    // Sanatçıyı sil
    await prisma.artist.delete({
      where: { id }
    });

    // UserStat güncelleyelim
    if (user.userStats.length > 0) {
      await prisma.userStat.update({
        where: { id: data?.lastUpdateUser?.userId },
        data: { score: { decrement: 10 } }
      });
    } else {
      await prisma.userStat.create({
        data: {
          id: data?.lastUpdateUser?.userId,
          score: -10
        }
      });
    }

    return NextResponse.json({ message: 'Artist ve ilişkili kitaplar başarıyla silindi' });
  } catch (error) {
    console.error('Artist silme hatası:', error);
    return NextResponse.json({ error: 'Artist silinirken bir hata oluştu' }, { status: 500 });
  }
}