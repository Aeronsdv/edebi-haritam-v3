import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireBrowserSession } from '@/lib/api-gateway/session';

// Yalnızca rotanın sahibi veya bir yönetici değiştirebilir/silebilir.
async function requireRouteOwner(id: string) {
  const auth = await requireBrowserSession();
  if (auth.error) return { error: auth.error };
  const route = await prisma.route.findUnique({ where: { id }, select: { userId: true } });
  if (!route) {
    return { error: NextResponse.json({ message: 'Rota bulunamadı' }, { status: 404 }) };
  }
  if (route.userId !== auth.session.user.id && !auth.session.user.isAdmin) {
    return { error: NextResponse.json({ message: 'Bu rotayı değiştirme yetkiniz yok.' }, { status: 403 }) };
  }
  return { error: null };
}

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
    const owner = await requireRouteOwner(id);
    if (owner.error) return owner.error;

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
    const owner = await requireRouteOwner(id);
    if (owner.error) return owner.error;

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