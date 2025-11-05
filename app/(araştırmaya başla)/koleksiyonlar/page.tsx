"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleAlert, Search } from "lucide-react";

interface Collection {
  id: string;
  title: string;
  description: string;
  _count: {
    routes: number;
    artists: number;
    books: number;
  };
}

interface CollectionsResponse {
  collections: Collection[];
  pagination: {
    page: number;
    limit: number;
    totalCount: number;
    hasMore: boolean;
    totalPages: number;
  };
}

export default function CollectionsPage() {
  const { data: session, status } = useSession();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState(''); // Aktif arama terimi
  const [pagination, setPagination] = useState({
    page: 1,
    hasMore: true,
    totalCount: 0
  });

  useEffect(() => {
    if (status === "loading") return;
    
    if (!session?.user?.id) {
      redirect("/koleksiyonlar/kesfet");
      return;
    }

    fetchCollections();
  }, [session, status]);

  const fetchCollections = async (page: number = 1, append: boolean = false, searchQuery: string = activeSearch) => {
    try {
      if (!append) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      
      const searchParam = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : '';
      const response = await fetch(`/api/collections?page=${page}&limit=6${searchParam}`);
      
      if (!response.ok) {
        throw new Error("Koleksiyonlar yüklenemedi");
      }
      
      const data: CollectionsResponse = await response.json();
      
      if (append) {
        setCollections(prev => [...prev, ...data.collections]);
      } else {
        setCollections(data.collections);
      }
      
      setPagination({
        page: data.pagination.page,
        hasMore: data.pagination.hasMore,
        totalCount: data.pagination.totalCount
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir hata oluştu");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadMore = () => {
    if (!loadingMore && pagination.hasMore) {
      fetchCollections(pagination.page + 1, true);
    }
  };

  // Arama fonksiyonu - Enter tuşuna basıldığında çalışır
  const handleSearch = () => {
    setActiveSearch(searchTerm);
    setCollections([]);
    setPagination({ page: 1, hasMore: true, totalCount: 0 });
    fetchCollections(1, false, searchTerm);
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
    setCollections([]);
    setPagination({ page: 1, hasMore: true, totalCount: 0 });
    fetchCollections(1, false, '');
  };

  if (status === "loading" || loading) {
    return (
      <div className="pb-24">
        <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          <div className="flex flex-col items-center mb-8">
            <h4 className="text-4xl font-semibold dark:text-white text-center">Koleksiyonlarım</h4>
          </div>

          {/* Search Bar */}
          <div className="w-full mb-6">
            <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl'>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Koleksiyonlarımda ara..."
                  className="w-full p-3 bg-transparent rounded-xl dark:text-white"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={handleKeyPress}
                />
                {searchTerm && (
                  <button
                    onClick={handleSearch}
                    className="px-4 py-2 text-sm dark:bg-blue-500 bg-blue-500 text-white dark:hover:bg-blue-600 hover:bg-blue-600 rounded-xl transition-colors flex items-center gap-2"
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
          </div>
          
          <div className="flex justify-between items-center w-full mb-6">
            <div className="h-5 w-48 bg-black/10 dark:bg-white/5 rounded-md rounded-2 dark:border-white/5 border-black/5 animate-pulse max-md:hidden" />
            <div className="flex gap-2 max-md:justify-between max-md:w-full">
              <div className="h-10 w-36 bg-black/10 dark:bg-white/10 rounded-md rounded-2 dark:border-white/5 border-black/5-xl animate-pulse" />
              <div className="h-10 w-36 bg-black/10 dark:bg-white/10 rounded-md rounded-2 dark:border-white/5 border-black/5-xl animate-pulse" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5">
                <CardHeader>
                  <div className="h-6 w-3/4 bg-black/20 dark:bg-white/20 rounded-md rounded-2 dark:border-white/5 border-black/5 animate-pulse mb-2" />
                  <div className="h-4 w-full bg-black/10 dark:bg-white/10 rounded-md rounded-2 dark:border-white/5 border-black/5 animate-pulse" />
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4">
                    <div className="h-4 w-16 bg-black/10 dark:bg-white/10 rounded-md rounded-2 dark:border-white/5 border-black/5 animate-pulse" />
                    <div className="h-4 w-20 bg-black/10 dark:bg-white/10 rounded-md rounded-2 dark:border-white/5 border-black/5 animate-pulse" />
                    <div className="h-4 w-16 bg-black/10 dark:bg-white/10 rounded-md rounded-2 dark:border-white/5 border-black/5 animate-pulse" />
                  </div>
                </CardContent>
                <CardFooter>
                  <div className="h-10 w-full bg-blue-500/15 rounded-md rounded-2 dark:border-white/5 border-black/5 animate-pulse" />
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-5 lg:-mt-20">
        <div className="dark:bg-red-500/20 bg-red-100 border-2 dark:border-red-500/20 border-red-100 dark:text-red-400 text-red-700 px-4 py-3 rounded-xl text-medium flex items-center gap-1">
          <CircleAlert size={20} />
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        <div className="flex flex-col items-center mb-8">
          <h4 className="text-4xl font-semibold dark:text-white text-center lg:mb-0 max-md:mb-2">Koleksiyonlarım</h4>
          {collections.length === 0 && !activeSearch ? (
            <p className="dark:text-neutral-400 text-neutral-500 lg:hidden">Henüz koleksiyon oluşturmadınız.</p>
          ) : (
            <p className="dark:text-neutral-400 text-neutral-500 lg:hidden">
              {pagination.totalCount} koleksiyondan {collections.length} tanesi gösteriliyor
            </p>
          )}
        </div>

        {/* Search Bar */}
        <div className="w-full mb-6">
          <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl'>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Koleksiyonlarımda ara..."
                className="w-full p-3 bg-transparent rounded-xl dark:text-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={handleKeyPress}
              />
              {searchTerm && (
                <button
                  onClick={handleSearch}
                  className="px-4 py-2 text-sm dark:bg-blue-500 bg-blue-500 text-white dark:hover:bg-blue-600 hover:bg-blue-600 rounded-xl transition-colors flex items-center gap-2"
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
        </div>
        <div className="flex justify-between items-center w-full mb-6">
          <div>
            {collections.length === 0 && !activeSearch ? (
              <p className="dark:text-neutral-400 text-neutral-500 max-md:hidden">Henüz koleksiyon oluşturmadınız.</p>
            ) : (
              <p className="dark:text-neutral-400 text-neutral-500 max-md:hidden">
                {pagination.totalCount} koleksiyondan {collections.length} tanesi gösteriliyor
              </p>
            )}
          </div>
          <div className="flex gap-2 max-md:justify-between max-md:w-full">
            <Button asChild>
              <Link href="/koleksiyonlar/kesfet" className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl">Tüm Koleksiyonlar</Link>
            </Button>
            <Button asChild>
              <Link href="/koleksiyonlar/yeni" className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl">Yeni Koleksiyon</Link>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
          {collections.map((collection) => (
            <Card key={collection.id} className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5">
              <CardHeader>
                <CardTitle>{collection.title}</CardTitle>
                <CardDescription>{collection.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 text-sm dark:text-neutral-400 text-neutral-500">
                  <span>{collection._count.routes} Rota</span>
                  <span>{collection._count.artists} Sanatçı</span>
                  <span>{collection._count.books} Eser</span>
                </div>
              </CardContent>
              <CardFooter>
                <Button asChild variant="outline" className="w-full font-medium border-0 dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700">
                  <Link href={`/koleksiyonlar/${collection.id}/duzenle`}>Görüntüle</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* Load More Section */}
        {pagination.hasMore && (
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full mt-6">
            {[1, 2, 3].map((i) => (
              <Card key={`loading-${i}`} className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5">
                <CardHeader>
                  <div className="h-6 w-3/4 bg-black/20 dark:bg-white/20 rounded-md animate-pulse mb-2" />
                  <div className="h-4 w-full bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4">
                    <div className="h-4 w-16 bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                    <div className="h-4 w-20 bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                    <div className="h-4 w-16 bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                  </div>
                </CardContent>
                <CardFooter>
                  <div className="h-10 w-full bg-blue-500/15 rounded-md animate-pulse" />
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
