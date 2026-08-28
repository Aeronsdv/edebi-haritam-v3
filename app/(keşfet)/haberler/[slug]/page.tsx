import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Image from "next/image";
import { Metadata } from "next";
import { PageBreadcrumb } from "@/components/ui/PageBreadcrumb";
import NewsContent from "../components/NewsContent";

import { cleanDescription } from "@/lib/seo";

interface Props {
    params: Promise<{
        slug: string;
    }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const decodedSlug = decodeURIComponent(slug).trim();
    
    const news = await prisma.news.findFirst({
        where: {
            OR: [
                { slug: slug },
                { slug: decodedSlug },
                { id: slug },
                { id: decodedSlug },
                { title: slug },
                { title: decodedSlug }
            ]
        }
    });

    if (!news) {
        return {
            title: "Haber Bulunamadı",
            description: "Aradığınız edebiyat haberi bulunamadı."
        };
    }

    const description = cleanDescription(news.content, news.title);
    const title = `${news.title} - Edebiyat Haberleri`;
    const tagList = news.tags ? news.tags.split(",").map(t => t.trim()) : ["edebiyat", "haber"];

    return {
        title,
        description,
        keywords: tagList,
        openGraph: {
            title: `${news.title} | Edebî Haritam`,
            description,
            type: "article",
            url: `https://edebiharitam.com/haberler/${news.slug}`,
            images: news.image ? [{
                url: news.image,
                width: 1200,
                height: 630,
                alt: news.title
            }] : undefined
        },
        twitter: {
            card: "summary_large_image",
            title: news.title,
            description,
            images: news.image ? [news.image] : undefined
        }
    };
}

async function getNews(slug: string) {
    const decodedSlug = decodeURIComponent(slug).trim();
    const news = await prisma.news.findFirst({
        where: {
            OR: [
                { slug: slug },
                { slug: decodedSlug },
                { id: slug },
                { id: decodedSlug },
                { title: slug },
                { title: decodedSlug }
            ],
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
        <article className="min-h-screen">
            <div className="container mx-auto px-4 py-8 max-w-4xl">
                {/* Navigation Breadcrumb Bar */}
                <PageBreadcrumb
                    backHref="/haberler"
                    backTitle="Haberlere Dön"
                    className="mb-6"
                    items={[
                        { label: "Haberler", href: "/haberler" },
                        { label: news.title, isCurrent: true },
                    ]}
                />

                {/* Hero Image Section */}
                {news.image && (
                    <div className="relative h-[500px] mb-8 rounded-3xl overflow-hidden">
                        <Image
                            src={news.image}
                            alt={news.title}
                            fill
                            className="object-cover"
                            priority
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                        
                        {/* Title Overlay on Image */}
                        <div className="absolute bottom-0 left-0 right-0 p-8">
                            <div className="flex flex-wrap gap-2 mb-4">
                                {news.tags.split(",").slice(0, 3).map((tag) => (
                                    <span
                                        key={tag}
                                        className="px-3 py-1 bg-blue-500/90 backdrop-blur-sm text-white rounded-lg text-sm font-medium"
                                    >
                                        #{tag.trim()}
                                    </span>
                                ))}
                            </div>
                            <h1 className="text-5xl font-bold text-white drop-shadow-lg">{news.title}</h1>
                        </div>
                    </div>
                )}

            
                {/* Title if no image */}
                {!news.image && (
                    <div className="mb-8">
                        <h1 className="text-5xl font-bold dark:text-white text-neutral-900 mb-4">{news.title}</h1>
                        <div className="flex flex-wrap gap-2">
                            {news.tags.split(",").map((tag) => (
                                <span
                                    key={tag}
                                    className="px-3 py-1 bg-blue-500 text-white rounded-lg text-sm font-medium"
                                >
                                    #{tag.trim()}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {/* Author & Date Info */}
                <div className="flex items-center justify-between mb-8 pb-6 border-b-2 dark:border-white/10 border-black/10">
                    <div className="flex items-center gap-4">
                        {news.author.image ? (
                            <Image
                                src={news.author.image}
                                alt={news.author.name || "Yazar"}
                                width={56}
                                height={56}
                                className="rounded-full"
                            />
                        ) : (
                            <div className="w-14 h-14 rounded-full dark:bg-white/10 bg-black/10 flex items-center justify-center">
                                <span className="text-xl font-bold dark:text-white text-neutral-900">
                                    {(news.author.name || news.author.email || 'A').charAt(0).toUpperCase()}
                                </span>
                            </div>
                        )}
                        <div>
                            <p className="font-semibold text-lg dark:text-white text-neutral-900">
                                {news.author.name || (news.author.email ? news.author.email.split('@')[0] : 'Anonim')}
                            </p>
                            <p className="dark:text-neutral-400 text-neutral-500 text-sm">
                                {new Date(news.createdAt).toLocaleDateString("tr-TR", {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                })}
                            </p>
                        </div>
                    </div>
                    
                    {/* Reading Time Estimate */}
                    <div className="dark:bg-white/5 bg-black/5 px-4 py-2 rounded-xl">
                        <p className="text-sm dark:text-neutral-400 text-neutral-500">
                            {Math.ceil(news.content.split(' ').length / 200)} dk okuma
                        </p>
                    </div>
                </div>

                {/* Content Section */}
                <div className="mb-8">
                    <NewsContent content={news.content} />
                </div>

                {/* Tags Section */}
                {news.tags && (
                    <div className="">
                        <h3 className="text-lg font-semibold mb-4 dark:text-white text-neutral-900">Etiketler</h3>
                        <div className="flex flex-wrap gap-2">
                            {news.tags.split(",").map((tag) => (
                                <span
                                    key={tag}
                                    className="px-4 py-2 dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl text-sm font-medium dark:text-white text-neutral-900 transition-colors cursor-pointer"
                                >
                                    <span className="text-blue-500 mr-1">#</span>{tag.trim()}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </article>
    );
}