import { prisma } from "@/lib/prisma";
import { Book, Ellipsis, User, Users, MessageSquare, Award, Bell, MapPin, Newspaper, Map, Bookmark, Search, Settings, BarChart3, Calendar, FileText, Shield, LayoutDashboard, List } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  // Check if user is authenticated
  if (!session?.user?.email) {
    redirect("/");
  }

  // Check if user has admin rights
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user?.isAdmin) {
    redirect("/");
  }
  const users = await prisma.user.findMany();
  const artists = await prisma.artist.findMany();
  const books = await prisma.book.findMany();
  const markers = await prisma.marker.findMany();
  const routes = await prisma.route.findMany();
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

  return (
    <div className="min-h-screen">
      <div className="max-w-[1920px] mx-auto flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <div className="lg:w-[420px] w-full">
          <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 relative">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl flex items-center justify-center">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold dark:text-white">Admin Panel</h1>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500">Yönetim Merkezi</p>
                </div>
              </div>
            </div>

            {/* Navigation Sections */}
            <div className="space-y-6">
              {/* Analytics */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <BarChart3 className="w-4 h-4 dark:text-violet-400 text-violet-700" />
                  <h2 className="text-sm font-semibold dark:text-white  uppercase tracking-wider">Analitik</h2>
                </div>
                <div className="space-y-2">
                  <Link href="/admin" className="flex items-center gap-3 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all group">
                    <div className="w-10 h-10 dark:bg-violet-500/20 bg-violet-200 rounded-xl flex items-center justify-center">
                      <LayoutDashboard className="w-5 h-5 dark:text-violet-400 text-violet-700" />
                    </div>
                    <div className="flex-1">
                      <div className="dark:text-white font-medium">Dashboard</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm">Yönetim Merkezi</div>
                    </div>
                  </Link>

                  <Link href="/admin/analytics" className="flex items-center gap-3 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all group">
                    <div className="w-10 h-10 dark:bg-violet-500/20 bg-violet-200 rounded-xl flex items-center justify-center">
                      <BarChart3 className="w-5 h-5 dark:text-violet-400 text-violet-700" />
                    </div>
                    <div className="flex-1">
                      <div className="dark:text-white font-medium">Session Analizi</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm">Detaylı kullanıcı takibi</div>
                    </div>
                  </Link>
                </div>
              </div>

              {/* Ana Yönetim */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <User className="w-4 h-4 dark:text-blue-400 text-blue-700" />
                  <h2 className="text-sm font-semibold dark:text-white uppercase tracking-wider">Ana Yönetim</h2>
                </div>
                <div className="space-y-2">
                  <Link href="/admin/manage/artists" className="flex items-center gap-3 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all group">
                    <div className="w-10 h-10 dark:bg-blue-500/20 bg-blue-200 rounded-xl flex items-center justify-center">
                      <User className="w-5 h-5 dark:text-blue-400 text-blue-700" />
                    </div>
                    <div className="flex-1">
                      <div className="dark:text-white font-medium">Sanatçılar</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm">{artists.length} aktif sanatçı</div>
                    </div>
                  </Link>

                  <Link href="/admin/manage/books" className="flex items-center gap-3 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all group">
                    <div className="w-10 h-10 dark:bg-blue-500/20 bg-blue-200 rounded-xl flex items-center justify-center">
                      <Book className="w-5 h-5 dark:text-blue-400 text-blue-700" />
                    </div>
                    <div className="flex-1">
                      <div className="dark:text-white font-medium">Eserler</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm">{books.length} eser mevcut</div>
                    </div>
                  </Link>

                  <Link href="/admin/manage/collections" className="flex items-center gap-3 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all group">
                    <div className="w-10 h-10 dark:bg-blue-500/20 bg-blue-200 rounded-xl flex items-center justify-center">
                      <Bookmark className="w-5 h-5 dark:text-blue-400 text-blue-700" />
                    </div>
                    <div className="flex-1">
                      <div className="dark:text-white font-medium">Koleksiyonlar</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm">{collections.length} koleksiyon</div>
                    </div>

                  </Link>
                </div>
              </div>

              {/* İçerik Onayları */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="w-4 h-4 dark:text-orange-400 text-orange-700" />
                  <h2 className="text-sm font-semibold dark:text-white uppercase tracking-wider">İçerik Onayları</h2>
                  {(artistEdits.length > 0 || bookEdits.length > 0) && (
                    <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"></div>
                  )}
                </div>
                <div className="space-y-2">
                  <Link href="/admin/manage/edits/artist" className="flex items-center gap-3 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all group">
                    <div className="w-10 h-10 dark:bg-orange-500/20 bg-orange-200 rounded-xl flex items-center justify-center">
                      <User className="w-5 h-5 dark:text-orange-400 text-orange-700" />
                    </div>
                    <div className="flex-1">
                      <div className="dark:text-white font-medium">Sanatçı Düzenlemeleri</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm">Onay bekleyen içerikler</div>
                    </div>
                    {artistEdits.length > 0 && (
                      <div className="text-xs bg-orange-200 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400 px-2 py-1 rounded-full font-medium">
                        {artistEdits.length}
                      </div>
                    )}
                  </Link>

                  <Link href="/admin/manage/edits/book" className="flex items-center gap-3 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all group">
                    <div className="w-10 h-10 dark:bg-orange-500/20 bg-orange-200 rounded-xl flex items-center justify-center">
                      <Book className="w-5 h-5 dark:text-orange-400 text-orange-700" />
                    </div>
                    <div className="flex-1">
                      <div className="dark:text-white font-medium">Eser Düzenlemeleri</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm">Onay bekleyen içerikler</div>
                    </div>
                    {bookEdits.length > 0 && (
                      <div className="text-xs bg-orange-200 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400 px-2 py-1 rounded-full font-medium">
                        {bookEdits.length}
                      </div>
                    )}
                  </Link>
                </div>
              </div>

              {/* Sistem Yönetimi */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Settings className="w-4 h-4 dark:text-neutral-400 text-neutral-700" />
                  <h2 className="text-sm font-semibold dark:text-white uppercase tracking-wider">Sistem Yönetimi</h2>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/admin/manage/markers" className="flex flex-col items-center gap-2 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                    <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                      <MapPin className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
                    </div>
                    <div className="text-center">
                      <div className="dark:text-white font-medium text-sm">Markerlar</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-xs">{markers.length}</div>
                    </div>
                  </Link>

                  <Link href="/admin/manage/routes" className="flex flex-col items-center gap-2 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                    <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                      <Map className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
                    </div>
                    <div className="text-center">
                      <div className="dark:text-white font-medium text-sm">Rotalar</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-xs">{routes.length}</div>
                    </div>
                  </Link>

                  <Link href="/admin/manage/badges" className="flex flex-col items-center gap-2 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                    <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                      <Award className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
                    </div>
                    <div className="text-center">
                      <div className="dark:text-white font-medium text-sm">Rozetler</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-xs">Yönet</div>
                    </div>
                  </Link>

                  <Link href="/admin/manage/news" className="flex flex-col items-center gap-2 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                    <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                      <Newspaper className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
                    </div>
                    <div className="text-center">
                      <div className="dark:text-white font-medium text-sm">Haberler</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-xs">{news.length}</div>
                    </div>
                  </Link>

                  <Link href="/admin/manage/guncellemeler" className="flex flex-col items-center gap-2 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                    <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                      <Calendar className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
                    </div>
                    <div className="text-center">
                      <div className="dark:text-white font-medium text-sm">Güncelleme</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-xs">Changelog</div>
                    </div>
                  </Link>

                  <Link href="/admin/manage/aktiviteler" className="flex flex-col items-center gap-2 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                    <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                      <List className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
                    </div>
                    <div className="text-center">
                      <div className="dark:text-white font-medium text-sm">Aktiviteler</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-xs">Log</div>
                    </div>
                  </Link>
                </div>
              </div>

              {/* Kullanıcı & İletişim */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Users className="w-4 h-4 dark:text-pink-400 text-pink-700" />
                  <h2 className="text-sm font-semibold dark:text-white uppercase tracking-wider">Kullanıcı & İletişim</h2>
                  {openContacts.length > 0 && (
                    <div className="w-2 h-2 bg-pink-500 rounded-full animate-pulse"></div>
                  )}
                </div>
                <div className="space-y-2">
                  <Link href="/admin/manage/users" className="flex items-center gap-3 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all group">
                    <div className="w-10 h-10 dark:bg-pink-500/20 bg-pink-200 rounded-xl flex items-center justify-center">
                      <Users className="w-5 h-5 dark:text-pink-400 text-pink-700" />
                    </div>
                    <div className="flex-1">
                      <div className="dark:text-white font-medium">Kullanıcılar</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm">Toplam {users.length} kullanıcı</div>
                    </div>
                  </Link>

                  <Link href="/admin/manage/contacts" className="flex items-center gap-3 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all group">
                    <div className="w-10 h-10 dark:bg-pink-500/20 bg-pink-200 rounded-xl flex items-center justify-center">
                      <MessageSquare className="w-5 h-5 dark:text-pink-400 text-pink-700" />
                    </div>
                    <div className="flex-1">
                      <div className="dark:text-white font-medium">İletişim Mesajları</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm">Bekleyen işlemler</div>
                    </div>
                    {openContacts.length > 0 && (
                      <div className="text-xs bg-pink-500/20 text-pink-400 px-2 py-1 rounded-full font-medium">
                        {openContacts.length}
                      </div>
                    )}
                  </Link>

                  <Link href="/admin/manage/notifications" className="flex items-center gap-3 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all group">
                    <div className="w-10 h-10 dark:bg-pink-500/20 bg-pink-200 rounded-xl flex items-center justify-center">
                      <Bell className="w-5 h-5 dark:text-pink-400 text-pink-700" />
                    </div>
                    <div className="flex-1">
                      <div className="dark:text-white font-medium">Bildirimler</div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm">Gönder & Yönet</div>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}
