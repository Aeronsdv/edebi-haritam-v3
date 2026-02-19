import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Tek rota getir
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    const route = await prisma.route.findUnique({
      where: {
        id: id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        markers: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    if (!route) {
      return NextResponse.json(
        { message: 'Rota bulunamadı' },
        { status: 404 }
      );
    }

    return NextResponse.json(route);
  } catch (error) {
    console.error('Rota getirilirken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Rota getirilirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}

// Rotayı güncelle
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const data = await request.json();
    
    // Gerekli alanların kontrolü
    if (!data.title) {
      return NextResponse.json(
        { message: 'Başlık gereklidir.' },
        { status: 400 }
      );
    }

    const route = await prisma.route.update({
      where: {
        id,
      },
      data: {
        title: data.title,
        description: data.description || '',
        // Markers güncellemesi ayrı bir endpoint'te yapılabilir
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        markers: true,
      },
    });

    return NextResponse.json(route);
  } catch (error) {
    console.error('Rota güncellenirken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Rota güncellenirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}

// Rotayı sil
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.route.delete({
      where: {
        id,
      },
    });

    return NextResponse.json({ message: 'Rota başarıyla silindi.' });
  } catch (error) {
    console.error('Rota silinirken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Rota silinirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}