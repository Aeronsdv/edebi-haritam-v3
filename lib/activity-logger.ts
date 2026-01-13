import { prisma } from "@/lib/prisma";
import { ActivityAction, ActivityEntityType } from "@prisma/client";

// Aktivite aksiyonlarının Türkçe karşılıkları
export const activityActionLabels: Record<ActivityAction, string> = {
  // Kullanıcı Aktiviteleri
  USER_ARTIST_EDIT: "Sanatçı düzenledi",
  USER_BOOK_EDIT: "Eser düzenledi",
  USER_COLLECTION_ADD: "Koleksiyon ekledi",
  USER_COLLECTION_EDIT: "Koleksiyon düzenledi",
  USER_COLLECTION_DELETE: "Koleksiyon sildi",
  USER_ROUTE_ADD: "Rota ekledi",
  USER_CONTACT_SEND: "İletişim mesajı gönderdi",

  // Admin Aktiviteleri - Sanatçı
  ADMIN_ARTIST_ADD: "Sanatçı ekledi",
  ADMIN_ARTIST_EDIT: "Sanatçı düzenledi",
  ADMIN_ARTIST_DELETE: "Sanatçı sildi",

  // Admin Aktiviteleri - Eser
  ADMIN_BOOK_ADD: "Eser ekledi",
  ADMIN_BOOK_EDIT: "Eser düzenledi",
  ADMIN_BOOK_DELETE: "Eser sildi",

  // Admin Aktiviteleri - Koleksiyon
  ADMIN_COLLECTION_EDIT: "Koleksiyon düzenledi",
  ADMIN_COLLECTION_DELETE: "Koleksiyon sildi",

  // Admin Aktiviteleri - Rota
  ADMIN_ROUTE_EDIT: "Rota düzenledi",
  ADMIN_ROUTE_DELETE: "Rota sildi",

  // Admin Aktiviteleri - Marker
  ADMIN_MARKER_ADD: "Marker ekledi",
  ADMIN_MARKER_EDIT: "Marker düzenledi",
  ADMIN_MARKER_DELETE: "Marker sildi",

  // Admin Aktiviteleri - Rozet
  ADMIN_BADGE_ADD: "Rozet ekledi",
  ADMIN_BADGE_EDIT: "Rozet düzenledi",
  ADMIN_BADGE_DELETE: "Rozet sildi",

  // Admin Aktiviteleri - Haber
  ADMIN_NEWS_ADD: "Haber ekledi",
  ADMIN_NEWS_EDIT: "Haber düzenledi",
  ADMIN_NEWS_DELETE: "Haber sildi",

  // Admin Aktiviteleri - Güncelleme
  ADMIN_UPDATE_ADD: "Güncelleme ekledi",
  ADMIN_UPDATE_EDIT: "Güncelleme düzenledi",
  ADMIN_UPDATE_DELETE: "Güncelleme sildi",

  // Admin Aktiviteleri - İçerik Onay
  ADMIN_ARTIST_EDIT_APPROVE: "Sanatçı düzenlemesini onayladı",
  ADMIN_ARTIST_EDIT_REJECT: "Sanatçı düzenlemesini reddetti",
  ADMIN_BOOK_EDIT_APPROVE: "Eser düzenlemesini onayladı",
  ADMIN_BOOK_EDIT_REJECT: "Eser düzenlemesini reddetti",
};

// Aktivite entity tiplerinin Türkçe karşılıkları
export const entityTypeLabels: Record<ActivityEntityType, string> = {
  USER: "Kullanıcı",
  ARTIST: "Sanatçı",
  BOOK: "Eser",
  COLLECTION: "Koleksiyon",
  ROUTE: "Rota",
  MARKER: "Marker",
  BADGE: "Rozet",
  NEWS: "Haber",
  UPDATE: "Güncelleme",
  CONTACT: "İletişim",
};

