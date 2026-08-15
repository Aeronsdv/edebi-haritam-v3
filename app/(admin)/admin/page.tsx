import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { TrendingUp, TrendingDown, Users, BookOpen, MapPin, Calendar, Eye, MessageSquare, Award, Activity, Clock, CheckCircle2, AlertCircle, BarChart3, User, Book, Contact } from "lucide-react";
import AnalyticsDashboard from "@/components/admin/analytics/AnalyticsDashboard";
import ActivityList from "@/components/admin/ActivityList";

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
  const clubRequests = await prisma.clubRequest.findMany({
    where: { status: 'PENDING' }
  });
  // Recent activities
  const recentActivities = await prisma.activityLog.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          isAdmin: true,
        },
      },
    },
  });

  const recentUsers = await prisma.user.findMany({
    take: 8,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      createdAt: true,
    },
  });

  // Günlük artış/azalış için zaman aralıkları
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  // Günlük yeni kayıtlar
  const newUsersToday = await prisma.user.count({
    where: { createdAt: { gte: startOfToday } },
  });
  const newUsersYesterday = await prisma.user.count({
    where: { createdAt: { gte: startOfYesterday, lt: startOfToday } },
  });

  const newBooksToday = await prisma.book.count({
    where: { createdAt: { gte: startOfToday } },
  });
  const newBooksYesterday = await prisma.book.count({
    where: { createdAt: { gte: startOfYesterday, lt: startOfToday } },
  });

  const newArtistsToday = await prisma.artist.count({
    where: { createdAt: { gte: startOfToday } },
  });
  const newArtistsYesterday = await prisma.artist.count({
    where: { createdAt: { gte: startOfYesterday, lt: startOfToday } },
  });

  const newPendingEditsToday = await prisma.artistEdit.count({
    where: { status: 'PENDING', createdAt: { gte: startOfToday } },
  }) + await prisma.bookEdit.count({
    where: { status: 'PENDING', createdAt: { gte: startOfToday } },
  });

  const newPendingEditsYesterday = await prisma.artistEdit.count({
    where: { status: 'PENDING', createdAt: { gte: startOfYesterday, lt: startOfToday } },
  }) + await prisma.bookEdit.count({
    where: { status: 'PENDING', createdAt: { gte: startOfYesterday, lt: startOfToday } },
  });

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="dark:bg-white bg-black backdrop-blur-xl rounded-3xl p-8">
        <div className="flex items-center justify-between max-md:flex-col max-md:items-center max-md:justify-center">
          <div className="max-md:flex-col max-md:items-center max-md:justify-center">
            <h1 className="text-3xl font-bold dark:text-neutral-900 text-white mb-2 max-md:text-center">Admin Paneline Hoş Geldiniz</h1>
            <p className="dark:text-neutral-900 text-white text-lg max-md:text-center">
              Edebi Haritam yönetim merkezi - Tüm içeriklerinizi buradan yönetebilirsiniz
            </p>
          </div>
          <div className="text-right max-md:text-center max-md:mt-4">
            <div className="dark:text-neutral-900 text-white/60 text-sm">Bugün</div>
            <div className="dark:text-neutral-900 text-white font-semibold text-lg">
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
        {/* Kullanıcılar */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 from-violet-200 to-purple-100 dark:to-transparent" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Users className="w-6 h-6 dark:text-violet-200 text-violet-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Kullanıcılar</div>
                <div className="text-2xl font-semibold dark:text-white">{users.length}</div>
              </div>
            </div>
            {newUsersToday - newUsersYesterday >= 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full dark:bg-emerald-500/20 bg-emerald-200 dark:text-emerald-400 text-emerald-700 px-3 py-1.5 text-xs font-semibold">
                <TrendingUp className="w-4 h-4" />
                {newUsersToday - newUsersYesterday}
              </span>
            ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full dark:bg-rose-500/20 bg-rose-200 dark:text-rose-400 text-rose-700 px-3 py-1.5 text-xs font-semibold">
                <TrendingDown className="w-4 h-4" />
                {newUsersToday - newUsersYesterday}
              </span>
            )}
          </div>
        </div>

        {/* Eserler */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <BookOpen className="w-6 h-6 dark:text-blue-200 text-blue-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Eserler</div>
                <div className="text-2xl font-semibold dark:text-white">{books.length}</div>
              </div>
            </div>
            {newBooksToday - newBooksYesterday >= 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full dark:bg-emerald-500/20 bg-emerald-200 dark:text-emerald-400 text-emerald-700 px-3 py-1.5 text-xs font-semibold">
                <TrendingUp className="w-4 h-4" />
                {newBooksToday - newBooksYesterday}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full dark:bg-rose-500/20 bg-rose-200 dark:text-rose-400 text-rose-700 px-3 py-1.5 text-xs font-semibold">
                <TrendingDown className="w-4 h-4" />
                {newBooksToday - newBooksYesterday}
              </span>
            )}
          </div>
        </div>

        {/* Sanatçılar */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 dark:border-white/5 bg-black/5 border-black/5 backdrop-blur-2xl p-6 ">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-orange-500/20 dark:via-amber-500/10 dark:to-transparent from-orange-200 to-amber-100" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <User className="w-6 h-6 dark:text-orange-200 text-orange-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Sanatçılar</div>
                <div className="text-2xl font-semibold dark:text-white">{artists.length}</div>
              </div>
            </div>
            {newArtistsToday - newArtistsYesterday >= 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full dark:bg-emerald-500/20 bg-emerald-200 dark:text-emerald-400 text-emerald-700 px-3 py-1.5 text-xs font-semibold">
                <TrendingUp className="w-4 h-4" />
                {newArtistsToday - newArtistsYesterday}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full dark:bg-rose-500/20 bg-rose-200 dark:text-rose-400 text-rose-700 px-3 py-1.5 text-xs font-semibold">
                <TrendingDown className="w-4 h-4" />
                {newArtistsToday - newArtistsYesterday}
              </span>
            )}
          </div>
        </div>

        {/* Bekleyen Onay */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6 ">
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-neutral-500/20  backdrop-blur flex items-center justify-center shadow-inner">
                <Activity className="w-6 h-6 dark:text-neutral-200 text-neutral-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Bekleyen Onay</div>
                <div className="text-2xl font-semibold dark:text-white">{artistEdits.length + bookEdits.length + clubRequests.length}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quick Actions */}
        <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-xl font-semibold dark:text-white">Hızlı İşlemler</h2>
          </div>
          
          <div className="space-y-4">
            <a href="/admin/add/artists" className="flex items-center gap-4 p-4 dark:bg-white/5 bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl transition-all group">
              <div className="w-10 h-10 dark:bg-violet-500/20 bg-violet-200 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 dark:text-violet-400 text-violet-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Yeni Sanatçı Ekle</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Veritabanına yeni sanatçı kaydet</div>
              </div>
            </a>

            <a href="/admin/add/books" className="flex items-center gap-4 p-4 dark:bg-white/5 bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl transition-all group">
              <div className="w-10 h-10 dark:bg-blue-500/20 bg-blue-200 rounded-lg flex items-center justify-center">
                <BookOpen className="w-5 h-5 dark:text-blue-400 text-blue-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Yeni Eser Ekle</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Koleksiyona yeni eser dahil et</div>
              </div>
            </a>

            <a href="/admin/analytics" className="flex items-center gap-4 p-4 dark:bg-white/5 bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl transition-all group">
              <div className="w-10 h-10 dark:bg-orange-500/20 bg-orange-200 rounded-lg flex items-center justify-center">
                <Activity className="w-5 h-5 dark:text-orange-400 text-orange-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Analytics & Session</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Detaylı kullanıcı analizi</div>
              </div>
            </a>

            <a href="/admin/manage/guncellemeler" className="flex items-center gap-4 p-4 dark:bg-white/5 bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl transition-all group">
              <div className="w-10 h-10 bg-neutral-500/20  rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Site Güncellemeleri</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Changelog yönetimi</div>
              </div>
            </a>

            <Link href="/admin/manage/posts" className="flex items-center gap-4 p-4 dark:bg-white/5 bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl transition-all group">
              <div className="w-10 h-10 dark:bg-blue-500/20 bg-blue-200 rounded-lg flex items-center justify-center">
                <MessageSquare className="w-5 h-5 dark:text-blue-400 text-blue-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Topluluk Gönderileri</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Topluluk postlarını incele, filtrele ve yönet</div>
              </div>
            </Link>

            <Link href="/admin/manage/events" className="flex items-center gap-4 p-4 dark:bg-white/5 bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl transition-all group">
              <div className="w-10 h-10 dark:bg-violet-500/20 bg-violet-200 rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 dark:text-violet-400 text-violet-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Kulüp Etkinlikleri</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Kulüp etkinliklerini incele, düzenle ve iptal et</div>
              </div>
            </Link>

            <Link href="/admin/manage/library" className="flex items-center gap-4 p-4 dark:bg-white/5 bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl transition-all group">
              <div className="w-10 h-10 dark:bg-blue-500/20 bg-blue-200 rounded-lg flex items-center justify-center">
                <BookOpen className="w-5 h-5 dark:text-blue-400 text-blue-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Kulüp Kütüphanesi</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Kulüp kütüphane eserlerini ve girdilerini yönet</div>
              </div>
            </Link>
          </div>
        </div>

        {/* Pending Reviews */}
        <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-xl font-semibold dark:text-white">Bekleyen Aksiyonlar</h2>
          </div>

          <div className="space-y-4">
            {artistEdits.length > 0 && (
              <a href="/admin/manage/edits/artist" className="flex items-center gap-4 p-4 dark:bg-white/5 bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl transition-all group">
                <div className="w-10 h-10 dark:bg-orange-500/20 bg-orange-200 rounded-lg flex items-center justify-center animate-pulse duration-500">
                  <User className="w-5 h-5 dark:text-orange-400 text-orange-700" />
                </div>
                <div className="flex-1 animate-pulse duration-500">
                  <div className="dark:text-white font-medium">Sanatçı Düzenlemeleri</div>
                  <div className="dark:text-neutral-400 text-neutral-500 text-sm">{artistEdits.length} onay bekliyor</div>
                </div>
              </a>
            )}

            {bookEdits.length > 0 && (
              <a href="/admin/manage/edits/book" className="flex items-center gap-4 p-4 dark:bg-white/5 bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl transition-all group">
                <div className="w-10 h-10 dark:bg-orange-500/20 bg-orange-200 rounded-lg flex items-center justify-center animate-pulse duration-500">
                  <Book className="w-5 h-5 dark:text-orange-400 text-orange-700" />
                </div>
                <div className="flex-1 animate-pulse duration-500">
                  <div className="dark:text-white font-medium">Eser Düzenlemeleri</div>
                  <div className="dark:text-neutral-400 text-neutral-500 text-sm">{bookEdits.length} onay bekliyor</div>
                </div>
              </a>
            )}

            {clubRequests.length > 0 && (
              <a href="/admin/manage/edits/clubs" className="flex items-center gap-4 p-4 dark:bg-white/5 bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl transition-all group">
                <div className="w-10 h-10 dark:bg-orange-500/20 bg-orange-200 rounded-lg flex items-center justify-center animate-pulse duration-500">
                  <Users className="w-5 h-5 dark:text-orange-400 text-orange-700" />
                </div>
                <div className="flex-1 animate-pulse duration-500">
                  <div className="dark:text-white font-medium">Kulüp Talepleri</div>
                  <div className="dark:text-neutral-400 text-neutral-500 text-sm">{clubRequests.length} onay bekliyor</div>
                </div>
              </a>
            )}

            {openContacts.length > 0 && (
               <a href="/admin/manage/contacts" className="flex items-center gap-4 p-4 dark:bg-white/5 bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl transition-all group">
                <div className="w-10 h-10 bg-neutral-500/20  rounded-lg flex items-center justify-center animate-pulse duration-500">
                  <MessageSquare className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
                </div>
                <div className="flex-1 animate-pulse duration-500">
                  <div className="dark:text-white font-medium">Site İletişimleri</div>
                  <div className="dark:text-neutral-400 text-neutral-500 text-sm">Açık iletişim talepleri: {openContacts.length}</div>
                </div>
              </a>
            )}

            {(artistEdits.length === 0 && bookEdits.length === 0 && openContacts.length === 0 && clubRequests.length === 0) && (
              <div className="text-center py-8">
                <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-3" />
                <div className="dark:text-white font-medium mb-1">Tüm işlemler tamamlandı!</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Bekleyen inceleme bulunmuyor</div>
              </div>
            )}
          </div>
        </div>

        {/* Recent Users */}
        <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-xl font-semibold dark:text-white">Son Kullanıcılar</h2>
          </div>

          <div className="space-y-3">
            {recentUsers.length > 0 ? recentUsers.map((user) => (
              <div key={user.id} className="p-3 dark:bg-white/5 bg-black/10 rounded-xl">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {user.image ? (
                      <img
                        src={user.image}
                        alt={user.name || 'Kullanıcı görseli'}
                        className="w-10 h-10 rounded-full object-cover border border-white/10"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-400/40 to-indigo-500/40 flex items-center justify-center text-sm font-semibold dark:text-white text-neutral-800">
                        {(user.name || 'U')[0]?.toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="dark:text-white font-medium">{user.name || 'İsimsiz Kullanıcı'}</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm">{user.email || 'E-posta yok'}</div>
                    </div>
                  </div>
                  <div className="dark:text-neutral-400 text-neutral-500 text-xs whitespace-nowrap max-md:hidden">
                    {new Date(user.createdAt).toLocaleDateString('tr-TR')}
                  </div>
                </div>
              </div>
            )) : (
              <div className="text-center py-6">
                <Users className="w-8 h-8 dark:text-neutral-400 text-neutral-500 mx-auto mb-2" />
                <div className="dark:text-neutral-400 text-neutral-500">Henüz kullanıcı bulunmuyor</div>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-xl font-semibold dark:text-white">Son Aktiviteler</h2>
          </div>

          <ActivityList 
            activities={recentActivities} 
            emptyMessage="Henüz aktivite kaydedilmemiş"
          />
        </div>
      </div>

      {/* Analytics Dashboard */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <h2 className="text-xl font-semibold dark:text-white">Site Analitikleri</h2>
        </div>
        
        <AnalyticsDashboard />
      </div>
    </div>
  );
}
