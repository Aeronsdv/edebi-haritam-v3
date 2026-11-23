import { prisma } from "@/lib/prisma";
import type { ReadingYear } from "@/lib/reading-shared";

/**
 * Yıllık özetin (Wrapped) site etkinliği kısmı: sitede geçen süre, en çok gezilen sanatçı/eser,
 * alışkanlıklar, topluluk etkisi ve bir "edebî kişilik". Yalnızca kullanıcının kendi verisi okunur.
 */

export interface RankedItem {
  id: string;
  name: string;
  image: string | null;
  count: number;
}

export interface Persona {
  key: string;
  name: string;
  text: string;
}

export interface SiteYear {
  minutes: number;
  activeDays: number;
  longestStreak: number;
  topHour: number | null;
  topWeekday: number | null;
  /** Sitede en çok vakit geçirenlerin yüzde kaçlık diliminde (ör. 5 → ilk %5). Yeterli veri yoksa null. */
  topPercent: number | null;
  artists: RankedItem[];
  books: RankedItem[];
  artistCount: number;
  bookCount: number;
  routesViewed: number;
  topRoute: RankedItem | null;
  created: { collections: number; routes: number };
  community: { posts: number; comments: number; likesGiven: number; likesReceived: number; followersGained: number };
  clubsJoined: number;
  eventsJoined: number;
  badges: string[];
  achievements: string[];
  persona: Persona;
}

