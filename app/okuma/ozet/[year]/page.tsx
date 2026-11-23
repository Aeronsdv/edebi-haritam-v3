import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, BookOpen, CalendarClock, ChevronLeft, ChevronRight, Clock, Feather, FileText, Flame, Heart, MessageCircle, PenLine, Sparkles, Star, Target, Trophy, Users } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { PageShell } from "@/components/site/kit";
import { pillBtn } from "@/components/site/buttons";
import ReadingSignIn from "@/components/reading/ReadingSignIn";
import { BookCover, Stars } from "@/components/reading/parts";
import { MONTHS_TR, currentYear, getReadingYear, parseYear } from "@/lib/reading";
import { WEEKDAYS_TR } from "@/lib/reading-shared";
import { getSiteYear, type RankedItem } from "@/lib/wrapped-stats";
import WrappedStory from "@/components/reading/WrappedStory";
import ShareWrappedButton from "@/components/reading/ShareWrappedButton";
import { getWrappedMode, isWrappedOpen } from "@/lib/wrapped";
import { heightPct, widthPct } from "@/lib/tw";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }): Promise<Metadata> {
  const year = parseYear((await params).year);
  return { title: year ? `${year} Edebî Yılın` : "Yıllık özet", robots: { index: false, follow: false } };
}

const nf = new Intl.NumberFormat("tr-TR");

function durationText(minutes: number) {
  if (minutes < 60) return `${nf.format(minutes)} dk`;
  const h = Math.floor(minutes / 60);
  return minutes % 60 ? `${nf.format(h)} sa ${minutes % 60} dk` : `${nf.format(h)} saat`;
}

