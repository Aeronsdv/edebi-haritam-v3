import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Image from "next/image";
import { Metadata } from "next";
import Link from "next/link";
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
    const tags = news.tags.split(",").map((t) => t.trim()).filter(Boolean);
    const authorName = news.author.name || (news.author.email ? news.author.email.split("@")[0] : "Editör");
    const minutes = Math.max(1, Math.ceil(news.content.split(/\s+/).length / 200));
    const others = await prisma.news.findMany({
        where: { isPublished: true, id: { not: news.id } },
        orderBy: { createdAt: "desc" },
        take: 3,
        select: { id: true, slug: true, title: true, image: true, createdAt: true },
    });

    return (
        <article className="pb-24">
            <header className="mx-auto max-w-3xl px-5 pt-8 text-center lg:pt-14">
                <Link href="/haberler" className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 hover:underline dark:text-blue-400">
                    {tags[0] || "Haberler"}
                </Link>
                <h1 className="mt-3 text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.04em] sm:text-[52px]">{news.title}</h1>
                <div className="mt-6 flex items-center justify-center gap-3 text-[14px] text-neutral-500">
                    {news.author.image ? (
                        <Image src={news.author.image} alt="" width={32} height={32} className="size-8 rounded-full object-cover" />
                    ) : (
                        <span className="flex size-8 items-center justify-center rounded-full bg-black/[0.06] text-[13px] font-semibold dark:bg-white/[0.08]">{authorName.charAt(0).toUpperCase()}</span>
                    )}
                    <span className="font-medium text-neutral-800 dark:text-neutral-200">{authorName}</span>
                    <span>·</span>
                    <time>{new Date(news.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}</time>
                    <span>·</span>
                    <span>{minutes} dk</span>
                </div>
            </header>

            {news.image && (
                <div className="mx-auto mt-10 max-w-[78rem] px-3 lg:px-6">
                    <div className="relative aspect-[16/9] overflow-hidden rounded-[28px] bg-neutral-200 dark:bg-white/[0.05]">
                        <Image src={news.image} alt={news.title} fill priority sizes="(max-width: 1280px) 100vw, 1248px" className="object-cover" />
                    </div>
                </div>
            )}

            <div className="mx-auto mt-12 max-w-2xl px-5">
                <div className="artist-markdown reading" data-color-mode="auto">
                    <NewsContent content={news.content} />
                </div>

                {tags.length > 0 && (
                    <div className="mt-12 flex flex-wrap gap-2 border-t border-black/[0.06] pt-6 dark:border-white/[0.08]">
                        {tags.map((tag) => (
                            <Link
                                key={tag}
                                href={`/haberler?etiket=${encodeURIComponent(tag)}`}
                                className="press inline-flex h-9 items-center rounded-full bg-black/[0.04] px-4 text-[13.5px] font-medium text-neutral-700 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-300"
                            >
                                #{tag}
                            </Link>
                        ))}
                    </div>
                )}
            </div>

            {others.length > 0 && (
                <section className="mx-auto mt-24 max-w-[83rem] px-5 lg:px-6">
                    <div className="mb-6 flex items-end justify-between">
                        <h2 className="text-[28px] font-semibold tracking-[-0.03em]">Diğer haberler</h2>
                        <Link href="/haberler" className="text-[14px] font-medium text-blue-600 hover:underline dark:text-blue-400">Tümü</Link>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-3">
                        {others.map((n) => (
                            <Link key={n.id} href={`/haberler/${n.slug}`} className="group block">
                                <div className="relative aspect-[16/10] overflow-hidden rounded-[20px] bg-neutral-200 dark:bg-white/[0.05]">
                                    {n.image && <Image src={n.image} alt={n.title} fill sizes="33vw" className="object-cover transition-transform duration-[1.2s] group-hover:scale-[1.04]" />}
                                </div>
                                <h3 className="mt-3 line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.015em] group-hover:underline">{n.title}</h3>
                                <p className="mt-1 text-[13px] text-neutral-400">{new Date(n.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}</p>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
        </article>
    );
}
