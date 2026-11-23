'use client';

import { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { BookOpen, Eye, Globe, Scale, ChevronRight, Shuffle } from 'lucide-react';
import GoogleBooksModal from '@/components/GoogleBooksModal';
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
import { cn } from '@/lib/utils';

interface BookItem {
  id: string;
  name: string;
  image: string | null;
  content: string | null;
  content_info: string | null;
  content_summary: string | null;
  book_type: string | null;
  book_date: string | null;
  views: number;
  artist: { id: string; name: string } | null;
}

interface PaginationData {
  total: number;
  totalPages: number;
  currentPage: number;
  hasMore: boolean;
}

type SortOption = 'a-z' | 'popular' | 'newest' | 'artist-asc';

const SORTS: { value: SortOption; label: string }[] = [
  { value: 'a-z', label: 'A–Z' },
  { value: 'popular', label: 'Popüler' },
  { value: 'newest', label: 'Yeni eklenen' },
  { value: 'artist-asc', label: 'Yazara göre' },
];

/** Dağınık tür adlarını ana türlerde toplar (API'de "içerir" eşleşmesi yapılır). */
const GENRES: { value: string; label: string; match: string }[] = [
  { value: '', label: 'Tümü', match: '' },
  { value: 'roman', label: 'Roman', match: 'Roman' },
  { value: 'siir', label: 'Şiir', match: 'Şiir' },
  { value: 'oyku', label: 'Öykü', match: 'Öykü,Hikaye' },
  { value: 'deneme', label: 'Deneme', match: 'Deneme,Makale' },
  { value: 'gezi', label: 'Gezi', match: 'Gezi' },
  { value: 'diger', label: 'Diğer', match: 'Antoloji,Biyografi,Münşeat,Menşüat,Mesnevi,Tasavvuf,Polisiye,Psikoloji' },
];

const PAGE_SIZE = 18;

export default function BooksPage() {
  return (
    <Suspense fallback={null}>
      <BooksPageInner />
    </Suspense>
  );
}

function BooksPageInner() {
  const params = useSearchParams();
  const [books, setBooks] = useState<BookItem[]>([]);
  const [pagination, setPagination] = useState<PaginationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('a-z');
  const [genre, setGenre] = useState('');
  const [search, setSearch] = useState(params.get('search') ?? '');
  const [view, setView] = useViewMode('books');
  const [showGoogle, setShowGoogle] = useState(false);
  const reqId = useRef(0);

  const load = useCallback(async (page: number, append: boolean, q: string, sort: SortOption, g: string) => {
    const id = ++reqId.current;
    append ? setLoadingMore(true) : setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ isPublished: 'true', page: String(page), limit: String(PAGE_SIZE), sortBy: sort });
      if (q) qs.set('search', q);
      const match = GENRES.find((x) => x.value === g)?.match;
      if (match) qs.set('type', match);
      const res = await fetch(`/api/book?${qs}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (id !== reqId.current) return;
      setBooks((prev) => (append ? [...prev, ...(data.books ?? [])] : data.books ?? []));
      setPagination(data.pagination ?? null);
    } catch {
      if (id === reqId.current) setError('Eserler yüklenemedi.');
    } finally {
      if (id === reqId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    load(1, false, search, sortBy, genre);
  }, [search, sortBy, genre, load]);

  const loadMore = () => {
    if (pagination?.hasMore && !loading && !loadingMore) load(pagination.currentPage + 1, true, search, sortBy, genre);
  };

  const randomHref = books.length ? `/eser/${books[Math.floor(Math.random() * books.length)].id}` : null;
  const filtered = !!search || !!genre;

  return (
    <PageShell>
      <PageHero
        eyebrow="Araştırmaya başla"
        title="Eserler"
        meta={pagination ? pagination.total.toLocaleString('tr-TR') : undefined}
        description="Roman, şiir, öykü ve denemeler. Özetleri okuyun, eleştirileri inceleyin, eserleri yan yana karşılaştırın."
      >
        <Link href="/karsilastir" className={pillBtn.primary}>
          <Scale className="size-4" /> Karşılaştır
        </Link>
        <button onClick={() => setShowGoogle(true)} className={pillBtn.secondary} title="Google Books'ta ara">
          <Globe className="size-4" /> Web&apos;de ara
        </button>
        {randomHref && (
          <Link href={randomHref} className={pillBtn.icon} title="Rastgele eser" aria-label="Rastgele eser">
            <Shuffle className="size-4" />
          </Link>
        )}
      </PageHero>

      <StickyToolbar>
        <LiveSearch value={search} onChange={setSearch} placeholder="Eser ya da yazar ara" busy={loading && !!search} />
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 sm:flex-none">
            <Segmented layoutId="book-sort" value={sortBy} onChange={setSortBy} options={SORTS} />
          </div>
          <ViewToggle layoutId="book-view" value={view} onChange={setView} />
        </div>
      </StickyToolbar>

      {/* Tür çipleri */}
      <div className="no-scrollbar -mx-5 -mt-2 mb-7 flex gap-2 overflow-x-auto px-5 lg:-mx-6 lg:px-6">
        {GENRES.map((g) => (
          <button
            key={g.value}
            onClick={() => setGenre(g.value)}
            className={cn(
              'press h-9 shrink-0 rounded-full px-4 text-[13.5px] font-medium transition-colors',
              genre === g.value
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'bg-black/[0.04] text-neutral-600 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-300 dark:hover:bg-white/[0.1]'
            )}
          >
            {g.label}
          </button>
        ))}
      </div>

      {filtered && !loading && pagination && (
        <p className="-mt-3 mb-6 px-1 text-[14px] text-neutral-500">
          {pagination.total} eser{search && <> · &ldquo;{search}&rdquo;</>}
        </p>
      )}

      {error ? (
        <ErrorState text={error} onRetry={() => load(1, false, search, sortBy, genre)} />
      ) : loading ? (
        view === 'grid' ? <GridSkeleton /> : <ListSkeleton />
      ) : books.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={filtered ? 'Eser bulunamadı' : 'Henüz eser yok'}
          text={filtered ? 'Farklı bir arama ya da tür deneyin. Aradığınız kitap burada yoksa web’de arayabilirsiniz.' : 'Yeni eserler eklendiğinde burada görünecek.'}
          action={
            filtered ? (
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  onClick={() => {
                    setSearch('');
                    setGenre('');
                  }}
                  className={pillBtn.secondary}
                >
                  Filtreleri temizle
                </button>
                <button onClick={() => setShowGoogle(true)} className={pillBtn.accent}>
                  <Globe className="size-4" /> Web&apos;de ara
                </button>
              </div>
            ) : undefined
          }
        />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {books.map((b, i) => (
            <BookCard key={b.id} book={b} index={i % PAGE_SIZE} />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-[24px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
          {books.map((b, i) => (
            <BookRow key={b.id} book={b} index={i % PAGE_SIZE} />
          ))}
        </div>
      )}

      <LoadMoreSentinel active={!!pagination?.hasMore && !error} loading={loadingMore} onVisible={loadMore} label="Daha fazla eser yükleniyor…" />

      <GoogleBooksModal open={showGoogle} onOpenChange={setShowGoogle} />
    </PageShell>
  );
}

/* ───────────── Kartlar ───────────── */

function Cover({ book, sizes, className }: { book: BookItem; sizes: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={cn('relative aspect-[2/3] overflow-hidden rounded-[10px] bg-neutral-200 ring-1 ring-black/5 dark:bg-white/[0.06] dark:ring-white/10', className)}>
      {book.image && !broken ? (
        <Image src={book.image} alt={book.name} fill sizes={sizes} className="object-cover" onError={() => setBroken(true)} />
      ) : (
        <div className="flex size-full flex-col justify-between bg-gradient-to-br from-neutral-100 to-neutral-200 p-3 dark:from-white/[0.06] dark:to-white/[0.02]">
          <BookOpen className="size-5 text-neutral-400" strokeWidth={1.4} />
          <span className="line-clamp-4 font-serif text-[13px] leading-tight text-neutral-600 dark:text-neutral-300">{book.name}</span>
        </div>
      )}
      {/* Cilt gölgesi */}
      <span className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/20 via-black/5 to-transparent" />
    </div>
  );
}

function BookCard({ book, index }: { book: BookItem; index: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: index * 0.025, ease: [0.16, 1, 0.3, 1] }}>
      <Link href={`/eser/${book.id}`} className="group block">
        <Cover
          book={book}
          sizes="(max-width: 640px) 50vw, (max-width: 1280px) 20vw, 16vw"
          className="shadow-[0_12px_30px_-12px_rgba(0,0,0,0.35)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1.5 group-hover:shadow-[0_22px_40px_-14px_rgba(0,0,0,0.45)]"
        />
        <div className="mt-3 px-0.5">
          <h2 className="line-clamp-2 text-[14.5px] font-semibold leading-snug tracking-[-0.01em]">{book.name}</h2>
          {book.artist?.name && <p className="mt-0.5 truncate text-[13px] text-neutral-500">{book.artist.name}</p>}
          {book.book_type && <p className="mt-1 truncate text-[12px] text-neutral-400">{book.book_type}{book.book_date ? ` · ${book.book_date}` : ''}</p>}
        </div>
      </Link>
    </motion.div>
  );
}

function BookRow({ book, index }: { book: BookItem; index: number }) {
  const excerpt = plainExcerpt(book.content_summary || book.content_info || book.content, 170);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: index * 0.02 }}>
      <Link
        href={`/eser/${book.id}`}
        className="group flex items-center gap-4 border-b border-black/[0.05] px-4 py-3.5 transition-colors last:border-0 hover:bg-black/[0.02] dark:border-white/[0.06] dark:hover:bg-white/[0.03] sm:px-5"
      >
        <Cover book={book} sizes="48px" className="w-12 shrink-0 rounded-[6px]" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15.5px] font-semibold tracking-[-0.015em]">{book.name}</h2>
          <p className="truncate text-[13px] text-neutral-500">
            {book.artist?.name}
            {book.book_type && <> · {book.book_type}</>}
            {book.book_date && <> · {book.book_date}</>}
          </p>
          {excerpt && <p className="mt-0.5 line-clamp-1 text-[13px] text-neutral-400 max-sm:hidden">{excerpt}</p>}
        </div>
        <span className="hidden w-16 shrink-0 items-center gap-1.5 text-[13px] tabular-nums text-neutral-500 sm:flex">
          <Eye className="size-3.5" /> {(book.views || 0).toLocaleString('tr-TR')}
        </span>
        <ChevronRight className="size-4 shrink-0 text-neutral-300 transition-transform group-hover:translate-x-0.5 dark:text-neutral-600" />
      </Link>
    </motion.div>
  );
}

/* ───────────── İskeletler ───────────── */

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[2/3] rounded-[10px] bg-black/[0.05] dark:bg-white/[0.05]" />
          <div className="mt-3 h-4 w-3/4 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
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
          <div className="aspect-[2/3] w-12 rounded-[6px] bg-black/[0.05] dark:bg-white/[0.06]" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
            <div className="h-3 w-1/4 rounded-full bg-black/[0.04] dark:bg-white/[0.05]" />
          </div>
        </div>
      ))}
    </div>
  );
}