// Aktivite ikonları (Lucide icon isimleri)
export const activityActionIcons: Record<ActivityAction, string> = {
  USER_ARTIST_EDIT: "UserPen",
  USER_BOOK_EDIT: "BookMarked",
  USER_COLLECTION_ADD: "FolderPlus",
  USER_COLLECTION_EDIT: "FolderPen",
  USER_COLLECTION_DELETE: "FolderX",
  USER_ROUTE_ADD: "MapPinPlus",
  USER_CONTACT_SEND: "Send",
  ADMIN_ARTIST_ADD: "UserPlus",
  ADMIN_ARTIST_EDIT: "UserPen",
  ADMIN_ARTIST_DELETE: "UserMinus",
  ADMIN_BOOK_ADD: "BookPlus",
  ADMIN_BOOK_EDIT: "BookMarked",
  ADMIN_BOOK_DELETE: "BookX",
  ADMIN_COLLECTION_EDIT: "FolderPen",
  ADMIN_COLLECTION_DELETE: "FolderX",
  ADMIN_ROUTE_EDIT: "Route",
  ADMIN_ROUTE_DELETE: "MapPinX",
  ADMIN_MARKER_ADD: "MapPinPlus",
  ADMIN_MARKER_EDIT: "MapPin",
  ADMIN_MARKER_DELETE: "MapPinX",
  ADMIN_BADGE_ADD: "BadgePlus",
  ADMIN_BADGE_EDIT: "BadgeCheck",
  ADMIN_BADGE_DELETE: "BadgeX",
  ADMIN_NEWS_ADD: "NewspaperIcon",
  ADMIN_NEWS_EDIT: "Newspaper",
  ADMIN_NEWS_DELETE: "FileX",
  ADMIN_UPDATE_ADD: "Bell",
  ADMIN_UPDATE_EDIT: "BellRing",
  ADMIN_UPDATE_DELETE: "BellOff",
  ADMIN_ARTIST_EDIT_APPROVE: "UserCheck",
  ADMIN_ARTIST_EDIT_REJECT: "UserX",
  ADMIN_BOOK_EDIT_APPROVE: "BookCheck",
  ADMIN_BOOK_EDIT_REJECT: "BookX",
};

