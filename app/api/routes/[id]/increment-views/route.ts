// app/api/routes/[id]/increment-views/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma'; // Prisma istemcinizin yolunu doğru şekilde ayarlayın

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const id = params.id;

  try {
    // Rotayı bul ve görüntülenme sayısını 1 artır
    const updatedRoute = await prisma.route.update({
      where: { id },
      data: {
        views: {
          increment: 1
        }
      }
    });

    return NextResponse.json(updatedRoute, { status: 200 });
  } catch (error) {
    console.error('Görüntülenme sayısı güncellenirken hata oluştu:', error);
    return NextResponse.json(
      { error: 'Görüntülenme sayısı güncellenirken hata oluştu' },
      { status: 500 }
    );
  }
}