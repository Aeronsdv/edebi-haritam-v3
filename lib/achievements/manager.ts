import { prisma } from '@/lib/prisma';
import { Achievement, UserStat, NotificationType } from '@prisma/client';

export type AchievementEventType =
  | 'VIEW_ARTIST'
  | 'VIEW_BOOK'
  | 'VIEW_ROUTE'
  | 'VIEW_COLLECTION'
  | 'CREATE_ROUTE'
  | 'CREATE_COLLECTION'
  | 'CREATE_POST'
  | 'CREATE_COMMENT'
  | 'LIKE_POST'
  | 'RECEIVE_LIKE'
  | 'CREATE_CLUB'
  | 'JOIN_CLUB'
  | 'JOIN_EVENT'
  | 'PUBLISH_LIBRARY_WORK'
  | 'PUBLISH_LIBRARY_ENTRY'
  | 'READ_LIBRARY_ENTRY'
  | 'CLAIM_CHEST'
  | 'QUIZ_COMPLETE'
  | 'QUIZ_PERFECT'
  | 'PROFILE_COMPLETE'
  | 'THEME_DARK'
  | 'LOST_PAGE_404'
  | 'LOGIN_STREAK'
  | 'SPECIAL';

export interface AchievementCriteria {
  type: AchievementEventType;
  count?: number;
  id?: string;
  meta?: Record<string, any>;
}

export class AchievementManager {

  static async trackEvent(userId: string, eventType: AchievementEventType, data?: any): Promise<Achievement[]> {
    if (!userId) return [];
    try {
      // 1. Update User Stats (for stats-tracked counters)
      const stats = await this.updateUserStats(userId, eventType);
      // 2. Check for new achievements
      const unlockedAchievements = await this.checkAchievements(userId, stats, eventType, data);

      return unlockedAchievements;
    } catch (error) {
      console.error('Error tracking achievement event:', error);
      return [];
    }
  }

  private static async updateUserStats(userId: string, eventType: AchievementEventType): Promise<UserStat> {
    let updateData: any = {};

    switch (eventType) {
      case 'VIEW_ARTIST':
        updateData = { viewedArtists: { increment: 1 } };
        break;
      case 'VIEW_BOOK':
        updateData = { viewedBooks: { increment: 1 } };
        break;
      case 'VIEW_ROUTE':
        updateData = { viewedRoutes: { increment: 1 } };
        break;
      case 'VIEW_COLLECTION':
        updateData = { viewedCollections: { increment: 1 } };
        break;
      case 'CREATE_ROUTE':
        updateData = { createdRoutes: { increment: 1 } };
        break;
      case 'CREATE_COLLECTION':
        updateData = { createdCollections: { increment: 1 } };
        break;
    }

    // Special handling for LOGIN_STREAK
    if (eventType === 'LOGIN_STREAK') {
      const currentStats = await prisma.userStat.findUnique({ where: { id: userId } });
      const now = new Date();

      // Türkiye saati (UTC+3) ile gün kontrolü
      const TRT_OFFSET = 3 * 60 * 60 * 1000;
      const getDayId = (d: Date) => Math.floor((d.getTime() + TRT_OFFSET) / (1000 * 60 * 60 * 24));

      const currentDayId = getDayId(now);
      let newStreak = 1;

      if (currentStats?.lastLoginDate) {
        const lastLoginDayId = getDayId(new Date(currentStats.lastLoginDate));
        const diffDays = currentDayId - lastLoginDayId;

        if (diffDays <= 0) {
          // Aynı gün içinde tekrar giriş -> Seri değişmez
          newStreak = currentStats.loginStreak || 1;
        } else if (diffDays === 1) {
          // Ertesi gün giriş -> Seri artar
          newStreak = (currentStats.loginStreak || 0) + 1;
        } else {
          // Gün atlanmış -> Seri sıfırlanır (1'den başlar)
          newStreak = 1;
        }
      }

      updateData = {
        loginStreak: newStreak,
        lastLoginDate: now
      };
    }

    const createData: any = { id: userId };

    for (const [key, value] of Object.entries(updateData)) {
      if (value && typeof value === 'object' && 'increment' in value) {
        createData[key] = (value as any).increment;
      } else {
        createData[key] = value;
      }
    }

    // Ensure UserStat exists
    const stats = await prisma.userStat.upsert({
      where: { id: userId },
      create: createData,
      update: updateData,
    });

    return stats;
  }

