import { prisma } from "@/lib/prisma";
import { AchievementManager } from "@/lib/achievements/manager";

export const TASK_TITLE_FALLBACKS: Record<
  string,
  {
    title: string;
    description: string;
    actionUrl: string;
    actionLabel: string;
    icon: string;
    category: string;
    points: number;
    target: number;
    isPinned: boolean;
  }
> = {
  LOGIN: {
    title: "Günlük Giriş Yap",
    description: "Topluluk merkezini ziyaret et ve günün enerjisini topla.",
    actionUrl: "/topluluk",
    actionLabel: "Giriş Yapıldı",
    icon: "Sparkles",
    category: "COMMUNITY",
    points: 10,
    target: 1,
    isPinned: true,
  },
  QUIZ: {
    title: "Günlük Edebi Quiz",
    description: "AI üretimli 5 soruluk edebi quizi çöz ve bilgini sına.",
    actionUrl: "/quiz",
    actionLabel: "Quize Başla",
    icon: "GraduationCap",
    category: "QUIZ",
    points: 50,
    target: 1,
    isPinned: true,
  },
  POST: {
    title: "Toplulukta Gönderi Paylaş",
    description: "Topluluk akışında yeni bir edebi düşünce veya alıntı paylaş.",
    actionUrl: "/topluluk",
    actionLabel: "Gönderi Yaz",
    icon: "MessageSquare",
    category: "COMMUNITY",
    points: 25,
    target: 1,
    isPinned: false,
  },
  COMMENT: {
    title: "Toplulukta Yorum Yap",
    description: "Topluluktaki okurların gönderilerine 2 yapıcı yorum bırak.",
    actionUrl: "/topluluk",
    actionLabel: "Yorum Yap",
    icon: "MessageCircle",
    category: "COMMUNITY",
    points: 20,
    target: 2,
    isPinned: false,
  },
  LIKE: {
    title: "Gönderileri Beğen",
    description: "Topluluktaki 3 gönderiyi beğenerek okurları destekle.",
    actionUrl: "/topluluk",
    actionLabel: "Akışı İncele",
    icon: "Heart",
    category: "COMMUNITY",
    points: 15,
    target: 3,
    isPinned: false,
  },
  EXPLORE: {
    title: "Eser veya Yazar Keşfet",
    description: "Sistemde yer alan 2 farklı yazar veya kitap sayfasını incele.",
    actionUrl: "/yazarlar",
    actionLabel: "Yazarları Keşfet",
    icon: "Compass",
    category: "EXPLORATION",
    points: 20,
    target: 2,
    isPinned: false,
  },
  READ_ENTRY: {
    title: "Kütüphanede Eser/Bölüm Oku",
    description: "Topluluk kütüphanesinden bir eser veya bölüm oku.",
    actionUrl: "/topluluk/kutuphane",
    actionLabel: "Kütüphaneye Git",
    icon: "BookOpen",
    category: "READING",
    points: 25,
    target: 1,
    isPinned: false,
  },
  MAP_EXPLORE: {
    title: "Edebi Haritayı İncele",
    description: "Edebi harita üzerindeki mekanları veya rotaları incele.",
    actionUrl: "/harita",
    actionLabel: "Haritayı Aç",
    icon: "MapPin",
    category: "EXPLORATION",
    points: 20,
    target: 1,
    isPinned: false,
  },
  EVENT: {
    title: "Topluluk Etkinliğine Katıl",
    description: "Yaklaşan bir topluluk etkinliğine katılım kaydı oluştur.",
    actionUrl: "/topluluk/etkinlikler",
    actionLabel: "Etkinlikleri Gör",
    icon: "Calendar",
    category: "SOCIAL",
    points: 30,
    target: 1,
    isPinned: false,
  },
  // 1. KOMBO GÖREVLER
  COMBO_SOCIAL: {
    title: "Sosyal Kelebek Kombosu",
    description: "Toplulukta 4 farklı etkileşimde bulun (gönderi, yorum, beğeni veya repost).",
    actionUrl: "/topluluk",
    actionLabel: "Topluluğa Git",
    icon: "Flame",
    category: "COMMUNITY",
    points: 35,
    target: 4,
    isPinned: false,
  },
  COMBO_EXPLORER: {
    title: "Büyük Edebi Kaşif",
    description: "Harita, yazar profili veya kütüphanede 3 farklı edebi keşif yap.",
    actionUrl: "/harita",
    actionLabel: "Keşfe Çık",
    icon: "Compass",
    category: "EXPLORATION",
    points: 35,
    target: 3,
    isPinned: false,
  },
  // 2. KATEGORİ VE İÇERİK TÜRÜ BAZLI GÖREVLER
  POST_QUOTE: {
    title: "Günün Alıntısını Paylaş",
    description: "Toplulukta #alıntı etiketiyle, tırnak içinde (\"...\") veya bir yazar/eser ekleyerek sevdiğin bir pasajı paylaş.",
    actionUrl: "/topluluk",
    actionLabel: "Alıntı Paylaş",
    icon: "Sparkles",
    category: "COMMUNITY",
    points: 25,
    target: 1,
    isPinned: false,
  },
  POST_POEM: {
    title: "Şiir veya Deneme Paylaş",
    description: "Toplulukta 'Şiir' veya 'Deneme' türünde bir edebi metin paylaş.",
    actionUrl: "/topluluk",
    actionLabel: "Şiir Paylaş",
    icon: "BookOpen",
    category: "COMMUNITY",
    points: 30,
    target: 1,
    isPinned: false,
  },
  POST_REVIEW: {
    title: "Kitap İncelemesi Yaz",
    description: "Toplulukta bir kitap ekleyerek veya #inceleme etiketiyle değerlendirme paylaş.",
    actionUrl: "/topluluk",
    actionLabel: "İnceleme Yaz",
    icon: "Award",
    category: "COMMUNITY",
    points: 35,
    target: 1,
    isPinned: false,
  },
  REPOST: {
    title: "Gönderi Yeniden Paylaş",
    description: "Topluluktaki değerli bir edebi gönderiyi profiline yeniden paylaş (Repost).",
    actionUrl: "/topluluk",
    actionLabel: "Akışı İncele",
    icon: "Zap",
    category: "COMMUNITY",
    points: 15,
    target: 1,
    isPinned: false,
  },
  // 3. TOPLULUK & KULÜP ETKİLEŞİM GÖREVLERİ
  CLUB_MESSAGE: {
    title: "Kulüp Sohbetine Katıl",
    description: "Üyesi olduğun bir okuma kulübünün sohbet odasında mesaj paylaş.",
    actionUrl: "/topluluk/kulupler",
    actionLabel: "Kulüplere Git",
    icon: "MessageSquare",
    category: "SOCIAL",
    points: 20,
    target: 1,
    isPinned: false,
  },
  JOIN_CLUB: {
    title: "Yeni Bir Kulübe Katıl",
    description: "İlgini çeken bir edebi okuma kulübüne katıl ve topluluğa dahil ol.",
    actionUrl: "/topluluk/kulupler",
    actionLabel: "Kulüpleri Keşfet",
    icon: "Trophy",
    category: "SOCIAL",
    points: 30,
    target: 1,
    isPinned: false,
  },
  FOLLOW_USER: {
    title: "Yeni Bir Okuru Takip Et",
    description: "Edebi zevklerini paylaştığın yeni bir okuru takip et.",
    actionUrl: "/topluluk",
    actionLabel: "Okurları Gör",
    icon: "Heart",
    category: "SOCIAL",
    points: 15,
    target: 1,
    isPinned: false,
  },
  // 5. ZAMANA VE GÜNLERE ÖZEL GÖREVLER
  NIGHT_OWL: {
    title: "Gece Kuşu Okuması",
    description: "Gece saatlerinde (22:00 - 06:00) kütüphanede veya toplulukta vakit geçir.",
    actionUrl: "/topluluk/kutuphane",
    actionLabel: "Gece Okuması",
    icon: "Sparkles",
    category: "READING",
    points: 25,
    target: 1,
    isPinned: false,
  },
  WEEKEND_WARRIOR: {
    title: "Hafta Sonu Edebi Maratonu",
    description: "Hafta sonuna özel 3 edebi görevi tamamla ve ekstra bonus kazan.",
    actionUrl: "/topluluk",
    actionLabel: "Hafta Sonu Görevi",
    icon: "Flame",
    category: "EXPLORATION",
    points: 40,
    target: 3,
    isPinned: false,
  },
};

