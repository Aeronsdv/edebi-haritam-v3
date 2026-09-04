"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Book, User, Users, MessageSquare, Award, Bell, MapPin, 
  Newspaper, Map, Bookmark, Settings, BarChart3, Calendar, 
  FileText, Shield, LayoutDashboard, List, Menu, X, 
  Star,
  Upload,
  BookOpen,
  Target,
  Vote,
  Gauge
} from "lucide-react";

interface AdminSidebarProps {
  counts: {
    users: number;
    artists: number;
    books: number;
    markers: number;
    routes: number;
    collections: number;
    news: number;
    artistEdits: number;
    bookEdits: number;
    openContacts: number;
    clubRequests: number;
    clubs: number;
    clubEvents: number;
    clubLibraryWorks: number;
    communityPosts?: number;
  };
}

export default function AdminSidebar({ counts }: AdminSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const toggleSidebar = () => setIsOpen(!isOpen);
  const closeSidebar = () => setIsOpen(false);

  const getLinkClassName = (href: string, isRowLayout: boolean) => {
    const isActive = href === "/admin" 
      ? pathname === "/admin" 
      : pathname.startsWith(href);

    const base = isRowLayout
      ? "flex items-center gap-3 p-3 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all group"
      : "flex flex-col items-center gap-2 p-3 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all";

    const bgClass = isActive
      ? "dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 scale-105"
      : "dark:bg-transparent bg-transparent dark:hover:bg-white/5 hover:bg-black/5 dark:text-neutral-300 text-neutral-600";

    return `${base} ${bgClass}`;
  };

  const sidebarContent = (
    <>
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
        {/* Close button - only visible on mobile */}
        <button 
          onClick={closeSidebar}
          className="lg:hidden p-2 rounded-xl dark:hover:bg-white/10 hover:bg-black/10 transition-colors"
        >
          <X className="w-6 h-6 dark:text-white" />
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="space-y-6">
        {/* Analytics */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 dark:text-violet-400 text-violet-700" />
            <h2 className="text-sm font-semibold dark:text-white uppercase tracking-wider">Analitik</h2>
          </div>
          <div className="space-y-2">
            <Link href="/admin" onClick={closeSidebar} className={getLinkClassName("/admin", true)}>
              <div className="w-10 h-10 dark:bg-violet-500/20 bg-violet-200 rounded-xl flex items-center justify-center">
                <LayoutDashboard className="w-5 h-5 dark:text-violet-400 text-violet-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Dashboard</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Yönetim Merkezi</div>
              </div>
            </Link>

            <Link href="/admin/analytics" onClick={closeSidebar} className={getLinkClassName("/admin/analytics", true)}>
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
            <Link href="/admin/manage/artists" onClick={closeSidebar} className={getLinkClassName("/admin/manage/artists", true)}>
              <div className="w-10 h-10 dark:bg-blue-500/20 bg-blue-200 rounded-xl flex items-center justify-center">
                <User className="w-5 h-5 dark:text-blue-400 text-blue-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Sanatçılar</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">{counts.artists} aktif sanatçı</div>
              </div>
            </Link>

            <Link href="/admin/manage/books" onClick={closeSidebar} className={getLinkClassName("/admin/manage/books", true)}>
              <div className="w-10 h-10 dark:bg-blue-500/20 bg-blue-200 rounded-xl flex items-center justify-center">
                <Book className="w-5 h-5 dark:text-blue-400 text-blue-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Eserler</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">{counts.books} eser mevcut</div>
              </div>
            </Link>

            <Link href="/admin/manage/collections" onClick={closeSidebar} className={getLinkClassName("/admin/manage/collections", true)}>
              <div className="w-10 h-10 dark:bg-blue-500/20 bg-blue-200 rounded-xl flex items-center justify-center">
                <Bookmark className="w-5 h-5 dark:text-blue-400 text-blue-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Koleksiyonlar</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">{counts.collections} koleksiyon</div>
              </div>
            </Link>
          </div>
        </div>

        {/* İçerik Onayları */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-4 h-4 dark:text-orange-400 text-orange-700" />
            <h2 className="text-sm font-semibold dark:text-white uppercase tracking-wider">İçerik Onayları</h2>
            {(counts.artistEdits > 0 || counts.bookEdits > 0 || counts.clubRequests > 0) && (
              <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"></div>
            )}
          </div>
          <div className="space-y-2">
            <Link href="/admin/manage/edits/artist" onClick={closeSidebar} className={getLinkClassName("/admin/manage/edits/artist", true)}>
              <div className="w-10 h-10 dark:bg-orange-500/20 bg-orange-200 rounded-xl flex items-center justify-center">
                <User className="w-5 h-5 dark:text-orange-400 text-orange-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Sanatçı Düzenlemeleri</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Onay bekleyen sanatçılar</div>
              </div>
              {counts.artistEdits > 0 && (
                <div className="text-xs bg-orange-200 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400 px-2 py-1 rounded-full font-medium">
                  {counts.artistEdits}
                </div>
              )}
            </Link>

            <Link href="/admin/manage/edits/book" onClick={closeSidebar} className={getLinkClassName("/admin/manage/edits/book", true)}>
              <div className="w-10 h-10 dark:bg-orange-500/20 bg-orange-200 rounded-xl flex items-center justify-center">
                <Book className="w-5 h-5 dark:text-orange-400 text-orange-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Eser Düzenlemeleri</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Onay bekleyen eserler</div>
              </div>
              {counts.bookEdits > 0 && (
                <div className="text-xs bg-orange-200 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400 px-2 py-1 rounded-full font-medium">
                  {counts.bookEdits}
                </div>
              )}
            </Link>

            <Link href="/admin/manage/edits/clubs" onClick={closeSidebar} className={getLinkClassName("/admin/manage/edits/clubs", true)}>
              <div className="w-10 h-10 dark:bg-orange-500/20 bg-orange-200 rounded-xl flex items-center justify-center">
                <Users className="w-5 h-5 dark:text-orange-400 text-orange-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Kulüp Talepleri</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Onay bekleyen klüpler</div>
              </div>
              {counts.clubRequests > 0 && (
                <div className="text-xs bg-orange-200 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400 px-2 py-1 rounded-full font-medium">
                  {counts.clubRequests}
                </div>
              )}
            </Link>
          </div>
        </div>

        {/* Kullanıcı & İletişim */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 dark:text-pink-400 text-pink-700" />
            <h2 className="text-sm font-semibold dark:text-white uppercase tracking-wider">Kullanıcı & İletişim</h2>
            {counts.openContacts > 0 && (
              <div className="w-2 h-2 bg-pink-500 rounded-full animate-pulse"></div>
            )}
          </div>
          <div className="space-y-2">
            <Link href="/admin/manage/users" onClick={closeSidebar} className={getLinkClassName("/admin/manage/users", true)}>
              <div className="w-10 h-10 dark:bg-pink-500/20 bg-pink-200 rounded-xl flex items-center justify-center">
                <Users className="w-5 h-5 dark:text-pink-400 text-pink-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">Kullanıcılar</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Toplam {counts.users} kullanıcı</div>
              </div>
            </Link>

            <Link href="/admin/manage/contacts" onClick={closeSidebar} className={getLinkClassName("/admin/manage/contacts", true)}>
              <div className="w-10 h-10 dark:bg-pink-500/20 bg-pink-200 rounded-xl flex items-center justify-center">
                <MessageSquare className="w-5 h-5 dark:text-pink-400 text-pink-700" />
              </div>
              <div className="flex-1">
                <div className="dark:text-white font-medium">İletişim Mesajları</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-sm">Bekleyen işlemler</div>
              </div>
              {counts.openContacts > 0 && (
                <div className="text-xs bg-pink-500/20 text-pink-400 px-2 py-1 rounded-full font-medium">
                  {counts.openContacts}
                </div>
              )}
            </Link>

            <Link href="/admin/manage/notifications" onClick={closeSidebar} className={getLinkClassName("/admin/manage/notifications", true)}>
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

        {/* Topluluk Yönetimi */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Settings className="w-4 h-4 dark:text-neutral-400 text-neutral-700" />
            <h2 className="text-sm font-semibold dark:text-white uppercase tracking-wider">Topluluk Yönetimi</h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link href="/admin/manage/posts" onClick={closeSidebar} className={getLinkClassName("/admin/manage/posts", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <MessageSquare className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Gönderiler</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">{counts.communityPosts ?? 0}</div>
              </div>
            </Link>

            <Link href="/admin/manage/clubs" onClick={closeSidebar} className={getLinkClassName("/admin/manage/clubs", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Users className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Kulüpler</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">{counts.clubs}</div>
              </div>
            </Link>

            <Link href="/admin/manage/events" onClick={closeSidebar} className={getLinkClassName("/admin/manage/events", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Calendar className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Etkinlikler</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">{counts.clubEvents}</div>
              </div>
            </Link>

            <Link href="/admin/manage/library" onClick={closeSidebar} className={getLinkClassName("/admin/manage/library", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <BookOpen className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Kütüphane</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">{counts.clubLibraryWorks}</div>
              </div>
            </Link>

            <Link href="/admin/manage/daily-tasks" onClick={closeSidebar} className={getLinkClassName("/admin/manage/daily-tasks", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Target className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Görevler</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">Günlük Havuz</div>
              </div>
            </Link>

            <Link href="/admin/manage/clubs/governance" onClick={closeSidebar} className={getLinkClassName("/admin/manage/clubs/governance", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Vote className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Yönetim & Seçim</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">Denetim</div>
              </div>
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
            <Link href="/admin/manage/markers" onClick={closeSidebar} className={getLinkClassName("/admin/manage/markers", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <MapPin className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Markerlar</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">{counts.markers}</div>
              </div>
            </Link>

            <Link href="/admin/manage/routes" onClick={closeSidebar} className={getLinkClassName("/admin/manage/routes", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Map className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Rotalar</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">{counts.routes}</div>
              </div>
            </Link>

            <Link href="/admin/manage/badges" onClick={closeSidebar} className={getLinkClassName("/admin/manage/badges", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Award className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Rozetler</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">Yönet</div>
              </div>
            </Link>

            <Link href="/admin/manage/news" onClick={closeSidebar} className={getLinkClassName("/admin/manage/news", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Newspaper className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Haberler</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">{counts.news}</div>
              </div>
            </Link>

            <Link href="/admin/manage/updates" onClick={closeSidebar} className={getLinkClassName("/admin/manage/updates", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Calendar className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Güncelleme</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">Changelog</div>
              </div>
            </Link>

            <Link href="/admin/manage/activity" onClick={closeSidebar} className={getLinkClassName("/admin/manage/activity", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <List className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Aktiviteler</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">Log</div>
              </div>
            </Link>
            
            <Link href="/admin/manage/achievements" onClick={closeSidebar} className={getLinkClassName("/admin/manage/achievements", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Star className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Başarımlar</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">Yönet</div>
              </div>
            </Link>

            <Link href="/admin/manage/uploads" onClick={closeSidebar} className={getLinkClassName("/admin/manage/uploads", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Upload className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Yüklemeler</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">Resimler</div>
              </div>
            </Link>

            <Link href="/admin/manage/rate-limits" onClick={closeSidebar} className={getLinkClassName("/admin/manage/rate-limits", false)}>
              <div className="w-10 h-10 dark:bg-neutral-500/20 bg-neutral-200 rounded-xl flex items-center justify-center">
                <Gauge className="w-5 h-5 dark:text-neutral-400 text-neutral-700" />
              </div>
              <div className="text-center">
                <div className="dark:text-white font-medium text-sm">Hız Sınırı</div>
                <div className="dark:text-neutral-400 text-neutral-500 text-xs">Rate Limit</div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </>
  );

  const totalPending = counts.artistEdits + counts.bookEdits + counts.clubRequests + counts.openContacts;

  return (
    <>
      {/* Mobile Header Bar - At the top of content */}
      <div className="lg:hidden w-full mb-2 mt-6">
        <button
          onClick={toggleSidebar}
          className="w-full dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-3 flex items-center gap-4 hover:scale-[1.02] active:scale-[0.98] transition-transform"
        >
          <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center relative">
            <Menu className="w-6 h-6 text-white" />
            {totalPending > 0 && (
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center text-xs text-white font-bold">
                {totalPending > 9 ? '9+' : totalPending}
              </div>
            )}
          </div>
          <div className="flex-1 text-left">
            <div className="dark:text-white font-semibold">Admin Panel</div>
            <div className="dark:text-neutral-400 text-neutral-500 text-sm">Menüyü aç</div>
          </div>
          <Shield className="w-5 h-5 dark:text-neutral-400 text-neutral-500 mr-3" />
        </button>
      </div>

      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar - Desktop: always visible, Mobile: slide in/out */}
      <div className={`
        lg:w-[420px] lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:flex lg:flex-col lg:translate-x-0 lg:opacity-100
        fixed top-0 left-0 h-full w-[85%] max-w-[420px] z-50
        transition-all duration-300 ease-out
        ${isOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 lg:opacity-100'}
      `}>
        <div className="dark:bg-neutral-900 bg-white lg:dark:bg-white/5 lg:bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-none lg:rounded-3xl p-6 h-full lg:h-auto overflow-y-auto">
          {sidebarContent}
        </div>
      </div>
    </>
  );
}
