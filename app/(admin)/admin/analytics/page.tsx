import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Users, Activity, Eye, Database, ArrowRight } from 'lucide-react';
import AnalyticsDashboard from '@/components/admin/analytics/AnalyticsDashboard';
import { AdminPageHeader, AdminPanel, StatCard } from '@/components/admin/ui';

export const dynamic = 'force-dynamic';

export default async function AdminAnalyticsPage() {
  // Yetki kontrolü admin layout'unda yapılır
  const [totalSessions, totalPageViews, totalEvents, uniqueUsers] = await Promise.all([
    prisma.analyticsSession.count(),
    prisma.analyticsPageView.count(),
    prisma.analyticsEvent.count(),
    prisma.user.count({ where: { analyticsSessions: { some: {} } } }),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Analitik"
        description="Ziyaretçi oturumları, sayfa görüntülemeleri ve etkileşimler."
        actions={
          <Link href="/admin/analytics/sessions" className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-blue-600 px-4 text-[13.5px] font-medium text-white hover:bg-blue-500">
            Tüm oturumlar <ArrowRight className="size-4" />
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Oturum" value={totalSessions} icon={Activity} href="/admin/analytics/sessions" />
        <StatCard label="Sayfa görüntüleme" value={totalPageViews} icon={Eye} />
        <StatCard label="Oturum açmış kullanıcı" value={uniqueUsers} icon={Users} />
        <StatCard label="Kayıtlı etkinlik" value={totalEvents} icon={Database} />
      </div>

      <AdminPanel title="Genel görünüm">
        <AnalyticsDashboard />
      </AdminPanel>
    </div>
  );
}
