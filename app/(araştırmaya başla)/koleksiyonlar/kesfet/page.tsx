"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Eye, PencilLine, Search, ArrowUpDown, ChevronDown, Heart, Share2 } from 'lucide-react';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';
import { useToast } from "@/components/ui/use-toast";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface Collection {
    id: string;
    title: string;
    description: string | null;
    views: number;
    banner?: string | null;
    bannerPosition?: string | null;
    user: {
        name: string | null;
        image: string | null;
    };
    _count: {
        routes: number;
        artists: number;
        books: number;
    };
}

interface PaginationData {
    total: number;
    totalPages: number;
    currentPage: number;
    hasMore: boolean;
}

type SortOption = 'popular' | 'a-z' | 'z-a';

export default function PopularCollections() {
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
    const [pagination, setPagination] = useState<PaginationData | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeSearch, setActiveSearch] = useState(''); // Aktif arama terimi
    const [sortBy, setSortBy] = useState<SortOption>('popular');

    const fetchCollections = async (page: number = 1, append: boolean = false, searchQuery: string = activeSearch) => {
        try {
            if (!append) {
                setLoading(true);
            } else {
                setLoadingMore(true);
            }
            
            const searchParam = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : '';
            const response = await fetch(`/api/collections/popular?page=${page}&limit=6${searchParam}`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            // Ensure data has the expected structure
            if (!data.collections || !Array.isArray(data.collections)) {
                console.error("Invalid response format:", data);
                throw new Error("Invalid response format from server");
            }
            
            if (append) {
                setCollections(prev => [...prev, ...data.collections]);
            } else {
                setCollections(data.collections);
            }
            
            setPagination(data.pagination || null);
        } catch (error) {
            console.error("Failed to fetch collections:", error);
            // Set empty arrays in case of error
            if (!append) {
                setCollections([]);
                setPagination(null);
            }
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    const loadMore = () => {
        if (!loadingMore && pagination?.hasMore) {
            fetchCollections(pagination.currentPage + 1, true);
        }
    };

    // Arama fonksiyonu - Enter tuşuna basıldığında çalışır
    const handleSearch = () => {
        setActiveSearch(searchTerm);
        setCollections([]);
        setPagination(null);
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
        setPagination(null);
        fetchCollections(1, false, '');
    };

    // Reset to first page when search or sort changes
    const resetAndFetch = () => {
        setCollections([]);
        setPagination(null);
        fetchCollections(1, false);
    };

    useEffect(() => {
        fetchCollections(1);
    }, []);

    // Sadece sıralama işlemi (arama artık server-side)
    const getSortedCollections = () => {
        switch (sortBy) {
            case 'popular':
                return [...collections].sort((a, b) => (b.views || 0) - (a.views || 0));
            case 'a-z':
                return [...collections].sort((a, b) => a.title.localeCompare(b.title));
            case 'z-a':
                return [...collections].sort((a, b) => b.title.localeCompare(a.title));
            default:
                return collections;
        }
    };

    const sortedCollections = getSortedCollections();

    const sortLabels: Record<string, string> = {
        'popular': 'En Çok Görüntülenen',
        'a-z': 'A\'dan Z\'ye',
        'z-a': 'Z\'den A\'ya',
    };

    return (
        <div className="pb-24">
            <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
                <div className='flex flex-col items-center mb-8'>
                    <h4 className="text-4xl font-semibold dark:text-white text-center mb-2">Popüler Koleksiyonlar</h4>
                
                    {/* Show collection count */}
                    {pagination && collections.length > 0 && (
                        <div className="text-center">
                            <p className="dark:text-neutral-400 text-neutral-500 text-sm">
                                {pagination.total} koleksiyondan {collections.length} tanesi gösteriliyor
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
                                        placeholder="Koleksiyonlarda ara..."
                                        className="w-full focus:outline-none transition-all rounded-xl dark:text-white text-neutral-900"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        onKeyPress={handleKeyPress}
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
                                
                                <Popover>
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
                                                    onClick={() => setSortBy(value as SortOption)}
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

                    <div>
                        {loading ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {[1, 2, 3, 4, 5, 6].map((i) => (
                                    <div key={i} className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 h-full">
                                        {/* Header */}
                                        <div className="mb-4">
                                            <div className="h-6 w-3/4 bg-black/20 dark:bg-white/20 rounded-md animate-pulse mb-2" />
                                            <div className="h-4 w-full bg-black/10 dark:bg-white/10 rounded-md animate-pulse mb-1" />
                                        </div>

                                        {/* Stats */}
                                        <div className="grid grid-cols-3 gap-3 mb-5">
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

                                        {/* Creator Info */}
                                        <div className="flex items-center justify-between pt-4 border-t border-white/10">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/5 animate-pulse" />
                                                <div className="h-4 w-24 bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                                            </div>
                                            <div className="h-4 w-12 bg-black/10 dark:bg-white/5 rounded-md animate-pulse" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : sortedCollections.length === 0 ? (
                            <div className="text-center py-10">
                                <PencilLine className="w-12 h-12 mx-auto mb-4 text-blue-500" />
                                <h3 className="text-xl font-semibold mb-2">
                                    {activeSearch ? `"${activeSearch}" için sonuç bulunamadı` : "Henüz koleksiyon oluşturulmamış"}
                                </h3>
                                <p className="dark:text-neutral-400 text-neutral-500">
                                    {activeSearch
                                        ? "Farklı arama terimleri deneyebilir veya aramayı temizleyebilirsiniz."
                                        : "İlk koleksiyonu oluşturmak için koleksiyon sayfasına gidin."
                                    }
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {sortedCollections.map((collection) => (
                                    <Link href={`/koleksiyonlar/${collection.id}`} key={collection.id} className="group">
                                        <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden h-full transition-all duration-300 hover:scale-105 flex flex-col justify-between">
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
                                                    <h2 className="text-xl font-semibold dark:text-white mb-2 transition-colors">
                                                        {collection.title}
                                                    </h2>
                                                    {collection.description && (
                                                        <p className="dark:text-neutral-400 text-neutral-500 text-sm line-clamp-3 leading-relaxed">
                                                            {collection.description}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Stats */}
                                                <div className="grid grid-cols-3 gap-3 mb-5">
                                                    <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                                                        <div className="dark:text-white font-semibold text-lg">{collection._count.routes}</div>
                                                        <div className="dark:text-neutral-400 text-neutral-500 text-xs">Rota</div>
                                                    </div>
                                                    <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                                                        <div className="dark:text-white font-semibold text-lg">{collection._count.artists}</div>
                                                        <div className="dark:text-neutral-400 text-neutral-500 text-xs">Sanatçı</div>
                                                    </div>
                                                    <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                                                        <div className="dark:text-white font-semibold text-lg">{collection._count.books}</div>
                                                        <div className="dark:text-neutral-400 text-neutral-500 text-xs">Eser</div>
                                                    </div>
                                                </div>

                                                {/* Creator Info */}
                                                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                                                    <div className="flex items-center gap-3">
                                                        {collection.user.image ? (
                                                            <Image 
                                                                src={collection.user.image} 
                                                                alt={collection.user.name || ""} 
                                                                width={32} 
                                                                height={32} 
                                                                className="rounded-full ring-2 ring-white/5"
                                                            />
                                                        ) : (
                                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                                                                <span className="dark:text-white text-sm font-medium">
                                                                    {(collection.user.name || "A")[0].toUpperCase()}
                                                                </span>
                                                            </div>
                                                        )}
                                                        <div>
                                                            <div className="dark:text-white text-sm font-medium">
                                                                {collection.user.name || "Anonim Kullanıcı"}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1 dark:text-neutral-400 text-neutral-500 text-sm">
                                                        <Eye className="w-4 h-4" />
                                                        <span>{collection.views}</span>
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
                                    <div key={`loading-${i}`} className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 h-full">
                                        {/* Header */}
                                        <div className="mb-4">
                                            <div className="h-6 w-3/4 bg-black/20 dark:bg-white/20 rounded-md animate-pulse mb-2" />
                                            <div className="h-4 w-full bg-black/10 dark:bg-white/10 rounded-md animate-pulse mb-1" />
                                        </div>

                                        {/* Stats */}
                                        <div className="grid grid-cols-3 gap-3 mb-5">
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

                                        {/* Creator Info */}
                                        <div className="flex items-center justify-between pt-4 border-t border-white/10">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/5 animate-pulse" />
                                                <div className="h-4 w-24 bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                                            </div>
                                            <div className="h-4 w-12 bg-black/10 dark:bg-white/10 rounded-md animate-pulse" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                
            </section>
        </div>
    );
}
