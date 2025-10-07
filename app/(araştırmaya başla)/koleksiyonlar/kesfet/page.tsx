"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Eye, PencilLine } from 'lucide-react';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';

interface Collection {
    id: string;
    title: string;
    description: string | null;
    views: number;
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
    const [collections, setCollections] = useState<Collection[]>([]);
    const [pagination, setPagination] = useState<PaginationData | null>(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState<SortOption>('popular');

    const fetchCollections = async (page: number) => {
        try {
            const response = await fetch(`/api/collections/popular?page=${page}`);
            const data = await response.json();
            setCollections(data.collections);
            setPagination(data.pagination);
        } catch (error) {
            console.error("Failed to fetch collections:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCollections(1);
    }, []);

    // Filtreleme ve sıralama işlemi
    const getFilteredAndSortedCollections = () => {
        // Önce arama terimine göre filtrele
        const filtered = collections.filter(collection => 
            collection.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (collection.description && collection.description.toLowerCase().includes(searchTerm.toLowerCase()))
        );
        
        // Sonra seçilen kritere göre sırala
        switch (sortBy) {
            case 'popular':
                return [...filtered].sort((a, b) => (b.views || 0) - (a.views || 0));
            case 'a-z':
                return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
            case 'z-a':
                return [...filtered].sort((a, b) => b.title.localeCompare(a.title));
            default:
                return filtered;
        }
    };

    const sortedCollections = getFilteredAndSortedCollections();

    if (loading) {
        return (
            <div className="container mx-auto p-4">
                <div className="flex items-center justify-center min-h-[400px]">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="pb-24">
            <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
                <h4 className="text-4xl font-semibold dark:text-white text-center mb-8">Popüler Koleksiyonlar</h4>
                <div className='w-full flex flex-col gap-8'>
                    <div className='flex flex-col md:flex-row gap-4'>
                        <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl flex-1'>
                            <input
                                type="text"
                                placeholder="Koleksiyon ara..."
                                className="w-full p-3 bg-transparent rounded-xl dark:text-white"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        
                        <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl'>
                            <select 
                                className="p-3 dark:bg-white/5 bg-black/5 rounded-xl dark:text-white w-full md:w-48"
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as SortOption)}
                            >
                                <option value="popular" className="dark:bg-neutral-900">En çok görüntülenen</option>
                                <option value="a-z" className="dark:bg-neutral-900">A&#39;dan Z&#39;ye</option>
                                <option value="z-a" className="dark:bg-neutral-900">Z&#39;den A&#39;ya</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        {loading ? (
                            <div className="flex justify-center items-center h-64">
                                <div className="loader">Yükleniyor...</div>
                            </div>
                        ) : sortedCollections.length === 0 ? (
                            <div className="text-center py-10">
                                <PencilLine className="w-12 h-12 mx-auto mb-4 text-blue-500" />
                                <h3 className="text-xl font-semibold mb-2">
                                    {collections.length === 0 ? "Henüz koleksiyon oluşturulmamış" : "Arama kriterlerinize uygun koleksiyon bulunamadı"}
                                </h3>
                                <p className="dark:text-neutral-400 text-neutral-500">
                                    {collections.length === 0
                                        ? "İlk koleksiyonu oluşturmak için koleksiyon sayfasına gidin."
                                        : "Farklı arama terimleri veya filtreler deneyebilirsiniz."
                                    }
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {sortedCollections.map((collection) => (
                                    <Link href={`/koleksiyonlar/${collection.id}`} key={collection.id} className="group">
                                        <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 h-full transition-all duration-300 hover:scale-105">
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
                                    </Link>
                                ))}
                            </div>
                        )}

                        {pagination && pagination.totalPages > 1 && (
                            <div className="flex justify-center gap-2 mt-8">
                                {pagination.currentPage > 1 && (
                                    <Button 
                                        variant="default"
                                        onClick={() => fetchCollections(pagination.currentPage - 1)}
                                    >
                                        Önceki
                                    </Button>
                                )}
                                
                                <span className="py-2 px-4">
                                    Sayfa {pagination.currentPage} / {pagination.totalPages}
                                </span>
                                
                                {pagination.hasMore && (
                                    <Button 
                                        variant="default"
                                        onClick={() => fetchCollections(pagination.currentPage + 1)}
                                    >
                                        Sonraki
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
                
            </section>
        </div>
    );
}
