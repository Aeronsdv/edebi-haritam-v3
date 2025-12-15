import { prisma } from '@/lib/prisma';
import { Achievement, UserStat } from '@prisma/client';

export type AchievementEventType = 
  | 'VIEW_ARTIST' 
  | 'VIEW_BOOK' 
  | 'VIEW_ROUTE' 
  | 'VIEW_COLLECTION'
  | 'CREATE_ROUTE'
  | 'CREATE_COLLECTION'
  | 'LOGIN_STREAK'
  | 'SPECIAL';

interface AchievementCriteria {
  type: AchievementEventType;
  count?: number;
  id?: string;
}

export class AchievementManager {
  
  static async trackEvent(userId: string, eventType: AchievementEventType, data?: any) {
    try {
      // 1. Update User Stats
      const stats = await this.updateUserStats(userId, eventType);
      // 2. Check for new achievements
      const unlockedAchievements = await this.checkAchievements(userId, stats, eventType);
      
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
      // Add other cases as needed
    }

    // Special handling for LOGIN_STREAK
    if (eventType === 'LOGIN_STREAK') {
      const currentStats = await prisma.userStat.findUnique({ where: { id: userId } });
      const now = new Date();
      
      // Türkiye saati (UTC+3) ile gün kontrolü
      // Her gün 00:00'da yeni gün başlar. 24 saat bekleme kuralı yoktur.
      const TRT_OFFSET = 3 * 60 * 60 * 1000;
      const getDayId = (d: Date) => Math.floor((d.getTime() + TRT_OFFSET) / (1000 * 60 * 60 * 24));
      
      const currentDayId = getDayId(now);
      let newStreak = 1;

      if (currentStats?.lastLoginDate) {
        const lastLoginDayId = getDayId(new Date(currentStats.lastLoginDate));
        const diffDays = currentDayId - lastLoginDayId;

        if (diffDays <= 0) {
          // Aynı gün içinde tekrar giriş (veya saat hatası) -> Seri değişmez
          newStreak = currentStats.loginStreak;
        } else if (diffDays === 1) {
          // Ertesi gün giriş -> Seri artar
          newStreak = currentStats.loginStreak + 1;
        } else {
          // Gün atlanmış -> Seri sıfırlanır (1'den başlar)
          newStreak = 1;
        }
      }

      // Her durumda son giriş tarihini ve seriyi güncelle
      // Böylece "Son Görülme" bilgisi de güncel kalır
      updateData = {
        loginStreak: newStreak,
        lastLoginDate: now
      };
    }

    // Prepare createData based on updateData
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

  private static async checkAchievements(userId: string, stats: UserStat, eventType: AchievementEventType): Promise<Achievement[]> {
    // Get all achievements for this category/type that the user hasn't unlocked yet
    // Note: This is a simplified check. Ideally we filter by category/criteria type in DB query if possible, 
    // but since criteria is JSON, we might need to fetch relevant ones.
    
    // Fetch all achievements (cached ideally, but for now direct DB)
    // Optimization: Only fetch achievements that match the event type in their criteria
    // Since criteria is JSON, we can't easily filter in Prisma SQLite without raw query or fetching all.
    // We'll fetch all active achievements and filter in memory.
    const allAchievements = await prisma.achievement.findMany({
      where: {
        isHidden: false, // Or include hidden ones if we want to support hidden achievements
      }
    });

    // Filter achievements relevant to this event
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
      let isUnlocked = false;

      switch (criteria.type) {
        case 'VIEW_ARTIST':
          if (stats.viewedArtists >= (criteria.count || 0)) isUnlocked = true;
          break;
        case 'VIEW_BOOK':
          if (stats.viewedBooks >= (criteria.count || 0)) isUnlocked = true;
          break;
        case 'VIEW_ROUTE':
          if (stats.viewedRoutes >= (criteria.count || 0)) isUnlocked = true;
          break;
        case 'VIEW_COLLECTION':
          if (stats.viewedCollections >= (criteria.count || 0)) isUnlocked = true;
          break;
        case 'CREATE_ROUTE':
          if (stats.createdRoutes >= (criteria.count || 0)) isUnlocked = true;
          break;
        case 'CREATE_COLLECTION':
          if (stats.createdCollections >= (criteria.count || 0)) isUnlocked = true;
          break;
        case 'LOGIN_STREAK':
          if (stats.loginStreak >= (criteria.count || 0)) isUnlocked = true;
          break;
        case 'SPECIAL':
          if (criteria.id === 'BETA_TESTER') {
            // Beta tester logic: Check if user created before a specific date (e.g. 2026-01-01)
            // or just award it if the event is triggered manually for beta testers.
            // For now, let's assume if this event is triggered with SPECIAL type, we check the ID.
            // We can also check user creation date here if needed.
            const user = await prisma.user.findUnique({ where: { id: userId } });
            if (user) {
               // Example: Beta period ends at 2026-01-01
               const betaEndDate = new Date('2026-01-01');
               if (user.createdAt < betaEndDate) {
                 isUnlocked = true;
               }
            }
          }
          break;
        // Add other checks
      }

      if (isUnlocked) {
        await this.unlockAchievement(userId, achievement);
        newlyUnlocked.push(achievement);
      }
    }

    return newlyUnlocked;
  }

  private static async unlockAchievement(userId: string, achievement: Achievement) {
    await prisma.$transaction([
      prisma.userAchievement.create({
        data: {
          userId,
          achievementId: achievement.id
        }
      }),
      prisma.userStat.update({
        where: { id: userId },
        data: {
          score: { increment: achievement.points },
          achievementScore: { increment: achievement.points }
        }
      }),
      prisma.notification.create({
        data: {
          userId,
          type: 'ACHIEVEMENT_UNLOCKED',
          title: 'Yeni Başarım Kazanıldı!',
          message: `Tebrikler! "${achievement.name}" başarımını kazandınız.`,
          url: `/kullanicilar/${userId}?tab=achievements`
        }
      })
    ]);
  }
}
