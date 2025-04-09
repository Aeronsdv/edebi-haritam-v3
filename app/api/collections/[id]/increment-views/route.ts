import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Giriş yapmanız gerekiyor' }, { status: 401 });
    }

    const collectionId = params.id;
    const userId = (session.user as any).id;

    // Son 24 saat içinde view eklenmiş mi kontrol et
    const existingView = await prisma.collectionView.findFirst({
      where: {
        collectionId,
        userId,
        viewedAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // son 24 saat
        }
      }
    });

    if (existingView) {
      return NextResponse.json(
        { message: 'Bu koleksiyon için zaten görüntüleme eklenmiş' },
        { status: 400 }
      );
    }

    // Transaction ile hem view kaydı ekle hem de koleksiyon görüntülenmesini arttır
    await prisma.$transaction([
      prisma.collectionView.create({
        data: {
          collectionId,
          userId,
        }
      }),
      prisma.collection.update({
        where: { id: collectionId },
        data: {
          views: {
            increment: 1
          }
        }
      })
    ]);

    return NextResponse.json({ message: 'Görüntüleme başarıyla eklendi' });
  } catch (error) {
    console.error('Görüntüleme eklenirken hata:', error);
    return NextResponse.json(
      { error: 'Görüntüleme eklenirken bir hata oluştu' },
      { status: 500 }
    );
  }
}
