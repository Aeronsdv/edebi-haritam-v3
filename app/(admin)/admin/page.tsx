import Link from "next/link";
import { heightPct } from "@/lib/tw";
import { prisma } from "@/lib/prisma";
import {
  Users,
  BookOpen,
  Feather,
  MessagesSquare,
  UsersRound,
  MonitorSmartphone,
  FilePenLine,
  BookCheck,
  ClipboardList,
  LifeBuoy,
  Plus,
  ArrowRight,
  CheckCircle2,
  Activity,
  MapPin,
  Newspaper,
  Bell,
} from "lucide-react";
import ActivityList from "@/components/admin/ActivityList";
import { AdminPageHeader, AdminPanel, StatCard, RowLink } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

const DAY = 86400000;

export default async function AdminDashboard() {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - DAY);
  const fourteenDaysAgo = new Date(startOfToday.getTime() - 13 * DAY);
  const last24h = new Date(now.getTime() - DAY);

  const [
    users,
    usersToday,
    usersYesterday,
    artists,
    books,
    booksToday,
    posts,
    postsToday,
    postsYesterday,
    clubs,
    sessions24h,
    artistEdits,
    bookEdits,
    clubRequests,
    openContacts,
    recentActivities,
    recentUsers,
    signups,
    recentContacts,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.user.count({ where: { createdAt: { gte: startOfYesterday, lt: startOfToday } } }),
    prisma.artist.count(),
    prisma.book.count(),
    prisma.book.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.communityPost.count(),
    prisma.communityPost.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.communityPost.count({ where: { createdAt: { gte: startOfYesterday, lt: startOfToday } } }),
    prisma.club.count(),
    prisma.analyticsSession.count({ where: { startTime: { gte: last24h } } }),
    prisma.artistEdit.count({ where: { status: "PENDING" } }),
    prisma.bookEdit.count({ where: { status: "PENDING" } }),
    prisma.clubRequest.count({ where: { status: "PENDING" } }),
    prisma.contact.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.activityLog.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, name: true, email: true, image: true, isAdmin: true } } },
    }),
    prisma.user.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, image: true, createdAt: true },
    }),
    prisma.user.findMany({ where: { createdAt: { gte: fourteenDaysAgo } }, select: { createdAt: true } }),
    prisma.contact.findMany({
      where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: { id: true, title: true, name: true, createdAt: true },
    }),
  ]);

  // Son 14 günün kayıt dağılımı
  const buckets = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(fourteenDaysAgo.getTime() + i * DAY);
    return { day, count: 0 };
  });
  signups.forEach((u) => {
    const idx = Math.floor((u.createdAt.getTime() - fourteenDaysAgo.getTime()) / DAY);
    if (buckets[idx]) buckets[idx].count++;
  });
  const maxBucket = Math.max(1, ...buckets.map((b) => b.count));
  const signups14 = signups.length;

  const queue = [
    { title: "Sanatçı düzenlemeleri", count: artistEdits, href: "/admin/manage/edits/artist", icon: FilePenLine },
    { title: "Eser düzenlemeleri", count: bookEdits, href: "/admin/manage/edits/book", icon: BookCheck },
    { title: "Kulüp başvuruları", count: clubRequests, href: "/admin/manage/edits/clubs", icon: ClipboardList },
    { title: "Destek talepleri", count: openContacts, href: "/admin/manage/contacts", icon: LifeBuoy },
  ];
  const pendingTotal = queue.reduce((s, q) => s + q.count, 0);

  const hour = now.getHours();
  const greeting = hour < 6 ? "İyi geceler" : hour < 12 ? "Günaydın" : hour < 18 ? "İyi günler" : "İyi akşamlar";
  const dateLabel = now.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" });

  const quickActions = [
    { label: "Sanatçı", href: "/admin/add/artists", icon: Feather },
    { label: "Eser", href: "/admin/add/books", icon: BookOpen },
    { label: "Harita noktası", href: "/admin/add/markers", icon: MapPin },
    { label: "Haber", href: "/admin/add/news", icon: Newspaper },
    { label: "Bildirim", href: "/admin/manage/notifications", icon: Bell },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={`${greeting}.`}
        description={`${dateLabel} · ${pendingTotal > 0 ? `${pendingTotal} iş onayınızı bekliyor.` : "Bekleyen iş yok."}`}
        actions={quickActions.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-black/[0.04] px-3.5 text-[13px] font-medium hover:bg-black/[0.07] dark:bg-white/[0.06] dark:hover:bg-white/[0.1]"
          >
            <Plus className="size-3.5" /> {a.label}
          </Link>
        ))}
      />

      {/* Ana sayılar */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Kullanıcı" value={users} icon={Users} href="/admin/manage/users" trend={{ value: usersToday, label: "bugün" }} hint={`Dün ${usersYesterday} kayıt`} />
        <StatCard label="Gönderi" value={posts} icon={MessagesSquare} href="/admin/manage/posts" trend={{ value: postsToday, label: "bugün" }} hint={`Dün ${postsYesterday} gönderi`} />
        <StatCard label="Oturum (24 sa)" value={sessions24h} icon={MonitorSmartphone} href="/admin/analytics" hint="Son 24 saatte" />
        <StatCard label="Eser" value={books} icon={BookOpen} href="/admin/manage/books" trend={{ value: booksToday, label: "bugün" }} />
        <StatCard label="Sanatçı" value={artists} icon={Feather} href="/admin/manage/artists" />
        <StatCard label="Kulüp" value={clubs} icon={UsersRound} href="/admin/manage/clubs" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        {/* Kayıt grafiği */}
        <AdminPanel title="Yeni kayıtlar" description={`Son 14 günde ${signups14} kullanıcı`}>
          <div className="flex h-40 items-end gap-1.5">
            {buckets.map((b) => {
              const isToday = b.day.getTime() === startOfToday.getTime();
              return (
                <div key={b.day.toISOString()} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[10.5px] font-medium tabular-nums text-neutral-400 opacity-0 transition-opacity group-hover:opacity-100">{b.count}</span>
                  <div
                    className={`w-full rounded-md transition-colors ${heightPct(Math.max(5, (b.count / maxBucket) * 100))} ${isToday ? "bg-blue-600 dark:bg-blue-400" : "bg-neutral-200 group-hover:bg-neutral-300 dark:bg-white/10 dark:group-hover:bg-white/20"}`}
                    title={`${b.day.toLocaleDateString("tr-TR")}: ${b.count}`}
                  />
                  <span className="text-[10px] tabular-nums text-neutral-400">{b.day.getDate()}</span>
                </div>
              );
            })}
          </div>
        </AdminPanel>

        {/* Onay kuyruğu */}
        <AdminPanel title="Onay bekleyenler" description={pendingTotal > 0 ? "Sıradaki işler" : "Kuyruk boş"} padded={false}>
          <div className="p-2">
            {queue.map((q) => (
              <RowLink key={q.href} href={q.href}>
                <div className="flex items-center gap-3">
                  <q.icon className="size-[18px] text-neutral-400" strokeWidth={1.8} />
                  <span className="flex-1 text-[14px]">{q.title}</span>
                  {q.count > 0 ? (
                    <span className="rounded-full bg-[#ff3b30] px-2 py-0.5 text-[12px] font-semibold text-white tabular-nums">{q.count}</span>
                  ) : (
                    <CheckCircle2 className="size-4 text-[#30d158]" />
                  )}
                </div>
              </RowLink>
            ))}
          </div>
        </AdminPanel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminPanel
          title="Son hareketler"
          description="Kullanıcı ve yönetici işlemleri"
          action={
            <Link href="/admin/manage/activity" className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 dark:text-blue-400">
              Tüm loglar <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          <ActivityList activities={recentActivities} emptyMessage="Henüz kayıtlı hareket yok" />
        </AdminPanel>

        <div className="space-y-6">
          <AdminPanel
            title="Yeni üyeler"
            padded={false}
            action={
              <Link href="/admin/manage/users" className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 dark:text-blue-400">
                Tümü <ArrowRight className="size-3.5" />
              </Link>
            }
          >
            <div className="p-2">
              {recentUsers.map((u) => (
                <RowLink key={u.id} href={`/admin/manage/users/${u.id}`}>
                  <div className="flex items-center gap-3">
                    {u.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={u.image} alt="" className="size-8 rounded-full object-cover" />
                    ) : (
                      <span className="flex size-8 items-center justify-center rounded-full bg-neutral-200 text-[12px] font-semibold dark:bg-white/10">
                        {(u.name ?? "?").charAt(0)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium">{u.name ?? "İsimsiz"}</p>
                      <p className="truncate text-[12px] text-neutral-500">{u.email}</p>
                    </div>
                    <span className="shrink-0 text-[11.5px] text-neutral-400">{u.createdAt.toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}</span>
                  </div>
                </RowLink>
              ))}
            </div>
          </AdminPanel>

          <AdminPanel title="Açık destek talepleri" padded={false}>
            {recentContacts.length === 0 ? (
              <p className="flex items-center gap-2 px-5 py-4 text-[13.5px] text-neutral-500">
                <CheckCircle2 className="size-4 text-[#30d158]" /> Yanıt bekleyen talep yok
              </p>
            ) : (
              <div className="p-2">
                {recentContacts.map((c) => (
                  <RowLink key={c.id} href={`/admin/manage/contacts/${c.id}`}>
                    <p className="truncate text-[13.5px] font-medium">{c.title}</p>
                    <p className="truncate text-[12px] text-neutral-500">
                      {c.name} · {c.createdAt.toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}
                    </p>
                  </RowLink>
                ))}
              </div>
            )}
          </AdminPanel>
        </div>
      </div>

      <p className="flex items-center gap-1.5 text-[12px] text-neutral-400">
        <Activity className="size-3.5" /> Ayrıntılı ziyaretçi analizi için <Link href="/admin/analytics" className="underline-offset-2 hover:underline">Analitik</Link> sayfasını açın.
      </p>
    </div>
  );
}
