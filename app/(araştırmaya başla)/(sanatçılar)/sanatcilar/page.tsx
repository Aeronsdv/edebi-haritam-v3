'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Book, Eye, PencilLine, Search, ArrowUpDown, ChevronDown } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface Artist {
  id: string;
  name: string;
  image: string;
  gallery: string[];
  content_tr: string;
  content_en: string;
  content_edb: string;
  content_edb_en: string;
  map: string;
  source: string;
  isPublished: boolean;
  views: number;
  lastUpdateUser: {
    userId: string;
    userName: string;
  };
  books?: Book[];
}

interface Book {
  id: string;
  title: string;
  artistId: string;
}

interface PaginationData {
  total: number;
  totalPages: number;
  currentPage: number;
  hasMore: boolean;
}

interface ArtistsResponse {
  artists: Artist[];
  pagination: PaginationData;
}

type SortOption = 'popular' | 'a-z' | 'z-a';

export default function ArtistsPage() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationData | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('a-z');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [isSortOpen, setIsSortOpen] = useState(false);

  const observerTarget = useRef<HTMLDivElement | null>(null);

  const fetchArtists = useCallback(async (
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
      const response = await fetch(`/api/artist?isPublished=true&page=${page}&limit=12${searchParam}${sortParam}`);
      
      if (!response.ok) {
        throw new Error('Sanatçılar yüklenirken bir hata oluştu');
      }
      
      const data: ArtistsResponse = await response.json();
      
      // Ensure data has the expected structure
      if (!data.artists || !Array.isArray(data.artists)) {
        console.error("Invalid response format:", data);
        throw new Error("Invalid response format from server");
      }
      
      if (append) {
        setArtists(prev => [...prev, ...data.artists]);
      } else {
        setArtists(data.artists);
      }
      
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      if (!append) {
        setArtists([]);
        setPagination(null);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [activeSearch, sortBy]);

  // Initial load
  useEffect(() => {
    fetchArtists(1, false, '', 'a-z');
  }, []);

  // Sort change handler
  const handleSortChange = (newSort: SortOption) => {
    if (newSort === sortBy) {
      setIsSortOpen(false);
      return;
    }
    setSortBy(newSort);
    setIsSortOpen(false);
    setArtists([]);
    setPagination(null);
    fetchArtists(1, false, activeSearch, newSort);
  };

  // Search function - triggered on button click or Enter key
  const handleSearch = () => {
    setActiveSearch(searchTerm);
    setArtists([]);
    setPagination(null);
    fetchArtists(1, false, searchTerm, sortBy);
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
    setArtists([]);
    setPagination(null);
    fetchArtists(1, false, '', sortBy);
  };

  // Infinite scroll observer
  useEffect(() => {
    const target = observerTarget.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && pagination?.hasMore && !loading && !loadingMore) {
          fetchArtists(pagination.currentPage + 1, true, activeSearch, sortBy);
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [pagination?.hasMore, pagination?.currentPage, loading, loadingMore, activeSearch, sortBy, fetchArtists]);

  const sortLabels: Record<string, string> = {
    'popular': 'En Çok Görüntülenen',
    'a-z': 'A\'dan Z\'ye',
    'z-a': 'Z\'den A\'ya',
  };

  // Skeleton loader component
  const ArtistSkeleton = () => (
    <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden animate-pulse">
      <div className="h-48 w-full bg-black/5 dark:bg-white/5"></div>
      <div className="p-4 mt-2">
        <div className="h-6 bg-black/20 dark:bg-white/20 rounded-md mb-2"></div>
        <div className="space-y-2 mb-4">
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md"></div>
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-4/5"></div>
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-3/5"></div>
        </div>
        <div className='flex justify-between items-center'>
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-12"></div>
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-12"></div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        <div className='flex flex-col items-center mb-8'>
          <h4 className="text-4xl font-semibold dark:text-white text-neutral-900 text-center mb-2">Sanatçılar</h4>
          
          {/* Show artist count */}
          {pagination && artists.length > 0 && (
            <div className="text-center">
              <p className="dark:text-neutral-400 text-neutral-500 text-sm">
                {pagination.total} sanatçıdan {artists.length} tanesi gösteriliyor
              </p>
            </div>
          )}        
        </div>
        
        <div className='w-full flex flex-col gap-8'>
            <div className='flex flex-col md:flex-row gap-4'>
              <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-4 rounded-3xl flex-1'>
                <div className="flex flex-col md:flex-row gap-3">
                  <div className='flex dark:bg-white/5 bg-black/5 p-2 items-center rounded-xl w-full px-3 py-2 pl-10 relative'>
                    <Search className="w-4 h-4 absolute left-3" />
                    <input
                      type="text"
                      placeholder="Sanatçılarda ara..."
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
                  
                  <Popover open={isSortOpen} onOpenChange={setIsSortOpen}>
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
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {Array.from({ length: 6 }).map((_, index) => (
                        <ArtistSkeleton key={index} />
                      ))}
                    </div>
                ) : error ? (
                    <div className="bg-red-500/10 text-red-600 px-6 py-3 rounded-xl">
                      {error}
                    </div>
                ) : artists.length === 0 ? (
                    <div className="text-center py-10">
                      <PencilLine className="w-12 h-12 mx-auto mb-4 text-blue-500" />
                      <h3 className="text-xl font-semibold mb-2">
                        {activeSearch ? `"${activeSearch}" için sonuç bulunamadı` : "Henüz sanatçı oluşturulmamış"}
                      </h3>
                      <p className="dark:text-neutral-400 text-neutral-500">
                        {activeSearch
                          ? "Farklı arama terimleri deneyebilir veya aramayı temizleyebilirsiniz."
                          : "İlk sanatçıyı oluşturmak için harita sayfasına gidin."
                        }
                      </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {artists.map((artist) => (
                        <Link href={`/sanatci/${artist.id}`} key={artist.id} className="block h-full">
                          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all h-full flex flex-col">
                            <div className="relative h-48 w-full shrink-0">
                              {artist.image ? (
                                <Image
                                  src={artist.image}
                                  alt={artist.name}
                                  fill
                                  className="object-cover"
                                  priority={false}
                                  loading="lazy"
                                  placeholder="blur"
                                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
                                />
                              ) : (
                                <div className="h-full w-full dark:bg-white/5 bg-black/5 flex items-center justify-center">
                                </div>
                              )}
                            </div>
                            <div className="p-4 mt-2 flex flex-col flex-1">
                              <h2 className="text-xl dark:text-white text-neutral-900 font-semibold mb-2">{artist.name}</h2>
                              <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-base line-clamp-3 text-justify flex-1">
                                {artist.content_tr?.substring(0, 100)}...
                              </p>
                              
                              <div className='flex justify-between items-center mt-auto'>
                                {artist.books && artist.books.length >= 0 && (
                                  <p className="flex items-center gap-1 text-sm dark:text-neutral-400 text-neutral-500">
                                    <Book size={16} />
                                    {artist.books.length} 
                                  </p>
                                )}

                                <div className="flex items-center gap-1 text-sm dark:text-neutral-400 text-neutral-500">
                                  <Eye size={16} />
                                  {artist.views || 0}
                                </div>
                              </div>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                )}

                {/* Infinite Scroll Loading Sentinel & Loader */}
                {pagination?.hasMore && (
                  <div ref={observerTarget} className="w-full py-4 flex justify-center items-center">
                    {loadingMore && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full mt-2">
                        {[1, 2, 3].map((i) => (
                          <ArtistSkeleton key={`loading-${i}`} />
                        ))}
                      </div>
                    )}
                  </div>
                )}
            </div>
        </div>
      </section>
    </div>
  );
}