export const DEFAULT_TASK_TEMPLATES = Object.entries(TASK_TITLE_FALLBACKS).map(
  ([taskKey, def], index) => ({
    taskKey,
    title: def.title,
    description: def.description,
    category: def.category,
    actionUrl: def.actionUrl,
    actionLabel: def.actionLabel,
    icon: def.icon,
    target: def.target,
    points: def.points,
    isPinned: def.isPinned,
    isActive: true,
    order: index + 1,
  })
);

export const DAILY_CHEST_BONUS_POINTS = 50;

/**
 * Returns YYYY-MM-DD in Europe/Istanbul (UTC+3)
 */
export function getTodayDateString(): string {
  const now = new Date();
  const trDate = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  return trDate.toISOString().split("T")[0];
}

/**
 * Returns seconds remaining until next midnight UTC+3
 */
export function getSecondsUntilMidnight(): number {
  const now = new Date();
  const trTime = now.getTime() + 3 * 60 * 60 * 1000;
  const trDate = new Date(trTime);

  const tomorrowTr = new Date(trDate);
  tomorrowTr.setUTCHours(24, 0, 0, 0);

  const diffMs = tomorrowTr.getTime() - trDate.getTime();
  return Math.max(0, Math.floor(diffMs / 1000));
}

/**
 * Seeds default task templates only if they do not exist in the database yet
 */
