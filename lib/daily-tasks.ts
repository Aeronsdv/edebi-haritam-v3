import { prisma } from "@/lib/prisma";

export const DAILY_TASKS_DEFINITIONS = {
  LOGIN: {
    title: "Günlük Giriş Yap",
    target: 1,
    points: 25,
    description: "Topluluk merkezini ziyaret et.",
  },
  QUIZ: {
    title: "Günlük Edebi Quiz'i Tamamla",
    target: 1,
    points: 50,
    description: "AI üretimli günlük 5 soruluk edebi quizi çöz.",
  },
  EXPLORE: {
    title: "Eser veya Yazar Keşfet",
    target: 2,
    points: 35,
    description: "2 yazar veya kitap incele.",
  },
  EVENT: {
    title: "Topluluk Etkinliğine Katıl",
    target: 1,
    points: 40,
    description: "Bir topluluk etkinliğine katıl.",
  },
} as const;

export type TaskType = keyof typeof DAILY_TASKS_DEFINITIONS;

export function getTodayDateString() {
  const date = new Date();
  return date.toLocaleDateString("sv-SE"); // sv-SE format produces YYYY-MM-DD
}

export async function getDailyTasks(userId: string) {
  const today = getTodayDateString();

  // Find existing daily tasks for today
  const existing = await (prisma as any).userDailyTask.findMany({
    where: { userId, date: today },
  });

  const existingMap = new Map(existing.map((t: any) => [t.taskType, t]));
  const tasksToCreate: any[] = [];

  for (const [type, def] of Object.entries(DAILY_TASKS_DEFINITIONS)) {
    if (!existingMap.has(type)) {
      tasksToCreate.push({
        userId,
        taskType: type,
        date: today,
        progress: 0,
        target: def.target,
        points: def.points,
        completed: false,
      });
    }
  }

  if (tasksToCreate.length > 0) {
    await (prisma as any).userDailyTask.createMany({
      data: tasksToCreate,
    });
  }

  // Fetch and return the tasks sorted by order of definitions
  const updatedTasks = await (prisma as any).userDailyTask.findMany({
    where: { userId, date: today },
  });

  const order = ["LOGIN", "QUIZ", "EXPLORE", "EVENT"];
  return updatedTasks.sort((a: any, b: any) => order.indexOf(a.taskType) - order.indexOf(b.taskType));
}

export async function progressDailyTask(userId: string, taskType: TaskType, increment = 1) {
  const today = getTodayDateString();

  // Ensure tasks are initialized
  await getDailyTasks(userId);

  const task = await (prisma as any).userDailyTask.findUnique({
    where: {
      userId_taskType_date: {
        userId,
        taskType,
        date: today,
      },
    },
  });

  if (!task || task.completed) {
    return false;
  }

  const newProgress = Math.min(task.progress + increment, task.target);
  const isNowCompleted = newProgress >= task.target;

  await prisma.$transaction(async (tx) => {
    await (tx as any).userDailyTask.update({
      where: { id: task.id },
      data: {
        progress: newProgress,
        completed: isNowCompleted,
      },
    });

    if (isNowCompleted) {
      // Award community points
      await tx.userStat.upsert({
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
    }
  });

  return isNowCompleted;
}
