"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import BackButton from "@/components/BackButton";

interface NewsItem {
    id: string;
    title: string;
    slug: string;
    isPublished: boolean;
    createdAt: string;
    author: {
        name: string | null;
        email: string | null;
    };
}

export default function NewsManagement() {
    const [news, setNews] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        fetchNews();
    }, []);

    const fetchNews = async () => {
        try {
            const res = await fetch("/api/admin/news");
            if (!res.ok) throw new Error("Failed to fetch news");
            const data = await res.json();
            setNews(data);
        } catch (error) {
            console.error("Error fetching news:", error);
        } finally {
            setLoading(false);
        }
    };

    const handlePublishToggle = async (id: string, currentState: boolean) => {
        try {
            const res = await fetch(`/api/admin/news/${id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ isPublished: !currentState }),
            });

            if (!res.ok) throw new Error("Failed to update news");
            
            // Refresh the news list
            await fetchNews();
        } catch (error) {
            console.error("Error updating news:", error);
            alert("Failed to update news status");
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Bu haberi silmek istediğinizden emin misiniz?")) {
            return;
        }

        try {
            const res = await fetch(`/api/admin/news/${id}`, {
                method: "DELETE",
            });

            if (!res.ok) throw new Error("Failed to delete news");
            
            // Refresh the news list
            await fetchNews();
        } catch (error) {
            console.error("Error deleting news:", error);
            alert("Failed to delete news");
        }
    };

    if (loading) {
        return <div className="p-4">Yükleniyor...</div>;
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <div className='flex items-center justify-between mb-4'>
                <div className="flex items-center">
                    <BackButton />
                    <div className="flex justify-between items-center">
                        <h1 className="text-4xl font-semibold mx-4">Haberler</h1>
                    </div>
                </div>

                <Link href="/admin/add/news">
                    <Button>Yeni Haber Ekle</Button>
                </Link>
            </div>
            

            <div className="grid gap-4">
                {news.map((item) => (
                    <div
                        key={item.id}
                        className="p-3 px-6 rounded-3xl bg-neutral-900 flex items-center justify-between"
                    >
                        <div className="flex-grow">
                            <h2 className="font-semibold">{item.title}</h2>
                            <p className="text-sm text-neutral-500">
                                Yazar: {item.author.name || item.author.email}
                            </p>
                            <p className="text-sm text-neutral-500">
                                Tarih: {new Date(item.createdAt).toLocaleDateString("tr-TR")}
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                onClick={() => handlePublishToggle(item.id, item.isPublished)}
                            >
                                {item.isPublished ? "Yayından Kaldır" : "Yayınla"}
                            </Button>
                            <Link href={`/admin/edit/news/${item.id}`}>
                                <Button className="bg-white/5 hover:bg-white hover:text-neutral-900">Düzenle</Button>
                            </Link>
                            <Button
                                className="bg-red-500/15 text-red-500 hover:bg-red-600 hover:text-white"
                                onClick={() => handleDelete(item.id)}
                            >
                                Sil
                            </Button>
                        </div>
                    </div>
                ))}

                {news.length === 0 && (
                    <p className="text-center text-neutral-400">Henüz haber bulunmuyor.</p>
                )}
            </div>
        </div>
    );
}