export async function ensureDefaultTemplates() {
  try {
    for (const def of DEFAULT_TASK_TEMPLATES) {
      const existing = await prisma.dailyTaskTemplate.findUnique({
        where: { taskKey: def.taskKey },
      });
      if (!existing) {
        await prisma.dailyTaskTemplate.create({
          data: def,
        });
      }
    }
  } catch (error) {
    console.error("Error ensuring default task templates:", error);
  }
}

/**
 * Pseudo-random deterministic shuffle based on seed string (userId + date)
 */
function seededShuffle<T>(array: T[], seedStr: string): T[] {
  const arr = [...array];
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash << 5) - hash + seedStr.charCodeAt(i);
    hash |= 0;
  }
  let currentSeed = Math.abs(hash) || 1;

  const pseudoRandom = () => {
    currentSeed = (currentSeed * 9301 + 49297) % 233280;
    return currentSeed / 233280;
  };

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(pseudoRandom() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr;
}

/**
 * Updates user login streak in UserStat
 */
export async function updateLoginStreak(userId: string) {
  try {
    const now = new Date();
    const TRT_OFFSET = 3 * 60 * 60 * 1000;
    const getDayId = (d: Date) => Math.floor((d.getTime() + TRT_OFFSET) / (1000 * 60 * 60 * 24));
    const currentDayId = getDayId(now);

    const userStat = await prisma.userStat.findUnique({
      where: { id: userId },
    });

    let newStreak = 1;
    if (userStat?.lastLoginDate) {
      const lastLoginDayId = getDayId(new Date(userStat.lastLoginDate));
      const diffDays = currentDayId - lastLoginDayId;

      if (diffDays <= 0) {
        newStreak = userStat.loginStreak || 1;
      } else if (diffDays === 1) {
        newStreak = (userStat.loginStreak || 0) + 1;
      } else {
        newStreak = 1;
      }
    }

    await prisma.userStat.upsert({
      where: { id: userId },
      update: {
        loginStreak: newStreak,
        lastLoginDate: now,
      },
      create: {
        id: userId,
        loginStreak: newStreak,
        lastLoginDate: now,
      },
    });

    return newStreak;
  } catch (error) {
    console.error("Error updating login streak:", error);
    return 1;
  }
}

/**
 * Ensures user has assigned daily tasks for today
 */
