'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Users, BadgeCheck, Crown, Trophy } from 'lucide-react';
import { getLevelInfo } from '@/lib/level';
import { PageShell, PageHero, StickyToolbar, LiveSearch, EmptyState, ErrorState, LoadMoreSentinel, pillBtn } from '@/components/site/kit';

interface User {
  id: string;
  name: string | null;
  bio: string | null;
  image: string | null;
  isAdmin: boolean;
  verified: boolean;
  themeColor?: string | null;
  buttonColor?: string | null;
  createdAt: Date;
  userStats: Array<{ score: number; achievementScore: number }>;
  _count: { routes: number; collections: number; artistEdits: number; bookEdits: number; followers: number };
}

const PAGE_SIZE = 18;

// Kullanıcının profilinde seçtiği renk (serbest renk; bu yüzden satır içi verilir)
function rgba(hex: string, a: number) {
  const h = hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
  const r = parseInt(h.slice(1, 3), 16) || 0;
  const g = parseInt(h.slice(3, 5), 16) || 0;
  const b = parseInt(h.slice(5, 7), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
function contrast(hex: string) {
  const h = hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
  const yiq = (parseInt(h.slice(1, 3), 16) * 299 + parseInt(h.slice(3, 5), 16) * 587 + parseInt(h.slice(5, 7), 16) * 114) / 1000;
  return yiq >= 128 ? '#000000' : '#ffffff';
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  const load = useCallback(async (p: number, append: boolean, q: string) => {
    const id = ++reqId.current;
    append ? setLoadingMore(true) : setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(PAGE_SIZE) });
      if (q) params.set('q', q);
      const res = await fetch(`/api/users?${params}`);
      if (res.status === 401) {
        if (id === reqId.current) setError('Kullanıcıları görmek için giriş yapın.');
        return;
      }
      const data = await res.json();
      if (id !== reqId.current) return;
      if (!data.success) throw new Error();
      setUsers((prev) => (append ? [...prev, ...data.data.users] : data.data.users));
      setTotalPages(data.data.pagination.totalPages);
      setTotal(data.data.pagination.total);
      setPage(p);
    } catch {
      if (id === reqId.current) setError('Kullanıcılar yüklenemedi.');
    } finally {
      if (id === reqId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    load(1, false, search);
  }, [search, load]);

  return (
    <PageShell>
      <PageHero
        eyebrow="Topluluk"
        title="Okurlar"
        meta={!loading ? total.toLocaleString('tr-TR') : undefined}
        description="Rotalar çizen, koleksiyonlar hazırlayan ve içerikleri zenginleştiren Edebî Haritam topluluğu."
      >
        <Link href="/kullanicilar/skor-tablosu" className={pillBtn.primary}>
          <Trophy className="size-4" /> Skor tablosu
        </Link>
      </PageHero>

      <StickyToolbar>
        <LiveSearch value={search} onChange={setSearch} placeholder="İsimle ara" busy={loading && !!search} />
      </StickyToolbar>

      {error ? (
        <ErrorState text={error} onRetry={() => load(1, false, search)} />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex animate-pulse items-center gap-4 rounded-[22px] border border-black/[0.06] p-5 dark:border-white/[0.07]">
              <div className="size-16 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/2 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
                <div className="h-3 w-1/3 rounded-full bg-black/[0.04] dark:bg-white/[0.05]" />
              </div>
            </div>
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title={search ? 'Kimse bulunamadı' : 'Henüz kullanıcı yok'} text={search ? 'Farklı bir isim deneyin.' : undefined} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {users.map((u, i) => {
            const stats = u.userStats?.[0];
            const points = (stats?.score || 0) + (stats?.achievementScore || 0);
            const level = getLevelInfo(points).level;
            const contributions = u._count.routes + u._count.collections + u._count.artistEdits + u._count.bookEdits;
            return (
              <motion.div key={u.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: Math.min(i % PAGE_SIZE, 9) * 0.03, ease: [0.16, 1, 0.3, 1] }}>
                <Link
                  href={`/kullanicilar/${u.id}`}
                  className="lift group flex h-full flex-col rounded-[22px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03]"
                  style={u.themeColor ? { backgroundColor: rgba(u.themeColor, 0.1), borderColor: rgba(u.themeColor, 0.25) } : undefined}
                >
                  <div className="flex items-center gap-4">
                    <span className="relative size-16 shrink-0">
                      <span className="block size-full overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/[0.07]">
                        {u.image ? (
                          <Image src={u.image} alt={u.name || ''} fill sizes="64px" className="rounded-full object-cover" />
                        ) : (
                          <span className="flex size-full items-center justify-center text-[22px] font-semibold text-neutral-500">{(u.name || '?').charAt(0).toUpperCase()}</span>
                        )}
                      </span>
                      <span className="absolute -bottom-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-neutral-900 px-1 text-[11px] font-semibold tabular-nums text-white dark:border-neutral-950 dark:bg-white dark:text-neutral-900"
                        style={u.buttonColor ? { backgroundColor: u.buttonColor, color: contrast(u.buttonColor) } : undefined}
                        title="Seviye"
                      >
                        {level}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 truncate text-[16.5px] font-semibold tracking-[-0.015em]">
                        <span className="truncate">{u.name || 'İsimsiz okur'}</span>
                        {u.verified && <BadgeCheck className="size-[18px] shrink-0 fill-blue-600 text-white dark:fill-blue-400 dark:text-neutral-950" />}
                        {u.isAdmin && <Crown className="size-4 shrink-0 text-neutral-400" />}
                      </p>
                      <p className="text-[13px] text-neutral-500">{new Date(u.createdAt).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}&apos;den beri</p>
                    </div>
                  </div>
                  <p className="mt-4 line-clamp-2 min-h-[2.6em] text-[14px] leading-snug text-neutral-600 dark:text-neutral-400">{u.bio?.replace(/[#*_`>]/g, '') || 'Henüz bir şey yazmamış.'}</p>
                  <div className="mt-4 grid grid-cols-3 divide-x divide-black/[0.06] rounded-2xl bg-black/[0.03] py-2.5 text-center dark:divide-white/[0.07] dark:bg-white/[0.05]">
                    {[
                      { l: 'Puan', v: points },
                      { l: 'Takipçi', v: u._count.followers },
                      { l: 'Katkı', v: contributions },
                    ].map((s) => (
                      <div key={s.l}>
                        <p className="text-[16px] font-semibold tabular-nums">{s.v.toLocaleString('tr-TR')}</p>
                        <p className="text-[11.5px] text-neutral-500">{s.l}</p>
                      </div>
                    ))}
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}

      <LoadMoreSentinel active={page < totalPages && !error && !loading} loading={loadingMore} onVisible={() => !loadingMore && load(page + 1, true, search)} />
    </PageShell>
  );
}
