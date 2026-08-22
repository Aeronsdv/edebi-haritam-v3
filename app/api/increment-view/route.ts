import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { AchievementManager, AchievementEventType } from '@/lib/achievements/manager';
import { awardClubLibraryUserPointsTx, canSeeEntry, getClubAccess, LIBRARY_ENTRY_VIEW_POINTS, type ClubRole } from '@/lib/club-library';
import { canSeeEntry as canSeeCommunityEntry, LIBRARY_ENTRY_VIEW_POINTS as COMMUNITY_LIBRARY_ENTRY_VIEW_POINTS } from '@/lib/community-library';
import { progressDailyTask } from "@/lib/daily-tasks";

type ViewType = 'artist' | 'book' | 'route' | 'collection' | 'libraryEntry' | 'communityLibraryEntry' | 'communityPost' | 'quiz' | 'marker';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, id: rawId }: { type: ViewType; id: string } = body;

    if (!type || !rawId) {
      return NextResponse.json(
        { error: 'Type ve ID parametreleri gerekli' },
        { status: 400 }
      );
    }

    const id = decodeURIComponent(String(rawId).trim());

    // Get current user session if available
    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email;

    // Handle Quiz view check
    if (type === 'quiz') {
      if (!userEmail) {
        const { cookies } = await import('next/headers');
        const cookieStore = await cookies();
        const quizCookie = cookieStore.get('edebi_quiz_completed')?.value;
        const today = new Date().toLocaleDateString('sv-SE');
        if (quizCookie === today) {
          return NextResponse.json(
            { message: 'Bugün zaten quiz çözdünüz', alreadyCompleted: true },
            { status: 200 }
          );
        }
        return NextResponse.json({ success: true, message: 'Quiz çözülebilir', alreadyCompleted: false }, { status: 200 });
      }

      const user = await prisma.user.findUnique({ where: { email: userEmail } });
      if (!user) {
        return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 });
      }

      const today = new Date().toLocaleDateString('sv-SE');
      const dailyTask = await (prisma as any).userDailyTask.findUnique({
        where: {
          userId_taskType_date: {
            userId: user.id,
            taskType: 'QUIZ',
            date: today,
          },
        },
      });

      if (dailyTask && (dailyTask.completed || dailyTask.progress >= 1)) {
        return NextResponse.json(
          { message: 'Bugün zaten quiz çözdünüz', alreadyCompleted: true },
          { status: 200 }
        );
      }

      return NextResponse.json({ success: true, message: 'Quiz çözülebilir', alreadyCompleted: false }, { status: 200 });
    }

    // Get logged-in user if exists
    const user = userEmail ? await prisma.user.findUnique({ where: { email: userEmail } }) : null;

    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

    // GUEST INCREMENT LOGIC (No user session)
    if (!user) {
      let updatedEntity: any = null;

      try {
        switch (type) {
          case 'artist':
            updatedEntity = await prisma.artist.update({
              where: { id },
              data: { views: { increment: 1 } },
            });
            break;
          case 'book':
            updatedEntity = await prisma.book.update({
              where: { id },
              data: { views: { increment: 1 } },
            });
            break;
          case 'route':
            updatedEntity = await prisma.route.update({
              where: { id },
              data: { views: { increment: 1 } },
            });
            break;
          case 'collection':
            updatedEntity = await prisma.collection.update({
              where: { id },
              data: { views: { increment: 1 } },
            });
            break;
          case 'communityPost':
            updatedEntity = await prisma.communityPost.update({
              where: { id },
              data: { views: { increment: 1 } },
            });
            break;
          case 'marker':
            const guestMarker = await prisma.marker.findUnique({
              where: { id },
            });
            if (!guestMarker) {
              return NextResponse.json({ error: 'Mekan bulunamadı' }, { status: 404 });
            }
            return NextResponse.json({
              success: true,
              views: 0,
              message: 'Görüntülenme sayısı güncellendi',
            }, { status: 200 });
        }

        return NextResponse.json({
          success: true,
          views: updatedEntity?.views ?? 0,
          message: 'Görüntülenme sayısı güncellendi',
        }, { status: 200 });
      } catch (e) {
        return NextResponse.json({ error: 'İçerik bulunamadı' }, { status: 404 });
      }
    }

    // LOGGED-IN USER INCREMENT LOGIC
    let existingView = null;
    let updatedEntity: any = null;
    let createViewPromise: any;
    let incrementViewPromise: any;

    switch (type) {
      case 'libraryEntry': {
        const entry = await (prisma as any).clubLibraryEntry.findUnique({
          where: { id },
          include: {
            work: {
              select: {
                clubId: true,
                club: { select: { ownerId: true, vicePresidentId: true } },
              },
            },
          },
        });

        if (!entry) {
          return NextResponse.json({ error: 'Kütüphane içeriği bulunamadı' }, { status: 404 });
        }

        const access = await getClubAccess(entry.work.clubId, user.id);
        if (!access.ok) return access.response;

        if (!canSeeEntry(entry, user.id, access.isManager)) {
          return NextResponse.json({ error: 'Bu içeriği görüntüleme yetkiniz yok' }, { status: 403 });
        }

        existingView = await (prisma as any).clubLibraryEntryView.findFirst({
          where: {
            entryId: id,
            userId: user.id,
            viewedAt: { gte: twentyFourHoursAgo }
          }
        });

        if (existingView) {
          return NextResponse.json({ message: 'Son 24 saat içinde görüntülendi' }, { status: 200 });
        }

        const authorMembership = await prisma.clubMember.findUnique({
          where: { clubId_userId: { clubId: entry.work.clubId, userId: entry.authorId } },
          select: { role: true },
        });
        const authorRole: ClubRole =
          entry.work.club.ownerId === entry.authorId
            ? 'PRESIDENT'
            : entry.work.club.vicePresidentId === entry.authorId
              ? 'VICE_PRESIDENT'
              : ((authorMembership?.role as ClubRole | undefined) || 'MEMBER');

        const updatedEntry = await (prisma as any).$transaction(async (tx: any) => {
          await tx.clubLibraryEntryView.create({
            data: { entryId: id, userId: user.id }
          });

          const updated = await tx.clubLibraryEntry.update({
            where: { id },
            data: { views: { increment: 1 } }
          });

          const pointsAwarded = entry.authorId !== user.id ? LIBRARY_ENTRY_VIEW_POINTS : 0;
          if (pointsAwarded > 0) {
            await awardClubLibraryUserPointsTx(tx, entry.work.clubId, entry.authorId, authorRole, LIBRARY_ENTRY_VIEW_POINTS);
          }

          return { updated, pointsAwarded };
        });

        updatedEntity = { ...updatedEntry.updated, pointsAwarded: updatedEntry.pointsAwarded };
        break;
      }

      case 'communityLibraryEntry': {
        const entry = await (prisma as any).communityLibraryEntry.findUnique({
          where: { id },
          include: { work: { select: { authorId: true } } },
        });

        if (!entry) {
          return NextResponse.json({ error: 'Kütüphane içeriği bulunamadı' }, { status: 404 });
        }

        if (!canSeeCommunityEntry(entry, user.id, user.isAdmin || false)) {
          return NextResponse.json({ error: 'Bu içeriği görüntüleme yetkiniz yok' }, { status: 403 });
        }

        existingView = await (prisma as any).communityLibraryEntryView.findFirst({
          where: {
            entryId: id,
            userId: user.id,
            viewedAt: { gte: twentyFourHoursAgo }
          }
        });

        if (existingView) {
          return NextResponse.json({ message: 'Son 24 saat içinde görüntülendi' }, { status: 200 });
        }

        const updatedEntry = await (prisma as any).$transaction(async (tx: any) => {
          await tx.communityLibraryEntryView.create({
            data: { entryId: id, userId: user.id }
          });

          const updated = await tx.communityLibraryEntry.update({
            where: { id },
            data: { views: { increment: 1 } }
          });

          const pointsAwarded = entry.authorId !== user.id ? COMMUNITY_LIBRARY_ENTRY_VIEW_POINTS : 0;
          if (pointsAwarded > 0) {
            await tx.userStat.upsert({
              where: { id: entry.authorId },
              update: {
                score: { increment: pointsAwarded },
                communityScore: { increment: pointsAwarded },
              },
              create: {
                id: entry.authorId,
                score: pointsAwarded,
                communityScore: pointsAwarded,
              },
            });
          }

          return { updated, pointsAwarded };
        });

        updatedEntity = { ...updatedEntry.updated, pointsAwarded: updatedEntry.pointsAwarded };
        break;
      }

      case 'artist':
        existingView = await prisma.artistView.findFirst({
          where: {
            artistId: id,
            userId: user.id,
            viewedAt: { gte: twentyFourHoursAgo }
          }
        });

        if (existingView) {
          return NextResponse.json({ message: 'Bu yazarı son 24 saat içinde zaten görüntülediniz' }, { status: 200 });
        }

        createViewPromise = prisma.artistView.create({
          data: { artistId: id, userId: user.id }
        });

        incrementViewPromise = prisma.artist.update({
          where: { id },
          data: { views: { increment: 1 } }
        });
        break;

      case 'book':
        existingView = await prisma.bookView.findFirst({
          where: {
            bookId: id,
            userId: user.id,
            viewedAt: { gte: twentyFourHoursAgo }
          }
        });

        if (existingView) {
          return NextResponse.json({ message: 'Bu eseri son 24 saat içinde zaten görüntülediniz' }, { status: 200 });
        }

        createViewPromise = prisma.bookView.create({
          data: { bookId: id, userId: user.id }
        });

        incrementViewPromise = prisma.book.update({
          where: { id },
          data: { views: { increment: 1 } }
        });
        break;

      case 'route':
        existingView = await prisma.routeView.findFirst({
          where: {
            routeId: id,
            userId: user.id,
            viewedAt: { gte: twentyFourHoursAgo }
          }
        });

        if (existingView) {
          return NextResponse.json({ message: 'Bu rotayı son 24 saat içinde zaten görüntülediniz' }, { status: 200 });
        }

        createViewPromise = prisma.routeView.create({
          data: { routeId: id, userId: user.id }
        });

        incrementViewPromise = prisma.route.update({
          where: { id },
          data: { views: { increment: 1 } }
        });
        break;

      case 'collection':
        existingView = await prisma.collectionView.findFirst({
          where: {
            collectionId: id,
            userId: user.id,
            viewedAt: { gte: twentyFourHoursAgo }
          }
        });

        if (existingView) {
          return NextResponse.json({ message: 'Bu koleksiyonu son 24 saat içinde zaten görüntülediniz' }, { status: 200 });
        }

        createViewPromise = prisma.collectionView.create({
          data: { collectionId: id, userId: user.id }
        });

        incrementViewPromise = prisma.collection.update({
          where: { id },
          data: { views: { increment: 1 } }
        });
        break;

      case 'communityPost':
        existingView = await (prisma as any).userCommunityInteraction.findFirst({
          where: {
            postId: id,
            userId: user.id,
            type: 'VIEW',
            createdAt: { gte: twentyFourHoursAgo }
          }
        });

        if (existingView) {
          return NextResponse.json({ message: 'Bu gönderiyi son 24 saat içinde zaten görüntülediniz' }, { status: 200 });
        }

        createViewPromise = (prisma as any).userCommunityInteraction.create({
          data: { postId: id, userId: user.id, type: 'VIEW' }
        });

        incrementViewPromise = prisma.communityPost.update({
          where: { id },
          data: { views: { increment: 1 } }
        });
        break;

      case 'marker': {
        const marker = await prisma.marker.findUnique({
          where: { id },
        });

        if (!marker) {
          return NextResponse.json({ error: 'Mekan bulunamadı' }, { status: 404 });
        }

        if (marker.artistId) {
          existingView = await prisma.artistView.findFirst({
            where: {
              artistId: marker.artistId,
              userId: user.id,
              viewedAt: { gte: twentyFourHoursAgo }
            }
          });

          if (!existingView) {
            createViewPromise = prisma.artistView.create({
              data: { artistId: marker.artistId, userId: user.id }
            });

            incrementViewPromise = prisma.artist.update({
              where: { id: marker.artistId },
              data: { views: { increment: 1 } }
            });
          }
        }
        break;
      }

      default:
        return NextResponse.json(
          { error: 'Geçersiz tip' },
          { status: 400 }
        );
    }

    // Execute view creation and increment in transaction if both promises exist
    if (createViewPromise && incrementViewPromise) {
      const [, entity] = await prisma.$transaction([
        createViewPromise,
        incrementViewPromise
      ]);
      updatedEntity = entity;
    }

    // Track achievement
    let achievementEventType: AchievementEventType | null = null;
    switch (type) {
      case 'artist':
      case 'marker':
        achievementEventType = 'VIEW_ARTIST';
        break;
      case 'book':
        achievementEventType = 'VIEW_BOOK';
        break;
      case 'route':
        achievementEventType = 'VIEW_ROUTE';
        break;
      case 'collection':
        achievementEventType = 'VIEW_COLLECTION';
        break;
      case 'libraryEntry':
      case 'communityLibraryEntry':
        achievementEventType = 'READ_LIBRARY_ENTRY';
        break;
    }

    let unlockedAchievements: any[] = [];
    if (achievementEventType) {
      unlockedAchievements = await AchievementManager.trackEvent(user.id, achievementEventType);
    }
    // Also track SPECIAL for time/date based achievements like NIGHT_OWL
    try {
      const specialUnlocked = await AchievementManager.trackEvent(user.id, 'SPECIAL');
      if (specialUnlocked && specialUnlocked.length > 0) {
        unlockedAchievements = [...unlockedAchievements, ...specialUnlocked];
      }
    } catch {
      // ignore
    }

    const rawType = type as string;
    if (rawType === 'artist' || rawType === 'book') {
      try {
        await progressDailyTask(user.id, "EXPLORE");
      } catch (err) {
        console.error("Error progressing daily task EXPLORE:", err);
      }
    } else if (rawType === 'route' || rawType === 'marker') {
      try {
        await progressDailyTask(user.id, "MAP_EXPLORE");
      } catch (err) {
        console.error("Error progressing daily task MAP_EXPLORE:", err);
      }
    } else if (
      rawType === 'club_library_entry' ||
      rawType === 'community_library_entry' ||
      rawType === 'libraryEntry' ||
      rawType === 'communityLibraryEntry'
    ) {
      try {
        await progressDailyTask(user.id, "READ_ENTRY");
      } catch (err) {
        console.error("Error progressing daily task READ_ENTRY:", err);
      }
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