export async function getDailyTasks(userId: string) {
  const today = getTodayDateString();

  // Fetch all active templates from DB
  let allTemplates = await prisma.dailyTaskTemplate.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });

  if (allTemplates.length === 0) {
    await ensureDefaultTemplates();
    allTemplates = await prisma.dailyTaskTemplate.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });
  }

  const pinnedTemplates = allTemplates.filter((t) => t.isPinned).slice(0, 2);
  const randomPoolTemplates = allTemplates.filter((t) => !pinnedTemplates.some((p) => p.id === t.id));

  // Pick 3 deterministic random tasks for today from the pool
  const shuffledRandom = seededShuffle(randomPoolTemplates, `${userId}-${today}`);
  const selectedRandomTemplates = shuffledRandom.slice(0, 3);

  // All templates that should be assigned to this user today (max 2 pinned + 3 random pool = 5 tasks)
  const shouldHaveTemplates = [...pinnedTemplates, ...selectedRandomTemplates];

  // Ensure all required templates exist for this user today
  for (const tpl of shouldHaveTemplates) {
    try {
      await prisma.userDailyTask.upsert({
        where: {
          userId_taskType_date: {
            userId,
            taskType: tpl.taskKey,
            date: today,
          },
        },
        update: {
          templateId: tpl.id,
          title: tpl.title,
          description: tpl.description,
          actionUrl: tpl.actionUrl,
          actionLabel: tpl.actionLabel,
          icon: tpl.icon,
          category: tpl.category,
          target: tpl.target,
          points: tpl.points,
          isPinned: tpl.isPinned,
        },
        create: {
          userId,
          taskType: tpl.taskKey,
          date: today,
          progress: tpl.taskKey === "LOGIN" ? 1 : 0,
          target: tpl.target,
          points: tpl.points,
          completed: tpl.taskKey === "LOGIN",
          claimed: false,
          templateId: tpl.id,
          title: tpl.title,
          description: tpl.description,
          actionUrl: tpl.actionUrl,
          actionLabel: tpl.actionLabel,
          icon: tpl.icon,
          category: tpl.category,
          isPinned: tpl.isPinned,
        },
      });
    } catch (err) {
      console.error("Task assignment upsert error for:", tpl.taskKey, err);
    }
  }

  // Allowed task keys for today (max 2 pinned + max 3 pool = max 5 tasks)
  const allowedTaskKeys = shouldHaveTemplates.map((t) => t.taskKey);

  // Clean up any old/excess tasks from DB for today that are not in today's allowed 5 tasks
  try {
    await prisma.userDailyTask.deleteMany({
      where: {
        userId,
        date: today,
        taskType: {
          notIn: allowedTaskKeys,
        },
      },
    });
  } catch (cleanErr) {
    console.error("Error cleaning excess daily tasks:", cleanErr);
  }

  // Fetch only today's allowed tasks for user
  const existingUserTasks = await prisma.userDailyTask.findMany({
    where: {
      userId,
      date: today,
      taskType: {
        in: allowedTaskKeys,
      },
    },
    include: {
      template: true,
    },
  });

  // Self-heal and sync records
  const healedTasks = [];
  for (const t of existingUserTasks) {
    const fallback = TASK_TITLE_FALLBACKS[t.taskType] || {
      title: t.taskType,
      description: "Günlük görevi tamamla ve puan kazan.",
      actionUrl: "/topluluk",
      actionLabel: "Göreve Git",
      icon: "Sparkles",
      category: "COMMUNITY",
      points: t.points || 10,
      target: t.target || 1,
      isPinned: Boolean(t.isPinned),
    };

    const finalTitle = t.template?.title || t.title || fallback.title;
    const finalDescription = t.template?.description || t.description || fallback.description;
    const finalActionUrl = t.template?.actionUrl || t.actionUrl || fallback.actionUrl;
    const finalActionLabel = t.template?.actionLabel || t.actionLabel || fallback.actionLabel;
    const finalIcon = t.template?.icon || t.icon || fallback.icon;
    const finalCategory = t.template?.category || t.category || fallback.category;
    const finalIsPinned = t.template !== null && t.template !== undefined ? t.template.isPinned : (t.isPinned ?? fallback.isPinned);
    const finalPoints = t.template?.points || t.points || fallback.points;
    const finalTarget = t.template?.target || t.target || fallback.target;

    healedTasks.push({
      ...t,
      title: finalTitle,
      description: finalDescription,
      actionUrl: finalActionUrl,
      actionLabel: finalActionLabel,
      icon: finalIcon,
      category: finalCategory,
      isPinned: finalIsPinned,
      points: finalPoints,
      target: finalTarget,
    });
  }

  const sortedTasks = [...healedTasks].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return a.id.localeCompare(b.id);
  });

  const [userStat, chestClaim] = await Promise.all([
    prisma.userStat.findUnique({
      where: { id: userId },
    }),
    prisma.dailyChestClaim.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    }),
  ]);

  const streak = userStat?.loginStreak || 1;
  const communityScore = userStat?.communityScore || 0;
  const userScore = userStat?.score || 0;
  const isChestClaimed = !!chestClaim;

  const isTaskPinned = (t: any) => Boolean(t.isPinned);

  const pinnedTasks = sortedTasks.filter(isTaskPinned).slice(0, 2);
  const otherTasks = sortedTasks.filter((t) => !isTaskPinned(t)).slice(0, 3);
  const activeDailyTasks = [...pinnedTasks, ...otherTasks];

  const completedCount = activeDailyTasks.filter((t) => t.completed).length;
  const totalCount = activeDailyTasks.length;
  const overallPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const allCompleted = totalCount > 0 && completedCount === totalCount;
  const canClaimChest = allCompleted && !isChestClaimed;

  const secondsUntilMidnight = getSecondsUntilMidnight();

  return {
    tasks: activeDailyTasks,
    pinnedTasks,
    otherTasks,
    completedCount,
    totalCount,
    overallPercentage,
    streak,
    isChestClaimed,
    canClaimChest,
    allCompleted,
    chestPoints: DAILY_CHEST_BONUS_POINTS,
    communityScore,
    userScore,
    secondsUntilMidnight,
    today,
  };
}

