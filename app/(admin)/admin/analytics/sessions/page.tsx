import { prisma } from '@/lib/prisma';
import { Activity, CalendarDays, CalendarRange, Users } from 'lucide-react';
import AnalyticsSessionList from '@/components/admin/analytics/AnalyticsSessionList';
import { AdminPageHeader, StatCard } from '@/components/admin/ui';

export const dynamic = 'force-dynamic';

export default async function SessionsListPage() {
  // Yetki kontrolü admin layout'unda yapılır
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [totalSessions, todaySessions, weekSessions, uniqueUsersCount] = await Promise.all([
    prisma.analyticsSession.count(),
    prisma.analyticsSession.count({ where: { startTime: { gte: today } } }),
    prisma.analyticsSession.count({ where: { startTime: { gte: weekAgo } } }),
    prisma.analyticsSession.groupBy({ by: ['userId'], where: { userId: { not: null } } }).then((r) => r.length),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Oturumlar" description="Her ziyaretin cihazı, konumu, gezdiği sayfalar ve süresi." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Toplam oturum" value={totalSessions} icon={Activity} />
        <StatCard label="Bugün" value={todaySessions} icon={CalendarDays} />
        <StatCard label="Son 7 gün" value={weekSessions} icon={CalendarRange} />
        <StatCard label="Giriş yapmış kişi" value={uniqueUsersCount} icon={Users} />
      </div>
      <AnalyticsSessionList />
    </div>
  );
}
