import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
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
            <h1 className="text-4xl font-semibold text-white text-center mb-4">Haberler</h1>
            
            <div className="space-y-6 flex flex-col">
                {news.map((item) => (
                    <Link key={item.id} href={`/haberler/${item.slug}`}>
                        <div className="relative">
                            <Card className="ml-22 bg-white/5 border-0 transform transition-all ease-in-out hover:shadow-xl overflow-visible new">
                                <div className="flex flex-row items-center relative">
                                    {item.image && (
                                        <div className="absolute -left-22 w-[275px] h-[150px] z-10 new-image transition-all ease-in-out">
                                            <div className="w-full h-full rounded-xl shadow-lg overflow-hidden border-4 border-white ">
                                                <Image
                                                    src={item.image}
                                                    alt={item.title}
                                                    fill
                                                    className="object-cover rounded-xl"
                                                />
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex-1 pl-[210px] p-6 new-content transition-all ease-in-out">
                                        <h2 className="text-2xl flex items-center justify-between font-semibold mb-4 line-clamp-2 text-white">
                                            {item.title}
                                            <span className="text-sm text-neutral-200 font-medium">{item.author.name || item.author.email}</span>
                                        </h2>
                                        <p className="text-neutral-400 mb-4 line-clamp-3">
                                            {item.content.replace(/[#*`]/g, '').slice(0, 150)}...
                                        </p>
                                        <div className="text-sm text-neutral-400 flex justify-between items-center">
                                            <span className="flex items-center gap-2">
                                                {item.tags.split(",").map((tag) => (
                                                    <span
                                                        key={tag}
                                                        className="px-3 py-2 bg-white/5 text-white rounded-xl text-sm"
                                                    >
                                                        <span className="text-blue-500 mr-0.5">#</span>{tag.trim()}
                                                    </span>
                                                ))}
                                            </span>
                                            <span className="text-sm text-white flex items-center gap-1 font-normal bg-white/5 rounded-xl px-3 py-2">{new Date(item.createdAt).toLocaleDateString("tr-TR")} <Clock className="text-blue-500" size={14}></Clock></span>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        </div>
                    </Link>
                ))}

                {news.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                        Henüz haber bulunmuyor.
                    </div>
                )}
            </div>
        </div>
    );
}
