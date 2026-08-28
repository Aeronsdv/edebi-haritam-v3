'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Book,
  Eye,
  Search,
  ArrowUpDown,
  ChevronDown,
  Globe,
  Feather,
  Calendar,
  ArrowRight,
  Loader2,
  Check,
  CircleAlert,
  Sparkles,
  Scale,
} from 'lucide-react';
import GoogleBooksModal from '@/components/GoogleBooksModal';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { motion } from 'framer-motion';
import { PageBreadcrumb } from '@/components/ui/PageBreadcrumb';

interface BookItem {
  id: string;
  name: string;
  image: string | null;
  content: string | null;
  content_info: string | null;
  content_summary: string | null;
  content_section: string | null;
  content_critism: string | null;
  content_edb: string | null;
  book_type: string | null;
  book_date: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastUpdateUser: {
    userId: string;
    userName: string;
  } | null;
  isPublished: boolean;
  views: number;
  artistId: string;
  artist: {
    id: string;
    name: string;
  };
}

interface PaginationData {
  total: number;
  totalPages: number;
  currentPage: number;
  hasMore: boolean;
}

interface BooksResponse {
  books: BookItem[];
  pagination: PaginationData;
}

type SortOption = 'popular' | 'a-z' | 'z-a' | 'newest';

export default function BooksPage() {
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationData | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('a-z');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [showGoogleBooksModal, setShowGoogleBooksModal] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);

  const observerTarget = useRef<HTMLDivElement | null>(null);

  const fetchBooks = useCallback(
    async (
      page: number = 1,
      append: boolean = false,
      searchQuery: string = activeSearch,
      sort: SortOption = sortBy
    ) => {
      try {
        if (!append) {
          setLoading(true);
        } else {
          setLoadingMore(true);
        }

        const searchParam = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : '';
        const sortParam = `&sortBy=${encodeURIComponent(sort)}`;
        const response = await fetch(
          `/api/book?isPublished=true&page=${page}&limit=12${searchParam}${sortParam}`
        );

        if (!response.ok) {
          throw new Error('Kitaplar yüklenirken bir hata oluştu');
        }

        const data: BooksResponse = await response.json();

        if (!data.books || !Array.isArray(data.books)) {
          console.error('Invalid response format:', data);
          throw new Error('Invalid response format from server');
        }

        if (append) {
          setBooks((prev) => [...prev, ...data.books]);
        } else {
          setBooks(data.books);
        }

        setPagination(data.pagination || null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
        if (!append) {
          setBooks([]);
          setPagination(null);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeSearch, sortBy]
  );

  // Initial load
  useEffect(() => {
    fetchBooks(1, false, '', 'a-z');
  }, []);

  // Sort change handler
  const handleSortChange = (newSort: SortOption) => {
    if (newSort === sortBy) {
      setIsSortOpen(false);
      return;
    }
    setSortBy(newSort);
    setIsSortOpen(false);
    setBooks([]);
    setPagination(null);
    fetchBooks(1, false, activeSearch, newSort);
  };

  // Search function
  const handleSearch = () => {
    setActiveSearch(searchTerm);
    setBooks([]);
    setPagination(null);
    fetchBooks(1, false, searchTerm, sortBy);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const clearSearch = () => {
    setSearchTerm('');
    setActiveSearch('');
    setBooks([]);
    setPagination(null);
    fetchBooks(1, false, '', sortBy);
  };

  // Infinite scroll observer
  useEffect(() => {
    const target = observerTarget.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && pagination?.hasMore && !loading && !loadingMore) {
          fetchBooks(pagination.currentPage + 1, true, activeSearch, sortBy);
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [pagination?.hasMore, pagination?.currentPage, loading, loadingMore, activeSearch, sortBy, fetchBooks]);

  const sortLabels: Record<string, string> = {
    popular: 'En Çok Görüntülenen',
    'a-z': "A'dan Z'ye",
    'z-a': "Z'den A'ya",
    newest: 'En Yeni',
  };

  // Skeleton loader component
  const BookSkeleton = () => (
    <div className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 overflow-hidden animate-pulse flex flex-col">
      <div className="h-52 w-full bg-black/10 dark:bg-white/10" />
      <div className="p-5 flex flex-col flex-1 space-y-3">
        <div className="h-5 bg-black/15 dark:bg-white/15 rounded-md w-3/4" />
        <div className="h-3.5 bg-black/10 dark:bg-white/10 rounded-md w-1/2" />
        <div className="space-y-1.5 flex-1">
          <div className="h-3 bg-black/10 dark:bg-white/10 rounded-md w-full" />
          <div className="h-3 bg-black/10 dark:bg-white/10 rounded-md w-4/5" />
        </div>
        <div className="flex justify-between items-center pt-3 border-t border-black/5 dark:border-white/5">
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-14" />
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-12" />
        </div>
      </div>
    </div>
  );

  return (
    <TooltipProvider delayDuration={1}>
      <div className="min-h-screen pb-24 pt-4">
        <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
          
          {/* Navigation Breadcrumb Bar */}
          <PageBreadcrumb
            backHref="/"
            backTitle="Ana Sayfaya Dön"
            className="w-full"
            items={[
              { label: 'Araştırmaya Başla', href: '/' },
              { label: 'Eserler', isCurrent: true },
            ]}
          />

          {/* HERO HEADER CARD */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="p-6 sm:p-7 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 relative overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
              <div className="space-y-1.5 max-w-2xl">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
                  Eserler ve Kitaplar
                </h1>
                <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Roman, şiir, tiyatro ve deneme türlerinde Türk ve dünya edebiyatının önde gelen eserlerini inceleyin, karşılaştırın.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/karsilastir"
                  className="flex items-center gap-1.5 rounded-2xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-blue-500/20 hover:bg-blue-700 active:scale-95 transition-all"
                >
                  <Scale size={13} />
                  <span>Eser Karşılaştır</span>
                </Link>

                {pagination && (
                  <div className="flex items-center gap-1.5 rounded-2xl bg-white/60 dark:bg-black/30 px-3.5 py-2 text-xs font-bold text-neutral-700 dark:text-neutral-300 border-2 border-black/5 dark:border-white/5 shrink-0">
                    <Book size={13} className="text-blue-500" />
                    <span>{pagination.total} Eser</span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* SEARCH & SORT TOOLBAR */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="flex flex-col md:flex-row gap-3 sm:gap-4"
          >
            {/* Google Books Web Search Button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => setShowGoogleBooksModal(true)}
                  className="flex items-center justify-center p-3 sm:px-4.5 rounded-2xl sm:rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 hover:dark:bg-white/10 hover:bg-black/10 active:scale-95 transition-all shrink-0"
                  title="Web'de Kitap Ara"
                  aria-label="Web'de Kitap Ara"
                >
                  <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Google Books ile Web'de kitap arayın</p>
              </TooltipContent>
            </Tooltip>

            {/* Main Search & Sort Box */}
            <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-4 rounded-3xl flex-1">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex dark:bg-white/5 bg-black/5 p-2 items-center rounded-xl w-full px-3 py-2 pl-10 relative">
                  <Search className="w-4 h-4 absolute left-3 text-neutral-400" />
                  <input
                    type="text"
                    placeholder="Eserlerde veya yazarlarda ara..."
                    className="w-full focus:outline-none transition-all rounded-xl dark:text-white text-neutral-900 bg-transparent text-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={handleKeyPress}
                    disabled={loading}
                  />
                </div>

                <button
                  onClick={handleSearch}
                  disabled={loading}
                  className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 font-medium rounded-xl flex items-center justify-center gap-2 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                >
                  Gönder
                </button>

                {activeSearch && (
                  <button
                    onClick={clearSearch}
                    disabled={loading}
                    className="px-4 py-2 text-sm dark:bg-white/5 bg-black/5 font-medium dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                  >
                    Temizle
                  </button>
                )}

                <Popover open={isSortOpen} onOpenChange={setIsSortOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="default"
                      className="gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl w-full md:w-auto shrink-0"
                    >
                      <ArrowUpDown className="w-4 h-4" />
                      {sortLabels[sortBy]}
                      <ChevronDown className="w-4 h-4 ml-auto" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    className="w-56 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-2 backdrop-blur-xl"
                    align="end"
                  >
                    <div className="space-y-1">
                      {Object.entries(sortLabels).map(([value, label]) => (
                        <button
                          key={value}
                          onClick={() => handleSortChange(value as SortOption)}
                          className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                            sortBy === value
                              ? 'bg-blue-600 text-white font-bold'
                              : 'dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/5 hover:bg-black/5'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </motion.div>

          {/* BOOKS GRID */}
          <div>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {Array.from({ length: 8 }).map((_, index) => (
                  <BookSkeleton key={index} />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-3xl border-2 border-red-500/20 bg-red-500/10 p-6 text-center text-red-600 dark:text-red-400 font-bold text-sm flex items-center justify-center gap-2">
                <CircleAlert size={18} />
                <span>{error}</span>
              </div>
            ) : books.length === 0 ? (
              <div className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 p-12 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 mb-2">
                  <Book size={24} />
                </div>
                <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                  {activeSearch ? `"${activeSearch}" için sonuç bulunamadı` : 'Henüz eser kaydı bulunmuyor'}
                </h3>
                <p className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed">
                  {activeSearch
                    ? 'Farklı bir eser veya yazar adı deneyebilir ya da aramayı temizleyebilirsiniz.'
                    : 'Sisteme yeni edebi eserler eklendiğinde burada görüntülenecektir.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {books.map((book, index) => (
                  <motion.div
                    key={book.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.4) }}
                    whileHover={{ y: -4, scale: 1.015 }}
                    className="h-full"
                  >
                    <Link href={`/eser/${book.id}`} className="group block h-full">
                      <div className="h-full rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 overflow-hidden transition-all duration-300 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md flex flex-col">
                        {/* Book Cover Container */}
                        <div className="relative h-56 w-full shrink-0 overflow-hidden bg-neutral-200 dark:bg-neutral-800">
                          {book.image ? (
                            <Image
                              src={book.image}
                              alt={book.name}
                              fill
                              className="object-cover transition-transform duration-500 group-hover:scale-105"
                              loading="lazy"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-neutral-400">
                              <Book size={36} />
                            </div>
                          )}

                          {/* Category / Type Badge on top corner */}
                          {book.book_type && (
                            <div className="absolute top-3 left-3">
                              <span className="inline-flex items-center rounded-xl bg-black/60 dark:bg-black/70 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold text-white shadow-sm border border-white/10">
                                {book.book_type}
                              </span>
                            </div>
                          )}

                          {/* Gradient Overlay */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>

                        {/* Content Body */}
                        <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-3">
                          <div>
                            {/* Title stays constant color on hover */}
                            <h2 className="text-sm sm:text-base font-bold text-neutral-900 dark:text-white line-clamp-1">
                              {book.name}
                            </h2>

                            {book.artist?.name && (
                              <p className="mt-1 text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                                <Feather size={12} />
                                <span className="truncate">{book.artist.name}</span>
                              </p>
                            )}

                            {(book.content_summary || book.content_info || book.content) && (
                              <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                                {book.content_summary || book.content_info || book.content}
                              </p>
                            )}
                          </div>

                          {/* Footer Stats & Link */}
                          <div className="flex items-center justify-between pt-3 border-t border-black/5 dark:border-white/5 text-[11px]">
                            <div className="flex items-center gap-3.5">
                              {book.book_date && (
                                <span className="flex items-center gap-1 text-neutral-700 dark:text-neutral-200 font-medium">
                                  <Calendar size={13} className="text-neutral-400 dark:text-neutral-400 shrink-0" />
                                  <span><strong className="font-bold text-neutral-900 dark:text-white">{book.book_date}</strong></span>
                                </span>
                              )}
                              <span className="flex items-center gap-1 text-neutral-700 dark:text-neutral-200 font-medium">
                                <Eye size={13} className="text-neutral-400 dark:text-neutral-400 shrink-0" />
                                <span><strong className="font-bold text-neutral-900 dark:text-white">{book.views || 0}</strong></span>
                              </span>
                            </div>

                            <span className="flex items-center gap-0.5 text-blue-600 dark:text-blue-400 font-bold group-hover:translate-x-0.5 transition-transform">
                              İncele <ArrowRight size={12} className="text-blue-500 dark:text-blue-400" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Infinite Scroll Loading Sentinel */}
            {pagination?.hasMore && (
              <div ref={observerTarget} className="w-full py-6 flex justify-center items-center">
                {loadingMore && (
                  <div className="flex items-center gap-2 text-xs font-bold text-neutral-400">
                    <Loader2 size={16} className="animate-spin text-blue-500" />
                    <span>Daha fazla eser yükleniyor...</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Google Books Modal */}
        <GoogleBooksModal
          open={showGoogleBooksModal}
          onOpenChange={setShowGoogleBooksModal}
        />
      </div>
    </TooltipProvider>
  );
}