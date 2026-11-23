'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { BookOpen, Eye, Feather, User, ChevronRight, Shuffle } from 'lucide-react';
import {
  PageShell,
  PageHero,
  StickyToolbar,
  LiveSearch,
  Segmented,
  ViewToggle,
  useViewMode,
  EmptyState,
  ErrorState,
  LoadMoreSentinel,
  pillBtn,
  plainExcerpt,
} from '@/components/site/kit';

interface Artist {
  id: string;
  name: string;
  image: string;
  content_tr: string;
  views: number;
  books?: { id: string }[];
}

interface PaginationData {
  total: number;
  totalPages: number;
  currentPage: number;
  hasMore: boolean;
}

type SortOption = 'a-z' | 'popular' | 'books-desc' | 'newest';

const SORTS: { value: SortOption; label: string }[] = [
  { value: 'a-z', label: 'A–Z' },
  { value: 'popular', label: 'Popüler' },
  { value: 'books-desc', label: 'En çok eser' },
  { value: 'newest', label: 'Yeni eklenen' },
];

const PAGE_SIZE = 16;

export default function ArtistsPage() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [pagination, setPagination] = useState<PaginationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('a-z');
  const [search, setSearch] = useState('');
  const [view, setView] = useViewMode('artists');
  const reqId = useRef(0);

  const load = useCallback(async (page: number, append: boolean, q: string, sort: SortOption) => {
    const id = ++reqId.current;
    append ? setLoadingMore(true) : setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ isPublished: 'true', page: String(page), limit: String(PAGE_SIZE), sortBy: sort });
      if (q) params.set('search', q);
      const res = await fetch(`/api/artists?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (id !== reqId.current) return; // eski isteğin yanıtı
      setArtists((prev) => (append ? [...prev, ...(data.artists ?? [])] : data.artists ?? []));
      setPagination(data.pagination ?? null);
    } catch {
      if (id === reqId.current) setError('Sanatçılar yüklenemedi.');
    } finally {
      if (id === reqId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    load(1, false, search, sortBy);
  }, [search, sortBy, load]);

  const loadMore = () => {
    if (pagination?.hasMore && !loading && !loadingMore) load(pagination.currentPage + 1, true, search, sortBy);
  };

  const randomHref = artists.length ? `/sanatci/${artists[Math.floor(Math.random() * artists.length)].id}` : null;

  return (
    <PageShell>
      <PageHero
        eyebrow="Araştırmaya başla"
        title="Sanatçılar"
        meta={pagination ? pagination.total.toLocaleString('tr-TR') : undefined}
        description="İstanbul'un edebiyatına yön veren şair, yazar ve düşünürlerin hayatları, eserleri ve şehirdeki izleri."
      >
        {randomHref && (
          <Link href={randomHref} className={pillBtn.secondary}>
            <Shuffle className="size-4" /> Rastgele sanatçı
          </Link>
        )}
      </PageHero>

      <StickyToolbar>
        <LiveSearch value={search} onChange={setSearch} placeholder="İsim veya biyografide ara" busy={loading && !!search} />
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 sm:flex-none">
            <Segmented layoutId="artist-sort" value={sortBy} onChange={setSortBy} options={SORTS} />
          </div>
          <ViewToggle layoutId="artist-view" value={view} onChange={setView} />
        </div>
      </StickyToolbar>

      {search && !loading && pagination && (
        <p className="-mt-2 mb-5 px-1 text-[14px] text-neutral-500">
          &ldquo;{search}&rdquo; için {pagination.total} sonuç
        </p>
      )}

      {error ? (
        <ErrorState text={error} onRetry={() => load(1, false, search, sortBy)} />
      ) : loading ? (
        view === 'grid' ? <GridSkeleton /> : <ListSkeleton />
      ) : artists.length === 0 ? (
        <EmptyState
          icon={Feather}
          title={search ? 'Sonuç bulunamadı' : 'Henüz sanatçı yok'}
          text={search ? 'Farklı bir isim ya da kelime deneyin.' : 'Yeni sanatçılar eklendiğinde burada görünecek.'}
          action={search ? <button onClick={() => setSearch('')} className={pillBtn.secondary}>Aramayı temizle</button> : undefined}
        />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {artists.map((a, i) => (
            <ArtistCard key={a.id} artist={a} index={i % PAGE_SIZE} />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-[24px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
          {artists.map((a, i) => (
            <ArtistRow key={a.id} artist={a} index={i % PAGE_SIZE} />
          ))}
        </div>
      )}

      <LoadMoreSentinel active={!!pagination?.hasMore && !error} loading={loadingMore} onVisible={loadMore} label="Daha fazla sanatçı yükleniyor…" />
    </PageShell>
  );
}

/* ───────────── Kartlar ───────────── */

function ArtistCard({ artist, index }: { artist: Artist; index: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: index * 0.03, ease: [0.16, 1, 0.3, 1] }}>
      <Link href={`/sanatci/${artist.id}`} className="group block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-neutral-200 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:bg-white/[0.05]">
          {artist.image ? (
            <Image
              src={artist.image}
              alt={artist.name}
              fill
              sizes="(max-width: 768px) 50vw, (max-width: 1280px) 25vw, 20vw"
              className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-neutral-400">
              <User className="size-10" strokeWidth={1.3} />
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          <span className="absolute bottom-3 right-3 flex translate-y-2 items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[12px] font-medium text-neutral-900 opacity-0 backdrop-blur transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
            İncele <ChevronRight className="size-3.5" />
          </span>
        </div>
        <div className="mt-3 px-0.5">
          <h2 className="truncate text-[15.5px] font-semibold tracking-[-0.015em]">{artist.name}</h2>
          <p className="mt-0.5 flex items-center gap-3 text-[12.5px] text-neutral-500">
            <span className="flex items-center gap-1"><BookOpen className="size-3.5" /> {artist.books?.length ?? 0} eser</span>
            <span className="flex items-center gap-1"><Eye className="size-3.5" /> {(artist.views || 0).toLocaleString('tr-TR')}</span>
          </p>
        </div>
      </Link>
    </motion.div>
  );
}

function ArtistRow({ artist, index }: { artist: Artist; index: number }) {
  const excerpt = plainExcerpt(artist.content_tr, 160);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: index * 0.02 }}>
      <Link
        href={`/sanatci/${artist.id}`}
        className="group flex items-center gap-4 border-b border-black/[0.05] px-4 py-3.5 transition-colors last:border-0 hover:bg-black/[0.02] dark:border-white/[0.06] dark:hover:bg-white/[0.03] sm:px-5"
      >
        <div className="relative size-14 shrink-0 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/[0.06]">
          {artist.image ? (
            <Image src={artist.image} alt="" fill sizes="56px" className="object-cover" />
          ) : (
            <User className="absolute inset-0 m-auto size-6 text-neutral-400" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15.5px] font-semibold tracking-[-0.015em]">{artist.name}</h2>
          {excerpt && <p className="mt-0.5 line-clamp-1 text-[13.5px] text-neutral-500">{excerpt}</p>}
        </div>
        <div className="hidden shrink-0 items-center gap-4 text-[13px] tabular-nums text-neutral-500 sm:flex">
          <span className="flex items-center gap-1.5"><BookOpen className="size-3.5" /> {artist.books?.length ?? 0}</span>
          <span className="flex w-16 items-center gap-1.5"><Eye className="size-3.5" /> {(artist.views || 0).toLocaleString('tr-TR')}</span>
        </div>
        <ChevronRight className="size-4 shrink-0 text-neutral-300 transition-transform group-hover:translate-x-0.5 dark:text-neutral-600" />
      </Link>
    </motion.div>
  );
}

/* ───────────── İskeletler ───────────── */

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[4/5] rounded-[22px] bg-black/[0.05] dark:bg-white/[0.05]" />
          <div className="mt-3 h-4 w-2/3 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
          <div className="mt-2 h-3 w-1/2 rounded-full bg-black/[0.04] dark:bg-white/[0.05]" />
        </div>
      ))}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="overflow-hidden rounded-[24px] border border-black/[0.06] dark:border-white/[0.07]">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 border-b border-black/[0.05] px-5 py-3.5 last:border-0 dark:border-white/[0.06]">
          <div className="size-14 rounded-full bg-black/[0.05] dark:bg-white/[0.06]" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
            <div className="h-3 w-2/3 rounded-full bg-black/[0.04] dark:bg-white/[0.05]" />
          </div>
        </div>
      ))}
    </div>
  );
}