function RankList({ items, href, unit, tall }: { items: RankedItem[]; href: (id: string) => string; unit: string; tall?: boolean }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <ol className="space-y-3">
      {items.map((it, i) => (
        <li key={it.id}>
          <Link href={href(it.id)} className="group flex items-center gap-3">
            <span className="w-5 text-[15px] font-semibold tabular-nums text-neutral-400">{i + 1}</span>
            <BookCover src={it.image} title={it.name} className={tall ? "h-12 w-8" : "size-10 rounded-full"} sizes="48px" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium group-hover:underline">{it.name}</span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                <span className={cn("block h-full rounded-full bg-violet-600 dark:bg-violet-500", widthPct((it.count / max) * 100))} />
              </span>
            </span>
            <span className="shrink-0 text-[12.5px] tabular-nums text-neutral-500">
              {nf.format(it.count)} {unit}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function StatCard({ icon: Icon, label, value, hint }: { icon: typeof BookOpen; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03]">
      <Icon className="size-5 text-blue-600 dark:text-blue-400" />
      <p className="mt-3 text-[30px] font-semibold leading-none tracking-[-0.04em] tabular-nums">{value}</p>
      <p className="mt-1.5 text-[13.5px] text-neutral-500 dark:text-neutral-400">{label}</p>
      {hint && <p className="mt-0.5 text-[12px] text-neutral-400">{hint}</p>}
    </div>
  );
}

function Highlight({ icon: Icon, label, children }: { icon: typeof BookOpen; label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03]">
      <p className="flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
        <Icon className="size-4" /> {label}
      </p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

export default async function ReadingRecapPage({ params }: { params: Promise<{ year: string }> }) {
  const { year: raw } = await params;
  const year = parseYear(raw);
  if (!year) notFound();

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return (
      <PageShell>
        <ReadingSignIn />
      </PageShell>
    );
  }

  // Bu yılın özeti Aralık'ta (veya admin erken açınca) açılır; admin her zaman önizleyebilir
  const open = isWrappedOpen(year, await getWrappedMode());
  const preview = !open && !!session.user.isAdmin;
  if (!open && !preview) {
    return (
      <PageShell className="max-w-3xl">
        <div className="mt-10 overflow-hidden rounded-[36px] bg-gradient-to-br from-fuchsia-600 via-violet-600 to-blue-600 px-8 py-14 text-center text-white">
          <CalendarClock className="mx-auto size-10 opacity-90" />
          <h1 className="mt-4 text-balance text-[36px] font-semibold leading-tight tracking-[-0.04em] sm:text-[48px]">{year} Edebî Yılın</h1>
          <p className="mx-auto mt-3 max-w-md text-[16px] text-white/85">
            Bir yılın hikâyesi hazırlanıyor. Aralık&apos;ta perde açılacak. ✨
          </p>
          <Link href={`/okuma?yil=${year}`} className="press mt-7 inline-flex h-11 items-center rounded-full bg-white px-6 text-[15px] font-medium text-neutral-900 hover:bg-white/90">
            Okuma listeme dön
          </Link>
        </div>
      </PageShell>
    );
  }

  const data = await getReadingYear(session.user.id, year);
  const site = await getSiteYear(session.user.id, year, data);
  const { stats } = data;
  const firstName = session.user.name?.split(" ")[0];
  const maxMonth = Math.max(1, ...stats.months);
  const maxType = Math.max(1, ...stats.types.map((t) => t.count));
  const inProgress = year === currentYear();

  return (
    <PageShell className="max-w-5xl">
      <div className="flex items-center justify-between gap-3 pb-4 pt-6">
        <Link href={`/okuma?yil=${year}`} className={pillBtn.secondary}>
          <ArrowLeft className="size-4" /> Okuma hedefim
        </Link>
        <div className="flex items-center gap-1">
          <Link href={`/okuma/ozet/${year - 1}`} className={cn(pillBtn.icon, year <= 2000 && "pointer-events-none opacity-40")} aria-label="Önceki yıl">
            <ChevronLeft className="size-5" />
          </Link>
          <Link href={`/okuma/ozet/${year + 1}`} className={cn(pillBtn.icon, year >= currentYear() && "pointer-events-none opacity-40")} aria-label="Sonraki yıl">
            <ChevronRight className="size-5" />
          </Link>
        </div>
      </div>

      {preview && (
        <p className="mb-4 rounded-2xl bg-amber-500/10 px-4 py-3 text-[14px] text-amber-800 dark:text-amber-300">
          Önizleme: bu özet kullanıcılara henüz kapalı. Yönetim panelindeki “Yıllık okuma özeti” sayfasından açabilirsiniz.
        </p>
      )}

      {/* Kapak */}
      <section className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-fuchsia-600 via-violet-600 to-blue-600 px-8 py-12 text-white max-sm:px-6 max-sm:py-10">
        <div className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-white/10 blur-3xl" />
        <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-white/70">
          {firstName ? `${firstName}, ` : ""}
          {inProgress ? "bu yıl şimdiye kadar" : "yılının özeti"}
        </p>
        <h1 className="mt-2 text-balance text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-[64px]">{year} Edebî Yılın</h1>
        <p className="mt-3 text-[20px] font-medium text-white/90">
          Edebî kişiliğin: <strong className="font-semibold">{site.persona.name}</strong>
        </p>
        <div className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
          {site.minutes > 0 && (
            <p>
              <span className="block text-[44px] font-semibold leading-none tracking-[-0.05em] tabular-nums">{durationText(site.minutes)}</span>
              <span className="text-[14px] text-white/75">sitede</span>
            </p>
          )}
          <p>
            <span className="block text-[44px] font-semibold leading-none tracking-[-0.05em] tabular-nums">{stats.count}</span>
            <span className="text-[14px] text-white/75">kitap bitirdin</span>
          </p>
          {site.artistCount > 0 && (
            <p>
              <span className="block text-[44px] font-semibold leading-none tracking-[-0.05em] tabular-nums">{site.artistCount}</span>
              <span className="text-[14px] text-white/75">sanatçı gezdin</span>
            </p>
          )}
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          <WrappedStory year={year} name={session.user.name ?? null} reading={data} site={site} autoOpen={!preview} />
          <ShareWrappedButton year={year} />
        </div>
      </section>

      {/* Sitedeki yılın */}
      <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={Clock}
          label="sitede geçirdin"
          value={site.minutes ? durationText(site.minutes) : "—"}
          hint={site.topPercent !== null && site.topPercent <= 50 ? `En sadık ilk %${site.topPercent}` : undefined}
        />
        <StatCard icon={CalendarClock} label="aktif gün" value={nf.format(site.activeDays)} hint={site.longestStreak > 1 ? `En uzun seri: ${site.longestStreak} gün` : undefined} />
        <StatCard icon={Feather} label="sanatçı gezdin" value={nf.format(site.artistCount)} />
        <StatCard icon={BookOpen} label="esere göz attın" value={nf.format(site.bookCount)} />
      </section>

      {(site.artists.length > 0 || site.books.length > 0) && (
        <section className="mt-6 grid gap-3 md:grid-cols-2">
          {site.artists.length > 0 && (
            <Highlight icon={Feather} label="En çok gezdiğin sanatçılar">
              <RankList items={site.artists} href={(id) => `/sanatci/${id}`} unit="ziyaret" />
            </Highlight>
          )}
          {site.books.length > 0 && (
            <Highlight icon={BookOpen} label="En çok açtığın eserler">
              <RankList items={site.books} href={(id) => `/eser/${id}`} unit="kez" tall />
            </Highlight>
          )}
        </section>
      )}

      <section className="mt-6 grid gap-3 md:grid-cols-3">
        <Highlight icon={Sparkles} label="Edebî kişiliğin">
          <p className="text-[22px] font-semibold tracking-[-0.02em]">{site.persona.name}</p>
          <p className="mt-1 text-[14px] text-neutral-500 dark:text-neutral-400">{site.persona.text}</p>
        </Highlight>
        <Highlight icon={Clock} label="Alışkanlıkların">
          {site.topHour !== null ? (
            <>
              <p className="text-[22px] font-semibold tracking-[-0.02em]">Saat {String(site.topHour).padStart(2, "0")}:00 civarı</p>
              {site.topWeekday !== null && (
                <p className="mt-1 text-[14px] text-neutral-500 dark:text-neutral-400">En çok {WEEKDAYS_TR[site.topWeekday]} günleri buradaydın.</p>
              )}
            </>
          ) : (
            <p className="text-[14px] text-neutral-500">Henüz yeterli veri yok.</p>
          )}
        </Highlight>
        <Highlight icon={Users} label="Toplulukta">
          <ul className="grid grid-cols-2 gap-y-2 text-[14px]">
            <li className="flex items-center gap-1.5">
              <Feather className="size-3.5 text-neutral-400" /> <strong className="tabular-nums">{site.community.posts}</strong> paylaşım
            </li>
            <li className="flex items-center gap-1.5">
              <MessageCircle className="size-3.5 text-neutral-400" /> <strong className="tabular-nums">{site.community.comments}</strong> yorum
            </li>
            <li className="flex items-center gap-1.5">
              <Heart className="size-3.5 text-neutral-400" /> <strong className="tabular-nums">{site.community.likesReceived}</strong> beğeni
            </li>
            <li className="flex items-center gap-1.5">
              <Users className="size-3.5 text-neutral-400" /> <strong className="tabular-nums">{site.clubsJoined}</strong> kulüp
            </li>
          </ul>
        </Highlight>
      </section>

      <h2 className="mb-1 mt-12 text-[26px] font-semibold tracking-[-0.03em]">Okuduğun kitaplar</h2>
      <p className="mb-5 text-[14.5px] text-neutral-500 dark:text-neutral-400">
        {data.target
          ? stats.count >= data.target
            ? `${data.target} kitaplık hedefini aştın!`
            : `${data.target} kitaplık hedefinde %${stats.percent} tamamlandı.`
          : "Okuma listene eklediğin kitaplardan."}
      </p>

      {stats.count === 0 ? (
        <div className="rounded-[28px] border border-dashed border-black/[0.08] px-6 py-12 text-center dark:border-white/[0.08]">
          <p className="text-[17px] font-semibold">{year} için henüz kitap eklenmemiş</p>
          <p className="mx-auto mt-1 max-w-sm text-[14px] text-neutral-500">Bitirdiğin kitapları ekledikçe özetin burada şekillenecek.</p>
          <Link href={`/okuma?yil=${year}`} className={cn(pillBtn.accent, "mt-5")}>Kitap ekle</Link>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon={BookOpen} label="kitap bitirdin" value={nf.format(stats.count)} />
            <StatCard icon={FileText} label="sayfa okudun" value={stats.pages ? nf.format(stats.pages) : "—"} hint={stats.pages ? undefined : "Sayfa sayısı girilmemiş"} />
            <StatCard icon={Star} label="ortalama puanın" value={stats.avgRating ? stats.avgRating.toLocaleString("tr-TR") : "—"} hint={stats.avgRating ? "5 üzerinden" : "Puan verilmemiş"} />
            <StatCard icon={Target} label="hedefe ulaşma" value={stats.percent !== null ? `%${stats.percent}` : "—"} hint={data.target ? `${data.target} kitaplık hedef` : "Hedef konmamış"} />
          </section>

          {/* Aylara göre */}
          <section className="mt-6 rounded-[28px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03]">
            <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Ay ay okumaların</h2>
            {stats.busiestMonth !== null && (
              <p className="mt-1 text-[14px] text-neutral-500 dark:text-neutral-400">
                En verimli ayın <strong className="font-semibold text-neutral-800 dark:text-neutral-200">{MONTHS_TR[stats.busiestMonth]}</strong> oldu ({stats.months[stats.busiestMonth]} kitap).
              </p>
            )}
            <div className="mt-6 grid h-40 grid-cols-12 items-end gap-1.5 sm:gap-3">
              {stats.months.map((n, i) => (
                <div key={i} className="flex h-full flex-col items-center justify-end gap-1.5">
                  <span className="text-[11px] tabular-nums text-neutral-400">{n || ""}</span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={cn(
                        "w-full rounded-t-lg",
                        n ? heightPct((n / maxMonth) * 100) : "h-1",
                        i === stats.busiestMonth ? "bg-blue-600 dark:bg-blue-500" : n ? "bg-blue-600/35 dark:bg-blue-500/40" : "bg-black/[0.06] dark:bg-white/[0.08]"
                      )}
                    />
                  </div>
                  <span className="text-[11px] text-neutral-500">{MONTHS_TR[i].slice(0, 3)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-6 grid gap-3 md:grid-cols-2">
            {stats.favorite && (
              <Highlight icon={Trophy} label="En sevdiğin kitap">
                <div className="flex items-center gap-4">
                  <BookCover src={stats.favorite.image} title={stats.favorite.title} className="h-24 w-16" />
                  <div className="min-w-0">
                    <p className="text-[18px] font-semibold leading-snug tracking-[-0.01em]">{stats.favorite.title}</p>
                    {stats.favorite.author && <p className="text-[14px] text-neutral-500">{stats.favorite.author}</p>}
                    <div className="mt-1.5"><Stars value={stats.favorite.rating} size="size-4" /></div>
                  </div>
                </div>
              </Highlight>
            )}
            {stats.topAuthor && (
              <Highlight icon={PenLine} label="En çok okuduğun yazar">
                <p className="text-[26px] font-semibold tracking-[-0.03em]">{stats.topAuthor.name}</p>
                <p className="text-[14px] text-neutral-500">{stats.topAuthor.count} kitabını okudun</p>
              </Highlight>
            )}
            {stats.longest && (
              <Highlight icon={Flame} label="En uzun kitabın">
                <p className="text-[18px] font-semibold leading-snug">{stats.longest.title}</p>
                <p className="text-[14px] text-neutral-500">{nf.format(stats.longest.pages ?? 0)} sayfa</p>
              </Highlight>
            )}
            {stats.types.length > 0 && (
              <Highlight icon={BookOpen} label="Türler">
                <ul className="space-y-2">
                  {stats.types.slice(0, 5).map((t) => (
                    <li key={t.name}>
                      <div className="mb-1 flex justify-between text-[13.5px]">
                        <span className="font-medium">{t.name}</span>
                        <span className="tabular-nums text-neutral-500">{t.count}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                        <div className={cn("h-full rounded-full bg-blue-600 dark:bg-blue-500", widthPct((t.count / maxType) * 100))} />
                      </div>
                    </li>
                  ))}
                </ul>
              </Highlight>
            )}
          </section>

          {/* Kapak duvarı */}
          <section className="mt-6 rounded-[28px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03]">
            <h2 className="mb-4 text-[19px] font-semibold tracking-[-0.02em]">Rafın</h2>
            <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8">
              {[...data.logs].reverse().map((l) => (
                <li key={l.id} title={`${l.title}${l.author ? ` — ${l.author}` : ""}`}>
                  {l.bookId ? (
                    <Link href={`/eser/${l.bookId}`} className="block">
                      <BookCover src={l.image} title={l.title} className="aspect-[2/3] w-full" sizes="120px" />
                    </Link>
                  ) : (
                    <BookCover src={l.image} title={l.title} className="aspect-[2/3] w-full" sizes="120px" />
                  )}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </PageShell>
  );
}