// Aktivite renkleri
export const activityActionColors: Record<ActivityAction, { bg: string; text: string; icon: string }> = {
  // Kullanıcı aktiviteleri - mavi tonları
  USER_ARTIST_EDIT: { bg: "dark:bg-sky-500/20 bg-sky-200", text: "dark:text-sky-400 text-sky-700", icon: "dark:text-sky-400 text-sky-700" },
  USER_BOOK_EDIT: { bg: "dark:bg-cyan-500/20 bg-cyan-200", text: "dark:text-cyan-400 text-cyan-700", icon: "dark:text-cyan-400 text-cyan-700" },
  USER_COLLECTION_ADD: { bg: "dark:bg-teal-500/20 bg-teal-200", text: "dark:text-teal-400 text-teal-700", icon: "dark:text-teal-400 text-teal-700" },
  USER_COLLECTION_EDIT: { bg: "dark:bg-emerald-500/20 bg-emerald-200", text: "dark:text-emerald-400 text-emerald-700", icon: "dark:text-emerald-400 text-emerald-700" },
  USER_COLLECTION_DELETE: { bg: "dark:bg-red-500/20 bg-red-200", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  USER_ROUTE_ADD: { bg: "dark:bg-green-500/20 bg-green-200", text: "dark:text-green-400 text-green-700", icon: "dark:text-green-400 text-green-700" },
  USER_CONTACT_SEND: { bg: "dark:bg-indigo-500/20 bg-indigo-200", text: "dark:text-indigo-400 text-indigo-700", icon: "dark:text-indigo-400 text-indigo-700" },

  // Admin aktiviteleri - mor/pembe tonları (sanatçı)
  ADMIN_ARTIST_ADD: { bg: "dark:bg-violet-500/20 bg-violet-200", text: "dark:text-violet-400 text-violet-700", icon: "dark:text-violet-400 text-violet-700" },
  ADMIN_ARTIST_EDIT: { bg: "dark:bg-purple-500/20 bg-purple-200", text: "dark:text-purple-400 text-purple-700", icon: "dark:text-purple-400 text-purple-700" },
  ADMIN_ARTIST_DELETE: { bg: "dark:bg-rose-500/20 bg-rose-200", text: "dark:text-rose-400 text-rose-700", icon: "dark:text-rose-400 text-rose-700" },

  // Admin aktiviteleri - turuncu tonları (eser)
  ADMIN_BOOK_ADD: { bg: "dark:bg-orange-500/20 bg-orange-200", text: "dark:text-orange-400 text-orange-700", icon: "dark:text-orange-400 text-orange-700" },
  ADMIN_BOOK_EDIT: { bg: "dark:bg-amber-500/20 bg-amber-200", text: "dark:text-amber-400 text-amber-700", icon: "dark:text-amber-400 text-amber-700" },
  ADMIN_BOOK_DELETE: { bg: "dark:bg-red-500/20 bg-red-200", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - yeşil tonları (koleksiyon)
  ADMIN_COLLECTION_EDIT: { bg: "dark:bg-lime-500/20 bg-lime-200", text: "dark:text-lime-400 text-lime-700", icon: "dark:text-lime-400 text-lime-700" },
  ADMIN_COLLECTION_DELETE: { bg: "dark:bg-red-500/20 bg-red-200", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - mavi tonları (rota)
  ADMIN_ROUTE_EDIT: { bg: "dark:bg-blue-500/20 bg-blue-200", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  ADMIN_ROUTE_DELETE: { bg: "dark:bg-red-500/20 bg-red-200", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - pembe tonları (marker)
  ADMIN_MARKER_ADD: { bg: "dark:bg-pink-500/20 bg-pink-200", text: "dark:text-pink-400 text-pink-700", icon: "dark:text-pink-400 text-pink-700" },
  ADMIN_MARKER_EDIT: { bg: "dark:bg-fuchsia-500/20 bg-fuchsia-200", text: "dark:text-fuchsia-400 text-fuchsia-700", icon: "dark:text-fuchsia-400 text-fuchsia-700" },
  ADMIN_MARKER_DELETE: { bg: "dark:bg-red-500/20 bg-red-200", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - sarı tonları (rozet)
  ADMIN_BADGE_ADD: { bg: "dark:bg-yellow-500/20 bg-yellow-200", text: "dark:text-yellow-400 text-yellow-700", icon: "dark:text-yellow-400 text-yellow-700" },
  ADMIN_BADGE_EDIT: { bg: "dark:bg-amber-500/20 bg-amber-200", text: "dark:text-amber-400 text-amber-700", icon: "dark:text-amber-400 text-amber-700" },
  ADMIN_BADGE_DELETE: { bg: "dark:bg-red-500/20 bg-red-200", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - yeşil tonları (haber)
  ADMIN_NEWS_ADD: { bg: "dark:bg-green-500/20 bg-green-200", text: "dark:text-green-400 text-green-700", icon: "dark:text-green-400 text-green-700" },
  ADMIN_NEWS_EDIT: { bg: "dark:bg-emerald-500/20 bg-emerald-200", text: "dark:text-emerald-400 text-emerald-700", icon: "dark:text-emerald-400 text-emerald-700" },
  ADMIN_NEWS_DELETE: { bg: "dark:bg-red-500/20 bg-red-200", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - gri tonları (güncelleme)
  ADMIN_UPDATE_ADD: { bg: "dark:bg-slate-500/20 bg-slate-200", text: "dark:text-slate-400 text-slate-700", icon: "dark:text-slate-400 text-slate-700" },
  ADMIN_UPDATE_EDIT: { bg: "dark:bg-zinc-500/20 bg-zinc-200", text: "dark:text-zinc-400 text-zinc-700", icon: "dark:text-zinc-400 text-zinc-700" },
  ADMIN_UPDATE_DELETE: { bg: "dark:bg-red-500/20 bg-red-200", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - içerik onay (yeşil: onay, kırmızı: red)
  ADMIN_ARTIST_EDIT_APPROVE: { bg: "dark:bg-emerald-500/20 bg-emerald-200", text: "dark:text-emerald-400 text-emerald-700", icon: "dark:text-emerald-400 text-emerald-700" },
  ADMIN_ARTIST_EDIT_REJECT: { bg: "dark:bg-rose-500/20 bg-rose-200", text: "dark:text-rose-400 text-rose-700", icon: "dark:text-rose-400 text-rose-700" },
  ADMIN_BOOK_EDIT_APPROVE: { bg: "dark:bg-green-500/20 bg-green-200", text: "dark:text-green-400 text-green-700", icon: "dark:text-green-400 text-green-700" },
  ADMIN_BOOK_EDIT_REJECT: { bg: "dark:bg-red-500/20 bg-red-200", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
};

export interface LogActivityParams {
  userId: string;
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId?: string;
  entityName?: string;
  isAdmin?: boolean;
  metadata?: object;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Aktivite loglar
 */
export async function logActivity(params: LogActivityParams) {
  try {
    const activity = await prisma.activityLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        entityName: params.entityName,
        isAdmin: params.isAdmin ?? params.action.startsWith("ADMIN_"),
        metadata: params.metadata,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
    });

    return activity;
  } catch (error) {
    console.error("Activity log error:", error);
    // Hata durumunda sessizce devam et - aktivite logu kritik değil
    return null;
  }
}

/**
 * Son aktiviteleri getir
 */
export async function getRecentActivities(limit: number = 20, includeAdminOnly: boolean = false) {
  try {
    const activities = await prisma.activityLog.findMany({
      where: includeAdminOnly ? { isAdmin: true } : undefined,
      take: limit,
      orderBy: { createdAt: "desc" },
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

    return activities;
  } catch (error) {
    console.error("Get recent activities error:", error);
    return [];
  }
}

/**
 * Kullanıcının aktivitelerini getir
 */
export async function getUserActivities(userId: string, limit: number = 50) {
  try {
    const activities = await prisma.activityLog.findMany({
      where: { userId },
      take: limit,
      orderBy: { createdAt: "desc" },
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

    return activities;
  } catch (error) {
    console.error("Get user activities error:", error);
    return [];
  }
}

/**
 * Zaman farkını insan okunur formata çevir
 */
export function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return "Az önce";
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} dakika önce`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} saat önce`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays} gün önce`;
  }

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return `${diffInWeeks} hafta önce`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} ay önce`;
  }

  const diffInYears = Math.floor(diffInDays / 365);
  return `${diffInYears} yıl önce`;
}
