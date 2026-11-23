import {
  HeartPulse,
  Sparkles,
  LayoutDashboard,
  BarChart3,
  Activity,
  Feather,
  BookOpen,
  Library,
  MapPin,
  Route,
  Newspaper,
  Megaphone,
  Users,
  Star,
  MessagesSquare,
  Hash,
  Smile,
  UsersRound,
  Vote,
  CalendarDays,
  BookMarked,
  Trophy,
  Award,
  ListChecks,
  FilePenLine,
  BookCheck,
  ClipboardList,
  Bell,
  LifeBuoy,
  Upload,
  Gauge,
  KeyRound,
  type LucideIcon,
} from "lucide-react";

/** Kenar çubuğundaki sayaçların anahtarları (layout'ta hesaplanır). */
export type AdminCountKey =
  | "users"
  | "artists"
  | "books"
  | "markers"
  | "routes"
  | "collections"
  | "news"
  | "artistEdits"
  | "bookEdits"
  | "openContacts"
  | "clubRequests"
  | "clubs"
  | "clubEvents"
  | "clubLibraryWorks"
  | "communityPosts"
  | "reviews"
  | "tags"
  | "media";

export type AdminNavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  description: string;
  countKey?: AdminCountKey;
  /** Sayaç bir "bekleyen iş" ise kırmızı rozetle vurgulanır */
  attention?: boolean;
  /** Bu bağlantıyla eşleşmemesi gereken alt yollar */
  exact?: boolean;
};

export type AdminNavGroup = { title: string; items: AdminNavItem[] };

export const adminNav: AdminNavGroup[] = [
  {
    title: "Genel",
    items: [
      { title: "Genel Bakış", href: "/admin", icon: LayoutDashboard, description: "Özet, bekleyen işler ve son hareketler", exact: true },
      { title: "Analitik", href: "/admin/analytics", icon: BarChart3, description: "Oturumlar, sayfa görüntülemeleri" },
      { title: "Aktivite Logları", href: "/admin/manage/activity", icon: Activity, description: "Kullanıcı ve yönetici işlemleri" },
    ],
  },
  {
    title: "Onay Bekleyenler",
    items: [
      { title: "Sanatçı Düzenlemeleri", href: "/admin/manage/edits/artist", icon: FilePenLine, description: "Kullanıcı önerileri", countKey: "artistEdits", attention: true },
      { title: "Eser Düzenlemeleri", href: "/admin/manage/edits/book", icon: BookCheck, description: "Kullanıcı önerileri", countKey: "bookEdits", attention: true },
      { title: "Kulüp Başvuruları", href: "/admin/manage/edits/clubs", icon: ClipboardList, description: "Yeni kulüp talepleri", countKey: "clubRequests", attention: true },
      { title: "Destek Talepleri", href: "/admin/manage/contacts", icon: LifeBuoy, description: "Açık iletişim kayıtları", countKey: "openContacts", attention: true },
    ],
  },
  {
    title: "İçerik",
    items: [
      { title: "Sanatçılar", href: "/admin/manage/artists", icon: Feather, description: "Ekle, düzenle, sil", countKey: "artists" },
      { title: "Eserler", href: "/admin/manage/books", icon: BookOpen, description: "Ekle, düzenle, sil", countKey: "books" },
      { title: "Harita Noktaları", href: "/admin/manage/markers", icon: MapPin, description: "Lokasyonlar", countKey: "markers" },
      { title: "Rotalar", href: "/admin/manage/routes", icon: Route, description: "Edebi rotalar", countKey: "routes" },
      { title: "Koleksiyonlar", href: "/admin/manage/collections", icon: Library, description: "Kullanıcı koleksiyonları", countKey: "collections" },
      { title: "Haberler", href: "/admin/manage/news", icon: Newspaper, description: "Haber yayınları", countKey: "news" },
      { title: "Güncellemeler", href: "/admin/manage/updates", icon: Megaphone, description: "Sürüm notları" },
    ],
  },
  {
    title: "Topluluk",
    items: [
      { title: "Kullanıcılar", href: "/admin/manage/users", icon: Users, description: "Yetki, yasak, rozet", countKey: "users" },
      { title: "Gönderiler", href: "/admin/manage/posts", icon: MessagesSquare, description: "Gönderi, yorum, beğeni", countKey: "communityPosts" },
      { title: "Profil Yorumları", href: "/admin/manage/reviews", icon: Star, description: "Kullanıcı değerlendirmeleri", countKey: "reviews" },
      { title: "Etiketler", href: "/admin/manage/tags", icon: Hash, description: "Gönderi etiketleri", countKey: "tags" },
      { title: "Sticker & GIF", href: "/admin/manage/media", icon: Smile, description: "Kullanıcı yüklemeleri", countKey: "media" },
      { title: "Kulüpler", href: "/admin/manage/clubs", icon: UsersRound, description: "Kulüp yönetimi", countKey: "clubs", exact: true },
      { title: "Kulüp Yönetişimi", href: "/admin/manage/clubs/governance", icon: Vote, description: "Seçim, uyarı, devir" },
      { title: "Etkinlikler", href: "/admin/manage/events", icon: CalendarDays, description: "Kulüp ve topluluk", countKey: "clubEvents" },
      { title: "Kütüphane", href: "/admin/manage/library", icon: BookMarked, description: "Ortak okumalar", countKey: "clubLibraryWorks" },
    ],
  },
  {
    title: "Oyunlaştırma",
    items: [
      { title: "Başarımlar", href: "/admin/manage/achievements", icon: Trophy, description: "Başarım tanımları" },
      { title: "Rozetler", href: "/admin/manage/badges", icon: Award, description: "Rozet tanımları" },
      { title: "Günlük Görevler", href: "/admin/manage/daily-tasks", icon: ListChecks, description: "Görev şablonları" },
    ],
  },
  {
    title: "Sistem",
    items: [
      { title: "Bildirim Gönder", href: "/admin/manage/notifications", icon: Bell, description: "Toplu bildirim" },
      { title: "Dosyalar", href: "/admin/manage/uploads", icon: Upload, description: "Yüklenen görseller" },
      { title: "Hız Limitleri", href: "/admin/manage/rate-limits", icon: Gauge, description: "API koruması" },
      { title: "API Planları", href: "/admin/manage/api-plans", icon: KeyRound, description: "Token kotaları" },
      { title: "Yıllık Okuma Özeti", href: "/admin/manage/wrapped", icon: Sparkles, description: "Wrapped açılış zamanı" },
      { title: "Sağlık Kontrolü", href: "/admin/manage/health", icon: HeartPulse, description: "Güvenlik ve sistem denetimi" },
    ],
  },
];

export const allAdminNavItems = adminNav.flatMap((g) => g.items);

export function isAdminNavActive(pathname: string, item: AdminNavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(item.href + "/");
}

/** Yoldan sayfa başlığını bulur (en uzun eşleşme kazanır). */
export function findAdminNavItem(pathname: string): AdminNavItem | undefined {
  return [...allAdminNavItems]
    .sort((a, b) => b.href.length - a.href.length)
    .find((i) => pathname === i.href || pathname.startsWith(i.href + "/"));
}
