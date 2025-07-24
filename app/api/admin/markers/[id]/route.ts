import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// Marker sil
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    const user = await prisma.user.findUnique({
      where: { id: session?.user?.id },
      select: { isAdmin: true },
    });

    if (!session || !user?.isAdmin) {
      return NextResponse.json(
        { message: 'Bu işlem için admin yetkisine sahip olmanız gerekiyor.' },
        { status: 403 }
      );
    }

    const markerId = params.id;

    if (!markerId) {
      return NextResponse.json(
        { message: 'Marker ID gereklidir.' },
        { status: 400 }
      );
    }

    // Marker'ı sil
    await prisma.marker.delete({
      where: { id: markerId },
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Marker başarıyla silindi.' 
    });
  } catch (error) {
    console.error('Marker silinirken hata oluştu:', error);
    return NextResponse.json(
      { message: 'Marker silinirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