function range(year: number) {
  return { gte: new Date(year, 0, 1), lt: new Date(year + 1, 0, 1) };
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function longestStreak(days: Set<string>, year: number) {
  let best = 0;
  let cur = 0;
  for (let d = new Date(year, 0, 1); d.getFullYear() === year; d.setDate(d.getDate() + 1)) {
    if (days.has(dayKey(d))) best = Math.max(best, ++cur);
    else cur = 0;
  }
  return best;
}

function maxIndex(arr: number[]) {
  const max = Math.max(...arr);
  return max > 0 ? arr.indexOf(max) : null;
}

function pickPersona(s: Omit<SiteYear, "persona">, reading: ReadingYear | null): Persona {
  const night = s.topHour !== null && (s.topHour >= 22 || s.topHour < 5);
  const scores: Array<[number, Persona]> = [
    [(reading?.stats.count ?? 0) * 3, { key: "reader", name: "Kitap Kurdu", text: "Sayfalar arasında yaşadın; okuma listen yıl boyu hiç durmadı." }],
    [s.artistCount * 1.2 + s.artists.reduce((a, b) => a + b.count, 0) * 0.3, { key: "hunter", name: "Yazar Avcısı", text: "Şairlerin ve yazarların izini bıkmadan sürdün; biyografiler senin pusulan oldu." }],
    [s.routesViewed * 4 + s.created.routes * 8, { key: "explorer", name: "Şehir Gezgini", text: "İstanbul'un edebî sokaklarını haritada adım adım dolaştın." }],
    [s.community.posts * 4 + s.community.comments * 2 + s.community.likesReceived * 0.5 + s.clubsJoined * 6, { key: "voice", name: "Topluluğun Sesi", text: "Paylaştın, yorumladın, tartıştın; topluluk seninle canlandı." }],
    [s.bookCount * 1.5 + s.created.collections * 6, { key: "curator", name: "Küratör", text: "Eserleri keşfedip derledin; kendi edebî kütüphaneni kurdun." }],
  ];
  const [score, persona] = scores.sort((a, b) => b[0] - a[0])[0];
  if (score <= 0) return { key: "newcomer", name: "Yeni Yolcu", text: "Edebî yolculuğun daha yeni başlıyor; gelecek yıl seni çok şey bekliyor." };
  if (night) return { ...persona, name: `Gece Kuşu ${persona.name}`, text: `${persona.text} Üstelik çoğunu gece yarısı yaptın.` };
  return persona;
}

async function rankViews(
  rows: Array<{ id: string; count: number }>,
  lookup: (ids: string[]) => Promise<Array<{ id: string; name: string; image: string | null }>>
): Promise<RankedItem[]> {
  const top = rows.sort((a, b) => b.count - a.count).slice(0, 5);
  if (!top.length) return [];
  const info = new Map((await lookup(top.map((t) => t.id))).map((x) => [x.id, x]));
  return top.flatMap((t) => {
    const x = info.get(t.id);
    return x ? [{ id: x.id, name: x.name, image: x.image, count: t.count }] : [];
  });
}

export async function getSiteYear(userId: string, year: number, reading: ReadingYear | null): Promise<SiteYear> {
  const when = range(year);

  const [
    sessions,
    pageViews,
    artistViews,
    bookViews,
    routeViews,
    collectionsCreated,
    routesCreated,
    posts,
    comments,
    likesGiven,
    likesReceived,
    followersGained,
    clubsJoined,
    clubEvents,
    communityEvents,
    badges,
    achievements,
    allTimes,
  ] = await Promise.all([
    prisma.analyticsSession.findMany({ where: { userId, startTime: when }, select: { duration: true, startTime: true } }),
    prisma.analyticsPageView.findMany({ where: { userId, timestamp: when }, select: { timestamp: true } }),
    prisma.artistView.groupBy({ by: ["artistId"], where: { userId, viewedAt: when }, _count: { _all: true } }),
    prisma.bookView.groupBy({ by: ["bookId"], where: { userId, viewedAt: when }, _count: { _all: true } }),
    prisma.routeView.groupBy({ by: ["routeId"], where: { userId, viewedAt: when }, _count: { _all: true } }),
    prisma.collection.count({ where: { userId, createdAt: when } }),
    prisma.route.count({ where: { userId, createdAt: when } }),
    prisma.communityPost.count({ where: { authorId: userId, createdAt: when } }),
    prisma.communityPostComment.count({ where: { authorId: userId, createdAt: when } }),
    prisma.communityPostLike.count({ where: { userId, createdAt: when } }),
    prisma.communityPostLike.count({ where: { post: { authorId: userId }, createdAt: when, NOT: { userId } } }),
    prisma.follow.count({ where: { followingId: userId, createdAt: when } }),
    prisma.clubMember.count({ where: { userId, joinedAt: when } }),
    prisma.clubEventParticipant.count({ where: { userId, joinedAt: when } }),
    prisma.communityEventParticipant.count({ where: { userId, joinedAt: when } }),
    prisma.userBadge.findMany({ where: { userId, grantedAt: when }, select: { badge: { select: { name: true } } }, orderBy: { grantedAt: "desc" }, take: 6 }),
    prisma.userAchievement.findMany({ where: { userId, unlockedAt: when }, select: { achievement: { select: { name: true } } }, orderBy: { unlockedAt: "desc" }, take: 6 }),
    prisma.analyticsSession.groupBy({ by: ["userId"], where: { startTime: when, userId: { not: null } }, _sum: { duration: true } }),
  ]);

  // Süre: oturum süreleri (saniye). Kapanmamış oturumların süresi bilinmez, hesaba katılmaz.
  const seconds = sessions.reduce((s, x) => s + (x.duration ?? 0), 0);

  // Alışkanlıklar: sayfa görüntüleme zamanlarından
  const hours = Array.from({ length: 24 }, () => 0);
  const weekdays = Array.from({ length: 7 }, () => 0);
  const days = new Set<string>();
  for (const { timestamp } of pageViews) {
    hours[timestamp.getHours()]++;
    weekdays[timestamp.getDay()]++;
    days.add(dayKey(timestamp));
  }
  for (const { startTime } of sessions) days.add(dayKey(startTime));

  // Yüzdelik dilim: bu yıl sitede vakit geçiren kullanıcılar arasında
  let topPercent: number | null = null;
  const totals = allTimes.map((t) => t._sum.duration ?? 0).filter((n) => n > 0);
  if (seconds > 0 && totals.length >= 5) {
    const ahead = totals.filter((n) => n > seconds).length;
    topPercent = Math.max(1, Math.ceil(((ahead + 1) / totals.length) * 100));
  }

  const [artists, books, topRoutes] = await Promise.all([
    rankViews(
      artistViews.map((v) => ({ id: v.artistId, count: v._count._all })),
      (ids) => prisma.artist.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, image: true } })
    ),
    rankViews(
      bookViews.map((v) => ({ id: v.bookId, count: v._count._all })),
      (ids) => prisma.book.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, image: true } })
    ),
    rankViews(
      routeViews.map((v) => ({ id: v.routeId, count: v._count._all })),
      async (ids) =>
        (await prisma.route.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } })).map((r) => ({ id: r.id, name: r.title, image: null }))
    ),
  ]);

  const base: Omit<SiteYear, "persona"> = {
    minutes: Math.round(seconds / 60),
    activeDays: days.size,
    longestStreak: longestStreak(days, year),
    topHour: maxIndex(hours),
    topWeekday: maxIndex(weekdays),
    topPercent,
    artists,
    books,
    artistCount: artistViews.length,
    bookCount: bookViews.length,
    routesViewed: routeViews.length,
    topRoute: topRoutes[0] ?? null,
    created: { collections: collectionsCreated, routes: routesCreated },
    community: { posts, comments, likesGiven, likesReceived, followersGained },
    clubsJoined,
    eventsJoined: clubEvents + communityEvents,
    badges: badges.map((b) => b.badge.name),
    achievements: achievements.map((a) => a.achievement.name),
  };
  return { ...base, persona: pickPersona(base, reading) };
}
