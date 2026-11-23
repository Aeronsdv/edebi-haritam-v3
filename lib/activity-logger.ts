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
  USER_CLUB_REQUEST: "Kulüp kurma talebi gönderdi",
  USER_CLUB_JOIN: "Bir kulübe katıldı",
  USER_CLUB_LEAVE: "Kulüpten ayrıldı",
  USER_EVENT_JOIN: "Etkinliğe katıldı",
  USER_EVENT_LEAVE: "Etkinlik katılımını iptal etti",
  USER_CLUB_EVENT_CREATE: "Kulüp etkinliği oluşturdu",
  USER_CLUB_EVENT_EDIT: "Kulüp etkinliğini düzenledi",
  USER_CLUB_EVENT_DELETE: "Kulüp etkinliğini iptal etti",
  USER_COMMUNITY_EVENT_CREATE: "Topluluk etkinliği oluşturdu",
  USER_COMMUNITY_EVENT_EDIT: "Topluluk etkinliğini düzenledi",
  USER_COMMUNITY_EVENT_DELETE: "Topluluk etkinliğini iptal etti",
  USER_LIBRARY_WORK_CREATE: "Kütüphaneye yeni eser ekledi",
  USER_LIBRARY_WORK_EDIT: "Kütüphane eserini güncelledi",
  USER_LIBRARY_WORK_DELETE: "Kütüphane eserini sildi",
  USER_LIBRARY_ENTRY_CREATE: "Kütüphane eserine yeni bölüm ekledi",
  USER_LIBRARY_ENTRY_EDIT: "Kütüphane bölümünü güncelledi",
  USER_LIBRARY_ENTRY_DELETE: "Kütüphane bölümünü sildi",
  USER_FOLLOW: "Kullanıcıyı takip etti",
  USER_UNFOLLOW: "Kullanıcı takibini bıraktı",
  USER_LIBRARY_FOLLOW: "Kütüphane eserini takip etti",
  USER_CLUB_JOIN_REQUEST: "Kulübe katılma isteği gönderdi",
  USER_CLUB_REQUEST_APPROVE: "Kulüp katılma isteğini onayladı",
  USER_CLUB_REQUEST_REJECT: "Kulüp katılma isteğini reddetti",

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
  ADMIN_CONTACT_REPLY: "Destek mesajını yanıtladı",

  // Admin Aktiviteleri - Kulüp
  ADMIN_CLUB_ADD: "Kulüp oluşturma talebini onayladı (Kulüp ekledi)",
  ADMIN_CLUB_EDIT: "Kulüp bilgilerini düzenledi",
  ADMIN_CLUB_DELETE: "Kulübü sildi",

  // Admin Aktiviteleri - Etkinlik
  ADMIN_EVENT_ADD: "Etkinlik ekledi",
  ADMIN_EVENT_EDIT: "Etkinlik bilgilerini düzenledi",
  ADMIN_EVENT_DELETE: "Etkinliği iptal etti",

  // Admin Aktiviteleri - Kütüphane Eser
  ADMIN_LIBRARY_WORK_EDIT: "Kütüphane eseri bilgilerini düzenledi",
  ADMIN_LIBRARY_WORK_DELETE: "Kütüphane eserini sildi",

  // Admin Aktiviteleri - Kütüphane Bölüm
  ADMIN_LIBRARY_ENTRY_EDIT: "Kütüphane eserine ait bölümü düzenledi",
  ADMIN_LIBRARY_ENTRY_DELETE: "Kütüphane eserine ait bölümü sildi",

  // Admin Aktiviteleri - Kullanıcı, Topluluk, Oyunlaştırma, Sistem
  ADMIN_USER_BAN: "Kullanıcıyı yasakladı",
  ADMIN_USER_UNBAN: "Kullanıcının yasağını kaldırdı",
  ADMIN_USER_GRANT_ADMIN: "Yönetici yetkisi verdi",
  ADMIN_USER_REVOKE_ADMIN: "Yönetici yetkisini aldı",
  ADMIN_USER_VERIFY: "Kullanıcıyı doğruladı",
  ADMIN_USER_UNVERIFY: "Kullanıcı doğrulamasını kaldırdı",
  ADMIN_USER_BADGE_GRANT: "Kullanıcıya rozet verdi",
  ADMIN_USER_BADGE_REVOKE: "Kullanıcıdan rozet aldı",
  ADMIN_POST_EDIT: "Gönderiyi düzenledi",
  ADMIN_POST_DELETE: "Gönderiyi sildi",
  ADMIN_COMMENT_DELETE: "Yorumu sildi",
  ADMIN_REVIEW_DELETE: "Profil yorumunu sildi",
  ADMIN_TAG_EDIT: "Etiketi yeniden adlandırdı",
  ADMIN_TAG_DELETE: "Etiketi sildi",
  ADMIN_MEDIA_DELETE: "Kullanıcı medyasını sildi",
  ADMIN_ACHIEVEMENT_ADD: "Başarım ekledi",
  ADMIN_ACHIEVEMENT_EDIT: "Başarımı düzenledi",
  ADMIN_ACHIEVEMENT_DELETE: "Başarımı sildi",
  ADMIN_ACHIEVEMENT_GRANT: "Başarım verdi",
  ADMIN_DAILY_TASK_EDIT: "Günlük görevleri düzenledi",
  ADMIN_NOTIFICATION_SEND: "Bildirim gönderdi",
  ADMIN_UPLOAD_DELETE: "Yüklenen dosyayı sildi",
  ADMIN_RATE_LIMIT_EDIT: "Hız limitlerini değiştirdi",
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
  CLUB: "Kulüp",
  EVENT: "Etkinlik",
  LIBRARY_WORK: "Kütüphane Eseri",
  LIBRARY_ENTRY: "Kütüphane Bölümü",
  POST: "Gönderi",
  COMMENT: "Yorum",
  REVIEW: "Profil Yorumu",
  TAG: "Etiket",
  MEDIA: "Medya",
  ACHIEVEMENT: "Başarım",
  DAILY_TASK: "Günlük Görev",
  NOTIFICATION: "Bildirim",
  UPLOAD: "Dosya",
  SYSTEM: "Sistem",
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
  USER_CLUB_REQUEST: "FilePlus",
  USER_CLUB_JOIN: "UserCheck",
  USER_CLUB_LEAVE: "UserMinus",
  USER_EVENT_JOIN: "CalendarDays",
  USER_EVENT_LEAVE: "CalendarX",
  USER_CLUB_EVENT_CREATE: "CalendarPlus",
  USER_CLUB_EVENT_EDIT: "Calendar",
  USER_CLUB_EVENT_DELETE: "CalendarX",
  USER_COMMUNITY_EVENT_CREATE: "CalendarPlus",
  USER_COMMUNITY_EVENT_EDIT: "Calendar",
  USER_COMMUNITY_EVENT_DELETE: "CalendarX",
  USER_LIBRARY_WORK_CREATE: "BookOpen",
  USER_LIBRARY_WORK_EDIT: "BookOpen",
  USER_LIBRARY_WORK_DELETE: "BookX",
  USER_LIBRARY_ENTRY_CREATE: "FileEdit",
  USER_LIBRARY_ENTRY_EDIT: "FileEdit",
  USER_LIBRARY_ENTRY_DELETE: "FileX",
  USER_FOLLOW: "UserPlus",
  USER_UNFOLLOW: "UserMinus",
  USER_LIBRARY_FOLLOW: "Bookmark",
  USER_CLUB_JOIN_REQUEST: "UserCheck",
  USER_CLUB_REQUEST_APPROVE: "UserCheck",
  USER_CLUB_REQUEST_REJECT: "UserX",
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
  ADMIN_CONTACT_REPLY: "MessageSquareShare",
  ADMIN_ARTIST_EDIT_APPROVE: "UserCheck",
  ADMIN_ARTIST_EDIT_REJECT: "UserX",
  ADMIN_BOOK_EDIT_APPROVE: "BookCheck",
  ADMIN_BOOK_EDIT_REJECT: "BookX",
  ADMIN_CLUB_ADD: "FolderPlus",
  ADMIN_CLUB_EDIT: "FolderPen",
  ADMIN_CLUB_DELETE: "FolderX",
  ADMIN_EVENT_ADD: "CalendarPlus",
  ADMIN_EVENT_EDIT: "Calendar",
  ADMIN_EVENT_DELETE: "CalendarX",
  ADMIN_LIBRARY_WORK_EDIT: "BookOpen",
  ADMIN_LIBRARY_WORK_DELETE: "BookX",
  ADMIN_LIBRARY_ENTRY_EDIT: "FileEdit",
  ADMIN_LIBRARY_ENTRY_DELETE: "FileX",

  // Admin Aktiviteleri - Kullanıcı, Topluluk, Oyunlaştırma, Sistem
  ADMIN_USER_BAN: "Ban",
  ADMIN_USER_UNBAN: "UserCheck",
  ADMIN_USER_GRANT_ADMIN: "ShieldCheck",
  ADMIN_USER_REVOKE_ADMIN: "ShieldOff",
  ADMIN_USER_VERIFY: "BadgeCheck",
  ADMIN_USER_UNVERIFY: "BadgeX",
  ADMIN_USER_BADGE_GRANT: "Award",
  ADMIN_USER_BADGE_REVOKE: "Award",
  ADMIN_POST_EDIT: "MessageSquare",
  ADMIN_POST_DELETE: "MessageSquareX",
  ADMIN_COMMENT_DELETE: "MessageSquareX",
  ADMIN_REVIEW_DELETE: "StarOff",
  ADMIN_TAG_EDIT: "Hash",
  ADMIN_TAG_DELETE: "Hash",
  ADMIN_MEDIA_DELETE: "ImageOff",
  ADMIN_ACHIEVEMENT_ADD: "Trophy",
  ADMIN_ACHIEVEMENT_EDIT: "Trophy",
  ADMIN_ACHIEVEMENT_DELETE: "Trophy",
  ADMIN_ACHIEVEMENT_GRANT: "Trophy",
  ADMIN_DAILY_TASK_EDIT: "ListChecks",
  ADMIN_NOTIFICATION_SEND: "Bell",
  ADMIN_UPLOAD_DELETE: "FileX",
  ADMIN_RATE_LIMIT_EDIT: "Gauge",
};