  private static async checkAchievements(
    userId: string,
    stats: UserStat,
    eventType: AchievementEventType,
    eventData?: any
  ): Promise<Achievement[]> {
    // Fetch all achievements from DB
    const allAchievements = await prisma.achievement.findMany();

    // Filter achievements matching this event type
    const relevantAchievements = allAchievements.filter(ach => {
      const criteria = ach.criteria as unknown as AchievementCriteria;
      return criteria && criteria.type === eventType;
    });

    if (relevantAchievements.length === 0) return [];

    // Get already unlocked achievements
    const userAchievements = await prisma.userAchievement.findMany({
      where: { userId },
      select: { achievementId: true }
    });
    const unlockedIds = new Set(userAchievements.map(ua => ua.achievementId));

    const newlyUnlocked: Achievement[] = [];

    for (const achievement of relevantAchievements) {
      if (unlockedIds.has(achievement.id)) continue;

      const criteria = achievement.criteria as unknown as AchievementCriteria;
      const count = criteria.count || 1;
      let isUnlocked = false;

      switch (criteria.type) {
        case 'VIEW_ARTIST':
          if (stats.viewedArtists >= count) isUnlocked = true;
          break;
        case 'VIEW_BOOK':
          if (stats.viewedBooks >= count) isUnlocked = true;
          break;
        case 'VIEW_ROUTE':
          if (stats.viewedRoutes >= count) isUnlocked = true;
          break;
        case 'VIEW_COLLECTION':
          if (stats.viewedCollections >= count) isUnlocked = true;
          break;
        case 'CREATE_ROUTE':
          if (stats.createdRoutes >= count) isUnlocked = true;
          break;
        case 'CREATE_COLLECTION':
          if (stats.createdCollections >= count) isUnlocked = true;
          break;
        case 'LOGIN_STREAK':
          if (stats.loginStreak >= count) isUnlocked = true;
          break;

        case 'CREATE_POST': {
          const postCount = await prisma.communityPost.count({ where: { authorId: userId } });
          if (postCount >= count) isUnlocked = true;
          break;
        }

        case 'CREATE_COMMENT': {
          const commentCount = await prisma.communityPostComment.count({ where: { authorId: userId } });
          if (commentCount >= count) isUnlocked = true;
          break;
        }

        case 'RECEIVE_LIKE': {
          const maxLikesPost = await prisma.communityPost.findFirst({
            where: { authorId: userId },
            include: { _count: { select: { likes: true } } },
            orderBy: { likes: { _count: 'desc' } }
          });
          if (maxLikesPost && maxLikesPost._count.likes >= count) {
            isUnlocked = true;
          }
          break;
        }

        case 'CREATE_CLUB': {
          const [clubCount, requestCount] = await Promise.all([
            prisma.club.count({ where: { ownerId: userId } }),
            prisma.clubRequest.count({ where: { userId } }),
          ]);
          if (clubCount + requestCount >= count) isUnlocked = true;
          break;
        }

        case 'JOIN_CLUB': {
          const [membershipCount, ownedClubCount] = await Promise.all([
            prisma.clubMember.count({ where: { userId } }),
            prisma.club.count({ where: { ownerId: userId } }),
          ]);
          if (membershipCount + ownedClubCount >= count) isUnlocked = true;
          break;
        }

        case 'JOIN_EVENT': {
          const [commJoins, clubJoins] = await Promise.all([
            prisma.communityEventParticipant.count({ where: { userId } }),
            prisma.clubEventParticipant.count({ where: { userId } })
          ]);
          if (commJoins + clubJoins >= count) isUnlocked = true;
          break;
        }

        case 'PUBLISH_LIBRARY_WORK': {
          const [commWorks, clubWorks] = await Promise.all([
            prisma.communityLibraryWork.count({ where: { authorId: userId } }),
            prisma.clubLibraryWork.count({ where: { authorId: userId } })
          ]);
          if (commWorks + clubWorks >= count) isUnlocked = true;
          break;
        }

        case 'PUBLISH_LIBRARY_ENTRY': {
          const [commEntries, clubEntries] = await Promise.all([
            prisma.communityLibraryEntry.count({ where: { authorId: userId } }),
            prisma.clubLibraryEntry.count({ where: { authorId: userId } })
          ]);
          if (commEntries + clubEntries >= count) isUnlocked = true;
          break;
        }

        case 'READ_LIBRARY_ENTRY': {
          const [commViews, clubViews] = await Promise.all([
            prisma.communityLibraryEntryView.count({ where: { userId } }),
            prisma.clubLibraryEntryView.count({ where: { userId } })
          ]);
          if (commViews + clubViews >= count) isUnlocked = true;
          break;
        }

        case 'CLAIM_CHEST': {
          const chestCount = await prisma.dailyChestClaim.count({ where: { userId } });
          if (chestCount >= count) isUnlocked = true;
          break;
        }

        case 'QUIZ_COMPLETE': {
          if (eventData?.count && eventData.count >= count) {
            isUnlocked = true;
          } else {
            isUnlocked = true;
          }
          break;
        }

        case 'QUIZ_PERFECT': {
          if (eventData?.perfect || eventData?.score === 100 || eventData?.isFull) {
            isUnlocked = true;
          }
          break;
        }

        case 'LOST_PAGE_404': {
          isUnlocked = true;
          break;
        }

        case 'THEME_DARK': {
          isUnlocked = true;
          break;
        }

        case 'PROFILE_COMPLETE': {
          const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { bio: true, banner: true, image: true, name: true }
          });
          if (
            user?.bio && user.bio.trim().length > 0 &&
            user?.banner && user.banner.trim().length > 0 &&
            (user?.image || user?.name)
          ) {
            isUnlocked = true;
          }
          break;
        }

        case 'SPECIAL': {
          const specialId = criteria.id?.toUpperCase();
          const now = new Date();

          if (specialId === 'BETA_TESTER') {
            const user = await prisma.user.findUnique({ where: { id: userId } });
            if (user && user.createdAt < new Date('2026-06-01')) {
              isUnlocked = true;
            }
          } else if (specialId === 'WORLD_POETRY_DAY') {
            // March 21 (Month is 0-indexed: 2 is March)
            if (now.getMonth() === 2 && now.getDate() === 21) {
              isUnlocked = true;
            }
          } else if (specialId === 'NIGHT_OWL') {
            // Between 00:00 and 05:00 in TRT (UTC+3)
            const trtHour = (now.getUTCHours() + 3) % 24;
            if (trtHour >= 0 && trtHour < 5) {
              isUnlocked = true;
            }
          } else if (specialId === 'LOST_PAGE_404' && eventData?.trigger === 'LOST_PAGE_404') {
            isUnlocked = true;
          }
          break;
        }
      }

