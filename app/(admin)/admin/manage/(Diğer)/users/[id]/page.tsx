import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  ArrowUpRight,
  BadgeCheck,
  Ban,
  ShieldCheck,
  MessagesSquare,
  Star,
  Users,
  Library,
  Route as RouteIcon,
  FilePenLine,
  UsersRound,
  MonitorSmartphone,
  Mail,
  CalendarDays,
  Activity,
  Heart,
  MessageCircle,
} from "lucide-react";
import ActivityList from "@/components/admin/ActivityList";
import UserManageActions from "@/components/admin/UserManageActions";
import { AdminPanel, StatCard, AdminEmpty } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      bio: true,
      isAdmin: true,
      isBanned: true,
      verified: true,
      createdAt: true,
      userBadges: { include: { badge: true } },
    },
  });
  if (!user) notFound();

  const [
    posts,
    comments,
    likesGiven,
    reviewsWritten,
    reviewsReceived,
    followers,
    following,
    collections,
    routes,
    artistEdits,
    bookEdits,
    clubMemberships,
    sessionsCount,
    activities,
    recentPosts,
    recentSessions,
    allBadges,
  ] = await Promise.all([
    prisma.communityPost.count({ where: { authorId: id } }),
    prisma.communityPostComment.count({ where: { authorId: id } }),
    prisma.communityPostLike.count({ where: { userId: id } }),
    prisma.userReview.count({ where: { reviewerId: id } }),
    prisma.userReview.count({ where: { userId: id } }),
    prisma.follow.count({ where: { followingId: id } }),
    prisma.follow.count({ where: { followerId: id } }),
    prisma.collection.count({ where: { userId: id } }),
    prisma.route.count({ where: { userId: id } }),
    prisma.artistEdit.count({ where: { userId: id } }),
    prisma.bookEdit.count({ where: { userId: id } }),
    prisma.clubMember.findMany({ where: { userId: id }, include: { club: { select: { id: true, name: true } } }, take: 12 }),
    prisma.analyticsSession.count({ where: { userId: id } }),
    prisma.activityLog.findMany({
      where: { userId: id },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { user: { select: { id: true, name: true, email: true, image: true, isAdmin: true } } },
    }),
    prisma.communityPost.findMany({
      where: { authorId: id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, content: true, createdAt: true, category: true },
    }),
    prisma.analyticsSession.findMany({
      where: { userId: id },
      orderBy: { startTime: "desc" },
      take: 6,
      select: { id: true, startTime: true, deviceType: true, browser: true, os: true, city: true, country: true, pageViewCount: true, duration: true },
    }),
    prisma.badge.findMany({ select: { id: true, name: true, description: true, icon: true, color: true, textColor: true } }),
  ]);

  const status = user.isBanned
    ? { label: "Yasaklı", cls: "bg-red-500/10 text-red-600 dark:text-red-400", icon: Ban }
    : user.isAdmin
      ? { label: "Yönetici", cls: "bg-blue-600/10 text-blue-700 dark:text-blue-300", icon: ShieldCheck }
      : { label: "Üye", cls: "bg-black/[0.05] text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300", icon: Users };

  return (
    <div className="space-y-6">
      {/* Profil başlığı */}
      <div className="flex flex-col gap-5 rounded-[26px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03] md:flex-row md:items-center">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="size-20 rounded-full object-cover ring-4 ring-black/[0.03] dark:ring-white/[0.05]" />
        ) : (
          <span className="flex size-20 items-center justify-center rounded-full bg-neutral-200 text-2xl font-semibold dark:bg-white/10">
            {(user.name ?? "?").charAt(0)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[28px] font-semibold tracking-[-0.03em]">{user.name ?? "İsimsiz kullanıcı"}</h1>
            {user.verified && <BadgeCheck className="size-6 text-blue-600 dark:text-blue-400" />}
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium ${status.cls}`}>
              <status.icon className="size-3.5" /> {status.label}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-neutral-500">
            <span className="flex items-center gap-1.5"><Mail className="size-3.5" /> {user.email}</span>
            <span className="flex items-center gap-1.5"><CalendarDays className="size-3.5" /> {user.createdAt.toLocaleDateString("tr-TR", { dateStyle: "long" })} tarihinde katıldı</span>
            <span className="font-mono text-[12px]">#{user.id}</span>
          </div>
          {user.bio && <p className="mt-3 max-w-2xl text-[14px] text-neutral-600 dark:text-neutral-400">{user.bio}</p>}
          {user.userBadges.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {user.userBadges.map((ub) => (
                <span key={ub.id} className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${ub.badge.color} ${ub.badge.textColor}`}>
                  {ub.badge.name}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-start gap-2 md:items-end">
          <Link
            href={`/kullanicilar/${user.id}`}
            target="_blank"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-black/[0.04] px-3.5 text-[13px] font-medium hover:bg-black/[0.07] dark:bg-white/[0.06] dark:hover:bg-white/[0.1]"
          >
            Profili aç <ArrowUpRight className="size-3.5" />
          </Link>
          <UserManageActions
            user={{ id: user.id, name: user.name, email: user.email, isAdmin: user.isAdmin, isBanned: user.isBanned, verified: user.verified }}
            allBadges={allBadges}
            userBadges={user.userBadges.map((ub) => ({ id: ub.id, badgeId: ub.badgeId, badge: ub.badge }))}
          />
        </div>
      </div>

      {/* Sayılar */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
        <StatCard label="Gönderi" value={posts} icon={MessagesSquare} />
        <StatCard label="Yorum" value={comments} icon={MessageCircle} />
        <StatCard label="Beğeni" value={likesGiven} icon={Heart} />
        <StatCard label="Takipçi" value={followers} icon={Users} hint={`${following} takip ediyor`} />
        <StatCard label="Profil yorumu" value={reviewsReceived} icon={Star} hint={`${reviewsWritten} yazdı`} />
        <StatCard label="Oturum" value={sessionsCount} icon={MonitorSmartphone} />
        <StatCard label="Koleksiyon" value={collections} icon={Library} />
        <StatCard label="Rota" value={routes} icon={RouteIcon} />
        <StatCard label="İçerik önerisi" value={artistEdits + bookEdits} icon={FilePenLine} hint={`${artistEdits} sanatçı · ${bookEdits} eser`} />
        <StatCard label="Kulüp" value={clubMemberships.length} icon={UsersRound} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminPanel title="Aktivite geçmişi" description="Bu kullanıcının kayıtlı son 30 işlemi">
          {activities.length === 0 ? (
            <AdminEmpty icon={Activity} title="Kayıtlı aktivite yok" />
          ) : (
            <ActivityList activities={activities} />
          )}
        </AdminPanel>

        <div className="space-y-6">
          <AdminPanel title="Son gönderiler" padded={false}>
            {recentPosts.length === 0 ? (
              <p className="px-5 py-4 text-[13.5px] text-neutral-500">Gönderi yok.</p>
            ) : (
              <ul className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {recentPosts.map((p) => (
                  <li key={p.id}>
                    <Link href={`/topluluk/${p.id}`} target="_blank" className="block px-5 py-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.03]">
                      <p className="line-clamp-2 text-[13.5px]">{p.content}</p>
                      <p className="mt-1 text-[12px] text-neutral-500">
                        {p.category} · {p.createdAt.toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </AdminPanel>

          <AdminPanel title="Son oturumlar" padded={false}>
            {recentSessions.length === 0 ? (
              <p className="px-5 py-4 text-[13.5px] text-neutral-500">Oturum kaydı yok.</p>
            ) : (
              <ul className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {recentSessions.map((s) => (
                  <li key={s.id}>
                    <Link href={`/admin/analytics/sessions/${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.03]">
                      <MonitorSmartphone className="size-4 shrink-0 text-neutral-400" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px]">
                          {[s.browser, s.os].filter(Boolean).join(" · ") || s.deviceType}
                        </p>
                        <p className="truncate text-[12px] text-neutral-500">
                          {s.startTime.toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}
                          {s.city ? ` · ${s.city}` : ""} · {s.pageViewCount} sayfa
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </AdminPanel>

          <AdminPanel title="Kulüp üyelikleri" padded={false}>
            {clubMemberships.length === 0 ? (
              <p className="px-5 py-4 text-[13.5px] text-neutral-500">Kulüp üyeliği yok.</p>
            ) : (
              <ul className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {clubMemberships.map((m) => (
                  <li key={m.id} className="flex items-center justify-between px-5 py-2.5 text-[13.5px]">
                    <Link href={`/admin/edit/clubs/${m.club.id}`} className="truncate hover:underline">{m.club.name}</Link>
                    <span className="text-[12px] text-neutral-500">{m.role}</span>
                  </li>
                ))}
              </ul>
            )}
          </AdminPanel>
        </div>
      </div>
    </div>
  );
}