// Aktivite renkleri
export const activityActionColors: Record<ActivityAction, { bg: string; text: string; icon: string }> = {
  // Kullanıcı aktiviteleri - mavi tonları
  USER_ARTIST_EDIT: { bg: "dark:bg-sky-500/20 bg-sky-100", text: "dark:text-sky-400 text-sky-700", icon: "dark:text-sky-400 text-sky-700" },
  USER_BOOK_EDIT: { bg: "dark:bg-cyan-500/20 bg-cyan-100", text: "dark:text-cyan-400 text-cyan-700", icon: "dark:text-cyan-400 text-cyan-700" },
  USER_COLLECTION_ADD: { bg: "dark:bg-teal-500/20 bg-teal-100", text: "dark:text-teal-400 text-teal-700", icon: "dark:text-teal-400 text-teal-700" },
  USER_COLLECTION_EDIT: { bg: "dark:bg-emerald-500/20 bg-emerald-100", text: "dark:text-emerald-400 text-emerald-700", icon: "dark:text-emerald-400 text-emerald-700" },
  USER_COLLECTION_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  USER_ROUTE_ADD: { bg: "dark:bg-green-500/20 bg-green-100", text: "dark:text-green-400 text-green-700", icon: "dark:text-green-400 text-green-700" },
  USER_CONTACT_SEND: { bg: "dark:bg-indigo-500/20 bg-indigo-100", text: "dark:text-indigo-400 text-indigo-700", icon: "dark:text-indigo-400 text-indigo-700" },
  USER_CLUB_REQUEST: { bg: "dark:bg-amber-500/20 bg-amber-100", text: "dark:text-amber-400 text-amber-700", icon: "dark:text-amber-400 text-amber-700" },
  USER_CLUB_JOIN: { bg: "dark:bg-emerald-500/20 bg-emerald-100", text: "dark:text-emerald-400 text-emerald-700", icon: "dark:text-emerald-400 text-emerald-700" },
  USER_CLUB_LEAVE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  USER_EVENT_JOIN: { bg: "dark:bg-blue-500/20 bg-blue-100", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  USER_EVENT_LEAVE: { bg: "dark:bg-orange-500/20 bg-orange-100", text: "dark:text-orange-400 text-orange-700", icon: "dark:text-orange-400 text-orange-700" },
  USER_CLUB_EVENT_CREATE: { bg: "dark:bg-indigo-500/20 bg-indigo-100", text: "dark:text-indigo-400 text-indigo-700", icon: "dark:text-indigo-400 text-indigo-700" },
  USER_CLUB_EVENT_EDIT: { bg: "dark:bg-sky-500/20 bg-sky-100", text: "dark:text-sky-400 text-sky-700", icon: "dark:text-sky-400 text-sky-700" },
  USER_CLUB_EVENT_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  USER_COMMUNITY_EVENT_CREATE: { bg: "dark:bg-purple-500/20 bg-purple-100", text: "dark:text-purple-400 text-purple-700", icon: "dark:text-purple-400 text-purple-700" },
  USER_COMMUNITY_EVENT_EDIT: { bg: "dark:bg-sky-500/20 bg-sky-100", text: "dark:text-sky-400 text-sky-700", icon: "dark:text-sky-400 text-sky-700" },
  USER_COMMUNITY_EVENT_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  USER_LIBRARY_WORK_CREATE: { bg: "dark:bg-teal-500/20 bg-teal-100", text: "dark:text-teal-400 text-teal-700", icon: "dark:text-teal-400 text-teal-700" },
  USER_LIBRARY_WORK_EDIT: { bg: "dark:bg-teal-500/20 bg-teal-100", text: "dark:text-teal-400 text-teal-700", icon: "dark:text-teal-400 text-teal-700" },
  USER_LIBRARY_WORK_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  USER_LIBRARY_ENTRY_CREATE: { bg: "dark:bg-cyan-500/20 bg-cyan-100", text: "dark:text-cyan-400 text-cyan-700", icon: "dark:text-cyan-400 text-cyan-700" },
  USER_LIBRARY_ENTRY_EDIT: { bg: "dark:bg-cyan-500/20 bg-cyan-100", text: "dark:text-cyan-400 text-cyan-700", icon: "dark:text-cyan-400 text-cyan-700" },
  USER_LIBRARY_ENTRY_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  USER_FOLLOW: { bg: "dark:bg-indigo-500/20 bg-indigo-100", text: "dark:text-indigo-400 text-indigo-700", icon: "dark:text-indigo-400 text-indigo-700" },
  USER_UNFOLLOW: { bg: "dark:bg-slate-500/20 bg-slate-100", text: "dark:text-slate-400 text-slate-700", icon: "dark:text-slate-400 text-slate-700" },
  USER_LIBRARY_FOLLOW: { bg: "dark:bg-teal-500/20 bg-teal-100", text: "dark:text-teal-400 text-teal-700", icon: "dark:text-teal-400 text-teal-700" },
  USER_CLUB_JOIN_REQUEST: { bg: "dark:bg-amber-500/20 bg-amber-100", text: "dark:text-amber-400 text-amber-700", icon: "dark:text-amber-400 text-amber-700" },
  USER_CLUB_REQUEST_APPROVE: { bg: "dark:bg-emerald-500/20 bg-emerald-100", text: "dark:text-emerald-400 text-emerald-700", icon: "dark:text-emerald-400 text-emerald-700" },
  USER_CLUB_REQUEST_REJECT: { bg: "dark:bg-rose-500/20 bg-rose-100", text: "dark:text-rose-400 text-rose-700", icon: "dark:text-rose-400 text-rose-700" },

  // Admin aktiviteleri - mor/pembe tonları (sanatçı)
  ADMIN_ARTIST_ADD: { bg: "dark:bg-violet-500/20 bg-violet-100", text: "dark:text-violet-400 text-violet-700", icon: "dark:text-violet-400 text-violet-700" },
  ADMIN_ARTIST_EDIT: { bg: "dark:bg-purple-500/20 bg-purple-100", text: "dark:text-purple-400 text-purple-700", icon: "dark:text-purple-400 text-purple-700" },
  ADMIN_ARTIST_DELETE: { bg: "dark:bg-rose-500/20 bg-rose-100", text: "dark:text-rose-400 text-rose-700", icon: "dark:text-rose-400 text-rose-700" },

  // Admin aktiviteleri - turuncu tonları (eser)
  ADMIN_BOOK_ADD: { bg: "dark:bg-orange-500/20 bg-orange-100", text: "dark:text-orange-400 text-orange-700", icon: "dark:text-orange-400 text-orange-700" },
  ADMIN_BOOK_EDIT: { bg: "dark:bg-amber-500/20 bg-amber-100", text: "dark:text-amber-400 text-amber-700", icon: "dark:text-amber-400 text-amber-700" },
  ADMIN_BOOK_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - yeşil tonları (koleksiyon)
  ADMIN_COLLECTION_EDIT: { bg: "dark:bg-lime-500/20 bg-lime-100", text: "dark:text-lime-400 text-lime-700", icon: "dark:text-lime-400 text-lime-700" },
  ADMIN_COLLECTION_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - mavi tonları (rota)
  ADMIN_ROUTE_EDIT: { bg: "dark:bg-blue-500/20 bg-blue-100", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  ADMIN_ROUTE_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - pembe tonları (marker)
  ADMIN_MARKER_ADD: { bg: "dark:bg-pink-500/20 bg-pink-100", text: "dark:text-pink-400 text-pink-700", icon: "dark:text-pink-400 text-pink-700" },
  ADMIN_MARKER_EDIT: { bg: "dark:bg-fuchsia-500/20 bg-fuchsia-100", text: "dark:text-fuchsia-400 text-fuchsia-700", icon: "dark:text-fuchsia-400 text-fuchsia-700" },
  ADMIN_MARKER_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - sarı tonları (rozet)
  ADMIN_BADGE_ADD: { bg: "dark:bg-yellow-500/20 bg-yellow-100", text: "dark:text-yellow-400 text-yellow-700", icon: "dark:text-yellow-400 text-yellow-700" },
  ADMIN_BADGE_EDIT: { bg: "dark:bg-amber-500/20 bg-amber-100", text: "dark:text-amber-400 text-amber-700", icon: "dark:text-amber-400 text-amber-700" },
  ADMIN_BADGE_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - yeşil tonları (haber)
  ADMIN_NEWS_ADD: { bg: "dark:bg-green-500/20 bg-green-100", text: "dark:text-green-400 text-green-700", icon: "dark:text-green-400 text-green-700" },
  ADMIN_NEWS_EDIT: { bg: "dark:bg-emerald-500/20 bg-emerald-100", text: "dark:text-emerald-400 text-emerald-700", icon: "dark:text-emerald-400 text-emerald-700" },
  ADMIN_NEWS_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin aktiviteleri - gri tonları (güncelleme)
  ADMIN_UPDATE_ADD: { bg: "dark:bg-slate-500/20 bg-slate-100", text: "dark:text-slate-400 text-slate-700", icon: "dark:text-slate-400 text-slate-700" },
  ADMIN_UPDATE_EDIT: { bg: "dark:bg-zinc-500/20 bg-zinc-100", text: "dark:text-zinc-400 text-zinc-700", icon: "dark:text-zinc-400 text-zinc-700" },
  ADMIN_UPDATE_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  ADMIN_CONTACT_REPLY: { bg: "dark:bg-amber-500/20 bg-amber-100", text: "dark:text-amber-400 text-amber-700", icon: "dark:text-amber-400 text-amber-700" },

  // Admin aktiviteleri - içerik onay (yeşil: onay, kırmızı: red)
  ADMIN_ARTIST_EDIT_APPROVE: { bg: "dark:bg-emerald-500/20 bg-emerald-100", text: "dark:text-emerald-400 text-emerald-700", icon: "dark:text-emerald-400 text-emerald-700" },
  ADMIN_ARTIST_EDIT_REJECT: { bg: "dark:bg-rose-500/20 bg-rose-100", text: "dark:text-rose-400 text-rose-700", icon: "dark:text-rose-400 text-rose-700" },
  ADMIN_BOOK_EDIT_APPROVE: { bg: "dark:bg-green-500/20 bg-green-100", text: "dark:text-green-400 text-green-700", icon: "dark:text-green-400 text-green-700" },
  ADMIN_BOOK_EDIT_REJECT: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin Aktiviteleri - Kulüp (yeşil ve lacivert tonları)
  ADMIN_CLUB_ADD: { bg: "dark:bg-emerald-500/20 bg-emerald-100", text: "dark:text-emerald-400 text-emerald-700", icon: "dark:text-emerald-400 text-emerald-700" },
  ADMIN_CLUB_EDIT: { bg: "dark:bg-indigo-500/20 bg-indigo-100", text: "dark:text-indigo-400 text-indigo-700", icon: "dark:text-indigo-400 text-indigo-700" },
  ADMIN_CLUB_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin Aktiviteleri - Etkinlik (mavi tonları)
  ADMIN_EVENT_ADD: { bg: "dark:bg-blue-500/20 bg-blue-100", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  ADMIN_EVENT_EDIT: { bg: "dark:bg-sky-500/20 bg-sky-100", text: "dark:text-sky-400 text-sky-700", icon: "dark:text-sky-400 text-sky-700" },
  ADMIN_EVENT_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin Aktiviteleri - Kütüphane Eser (turkuaz tonları)
  ADMIN_LIBRARY_WORK_EDIT: { bg: "dark:bg-teal-500/20 bg-teal-100", text: "dark:text-teal-400 text-teal-700", icon: "dark:text-teal-400 text-teal-700" },
  ADMIN_LIBRARY_WORK_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin Aktiviteleri - Kütüphane Bölüm (mavi tonları)
  ADMIN_LIBRARY_ENTRY_EDIT: { bg: "dark:bg-blue-500/20 bg-blue-100", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  ADMIN_LIBRARY_ENTRY_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },

  // Admin Aktiviteleri - Kullanıcı, Topluluk, Oyunlaştırma, Sistem
  ADMIN_USER_BAN: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  ADMIN_USER_UNBAN: { bg: "dark:bg-emerald-500/20 bg-emerald-100", text: "dark:text-emerald-400 text-emerald-700", icon: "dark:text-emerald-400 text-emerald-700" },
  ADMIN_USER_GRANT_ADMIN: { bg: "dark:bg-blue-500/20 bg-blue-100", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  ADMIN_USER_REVOKE_ADMIN: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  ADMIN_USER_VERIFY: { bg: "dark:bg-blue-500/20 bg-blue-100", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  ADMIN_USER_UNVERIFY: { bg: "dark:bg-amber-500/20 bg-amber-100", text: "dark:text-amber-400 text-amber-700", icon: "dark:text-amber-400 text-amber-700" },
  ADMIN_USER_BADGE_GRANT: { bg: "dark:bg-amber-500/20 bg-amber-100", text: "dark:text-amber-400 text-amber-700", icon: "dark:text-amber-400 text-amber-700" },
  ADMIN_USER_BADGE_REVOKE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  ADMIN_POST_EDIT: { bg: "dark:bg-blue-500/20 bg-blue-100", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  ADMIN_POST_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  ADMIN_COMMENT_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  ADMIN_REVIEW_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  ADMIN_TAG_EDIT: { bg: "dark:bg-blue-500/20 bg-blue-100", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  ADMIN_TAG_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  ADMIN_MEDIA_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  ADMIN_ACHIEVEMENT_ADD: { bg: "dark:bg-emerald-500/20 bg-emerald-100", text: "dark:text-emerald-400 text-emerald-700", icon: "dark:text-emerald-400 text-emerald-700" },
  ADMIN_ACHIEVEMENT_EDIT: { bg: "dark:bg-blue-500/20 bg-blue-100", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  ADMIN_ACHIEVEMENT_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  ADMIN_ACHIEVEMENT_GRANT: { bg: "dark:bg-amber-500/20 bg-amber-100", text: "dark:text-amber-400 text-amber-700", icon: "dark:text-amber-400 text-amber-700" },
  ADMIN_DAILY_TASK_EDIT: { bg: "dark:bg-blue-500/20 bg-blue-100", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  ADMIN_NOTIFICATION_SEND: { bg: "dark:bg-blue-500/20 bg-blue-100", text: "dark:text-blue-400 text-blue-700", icon: "dark:text-blue-400 text-blue-700" },
  ADMIN_UPLOAD_DELETE: { bg: "dark:bg-red-500/20 bg-red-100", text: "dark:text-red-400 text-red-700", icon: "dark:text-red-400 text-red-700" },
  ADMIN_RATE_LIMIT_EDIT: { bg: "dark:bg-white/10 bg-neutral-100", text: "dark:text-neutral-300 text-neutral-700", icon: "dark:text-neutral-300 text-neutral-700" },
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
    const { prisma } = await import("@/lib/prisma");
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
    const { prisma } = await import("@/lib/prisma");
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
    const { prisma } = await import("@/lib/prisma");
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


/** İstekten IP ve tarayıcı bilgisini çıkarır (log kaydına eklemek için). */
export function requestMeta(req?: Request | null): { ipAddress?: string; userAgent?: string } {
  if (!req) return {};
  const h = req.headers;
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || undefined;
  return { ipAddress: ip, userAgent: h.get("user-agent") ?? undefined };
}
