import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import AnalyticsSessionList from '@/components/admin/analytics/AnalyticsSessionList';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, BarChart3, Users, Activity, Clock } from 'lucide-react';

export default async function SessionsListPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    redirect('/api/auth/signin');
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id }
  });

  if (!user?.isAdmin) {
    redirect('/');
  }

  // Get some quick stats for the header
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [totalSessions, todaySessions, weekSessions, uniqueUsersCount] = await Promise.all([
    prisma.analyticsSession.count(),
    prisma.analyticsSession.count({
      where: { startTime: { gte: today } }
    }),
    prisma.analyticsSession.count({
      where: { startTime: { gte: thisWeek } }
    }),
    prisma.analyticsSession.groupBy({
      by: ['userId'],
      where: { userId: { not: null } }
    }).then(result => result.length)
  ]);

  return (
    <div className="space-y-4">
      {/* Header with Stats */}
      <div className="">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <Link href="/admin/analytics">
            <Button
              variant="default"
              size="sm"
              className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 transition-all rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Analizlere Dön
            </Button>
          </Link>
          
          <div className="flex items-center gap-2 dark:text-neutral-400 text-neutral-500 text-sm">
            <Clock className="w-4 h-4" />
            <span>Son güncelleme: {new Date().toLocaleTimeString('tr-TR')}</span>
          </div>
        </div>

        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-purple-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Session List Component */}
      <AnalyticsSessionList />
    </div>
  );
}