      if (isUnlocked) {
        await this.unlockAchievement(userId, achievement);
        newlyUnlocked.push(achievement);
      }
    }

    return newlyUnlocked;
  }

  /**
   * Unlocks an achievement for a user, updates their score and sends a notification.
   */
  static async unlockAchievement(userId: string, achievement: Achievement) {
    const existing = await prisma.userAchievement.findUnique({
      where: {
        userId_achievementId: {
          userId,
          achievementId: achievement.id
        }
      }
    });

    if (existing) return;

    await prisma.$transaction([
      prisma.userAchievement.create({
        data: {
          userId,
          achievementId: achievement.id
        }
      }),
      prisma.userStat.upsert({
        where: { id: userId },
        create: {
          id: userId,
          achievementScore: achievement.points
        },
        update: {
          achievementScore: { increment: achievement.points }
        }
      }),
      prisma.notification.create({
        data: {
          userId,
          type: 'ACHIEVEMENT_UNLOCKED',
          title: 'Yeni Başarım Kazanıldı! 🏆',
          message: `Tebrikler! "${achievement.name}" başarımını kazandınız (+${achievement.points} XP).`,
          url: `/kullanicilar/${userId}?tab=achievements`
        }
      })
    ]);
  }

  /**
   * Admin tool: Manually grants an achievement to a specific user (Airdrop)
   */
  static async grantAchievement(userId: string, achievementId: string, customMessage?: string): Promise<{ success: boolean; message: string; achievement?: Achievement }> {
    const achievement = await prisma.achievement.findUnique({
      where: { id: achievementId }
    });

    if (!achievement) {
      return { success: false, message: 'Başarım bulunamadı.' };
    }

    const existing = await prisma.userAchievement.findUnique({
      where: {
        userId_achievementId: {
          userId,
          achievementId
        }
      }
    });

    if (existing) {
      return { success: false, message: 'Kullanıcı bu başarıma zaten sahip.', achievement };
    }

    await prisma.$transaction([
      prisma.userAchievement.create({
        data: {
          userId,
          achievementId
        }
      }),
      prisma.userStat.upsert({
        where: { id: userId },
        create: {
          id: userId,
          achievementScore: achievement.points
        },
        update: {
          achievementScore: { increment: achievement.points }
        }
      }),
      prisma.notification.create({
        data: {
          userId,
          type: 'ACHIEVEMENT_UNLOCKED',
          title: 'Özel Başarım Tanımlandı! 👑',
          message: customMessage || `Tebrikler! Yönetici tarafından "${achievement.name}" başarımı profilinize eklendi (+${achievement.points} XP).`,
          url: `/kullanicilar/${userId}?tab=achievements`
        }
      })
    ]);

    return { success: true, message: `"${achievement.name}" başarımı kullanıcıya başarıyla verildi.`, achievement };
  }

  /**
   * Admin tool: Manually grants multiple achievements to multiple users at once (Bulk Airdrop)
   */
  static async bulkGrantAchievements(
    userIds: string[],
    achievementIds: string[],
    customMessage?: string
  ): Promise<{
    success: boolean;
    totalAssigned: number;
    skippedCount: number;
    usersCount: number;
    achievementsCount: number;
    message: string;
  }> {
    if (!userIds || userIds.length === 0) {
      return { success: false, totalAssigned: 0, skippedCount: 0, usersCount: 0, achievementsCount: 0, message: 'En az bir kullanıcı seçilmelidir.' };
    }
    if (!achievementIds || achievementIds.length === 0) {
      return { success: false, totalAssigned: 0, skippedCount: 0, usersCount: 0, achievementsCount: 0, message: 'En az bir başarım seçilmelidir.' };
    }

    const achievements = await prisma.achievement.findMany({
      where: { id: { in: achievementIds } },
    });

    if (achievements.length === 0) {
      return { success: false, totalAssigned: 0, skippedCount: 0, usersCount: 0, achievementsCount: 0, message: 'Seçilen başarımlar bulunamadı.' };
    }

    const achievementMap = new Map(achievements.map((a) => [a.id, a]));

    const existingUserAchievements = await prisma.userAchievement.findMany({
      where: {
        userId: { in: userIds },
        achievementId: { in: achievementIds },
      },
      select: {
        userId: true,
        achievementId: true,
      },
    });

    const existingSet = new Set(
      existingUserAchievements.map((ua) => `${ua.userId}_${ua.achievementId}`)
    );

    const userAchievementsToCreate: { userId: string; achievementId: string }[] = [];
    const notificationsToCreate: {
      userId: string;
      type: NotificationType;
      title: string;
      message: string;
      url: string;
    }[] = [];
    const pointsGainedByUser: Record<string, number> = {};

    let totalAssigned = 0;
    let skippedCount = 0;

    for (const uId of userIds) {
      for (const aId of achievementIds) {
        const key = `${uId}_${aId}`;
        const ach = achievementMap.get(aId);
        if (!ach) continue;

        if (existingSet.has(key)) {
          skippedCount++;
        } else {
          totalAssigned++;
          userAchievementsToCreate.push({
            userId: uId,
            achievementId: aId,
          });

          pointsGainedByUser[uId] = (pointsGainedByUser[uId] || 0) + ach.points;

          notificationsToCreate.push({
            userId: uId,
            type: NotificationType.ACHIEVEMENT_UNLOCKED,
            title: 'Özel Başarım Tanımlandı! 👑',
            message:
              customMessage ||
              `Tebrikler! Yönetici tarafından "${ach.name}" başarımı profilinize eklendi (+${ach.points} XP).`,
            url: `/kullanicilar/${uId}?tab=achievements`,
          });
        }
      }
    }

    if (totalAssigned === 0) {
      return {
        success: true,
        totalAssigned: 0,
        skippedCount,
        usersCount: userIds.length,
        achievementsCount: achievementIds.length,
        message: 'Seçilen kullanıcılar bu başarımlara zaten sahip.',
      };
    }

    const transactionOperations: any[] = [];

    // 1. Bulk insert user achievements
    if (userAchievementsToCreate.length > 0) {
      transactionOperations.push(
        prisma.userAchievement.createMany({
          data: userAchievementsToCreate,
        })
      );
    }

    // 2. Increment score for affected users
    for (const [uId, points] of Object.entries(pointsGainedByUser)) {
      transactionOperations.push(
        prisma.userStat.upsert({
          where: { id: uId },
          create: {
            id: uId,
            achievementScore: points,
          },
          update: {
            achievementScore: { increment: points },
          },
        })
      );
    }

    // 3. Create notifications
    if (notificationsToCreate.length > 0) {
      transactionOperations.push(
        prisma.notification.createMany({
          data: notificationsToCreate,
        })
      );
    }

    await prisma.$transaction(transactionOperations);

    return {
      success: true,
      totalAssigned,
      skippedCount,
      usersCount: userIds.length,
      achievementsCount: achievementIds.length,
      message: `${userIds.length} kullanıcıya ${achievements.length} başarım tanımlandı (${totalAssigned} yeni atama, ${skippedCount} zaten mevcuttu).`,
    };
  }
}