/**
 * Progresses a daily task by taskKey and auto-triggers combo/time tasks
 */
export async function progressDailyTask(userId: string, taskType: string, increment = 1) {
  try {
    const today = getTodayDateString();
    const dailyData = await getDailyTasks(userId);

    // Primary task check
    const task = dailyData.tasks.find((t) => t.taskType === taskType && t.date === today);

    let isNowCompleted = false;
    let newProgress = 0;

    if (task && !task.completed) {
      newProgress = Math.min(task.progress + increment, task.target);
      isNowCompleted = newProgress >= task.target;

      await prisma.userDailyTask.update({
        where: { id: task.id },
        data: {
          progress: newProgress,
          completed: isNowCompleted,
        },
      });
    }

    // --- AUTO COMBO & TIME-BASED TRIGGERS ---
    const now = new Date();
    const trHour = (now.getUTCHours() + 3) % 24;
    const isNight = trHour >= 22 || trHour < 6;
    const trDay = new Date(now.getTime() + 3 * 60 * 60 * 1000).getUTCDay();
    const isWeekend = trDay === 0 || trDay === 6;

    // 1. Social Combo Trigger (Progresses on any social action)
    const isSocialAction = ["POST", "COMMENT", "LIKE", "REPOST", "POST_QUOTE", "POST_POEM", "POST_REVIEW", "CLUB_MESSAGE", "JOIN_CLUB", "FOLLOW_USER", "EVENT"].includes(taskType);
    if (isSocialAction && taskType !== "COMBO_SOCIAL") {
      const comboSocialTask = dailyData.tasks.find((t) => t.taskType === "COMBO_SOCIAL" && t.date === today);
      if (comboSocialTask && !comboSocialTask.completed) {
        const nextComboProgress = Math.min(comboSocialTask.progress + increment, comboSocialTask.target);
        await prisma.userDailyTask.update({
          where: { id: comboSocialTask.id },
          data: {
            progress: nextComboProgress,
            completed: nextComboProgress >= comboSocialTask.target,
          },
        });
      }
    }

    // 2. Explorer Combo Trigger (Progresses on any exploration)
    const isExplorerAction = ["EXPLORE", "MAP_EXPLORE", "READ_ENTRY"].includes(taskType);
    if (isExplorerAction && taskType !== "COMBO_EXPLORER") {
      const comboExplorerTask = dailyData.tasks.find((t) => t.taskType === "COMBO_EXPLORER" && t.date === today);
      if (comboExplorerTask && !comboExplorerTask.completed) {
        const nextExpProgress = Math.min(comboExplorerTask.progress + increment, comboExplorerTask.target);
        await prisma.userDailyTask.update({
          where: { id: comboExplorerTask.id },
          data: {
            progress: nextExpProgress,
            completed: nextExpProgress >= comboExplorerTask.target,
          },
        });
      }
    }

    // 3. Night Owl Trigger (22:00 - 06:00 UTC+3)
    if (isNight && taskType !== "NIGHT_OWL") {
      const nightOwlTask = dailyData.tasks.find((t) => t.taskType === "NIGHT_OWL" && t.date === today);
      if (nightOwlTask && !nightOwlTask.completed) {
        const nextNightProgress = Math.min(nightOwlTask.progress + 1, nightOwlTask.target);
        await prisma.userDailyTask.update({
          where: { id: nightOwlTask.id },
          data: {
            progress: nextNightProgress,
            completed: nextNightProgress >= nightOwlTask.target,
          },
        });
      }
    }

    // 4. Weekend Warrior Trigger (Saturday & Sunday)
    if (isWeekend && taskType !== "WEEKEND_WARRIOR") {
      const weekendTask = dailyData.tasks.find((t) => t.taskType === "WEEKEND_WARRIOR" && t.date === today);
      if (weekendTask && !weekendTask.completed) {
        const nextWeekendProgress = Math.min(weekendTask.progress + 1, weekendTask.target);
        await prisma.userDailyTask.update({
          where: { id: weekendTask.id },
          data: {
            progress: nextWeekendProgress,
            completed: nextWeekendProgress >= weekendTask.target,
          },
        });
      }
    }

    return {
      completed: isNowCompleted || (task?.completed ?? false),
      nowCompleted: isNowCompleted,
      progress: newProgress || (task?.progress ?? 0),
    };
  } catch (error) {
    console.error(`Error progressing task ${taskType} for user ${userId}:`, error);
    return { completed: false, nowCompleted: false, progress: 0 };
  }
}

