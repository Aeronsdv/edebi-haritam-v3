import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { progressDailyTask, getTodayDateString } from '@/lib/daily-tasks';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    const today = getTodayDateString();

    const cookieStore = await cookies();

    const body = await request.json();
    const { answers } = body as {
      answers: Array<{ questionId: string; selectedIndex: number; correctIndex: number }>;
    };

    if (!Array.isArray(answers) || answers.length === 0) {
      return NextResponse.json(
        { error: 'Geçerli quiz yanıtları verilmelidir.' },
        { status: 400 }
      );
    }

    const totalQuestions = answers.length;
    let correctCount = 0;

    answers.forEach((ans) => {
      if (typeof ans.selectedIndex === 'number' && ans.selectedIndex === ans.correctIndex) {
        correctCount++;
      }
    });

    const accuracyPercentage = Math.round((correctCount / totalQuestions) * 100);
    // Base score: 10 pts per correct answer, 10 pts bonus for 100% score
    let earnedQuizScore = correctCount * 10;
    if (correctCount === totalQuestions) {
      earnedQuizScore += 10;
    }

    let dailyTaskCompleted = false;
    let dailyTaskPoints = 0;

    if (userId) {
      // Progress daily task for QUIZ
      const taskResult = await progressDailyTask(userId, 'QUIZ', 1);
      dailyTaskCompleted = !!(taskResult?.nowCompleted || taskResult?.completed);
      dailyTaskPoints = 50;

      // Add earned quiz score to user stats as well
      if (earnedQuizScore > 0) {
        await prisma.userStat.upsert({
          where: { id: userId },
          update: {
            score: { increment: earnedQuizScore },
            communityScore: { increment: earnedQuizScore },
          },
          create: {
            id: userId,
            score: earnedQuizScore,
            communityScore: earnedQuizScore,
          },
        });
      }

      // Achievement tracking
      try {
        const { AchievementManager } = await import('@/lib/achievements/manager');
        await AchievementManager.trackEvent(userId, 'QUIZ_COMPLETE', { count: 1 });
        if (correctCount === totalQuestions) {
          await AchievementManager.trackEvent(userId, 'QUIZ_PERFECT', { isFull: true, score: 100 });
        }
      } catch (achErr) {
        console.error('Achievement tracking error for quiz:', achErr);
      }
    }

    // Set HTTP-Only Cookie so clearing localStorage cannot bypass daily limit
    cookieStore.set('edebi_quiz_completed', today, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/',
    });

    return NextResponse.json({
      success: true,
      correctCount,
      totalQuestions,
      accuracyPercentage,
      earnedQuizScore,
      dailyTaskCompleted,
      dailyTaskPoints: dailyTaskCompleted ? dailyTaskPoints : 0,
      totalPointsEarned: earnedQuizScore + (dailyTaskCompleted ? dailyTaskPoints : 0),
    });
  } catch (error) {
    console.error('Quiz submit error:', error);
    return NextResponse.json(
      { error: 'Quiz sonuçları kaydedilirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
