'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Book, Eye, PencilLine, Search } from 'lucide-react';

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
  const [filter, ] = useState<'all' | 'published'>('published');
  const [sortBy, setSortBy] = useState<SortOption>('a-z');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState(''); // Aktif arama terimi

  const fetchArtists = async (page: number = 1, append: boolean = false, searchQuery: string = activeSearch) => {
    try {
      if (!append) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      
      const searchParam = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : '';
      const response = await fetch(`/api/artist?isPublished=true&page=${page}&limit=6${searchParam}`);
      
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
      // Set empty arrays in case of error
      if (!append) {
        setArtists([]);
        setPagination(null);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadMore = () => {
    if (!loadingMore && pagination?.hasMore) {
      fetchArtists(pagination.currentPage + 1, true);
    }
  };

  // Arama fonksiyonu - Enter tuşuna basıldığında çalışır
  const handleSearch = () => {
    setActiveSearch(searchTerm);
    setArtists([]);
    setPagination(null);
    fetchArtists(1, false, searchTerm);
  };

  // Enter tuşu event handler
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Aramayı temizle
  const clearSearch = () => {
    setSearchTerm('');
    setActiveSearch('');
    setArtists([]);
    setPagination(null);
    fetchArtists(1, false, '');
  };

  useEffect(() => {
    fetchArtists(1);
  }, [filter]);

  // Sadece sıralama işlemi (arama artık server-side)
  const getSortedArtists = () => {
    switch (sortBy) {
      case 'popular':
        return [...artists].sort((a, b) => (b.views || 0) - (a.views || 0));
      case 'a-z':
        return [...artists].sort((a, b) => a.name.localeCompare(b.name));
      case 'z-a':
        return [...artists].sort((a, b) => b.name.localeCompare(a.name));
      default:
        return artists;
    }
  };

  const sortedArtists = getSortedArtists();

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
              <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl flex-1'>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Sanatçılarda ara..."
                    className="w-full focus:outline-none dark:focus:bg-white/5 focus:bg-black/5 transition-all p-3 bg-transparent rounded-xl dark:text-white text-neutral-900"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={handleKeyPress}
                    disabled={loading}
                  />
                  {searchTerm && (
                    <button
                      onClick={handleSearch}
                      className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-xl transition-colors flex items-center gap-2"
                    >
                      <Search className="w-4 h-4" />
                      Gönder
                    </button>
                  )}
                  {activeSearch && (
                    <button
                      onClick={clearSearch}
                      className="px-4 py-2 text-sm dark:bg-white/10 bg-black/10 dark:hover:bg-white/20 hover:bg-black/20 rounded-xl transition-colors"
                    >
                      Temizle
                    </button>
                  )}
                </div>
                
              </div>
              
              <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl'>
                <select 
                  className="p-3 dark:bg-white/5 bg-black/5 rounded-xl dark:text-white text-neutral-900 w-full md:w-48"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  disabled={loading}
                >
                  <option value="popular" className="dark:bg-neutral-900">En çok görüntülenen</option>
                  <option value="a-z" className="dark:bg-neutral-900">A&#39;dan Z&#39;ye</option>
                  <option value="z-a" className="dark:bg-neutral-900">Z&#39;den A&#39;ya</option>
                </select>
              </div>
            </div>

            <div>
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {Array.from({ length: 3 }).map((_, index) => (
                        <ArtistSkeleton key={index} />
                      ))}
                    </div>
                ) : error ? (
                    <div className="bg-red-500/10 text-red-600 px-6 py-3 rounded-xl">
                      {error}
                    </div>
                ) : sortedArtists.length === 0 ? (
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
                      {sortedArtists.map((artist) => (
                        <Link href={`/sanatci/${artist.id}`} key={artist.id}>
                          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all">
                            <div className="relative h-48 w-full">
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
                            <div className="p-4 mt-2">
                              <h2 className="text-xl dark:text-white text-neutral-900 font-semibold mb-2">{artist.name}</h2>
                              <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-base line-clamp-3 text-justify">
                                {artist.content_tr?.substring(0, 100)}...
                              </p>
                              
                              <div className='flex justify-between items-center'>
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

                {/* Load More Section */}
                {pagination?.hasMore && (
                  <div className="flex justify-center mt-8">
                    <Button 
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl px-8 py-2"
                    >
                      {loadingMore ? "Yükleniyor..." : "Daha Fazla Yükle"}
                    </Button>
                  </div>
                )}

                {/* Loading More Animation */}
                {loadingMore && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                    {[1, 2, 3].map((i) => (
                      <ArtistSkeleton key={`loading-${i}`} />
                    ))}
                  </div>
                )}
            </div>
        </div>
      </section>
    </div>
  );
}