/**
 * Decrements progress of a daily task (e.g. when an item is deleted/undone)
 */
export async function decrementDailyTask(userId: string, taskType: string, decrement = 1) {
  try {
    const today = getTodayDateString();
    const dailyData = await getDailyTasks(userId);

    const task = dailyData.tasks.find((t) => t.taskType === taskType && t.date === today);
    if (!task || task.progress <= 0) return { progress: 0, completed: false };

    const newProgress = Math.max(0, task.progress - decrement);
    const isNowCompleted = newProgress >= task.target;

    if (task.claimed && !isNowCompleted) {
      // Revert reward points and reset claimed state
      await prisma.$transaction(async (tx) => {
        await tx.userDailyTask.update({
          where: { id: task.id },
          data: {
            progress: newProgress,
            completed: false,
            claimed: false,
          },
        });
        await tx.userStat.update({
          where: { id: userId },
          data: {
            communityScore: { decrement: task.points },
            score: { decrement: task.points },
          },
        }).catch(() => {});
      });
    } else {
      await prisma.userDailyTask.update({
        where: { id: task.id },
        data: {
          progress: newProgress,
          completed: isNowCompleted,
        },
      });
    }

    // --- AUTO COMBO REVERT ---
    const isSocialAction = ["POST", "COMMENT", "LIKE", "REPOST", "POST_QUOTE", "POST_POEM", "POST_REVIEW", "CLUB_MESSAGE", "JOIN_CLUB", "FOLLOW_USER", "EVENT"].includes(taskType);
    if (isSocialAction && taskType !== "COMBO_SOCIAL") {
      const comboSocialTask = dailyData.tasks.find((t) => t.taskType === "COMBO_SOCIAL" && t.date === today);
      if (comboSocialTask && comboSocialTask.progress > 0) {
        const nextComboProgress = Math.max(0, comboSocialTask.progress - decrement);
        const comboCompleted = nextComboProgress >= comboSocialTask.target;
        if (comboSocialTask.claimed && !comboCompleted) {
          await prisma.$transaction(async (tx) => {
            await tx.userDailyTask.update({
              where: { id: comboSocialTask.id },
              data: {
                progress: nextComboProgress,
                completed: false,
                claimed: false,
              },
            });
            await tx.userStat.update({
              where: { id: userId },
              data: {
                communityScore: { decrement: comboSocialTask.points },
                score: { decrement: comboSocialTask.points },
              },
            }).catch(() => {});
          });
        } else {
          await prisma.userDailyTask.update({
            where: { id: comboSocialTask.id },
            data: {
              progress: nextComboProgress,
              completed: comboCompleted,
            },
          });
        }
      }
    }

    const isExplorerAction = ["EXPLORE", "MAP_EXPLORE", "READ_ENTRY"].includes(taskType);
    if (isExplorerAction && taskType !== "COMBO_EXPLORER") {
      const comboExplorerTask = dailyData.tasks.find((t) => t.taskType === "COMBO_EXPLORER" && t.date === today);
      if (comboExplorerTask && comboExplorerTask.progress > 0) {
        const nextExpProgress = Math.max(0, comboExplorerTask.progress - decrement);
        const expCompleted = nextExpProgress >= comboExplorerTask.target;
        if (comboExplorerTask.claimed && !expCompleted) {
          await prisma.$transaction(async (tx) => {
            await tx.userDailyTask.update({
              where: { id: comboExplorerTask.id },
              data: {
                progress: nextExpProgress,
                completed: false,
                claimed: false,
              },
            });
            await tx.userStat.update({
              where: { id: userId },
              data: {
                communityScore: { decrement: comboExplorerTask.points },
                score: { decrement: comboExplorerTask.points },
              },
            }).catch(() => {});
          });
        } else {
          await prisma.userDailyTask.update({
            where: { id: comboExplorerTask.id },
            data: {
              progress: nextExpProgress,
              completed: expCompleted,
            },
          });
        }
      }
    }

    return {
      completed: isNowCompleted,
      progress: newProgress,
    };
  } catch (error) {
    console.error(`Error decrementing task ${taskType} for user ${userId}:`, error);
    return { completed: false, progress: 0 };
  }
}

