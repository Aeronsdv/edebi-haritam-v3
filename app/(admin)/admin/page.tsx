import { prisma } from "@/lib/prisma";
import { TrendingUp, Users, BookOpen, MapPin, Calendar, Eye, MessageSquare, Award, Activity, Clock, CheckCircle2, AlertCircle, BarChart3 } from "lucide-react";
import AnalyticsDashboard from "@/components/admin/analytics/AnalyticsDashboard";

export default async function AdminDashboard() {
  // Fetch data for dashboard
  const users = await prisma.user.findMany();
  const artists = await prisma.artist.findMany();
  const books = await prisma.book.findMany();
  const markers = await prisma.marker.findMany();
  const collections = await prisma.collection.findMany();
  const news = await prisma.news.findMany();
  const artistEdits = await prisma.artistEdit.findMany({
    where: { status: 'PENDING' }
  });
  const bookEdits = await prisma.bookEdit.findMany({
    where: { status: 'PENDING' }
  });
  const openContacts = await prisma.contact.findMany({
    where: { 
      status: { 
        in: ['OPEN', 'IN_PROGRESS'] 
      } 
    }
  });

  // Recent activities
  const recentUsers = await prisma.user.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' }
  });

  const recentNews = await prisma.news.findMany({
    take: 3,
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/10 backdrop-blur-xl border border-white/10 rounded-3xl p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Admin Paneline Hoş Geldiniz</h1>
            <p className="text-white/60 text-lg">
              Edebi Haritam yönetim merkezi - Tüm içeriklerinizi buradan yönetebilirsiniz
            </p>
          </div>
          <div className="text-right">
            <div className="text-white/60 text-sm">Bugün</div>
            <div className="text-white font-semibold text-lg">
              {new Date().toLocaleDateString('tr-TR', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-400" />
            </div>
            <span className="text-green-400 text-sm font-medium flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              +12%
            </span>
          </div>
          <div className="text-2xl font-bold text-white mb-1">{users.length}</div>
          <div className="text-white/60 text-sm">Toplam Kullanıcı</div>
        </div>

        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-emerald-400" />
            </div>
            <span className="text-green-400 text-sm font-medium flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              +8%
            </span>
          </div>
          <div className="text-2xl font-bold text-white mb-1">{books.length}</div>
          <div className="text-white/60 text-sm">Toplam Eser</div>
        </div>

        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
              <MapPin className="w-6 h-6 text-purple-400" />
            </div>
            <span className="text-green-400 text-sm font-medium flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              +5%
            </span>
          </div>
          <div className="text-2xl font-bold text-white mb-1">{artists.length}</div>
          <div className="text-white/60 text-sm">Toplam Sanatçı</div>
        </div>

        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-orange-400" />
            </div>
            {(artistEdits.length + bookEdits.length) > 0 ? (
              <span className="text-orange-400 text-sm font-medium flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                Bekliyor
              </span>
            ) : (
              <span className="text-green-400 text-sm font-medium flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                Temiz
              </span>
            )}
          </div>
          <div className="text-2xl font-bold text-white mb-1">{artistEdits.length + bookEdits.length}</div>
          <div className="text-white/60 text-sm">Bekleyen Onay</div>
        </div>
      </div>

      {/* Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quick Actions */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <Activity className="w-5 h-5 text-blue-400" />
            </div>
            <h2 className="text-xl font-semibold text-white">Hızlı İşlemler</h2>
          </div>
          
          <div className="space-y-4">
            <a href="/admin/manage/artists" className="flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 rounded-xl transition-all group">
              <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="flex-1">
                <div className="text-white font-medium">Yeni Sanatçı Ekle</div>
                <div className="text-white/60 text-sm">Veritabanına yeni sanatçı kaydet</div>
              </div>
            </a>

            <a href="/admin/manage/books" className="flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 rounded-xl transition-all group">
              <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-blue-400" />
              </div>
              <div className="flex-1">
                <div className="text-white font-medium">Yeni Eser Ekle</div>
                <div className="text-white/60 text-sm">Koleksiyona yeni eser dahil et</div>
              </div>
            </a>

            <a href="/admin/analytics" className="flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 rounded-xl transition-all group">
              <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <Activity className="w-5 h-5 text-purple-400" />
              </div>
              <div className="flex-1">
                <div className="text-white font-medium">Analytics & Session</div>
                <div className="text-white/60 text-sm">Detaylı kullanıcı analizi</div>
              </div>
            </a>

            <a href="/admin/manage/guncellemeler" className="flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 rounded-xl transition-all group">
              <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 text-orange-400" />
              </div>
              <div className="flex-1">
                <div className="text-white font-medium">Site Güncellemeleri</div>
                <div className="text-white/60 text-sm">Changelog yönetimi</div>
              </div>
            </a>
          </div>
        </div>

        {/* Pending Reviews */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center">
              <Clock className="w-5 h-5 text-orange-400" />
            </div>
            <h2 className="text-xl font-semibold text-white">Bekleyen İncelemeler</h2>
          </div>

          <div className="space-y-4">
            {artistEdits.length > 0 && (
              <a href="/admin/manage/edits/artist" className="flex items-center justify-between p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl hover:bg-orange-500/20 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-orange-500/30 rounded-lg flex items-center justify-center">
                    <Users className="w-4 h-4 text-orange-400" />
                  </div>
                  <div>
                    <div className="text-white font-medium">Sanatçı Düzenlemeleri</div>
                    <div className="text-orange-400 text-sm">{artistEdits.length} onay bekliyor</div>
                  </div>
                </div>
                <div className="text-xs bg-orange-500/20 text-orange-400 px-3 py-1 rounded-lg font-medium">
                  {artistEdits.length}
                </div>
              </a>
            )}

            {bookEdits.length > 0 && (
              <a href="/admin/manage/edits/book" className="flex items-center justify-between p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl hover:bg-orange-500/20 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-orange-500/30 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-4 h-4 text-orange-400" />
                  </div>
                  <div>
                    <div className="text-white font-medium">Eser Düzenlemeleri</div>
                    <div className="text-orange-400 text-sm">{bookEdits.length} onay bekliyor</div>
                  </div>
                </div>
                <div className="text-xs bg-orange-500/20 text-orange-400 px-3 py-1 rounded-lg font-medium">
                  {bookEdits.length}
                </div>
              </a>
            )}

            {openContacts.length > 0 && (
              <a href="/admin/manage/contacts" className="flex items-center justify-between p-4 bg-pink-500/10 border border-pink-500/20 rounded-xl hover:bg-pink-500/20 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-pink-500/30 rounded-lg flex items-center justify-center">
                    <MessageSquare className="w-4 h-4 text-pink-400" />
                  </div>
                  <div>
                    <div className="text-white font-medium">İletişim Mesajları</div>
                    <div className="text-pink-400 text-sm">{openContacts.length} yanıt bekliyor</div>
                  </div>
                </div>
                <div className="text-xs bg-pink-500/20 text-pink-400 px-3 py-1 rounded-lg font-medium">
                  {openContacts.length}
                </div>
              </a>
            )}

            {(artistEdits.length === 0 && bookEdits.length === 0 && openContacts.length === 0) && (
              <div className="text-center py-8">
                <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-3" />
                <div className="text-white font-medium mb-1">Tüm işlemler tamamlandı!</div>
                <div className="text-white/60 text-sm">Bekleyen inceleme bulunmuyor</div>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-cyan-500/20 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-cyan-400" />
            </div>
            <h2 className="text-xl font-semibold text-white">Son Kullanıcılar</h2>
          </div>

          <div className="space-y-3">
            {recentUsers.map((user, index) => (
              <div key={user.id} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                <div className="w-10 h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                  <span className="text-cyan-400 font-medium">{user.name?.charAt(0) || 'U'}</span>
                </div>
                <div className="flex-1">
                  <div className="text-white font-medium">{user.name || 'İsimsiz Kullanıcı'}</div>
                  <div className="text-white/60 text-sm">{user.email}</div>
                </div>
                <div className="text-white/40 text-xs">
                  {new Date(user.createdAt).toLocaleDateString('tr-TR')}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent News */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center">
              <Calendar className="w-5 h-5 text-green-400" />
            </div>
            <h2 className="text-xl font-semibold text-white">Son Haberler</h2>
          </div>

          <div className="space-y-3">
            {recentNews.length > 0 ? recentNews.map((newsItem, index) => (
              <div key={newsItem.id} className="p-3 bg-white/5 rounded-xl">
                <div className="text-white font-medium mb-1">{newsItem.title}</div>
                <div className="text-white/60 text-sm line-clamp-2">{newsItem.content}</div>
                <div className="text-white/40 text-xs mt-2">
                  {new Date(newsItem.createdAt).toLocaleDateString('tr-TR')}
                </div>
              </div>
            )) : (
              <div className="text-center py-6">
                <Calendar className="w-8 h-8 text-white/40 mx-auto mb-2" />
                <div className="text-white/60">Henüz haber yayınlanmamış</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Analytics Dashboard */}
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
          </div>
          <h2 className="text-xl font-semibold text-white">Site Analitikleri</h2>
        </div>
        
        <AnalyticsDashboard />
      </div>

      {/* System Overview */}
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center">
            <Activity className="w-5 h-5 text-purple-400" />
          </div>
          <h2 className="text-xl font-semibold text-white">Sistem Durumu</h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-white/5 rounded-xl">
            <div className="text-2xl font-bold text-white mb-1">{collections.length}</div>
            <div className="text-white/60 text-sm">Koleksiyon</div>
          </div>
          
          <div className="text-center p-4 bg-white/5 rounded-xl">
            <div className="text-2xl font-bold text-white mb-1">{markers.length}</div>
            <div className="text-white/60 text-sm">Marker</div>
          </div>
          
          <div className="text-center p-4 bg-white/5 rounded-xl">
            <div className="text-2xl font-bold text-white mb-1">{news.length}</div>
            <div className="text-white/60 text-sm">Haber</div>
          </div>
          
          <div className="text-center p-4 bg-white/5 rounded-xl">
            <div className="text-2xl font-bold text-green-400 mb-1">Aktif</div>
            <div className="text-white/60 text-sm">Sistem</div>
          </div>
        </div>
      </div>
    </div>
  );
}
