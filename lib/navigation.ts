import {
  Feather,
  BookOpen,
  GitCompareArrows,
  Sparkles,
  Library,
  Map,
  Route,
  Info,
  ShieldCheck,
  Target,
  Telescope,
  Megaphone,
  Newspaper,
  Users,
  Bot,
  Trophy,
  MessagesSquare,
  Mail,
  CalendarDays,
  BookMarked,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  description: string;
  icon: LucideIcon;
  /** Arama paletinde eşleşme için ek anahtar kelimeler */
  keywords?: string[];
};

export type NavGroup = {
  id: string;
  title: string;
  items: NavItem[];
};

export const discoverNav: NavItem[] = [
  { title: "Sanatçılar", href: "/sanatcilar", description: "Şair ve yazarları keşfedin, takip edin.", icon: Feather, keywords: ["yazar", "şair", "artist"] },
  { title: "Eserler", href: "/eserler", description: "Roman, şiir ve denemeler arasında gezinin.", icon: BookOpen, keywords: ["kitap", "roman", "şiir"] },
  { title: "Harita", href: "/harita", description: "Edebiyatın İstanbul'daki izlerini sürün.", icon: Map, keywords: ["konum", "istanbul"] },
  { title: "Rotalar", href: "/harita/rotalar", description: "Hazır edebi yürüyüş rotalarını inceleyin.", icon: Route, keywords: ["gezi", "yürüyüş"] },
  { title: "Koleksiyonlar", href: "/koleksiyonlar", description: "Tematik listeler oluşturun ve keşfedin.", icon: Library, keywords: ["liste"] },
  { title: "Okuma Hedefim", href: "/okuma", description: "Yıllık hedef koyun, okuduklarınızı kaydedin.", icon: Target, keywords: ["okuma", "hedef", "okuduklarım", "wrapped", "yıllık özet"] },
  { title: "Karşılaştır", href: "/karsilastir", description: "Eserleri yapay zekâ ile kıyaslayın.", icon: GitCompareArrows, keywords: ["kıyas", "ai"] },
  { title: "Edebi Quiz", href: "/quiz", description: "Bilginizi sınayın, puan kazanın.", icon: Sparkles, keywords: ["test", "soru", "oyun"] },
];

export const exploreNav: NavItem[] = [
  { title: "Edebi Asistan", href: "/edebi-asistan", description: "Yapay zekâ destekli edebiyat asistanı.", icon: Bot, keywords: ["ai", "yapay zeka", "sohbet"] },
  { title: "Topluluk", href: "/topluluk", description: "Paylaşımlar, tartışmalar ve okurlar.", icon: MessagesSquare, keywords: ["gönderi", "sosyal"] },
  { title: "Kulüpler", href: "/topluluk/kulupler", description: "Kitap kulüplerine katılın.", icon: Users, keywords: ["kulüp", "grup"] },
  { title: "Etkinlikler", href: "/topluluk/etkinlikler", description: "Yaklaşan okuma buluşmaları.", icon: CalendarDays, keywords: ["etkinlik", "buluşma"] },
  { title: "Kütüphane", href: "/topluluk/kutuphane", description: "Ortak okuma kütüphanesi.", icon: BookMarked, keywords: ["okuma"] },
  { title: "Skor Tablosu", href: "/kullanicilar/skor-tablosu", description: "En aktif okurlar.", icon: Trophy, keywords: ["liderlik", "puan"] },
  { title: "Kullanıcılar", href: "/kullanicilar", description: "Topluluk üyelerini keşfedin.", icon: Users, keywords: ["üye", "profil"] },
  { title: "Haberler", href: "/haberler", description: "Edebiyat dünyasından gelişmeler.", icon: Newspaper, keywords: ["haber"] },
  { title: "Güncellemeler", href: "/guncellemeler", description: "Platformdaki yenilikler.", icon: Megaphone, keywords: ["sürüm", "yenilik"] },
];

export const aboutNav: NavItem[] = [
  { title: "Hakkımızda", href: "/hakkimizda", description: "Karmaşadan uzak, potansiyele yakın.", icon: Info },
  { title: "Misyonumuz", href: "/misyonumuz", description: "İstanbul'un edebiyatını yeni seslerle buluşturmak.", icon: Target },
  { title: "Vizyonumuz", href: "/vizyonumuz", description: "Edebiyatın geleceğini birlikte inşa etmek.", icon: Telescope },
  { title: "Gizlilik", href: "/gizlilik-politikasi", description: "Verileriniz nasıl korunur?", icon: ShieldCheck, keywords: ["kvkk", "çerez"] },
  { title: "İletişim", href: "/iletisim", description: "Bize ulaşın.", icon: Mail, keywords: ["destek", "mesaj"] },
];

export const navGroups: NavGroup[] = [
  { id: "discover", title: "Araştır", items: discoverNav },
  { id: "explore", title: "Keşfet", items: exploreNav },
  { id: "about", title: "Biz", items: aboutNav },
];

export const allNavItems: NavItem[] = navGroups.flatMap((g) => g.items);