/**
 * Helper to detect if a post's content and attachments match poem, quote, or review tasks
 */
export function detectPostTaskTypes(
  content: string = "",
  tags: string[] = [],
  attached: { workCategory?: string | null; hasArtist?: boolean; hasBook?: boolean } = {}
) {
  const contentStr = content || "";
  const lowerContent = contentStr.toLowerCase();
  const trLowerContent = contentStr.toLocaleLowerCase("tr-TR");

  const hasPoemTag =
    tags.some((t: string) => {
      const l = t.toLowerCase();
      const tr = t.toLocaleLowerCase("tr-TR");
      return ["şiir", "siir", "deneme", "edebiyat", "dize", "koşuk", "manzume", "kitabe", "şair", "sair", "poem", "poetry"].some((k) => l.includes(k) || tr.includes(k));
    }) ||
    lowerContent.includes("#şiir") ||
    lowerContent.includes("#siir") ||
    lowerContent.includes("#deneme") ||
    lowerContent.includes("#şair") ||
    lowerContent.includes("#sair") ||
    trLowerContent.includes("#şiir") ||
    trLowerContent.includes("#deneme") ||
    trLowerContent.includes("#şair");

  const hasQuoteTag =
    tags.some((t: string) => {
      const l = t.toLowerCase();
      const tr = t.toLocaleLowerCase("tr-TR");
      return ["alıntı", "alinti", "vecize", "söz", "soz", "pasaj", "kitapsozu", "kitapsözü", "quote", "aforizma", "kelam"].some((k) => l.includes(k) || tr.includes(k));
    }) ||
    lowerContent.includes("#alıntı") ||
    lowerContent.includes("#alinti") ||
    lowerContent.includes("#söz") ||
    lowerContent.includes("#soz") ||
    lowerContent.includes("#pasaj") ||
    lowerContent.includes("#vecize") ||
    lowerContent.includes("#aforizma") ||
    lowerContent.includes("#kitapsözü") ||
    lowerContent.includes("#kitapsozu") ||
    lowerContent.includes("#quote") ||
    trLowerContent.includes("#alıntı") ||
    trLowerContent.includes("#söz") ||
    trLowerContent.includes("#aforizma") ||
    trLowerContent.includes("#kitapsözü") ||
    lowerContent.includes("alıntı") ||
    lowerContent.includes("alinti") ||
    lowerContent.includes("vecize") ||
    lowerContent.includes("aforizma") ||
    trLowerContent.includes("alıntı") ||
    trLowerContent.includes("alinti") ||
    trLowerContent.includes("vecize") ||
    trLowerContent.includes("aforizma") ||
    contentStr.includes('"') ||
    contentStr.includes('“') ||
    contentStr.includes('”') ||
    contentStr.includes('«') ||
    contentStr.includes('»') ||
    contentStr.includes('„') ||
    contentStr.includes('‟') ||
    /(?:^|\r?\n)\s*(?:>|&gt;)/m.test(contentStr);

  const hasReviewTag =
    tags.some((t: string) => {
      const l = t.toLowerCase();
      const tr = t.toLocaleLowerCase("tr-TR");
      return ["inceleme", "elestiri", "eleştiri", "tavsiye", "degerlendirme", "değerlendirme", "kitapincelemesi", "kitapdeğerlendirmesi", "kitaptavsiyesi", "okudumbitti", "okudum", "review"].some((k) => l.includes(k) || tr.includes(k));
    }) ||
    lowerContent.includes("#inceleme") ||
    lowerContent.includes("#eleştiri") ||
    lowerContent.includes("#elestiri") ||
    lowerContent.includes("#değerlendirme") ||
    lowerContent.includes("#degerlendirme") ||
    lowerContent.includes("#tavsiye") ||
    lowerContent.includes("#okudumbitti") ||
    lowerContent.includes("#review") ||
    trLowerContent.includes("#inceleme") ||
    trLowerContent.includes("#eleştiri") ||
    trLowerContent.includes("#değerlendirme") ||
    trLowerContent.includes("#tavsiye") ||
    trLowerContent.includes("#okudumbitti") ||
    lowerContent.includes("inceleme") ||
    lowerContent.includes("eleştiri") ||
    lowerContent.includes("elestiri") ||
    lowerContent.includes("değerlendirme") ||
    lowerContent.includes("degerlendirme") ||
    lowerContent.includes("tavsiye") ||
    lowerContent.includes("puanım") ||
    lowerContent.includes("puanim") ||
    lowerContent.includes("yıldız") ||
    lowerContent.includes("yildiz") ||
    trLowerContent.includes("inceleme") ||
    trLowerContent.includes("eleştiri") ||
    trLowerContent.includes("değerlendirme") ||
    trLowerContent.includes("tavsiye") ||
    trLowerContent.includes("puanım") ||
    trLowerContent.includes("yıldız");

  const isPoem = attached.workCategory === "POETRY" || attached.workCategory === "ESSAY" || hasPoemTag;
  const isQuote = hasQuoteTag || Boolean(attached.hasArtist);
  const isReview = attached.workCategory === "REVIEW" || hasReviewTag || Boolean(attached.hasBook);

  return { isPoem, isQuote, isReview };
}

