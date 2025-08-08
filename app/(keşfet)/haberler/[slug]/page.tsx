import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Image from "next/image";
import { Metadata } from "next";
import NewsContent from "../components/NewsContent";

interface Props {
    params: Promise<{
        slug: string;
    }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    
    const news = await prisma.news.findUnique({
        where: { slug }
    });

    if (!news) {
        return {
            title: "Haber Bulunamadı"
        };
    }

    return {
        title: news.title,
        description: news.content.slice(0, 160),
        openGraph: news.image ? {
            images: [news.image]
        } : undefined
    };
}

async function getNews(slug: string) {
    const news = await prisma.news.findUnique({
        where: {
            slug,
            isPublished: true
        },
        include: {
            author: {
                select: {
                    name: true,
                    email: true,
                    image: true
                }
            }
        }
    });

    if (!news) notFound();

    return news;
}

export default async function NewsPage({ params }: Props) {
    const { slug } = await params;
    const news = await getNews(slug);

    return (
        <article className="container mx-auto px-4 py-8 max-w-4xl">
            {news.image && (
                <div className="relative w-full h-[400px] mb-6">
                    <Image
                        src={news.image}
                        alt={news.title}
                        fill
                        className="object-cover rounded-3xl"
                        priority
                    />
                </div>
            )}

            <div className="flex items-center justify-between mb-12">
                <h1 className="text-4xl font-bold">{news.title}</h1>

                <div className="flex items-center gap-3">
                    {news.author.image && (
                        <Image
                            src={news.author.image}
                            alt={news.author.name || ""}
                            width={40}
                            height={40}
                            className="rounded-full"
                        />
                    )}
                    <div>
                        <p className="font-medium">{news.author.name || news.author.email}</p>
                        <p className="text-neutral-400">{new Date(news.createdAt).toLocaleDateString("tr-TR")}</p>
                    </div>
                </div> 
            </div>           
            
            <NewsContent content={news.content} />

            {news.tags && (
                <div className="mt-6">
                    <h3 className="font-semibold mb-2">Etiketler</h3>
                    <div className="flex flex-wrap gap-2">
                        {news.tags.split(",").map((tag) => (
                            <span
                                key={tag}
                                className="px-3 py-2 bg-white/5 rounded-full text-sm"
                            >
                                <span className="text-blue-500 mr-0.5">#</span>{tag.trim()}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </article>
    );
}