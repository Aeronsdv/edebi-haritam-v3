"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleAlert, Search, Heart, Share2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface Collection {
  id: string;
  title: string;
  description: string;
  banner?: string | null;
  bannerPosition?: string | null;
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
  const { toast } = useToast();
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const handleShare = (e: React.MouseEvent, collectionId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/koleksiyonlar/${collectionId}`;
    navigator.clipboard.writeText(url);
    toast({
      title: "Başarılı",
      description: "Koleksiyon bağlantısı panoya kopyalandı!",
    });
  };

  const handleFavorite = (e: React.MouseEvent, collectionId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const isFavorite = favorites.has(collectionId);
    if (isFavorite) {
      setFavorites(prev => {
        const next = new Set(prev);
        next.delete(collectionId);
        return next;
      });
      toast({
        title: "Bilgi",
        description: "Koleksiyon favorilerimden çıkarıldı.",
      });
    } else {
      setFavorites(prev => {
        const next = new Set(prev);
        next.add(collectionId);
        return next;
      });
      toast({
        title: "Başarılı",
        description: "Koleksiyon favorilerime eklendi!",
      });
    }
  };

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
            <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-4 rounded-3xl'>
              <div className="flex flex-col md:flex-row gap-3">
                <div className='flex dark:bg-white/5 bg-black/5 p-2 items-center rounded-xl w-full px-3 py-2 pl-10 relative'>
                  <Search className="w-4 h-4 absolute left-3" />
                  <input
                    type="text"
                    placeholder="Koleksiyonlarımda ara..."
                    className="w-full focus:outline-none transition-all rounded-xl dark:text-white text-neutral-900 bg-transparent"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={handleKeyPress}
                    disabled
                  />
                </div>
                <button
                  onClick={handleSearch}
                  disabled
                  className="px-4 py-2 text-sm bg-blue-600/50 text-white font-medium rounded-xl flex items-center gap-2 cursor-not-allowed opacity-50"
                >
                  Gönder
                </button>
                {activeSearch && (
                  <button
                    onClick={clearSearch}
                    disabled
                    className="px-4 py-2 text-sm dark:bg-white/5 bg-black/5 font-medium rounded-xl cursor-not-allowed opacity-50"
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
              <div key={i} className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 h-full flex flex-col">
                {/* Header */}
                <div className="mb-4 flex-1">
                  <div className="h-6 w-3/4 bg-black/20 dark:bg-white/20 rounded-md animate-pulse mb-2" />
                  <div className="h-4 w-full bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3">
                    <div className="h-6 w-full bg-black/20 dark:bg-white/20 rounded-md animate-pulse mb-2" />
                    <div className="h-3 w-full bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                  </div>
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3">
                    <div className="h-6 w-full bg-black/20 dark:bg-white/20 rounded-md animate-pulse mb-2" />
                    <div className="h-3 w-full bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                  </div>
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3">
                    <div className="h-6 w-full bg-black/20 dark:bg-white/20 rounded-md animate-pulse mb-2" />
                    <div className="h-3 w-full bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                  </div>
                </div>

                {/* Button */}
                <div className="">
                  <div className="h-10 w-full bg-blue-500/20 rounded-xl animate-pulse" />
                </div>
              </div>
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
          <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-4 rounded-3xl'>
            <div className="flex flex-col md:flex-row gap-3">
              <div className='flex dark:bg-white/5 bg-black/5 p-2 items-center rounded-xl w-full px-3 py-2 pl-10 relative'>
                <Search className="w-4 h-4 absolute left-3" />
                <input
                  type="text"
                  placeholder="Koleksiyonlarımda ara..."
                  className="w-full focus:outline-none transition-all rounded-xl dark:text-white text-neutral-900 bg-transparent"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={handleKeyPress}
                />
              </div>
              <button
                onClick={handleSearch}
                className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 font-medium rounded-xl flex items-center gap-2 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
              >
                Gönder
              </button>
              {activeSearch && (
                <button
                  onClick={clearSearch}
                  className="px-4 py-2 text-sm dark:bg-white/5 bg-black/5 font-medium dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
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
          <div className="flex gap-2 max-md:justify-between max-md:w-full transition-all">
            <Button asChild>
              <Link href="/koleksiyonlar/kesfet" className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl !transition-all">Tüm Koleksiyonlar</Link>
            </Button>
            <Button asChild>
              <Link href="/koleksiyonlar/yeni" className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl !transition-all">Yeni Koleksiyon</Link>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
          {collections.map((collection) => (
            <Link href={`/koleksiyonlar/${collection.id}/duzenle`} key={collection.id} className="group">
              <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden h-full transition-all duration-300 hover:scale-105 flex flex-col">
                {/* Banner Image */}
                <div className="relative w-full bg-gradient-to-br from-blue-600 to-cyan-500" style={{ height: "144px" }}>
                  {collection.banner ? (
                    <img
                      src={collection.banner}
                      alt={collection.title}
                      className="absolute inset-0 w-full h-full object-cover"
                      style={{ objectPosition: `center ${collection.bannerPosition ?? 50}%` }}
                    />
                  ) : (
                    <div className="absolute inset-0 opacity-20">
                      <div className="w-full h-full" style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M0 0h20v20H0V0zm20 20h20v20H20V20z' fill-opacity='0.15'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
                      }}></div>
                    </div>
                  )}

                  {/* Dark overlay at top */}
                  <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/50 to-transparent pointer-events-none" />

                  {/* Action buttons on banner */}
                  <div className="absolute inset-x-0 top-0 p-3 flex justify-between items-center z-10">
                    <button
                      type="button"
                      onClick={(e) => handleFavorite(e, collection.id)}
                      className={`p-2 rounded-full border backdrop-blur-md transition-all duration-300 hover:scale-110 active:scale-90 shadow-md ${
                        favorites.has(collection.id) 
                          ? 'bg-red-500/20 border-red-500/30 text-red-500 hover:bg-red-500/30 dark:bg-red-500/30 dark:border-red-500/40' 
                          : 'bg-black/30 border-white/10 text-white hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30 dark:bg-white/5 dark:border-white/15'
                      }`}
                    >
                      {favorites.has(collection.id) ? (
                        <Heart className="w-4 h-4 fill-red-500" />
                      ) : (
                        <Heart className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleShare(e, collection.id)}
                      className="p-2 rounded-full border border-white/10 bg-black/30 text-white hover:bg-blue-500/20 hover:text-blue-400 hover:border-blue-500/30 dark:bg-white/5 dark:border-white/15 backdrop-blur-md transition-all duration-300 hover:scale-110 active:scale-90 shadow-md"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Content Area */}
                <div className="p-6 pt-4 flex-1 flex flex-col justify-between">
                  {/* Header */}
                  <div className="mb-4">
                    <h2 className="text-xl font-semibold dark:text-white text-neutral-900 mb-2 line-clamp-2">
                      {collection.title}
                    </h2>
                    {collection.description && (
                      <p className="text-sm dark:text-neutral-400 text-neutral-500 line-clamp-2">
                        {collection.description}
                      </p>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                      <p className="text-lg font-bold dark:text-white text-neutral-900">{collection._count.routes}</p>
                      <p className="text-xs dark:text-neutral-400 text-neutral-500">Rota</p>
                    </div>
                    <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                      <p className="text-lg font-bold dark:text-white text-neutral-900">{collection._count.artists}</p>
                      <p className="text-xs dark:text-neutral-400 text-neutral-500">Sanatçı</p>
                    </div>
                    <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                      <p className="text-lg font-bold dark:text-white text-neutral-900">{collection._count.books}</p>
                      <p className="text-xs dark:text-neutral-400 text-neutral-500">Eser</p>
                    </div>
                  </div>

                  {/* View Button */}
                  <div className="">
                    <div className="w-full text-center px-4 py-2 bg-blue-600 text-white rounded-xl font-medium group-hover:bg-blue-700 transition-colors">
                      Görüntüle
                    </div>
                  </div>
                </div>
              </div>
            </Link>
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
              <div key={`loading-${i}`} className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 h-full flex flex-col">
                {/* Header */}
                <div className="mb-4 flex-1">
                  <div className="h-6 w-3/4 bg-black/20 dark:bg-white/20 rounded-md animate-pulse mb-2" />
                  <div className="h-4 w-full bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3">
                    <div className="h-6 w-full bg-black/20 dark:bg-white/20 rounded-md animate-pulse mb-2" />
                    <div className="h-3 w-full bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                  </div>
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3">
                    <div className="h-6 w-full bg-black/20 dark:bg-white/20 rounded-md animate-pulse mb-2" />
                    <div className="h-3 w-full bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                  </div>
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3">
                    <div className="h-6 w-full bg-black/20 dark:bg-white/20 rounded-md animate-pulse mb-2" />
                    <div className="h-3 w-full bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                  </div>
                </div>

                {/* Button */}
                <div className="pt-4 border-t dark:border-white/10 border-black/10">
                  <div className="h-10 w-full bg-blue-500/20 rounded-xl animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
