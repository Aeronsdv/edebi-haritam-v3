"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";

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

export default function PopularCollections() {
    const [collections, setCollections] = useState<Collection[]>([]);
    const [pagination, setPagination] = useState<PaginationData | null>(null);
    const [loading, setLoading] = useState(true);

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
        <div className="container mx-auto p-4">
            <h1 className="text-3xl font-bold mb-8 text-center">Popüler Koleksiyonlar</h1>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {collections.map((collection) => (
                    <Link href={`/koleksiyonlar/${collection.id}`} key={collection.id}>
                        <Card className="bg-white/5 hover:scale-105 transition-all h-full rounded-3xl border-2 border-white/5">
                            <div className="p-6">
                                <h2 className="text-2xl font-semibold text-white mb-2">{collection.title}</h2>               
                                
                                {collection.description && (
                                    <p className="text-neutral-400 mb-4 line-clamp-2">
                                        {collection.description}
                                    </p>
                                )}
                                
                                <div className="flex justify-between text-sm text-neutral-400">
                                    <div className="flex justify-between w-full gap-4">
                                        <span><strong className="text-blue-500 font-normal">{collection._count.routes}</strong> Rota</span>
                                        <span><strong className="text-blue-500 font-normal">{collection._count.artists}</strong> Sanatçı</span>
                                        <span><strong className="text-blue-500 font-normal">{collection._count.books}</strong> Eser</span>
                                    </div>
                                </div>

                                <div className="flex items-center mt-6">
                                    {collection.user.image && (
                                        <Image 
                                            src={collection.user.image} 
                                            alt={collection.user.name || ""} 
                                            width={40} 
                                            height={40} 
                                            className="rounded-full mr-3"
                                        />
                                    )}
                                    <div>
                                        <h2 className="text-base text-white font-semibold">{collection.user.name || "Anonim Kullanıcı"}</h2>
                                        <p className="text-sm text-neutral-400">
                                            {collection.views} görüntülenme
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    </Link>
                ))}
            </div>

            {pagination && pagination.totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-8">
                    {pagination.currentPage > 1 && (
                        <Button 
                            variant="outline"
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
                            variant="outline"
                            onClick={() => fetchCollections(pagination.currentPage + 1)}
                        >
                            Sonraki
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
