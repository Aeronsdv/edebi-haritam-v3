import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Oturum açmanız gerekiyor' },
        { status: 401 }
      );
    }

    // Kullanıcı sadece kendi profilini düzenleyebilir veya admin olmalı
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isAdmin: true }
    });

    if (session.user.id !== id && !currentUser?.isAdmin) {
      return NextResponse.json(
        { error: 'Bu profili düzenleme yetkiniz yok' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, bio } = body;

    // Validation
    if (name && name.length > 100) {
      return NextResponse.json(
        { error: 'İsim en fazla 100 karakter olabilir' },
        { status: 400 }
      );
    }

    if (bio && bio.length > 500) {
      return NextResponse.json(
        { error: 'Biyografi en fazla 500 karakter olabilir' },
        { status: 400 }
      );
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: id },
      data: {
        name: name || null,
        bio: bio || null
      },
      select: {
        id: true,
        name: true,
        bio: true,
        image: true,
        createdAt: true
      }
    });

    // Track achievement for complete profile
    try {
      const { AchievementManager } = await import('@/lib/achievements/manager');
      await AchievementManager.trackEvent(id, 'PROFILE_COMPLETE');
    } catch {
      // ignore
    }

    return NextResponse.json({
      success: true,
      data: updatedUser
    });

  } catch (error) {
    console.error('Kullanıcı güncelleme hatası:', error);
    return NextResponse.json(
      { error: 'Profil güncellenirken bir hata oluştu' },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    const user = await prisma.user.findUnique({
      where: { id: id },
      select: {
        id: true,
        name: true,
        bio: true,
        image: true,
        isAdmin: true,
        createdAt: true,
        userStats: {
          select: {
            score: true,
            communityScore: true
          }
        },
        _count: {
          select: {
            routes: true,
            collections: true,
            artistEdits: true,
            bookEdits: true
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Kullanıcı bulunamadı' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('Kullanıcı getirme hatası:', error);
    return NextResponse.json(
      { error: 'Kullanıcı bilgileri alınırken bir hata oluştu' },
      { status: 500 }
    );
  }
}
