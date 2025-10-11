import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import Image from "next/image";
import { Clock } from "lucide-react";

async function getNews() {
    const news = await prisma.news.findMany({
        where: {
            isPublished: true
        },
        orderBy: {
            createdAt: "desc"
        },
        include: {
            author: {
                select: {
                    name: true,
                    email: true
                }
            }
        }
    });
    return news;
}

export default async function NewsPage() {
    const news = await getNews();

    return (
        <div className="container mx-auto px-4 py-8">
            {/* Header Section */}
            <div className="text-center mb-12">
                <h1 className="text-5xl font-bold dark:text-white text-neutral-900 mb-3">Haberler</h1>
                <p className="dark:text-neutral-400 text-neutral-500 text-lg">Edebi dünyadan en güncel haberler ve gelişmeler</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {news.map((item) => (
                    <Link key={item.id} href={`/haberler/${item.slug}`}>
                        <Card className="group dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 overflow-hidden transition-all duration-300 h-full">
                            {/* Image Section */}
                            {item.image && (
                                <div className="relative h-48 w-full overflow-hidden">
                                    <Image
                                        src={item.image}
                                        alt={item.title}
                                        fill
                                        className="object-cover group-hover:scale-110 transition-transform duration-300"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                                    
                                    {/* Tags on Image */}
                                    <div className="absolute bottom-3 left-3 flex flex-wrap gap-2">
                                        {item.tags.split(",").slice(0, 2).map((tag) => (
                                            <span
                                                key={tag}
                                                className="px-2 py-1 bg-blue-500/90 backdrop-blur-sm text-white rounded-lg text-xs font-medium"
                                            >
                                                #{tag.trim()}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            
                            {/* Content Section */}
                            <div className="p-6 flex flex-col gap-3">
                                {/* Title */}
                                <h2 className="text-xl font-bold line-clamp-2 dark:text-white text-neutral-900 group-hover:text-blue-500 transition-colors">
                                    {item.title}
                                </h2>
                                
                                {/* Excerpt */}
                                <p className="dark:text-neutral-400 text-neutral-500 line-clamp-3 text-sm leading-relaxed">
                                    {item.content.replace(/[#*`]/g, '').slice(0, 150)}...
                                </p>
                                
                                {/* Footer */}
                                <div className="flex items-center justify-between mt-auto pt-4 border-t dark:border-white/5 border-black/5">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center">
                                            <span className="text-xs font-semibold dark:text-white text-neutral-900">
                                                {(item.author.name || item.author.email || 'A').charAt(0).toUpperCase()}
                                            </span>
                                        </div>
                                        <span className="text-sm font-medium dark:text-white text-neutral-900">
                                            {item.author.name || (item.author.email ? item.author.email.split('@')[0] : 'Anonim')}
                                        </span>
                                    </div>
                                    
                                    <div className="flex items-center gap-1.5 dark:bg-white/5 bg-black/5 rounded-lg px-3 py-1.5">
                                        <Clock className="text-blue-500" size={14} />
                                        <span className="text-xs font-medium dark:text-neutral-400 text-neutral-500">
                                            {new Date(item.createdAt).toLocaleDateString("tr-TR")}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    </Link>
                ))}

                {news.length === 0 && (
                    <div className="col-span-2 text-center py-16">
                        <div className="dark:bg-white/5 bg-black/5 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
                            <Clock className="w-12 h-12 text-neutral-400" />
                        </div>
                        <h3 className="text-xl font-medium dark:text-white text-neutral-900 mb-2">Henüz Haber Yok</h3>
                        <p className="dark:text-neutral-400 text-neutral-500">Yakında yeni haberler eklenecek.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