/**
 * Claims reward points for a completed task
 */
export async function claimDailyTaskReward(userId: string, taskId: string) {
  const today = getTodayDateString();

  const task = await prisma.userDailyTask.findFirst({
    where: {
      id: taskId,
      userId,
      date: today,
    },
  });

  if (!task) {
    throw new Error("Görev bulunamadı.");
  }

  if (!task.completed) {
    throw new Error("Görev henüz tamamlanmamış.");
  }

  if (task.claimed) {
    throw new Error("Bu görevin ödülü zaten alındı.");
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedTask = await tx.userDailyTask.update({
      where: { id: task.id },
      data: { claimed: true },
    });

    const updatedStat = await tx.userStat.upsert({
      where: { id: userId },
      update: {
        communityScore: { increment: task.points },
        score: { increment: task.points },
      },
      create: {
        id: userId,
        communityScore: task.points,
        score: task.points,
      },
    });

    return {
      task: updatedTask,
      communityScore: updatedStat.communityScore,
      score: updatedStat.score,
      pointsAwarded: task.points,
    };
  });

  return result;
}

/**
 * Claims the Daily Mystery Chest bonus once all daily tasks are completed
 */
export async function claimDailyChestReward(userId: string) {
  const today = getTodayDateString();

  const tasks = await prisma.userDailyTask.findMany({
    where: { userId, date: today },
  });

  if (tasks.length === 0) {
    throw new Error("Bugün için atanmış görev bulunamadı.");
  }

  const allCompleted = tasks.every((t) => t.completed);
  if (!allCompleted) {
    throw new Error("Tüm günlük görevleri tamamlamadan sandığı açamazsınız.");
  }

  const existingClaim = await prisma.dailyChestClaim.findUnique({
    where: {
      userId_date: {
        userId,
        date: today,
      },
    },
  });

  if (existingClaim) {
    throw new Error("Bugünün sandık ödülünü zaten aldınız.");
  }

  const result = await prisma.$transaction(async (tx) => {
    const claim = await tx.dailyChestClaim.create({
      data: {
        userId,
        date: today,
        points: DAILY_CHEST_BONUS_POINTS,
      },
    });

    const updatedStat = await tx.userStat.upsert({
      where: { id: userId },
      update: {
        communityScore: { increment: DAILY_CHEST_BONUS_POINTS },
        score: { increment: DAILY_CHEST_BONUS_POINTS },
      },
      create: {
        id: userId,
        communityScore: DAILY_CHEST_BONUS_POINTS,
        score: DAILY_CHEST_BONUS_POINTS,
      },
    });

    return {
      claim,
      pointsAwarded: DAILY_CHEST_BONUS_POINTS,
      communityScore: updatedStat.communityScore,
      score: updatedStat.score,
    };
  });

  // Achievement tracking
  try {
    await AchievementManager.trackEvent(userId, 'CLAIM_CHEST');
  } catch (achErr) {
    console.error("Achievement track error for CLAIM_CHEST:", achErr);
  }

  return result;
}
