import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import AnalyticsSessionList from '@/components/admin/analytics/AnalyticsSessionList';
import AnalyticsDashboard from '@/components/admin/analytics/AnalyticsDashboard';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Users, 
  Activity, 
  Eye, 
  Clock, 
  ArrowRight, 
  BarChart3, 
  TrendingUp,
  Database,
  Globe
} from 'lucide-react';

export default async function AdminAnalyticsPage() {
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

  // Hızlı istatistikler için veri çek
  const totalSessions = await prisma.analyticsSession.count();
  const totalPageViews = await prisma.analyticsPageView.count();
  const totalEvents = await prisma.analyticsEvent.count();
  const uniqueUsers = await prisma.user.count({
    where: {
      analyticsSessions: {
        some: {}
      }
    }
  });

  return (
    <div className="space-y-8">
      {/* Analytics Overview Dashboard */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
        <AnalyticsDashboard />
      </div>

      {/* Quick Stats Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 dark:bg-violet-500/20 bg-violet-200 rounded-xl flex items-center justify-center">
                <Activity className="w-6 h-6 dark:text-violet-400 text-violet-700" />
              </div>
              <div>
                <div className="text-2xl font-bold dark:text-white">{totalSessions.toLocaleString()}</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Toplam Session</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 dark:bg-blue-500/20 bg-blue-200 rounded-xl flex items-center justify-center">
                <Eye className="w-6 h-6 dark:text-blue-400 text-blue-700" />
              </div>
              <div>
                <div className="text-2xl font-bold dark:text-white">{totalPageViews.toLocaleString()}</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Sayfa Görüntüleme</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 dark:bg-orange-500/20 bg-orange-200 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 dark:text-orange-400 text-orange-700" />
              </div>
              <div>
                <div className="text-2xl font-bold dark:text-white">{uniqueUsers.toLocaleString()}</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Aktif Kullanıcı</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Database className="w-6 h-6 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div>
                <div className="text-2xl font-bold dark:text-white">{totalEvents.toLocaleString()}</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Toplam Etkinlik</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Panel */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-8 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Activity className="w-6 h-6 text-blue-400" />
            <h2 className="text-2xl font-bold dark:text-white">Session Kayıtlarını Keşfet</h2>
          </div>
          <p className="dark:text-neutral-400 text-neutral-500 mb-6">
            Kullanıcı davranışlarını daha derinlemesine anlamak için tüm session kayıtlarını detaylı olarak inceleyin. Kullanıcı bazlı filtreleme, cihaz türü, zaman aralığı ve daha fazlasıyla verileri analiz ederek değerli içgörüler elde edin.
          </p>
          <Link href="/admin/analytics/sessions">
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl hover:scale-105 active:scale-95 active:rounded-full transition-all ">
              <Eye className="w-5 h-5 mr-2" />
              Tüm Session'ları Görüntüle
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </div>

      
    </div>
  );
}