import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { AchievementManager, AchievementEventType } from '@/lib/achievements/manager';

type ViewType = 'artist' | 'book' | 'route' | 'collection';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, id }: { type: ViewType; id: string } = body;

    if (!type || !id) {
      return NextResponse.json(
        { error: 'Type ve ID parametreleri gerekli' },
        { status: 400 }
      );
    }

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

    // Check if user has already viewed this content today (last 24 hours)
    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

    let existingView = null;
    let createViewPromise;
    let incrementViewPromise;

    switch (type) {
      case 'artist':
        existingView = await prisma.artistView.findFirst({
          where: {
            artistId: id,
            userId: user.id,
            viewedAt: {
              gte: twentyFourHoursAgo
            }
          }
        });

        if (existingView) {
          return NextResponse.json(
            { message: 'Bu yazarı son 24 saat içinde zaten görüntülediniz' },
            { status: 200 }
          );
        }

        createViewPromise = prisma.artistView.create({
          data: {
            artistId: id,
            userId: user.id
          }
        });

        incrementViewPromise = prisma.artist.update({
          where: { id },
          data: {
            views: {
              increment: 1
            }
          }
        });
        break;

      case 'book':
        existingView = await prisma.bookView.findFirst({
          where: {
            bookId: id,
            userId: user.id,
            viewedAt: {
              gte: twentyFourHoursAgo
            }
          }
        });

        if (existingView) {
          return NextResponse.json(
            { message: 'Bu eseri son 24 saat içinde zaten görüntülediniz' },
            { status: 200 }
          );
        }

        createViewPromise = prisma.bookView.create({
          data: {
            bookId: id,
            userId: user.id
          }
        });

        incrementViewPromise = prisma.book.update({
          where: { id },
          data: {
            views: {
              increment: 1
            }
          }
        });
        break;

      case 'route':
        existingView = await prisma.routeView.findFirst({
          where: {
            routeId: id,
            userId: user.id,
            viewedAt: {
              gte: twentyFourHoursAgo
            }
          }
        });

        if (existingView) {
          return NextResponse.json(
            { message: 'Bu rotayı son 24 saat içinde zaten görüntülediniz' },
            { status: 200 }
          );
        }

        createViewPromise = prisma.routeView.create({
          data: {
            routeId: id,
            userId: user.id
          }
        });

        incrementViewPromise = prisma.route.update({
          where: { id },
          data: {
            views: {
              increment: 1
            }
          }
        });
        break;

      case 'collection':
        existingView = await prisma.collectionView.findFirst({
          where: {
            collectionId: id,
            userId: user.id,
            viewedAt: {
              gte: twentyFourHoursAgo
            }
          }
        });

        if (existingView) {
          return NextResponse.json(
            { message: 'Bu koleksiyonu son 24 saat içinde zaten görüntülediniz' },
            { status: 200 }
          );
        }

        createViewPromise = prisma.collectionView.create({
          data: {
            collectionId: id,
            userId: user.id
          }
        });

        incrementViewPromise = prisma.collection.update({
          where: { id },
          data: {
            views: {
              increment: 1
            }
          }
        });
        break;

      default:
        return NextResponse.json(
          { error: 'Geçersiz tip. artist, book, route veya collection olmalı' },
          { status: 400 }
        );
    }

    // Create view record and increment count in a transaction
    const [, updatedEntity] = await prisma.$transaction([
      createViewPromise,
      incrementViewPromise
    ]);

    // Track achievement
    let achievementEventType: AchievementEventType | null = null;
    switch (type) {
      case 'artist': achievementEventType = 'VIEW_ARTIST'; break;
      case 'book': achievementEventType = 'VIEW_BOOK'; break;
      case 'route': achievementEventType = 'VIEW_ROUTE'; break;
      case 'collection': achievementEventType = 'VIEW_COLLECTION'; break;
    }

    let unlockedAchievements: any[] = [];
    if (achievementEventType) {
      unlockedAchievements = await AchievementManager.trackEvent(user.id, achievementEventType);
    }

    return NextResponse.json({ 
      ...updatedEntity, 
      unlockedAchievements 
    }, { status: 200 });
  } catch (error) {
    console.error('Görüntülenme sayısı güncellenirken hata oluştu:', error);
    return NextResponse.json(
      { error: 'Görüntülenme sayısı güncellenirken hata oluştu' },
      { status: 500 }
    );
  }
}
