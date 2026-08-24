'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Book, CircleAlert, Globe, Search, ArrowUpDown, ChevronDown } from 'lucide-react';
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
} from "@/components/ui/popover";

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
  const [isDesktopSortOpen, setIsDesktopSortOpen] = useState(false);
  const [isMobileSortOpen, setIsMobileSortOpen] = useState(false);

  const observerTarget = useRef<HTMLDivElement | null>(null);

  const fetchBooks = useCallback(async (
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
      const response = await fetch(`/api/book?isPublished=true&page=${page}&limit=12${searchParam}${sortParam}`);
      
      if (!response.ok) {
        throw new Error('Kitaplar yüklenirken bir hata oluştu');
      }
      
      const data: BooksResponse = await response.json();
      
      // Ensure data has the expected structure
      if (!data.books || !Array.isArray(data.books)) {
        console.error("Invalid response format:", data);
        throw new Error("Invalid response format from server");
      }
      
      if (append) {
        setBooks(prev => [...prev, ...data.books]);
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
  }, [activeSearch, sortBy]);

  // Initial load
  useEffect(() => {
    fetchBooks(1, false, '', 'a-z');
  }, []);

  // Sort change handler
  const handleSortChange = (newSort: SortOption) => {
    if (newSort === sortBy) {
      setIsDesktopSortOpen(false);
      setIsMobileSortOpen(false);
      return;
    }
    setSortBy(newSort);
    setIsDesktopSortOpen(false);
    setIsMobileSortOpen(false);
    setBooks([]);
    setPagination(null);
    fetchBooks(1, false, activeSearch, newSort);
  };

  // Search function - triggered on button click or Enter key
  const handleSearch = () => {
    setActiveSearch(searchTerm);
    setBooks([]);
    setPagination(null);
    fetchBooks(1, false, searchTerm, sortBy);
  };

  // Enter key event handler
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Clear search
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
    'popular': 'En Çok Görüntülenen',
    'a-z': 'A\'dan Z\'ye',
    'z-a': 'Z\'den A\'ya',
    'newest': 'En Yeni',
  };

  // Skeleton loader component
  const BookSkeleton = () => (
    <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl animate-pulse">
      <div className="relative h-[400px] md:h-[300px] lg:h-[400px] w-full bg-black/5 dark:bg-white/5 rounded-xl mb-4"></div>
      <div className="px-1">
        <div className="h-6 bg-black/20 dark:bg-white/20 rounded-md mb-2"></div>
        <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-3/4"></div>
      </div>
    </div>
  );

  return (
    <TooltipProvider delayDuration={1}>
      <div className="pb-24">
        <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        <div className='flex flex-col items-center mb-8'>
          <h4 className="text-4xl font-semibold dark:text-white text-neutral-900 text-center mb-2">Eserler</h4>
          {/* Show book count */}
          {pagination && books.length > 0 && (
            <div className="text-center">
              <p className="dark:text-neutral-400 text-neutral-500 text-sm">
                {pagination.total} eserden {books.length} tanesi gösteriliyor
              </p>
            </div>
          )}        
        </div>

        <div className='w-full flex flex-col gap-8'>
            {/* Desktop Layout */}
            <div className='hidden md:flex flex-row gap-4'>
              {/* Web'de Ara Butonu - Desktop */}
              <div className='flex justify-start'>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setShowGoogleBooksModal(true)}
                      className="flex items-center justify-center px-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl hover:dark:bg-white/10 hover:bg-black/10 transition-all"
                    >
                      <Globe className="w-6 h-6 text-blue-600" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Web'de Ara kitap arayın</p>
                  </TooltipContent>
                </Tooltip>
              </div>

              {/* Arama Çubuğu - Desktop */}
              <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-4 rounded-3xl flex-1'>
                <div className="flex flex-col md:flex-row gap-3">
                  <div className='flex dark:bg-white/5 bg-black/5 p-2 items-center rounded-xl w-full px-3 py-2 pl-10 relative'>
                    <Search className="w-4 h-4 absolute left-3" />
                    <input
                      type="text"
                      placeholder="Eserlerde ara..."
                      className="w-full focus:outline-none transition-all rounded-xl dark:text-white text-neutral-900"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onKeyDown={handleKeyPress}
                      disabled={loading}
                    />
                  </div>
                  <button
                    onClick={handleSearch}
                    disabled={loading}
                    className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 font-medium rounded-xl flex items-center gap-2 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Gönder
                  </button>
                  {activeSearch && (
                    <button
                      onClick={clearSearch}
                      disabled={loading}
                      className="px-4 py-2 text-sm dark:bg-white/5 bg-black/5 font-medium dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Temizle
                    </button>
                  )}
                  
                  <Popover open={isDesktopSortOpen} onOpenChange={setIsDesktopSortOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="default"
                        className="gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl w-full md:w-auto"
                      >
                        <ArrowUpDown className="w-4 h-4" />
                        {sortLabels[sortBy]}
                        <ChevronDown className="w-4 h-4 ml-auto" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-56 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-2 backdrop-blur-xl" align="end">
                      <div className="space-y-1">
                        {Object.entries(sortLabels).map(([value, label]) => (
                          <button
                            key={value}
                            onClick={() => handleSortChange(value as SortOption)}
                            className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all ${
                              sortBy === value 
                                ? 'bg-blue-600 text-white' 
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
            </div>

            {/* Mobile Layout */}
            <div className='flex md:hidden flex-col gap-4'>
              {/* Arama Çubuğu - Mobile */}
              <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-4 rounded-3xl flex-1'>
                <div className="flex flex-col gap-3">
                  <div className='flex gap-2'>
                    <div className='flex justify-start'>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => setShowGoogleBooksModal(true)}
                            className="flex items-center justify-center px-6 dark:bg-white/5 bg-black/5 rounded-xl hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                          >
                            <Globe className="w-6 h-6 text-blue-600" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Web'de Ara kitap arayın</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <div className='flex dark:bg-white/5 bg-black/5 p-2 items-center rounded-xl w-full px-3 py-2 pl-10 relative'>
                      <Search className="w-4 h-4 absolute left-3" />
                      <input
                        type="text"
                        placeholder="Eserlerde ara..."
                        className="w-full focus:outline-none transition-all rounded-xl dark:text-white text-neutral-900"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={handleKeyPress}
                        disabled={loading}
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleSearch}
                    disabled={loading}
                    className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 font-medium rounded-xl flex items-center gap-2 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Gönder
                  </button>
                  {activeSearch && (
                    <button
                      onClick={clearSearch}
                      disabled={loading}
                      className="px-4 py-2 text-sm dark:bg-white/5 bg-black/5 font-medium dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Temizle
                    </button>
                  )}
                  
                  <Popover open={isMobileSortOpen} onOpenChange={setIsMobileSortOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="default"
                        className="gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl w-full"
                      >
                        <ArrowUpDown className="w-4 h-4" />
                        {sortLabels[sortBy]}
                        <ChevronDown className="w-4 h-4 ml-auto" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-56 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-2 backdrop-blur-xl" align="end">
                      <div className="space-y-1">
                        {Object.entries(sortLabels).map(([value, label]) => (
                          <button
                            key={value}
                            onClick={() => handleSortChange(value as SortOption)}
                            className={`w-full text-left px-3 py-2 rounded-md text-sm transition-all ${
                              sortBy === value 
                                ? 'bg-blue-600 text-white' 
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
            </div>

            <div>
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                      {Array.from({ length: 8 }).map((_, index) => (
                        <BookSkeleton key={index} />
                      ))}
                    </div>
                ) : error ? (
                    <div className="dark:bg-red-500/20 bg-red-100 border-2 dark:border-red-500/20 border-red-100 dark:text-red-400 text-red-700 px-4 py-3 rounded-xl text-medium flex items-center gap-1">
                      <CircleAlert size={20} />
                      {error}
                    </div>
                ) : books.length === 0 ? (
                    <div className="text-center py-10">
                      <Book className="w-12 h-12 mx-auto mb-4 text-blue-500" />
                      <h3 className="text-xl font-semibold mb-2">
                        {activeSearch ? `"${activeSearch}" için sonuç bulunamadı` : "Henüz kitap oluşturulmamış"}
                      </h3>
                      <p className="dark:text-neutral-400 text-neutral-500">
                        {activeSearch
                          ? "Farklı arama terimleri deneyebilir veya aramayı temizleyebilirsiniz."
                          : "İlk kitabı oluşturmak için harita sayfasına gidin."
                        }
                      </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                      {books.map((book) => (
                        <Link href={`/eser/${book.id}`} key={book.id}>
                          <li className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 max-sm:w-full rounded-3xl flex flex-col hover:scale-105 transition-all list-none">
                            <div className="relative h-[400px] md:h-[300px] lg:h-[400px] w-full">
                              {book.image ? (
                                <Image
                                  src={book.image}
                                  alt={book.name}
                                  fill
                                  className="dark:bg-white/5 bg-black/5 max-sm:w-full relative rounded-xl object-cover"
                                  priority={false}
                                  loading="lazy"
                                  placeholder="blur"
                                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
                                />
                              ) : (
                                <div className="h-full w-full flex items-center justify-center dark:bg-white/5 bg-black/5 rounded-xl">
                                  <p className="text-neutral-400">Görsel Yok</p>
                                </div>
                              )}
                            </div>

                            <div className="px-1">
                              <h3 className="mt-4 mb-1 dark:text-white text-neutral-900 font-medium text-xl">{book.name}</h3>
                              <p className="text-base text-justify dark:text-neutral-400 text-neutral-500">{book.artist?.name}</p>
                            </div>
                          </li>
                        </Link>
                      ))}
                    </div>
                )}

                {/* Infinite Scroll Loading Sentinel & Loader */}
                {pagination?.hasMore && (
                  <div ref={observerTarget} className="w-full py-4 flex justify-center items-center">
                    {loadingMore && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 w-full mt-2">
                        {[1, 2, 3, 4].map((i) => (
                          <BookSkeleton key={`loading-${i}`} />
                        ))}
                      </div>
                    )}
                  </div>
                )}
            </div>
        </div>
      </section>
      
      {/* Google Books Modal */}
      <GoogleBooksModal
        open={showGoogleBooksModal}
        onOpenChange={setShowGoogleBooksModal}
      />
    </div>
    </TooltipProvider>
  );
}