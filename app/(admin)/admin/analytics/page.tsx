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
      {/* Header */}
      <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/10 backdrop-blur-xl border border-white/10 rounded-3xl p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Analytics Dashboard</h1>
            <p className="text-white/60 text-lg">
              Detaylı kullanıcı aktiviteleri ve session analizi
            </p>
          </div>
          <div className="text-right">
            <div className="text-white/60 text-sm">Analiz Merkezi</div>
            <div className="text-white font-semibold text-lg">
              Site İstatistikleri
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Overview Dashboard */}
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center">
            <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-white">Genel İstatistikler</h2>
        </div>
        
        <AnalyticsDashboard />
      </div>

      {/* Quick Stats Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                <Activity className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{totalSessions.toLocaleString()}</div>
                <div className="text-white/60 text-sm">Toplam Session</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                <Eye className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{totalPageViews.toLocaleString()}</div>
                <div className="text-white/60 text-sm">Sayfa Görüntüleme</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{uniqueUsers.toLocaleString()}</div>
                <div className="text-white/60 text-sm">Aktif Kullanıcı</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center">
                <Database className="w-6 h-6 text-orange-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{totalEvents.toLocaleString()}</div>
                <div className="text-white/60 text-sm">Toplam Etkinlik</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Panel */}
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-cyan-500/20 rounded-xl flex items-center justify-center">
              <Globe className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">Detaylı Analiz</h2>
              <p className="text-white/60 text-sm">Session bazlı kullanıcı aktiviteleri</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="text-right text-white/60 text-sm">
              <div>Toplam {totalSessions} session kaydı</div>
              <div>Son 24 saat içinde güncellendi</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Session Listesi */}
          <Card className="bg-white/5 border border-white/10">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-400" />
                <CardTitle className="text-white">Session Listesi</CardTitle>
              </div>
              <CardDescription className="text-white/60">
                Tüm kullanıcı session'larını detaylı olarak incele
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-white/80 text-sm">
                  ✅ Kullanıcı bazlı filtreleme<br/>
                  ✅ Cihaz türü filtresi<br/>
                  ✅ Zaman bazlı sıralama<br/>
                  ✅ Arama ve pagination
                </div>
                
                <Link href="/admin/analytics/sessions">
                  <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                    <Activity className="w-4 h-4 mr-2" />
                    Session Listesini Görüntüle
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Hızlı Raporlar */}
          <Card className="bg-white/5 border border-white/10">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-green-400" />
                <CardTitle className="text-white">Hızlı Raporlar</CardTitle>
              </div>
              <CardDescription className="text-white/60">
                Özel raporlar ve analiz araçları
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Button 
                  variant="outline" 
                  className="w-full border-white/20 hover:bg-white/10 text-white justify-start"
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  En Aktif Kullanıcılar
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full border-white/20 hover:bg-white/10 text-white justify-start"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Popüler Sayfalar
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full border-white/20 hover:bg-white/10 text-white justify-start"
                >
                  <Clock className="w-4 h-4 mr-2" />
                  Ortalama Session Süreleri
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      
    </div>
  );
}