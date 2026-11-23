'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Star,
  Calendar,
  Globe,
  ExternalLink,
  Book as BookIcon,
  Eye,
  ShoppingCart,
  Loader2,
  CircleAlert,
  BookOpen,
  Layers,
  Sparkles,
  Building,
  Hash,
  ArrowRight,
} from 'lucide-react';
import { PageBreadcrumb } from '@/components/ui/PageBreadcrumb';

interface GoogleBookItem {
  id: string;
  volumeInfo: {
    title: string;
    authors?: string[];
    publishedDate?: string;
    description?: string;
    industryIdentifiers?: Array<{
      type: string;
      identifier: string;
    }>;
    pageCount?: number;
    categories?: string[];
    averageRating?: number;
    ratingsCount?: number;
    imageLinks?: {
      smallThumbnail?: string;
      thumbnail?: string;
      small?: string;
      medium?: string;
      large?: string;
      extraLarge?: string;
    };
    language?: string;
    previewLink?: string;
    infoLink?: string;
    canonicalVolumeLink?: string;
    subtitle?: string;
    publisher?: string;
    printType?: string;
    maturityRating?: string;
  };
  saleInfo?: {
    country: string;
    saleability: string;
    isEbook: boolean;
    listPrice?: {
      amount: number;
      currencyCode: string;
    };
    retailPrice?: {
      amount: number;
      currencyCode: string;
    };
    buyLink?: string;
  };
  accessInfo?: {
    country: string;
    viewability: string;
    embeddable: boolean;
    publicDomain: boolean;
    textToSpeechPermission: string;
    epub: {
      isAvailable: boolean;
      acsTokenLink?: string;
    };
    pdf: {
      isAvailable: boolean;
      acsTokenLink?: string;
    };
    webReaderLink?: string;
    accessViewStatus: string;
    quoteSharingAllowed: boolean;
  };
}

interface GoogleBookDetailProps {
  googleBookId: string;
  showTurkish?: boolean;
}

export default function GoogleBookDetail({
  googleBookId,
  showTurkish = true,
}: GoogleBookDetailProps) {
  const [book, setBook] = useState<GoogleBookItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBookDetails = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/book/${googleBookId}/web`);

        if (!response.ok) {
          throw new Error('Kitap detayları yüklenirken bir hata oluştu');
        }

        const data: GoogleBookItem = await response.json();
        setBook(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    if (googleBookId) {
      fetchBookDetails();
    }
  }, [googleBookId]);

  const getBookImage = (b: GoogleBookItem) => {
    const imageLinks = b.volumeInfo.imageLinks;
    const imageUrl =
      imageLinks?.extraLarge ||
      imageLinks?.large ||
      imageLinks?.medium ||
      imageLinks?.thumbnail ||
      imageLinks?.smallThumbnail ||
      null;

    return imageUrl ? imageUrl.replace('http://', 'https://') : null;
  };

  const formatPrice = (price: { amount: number; currencyCode: string }) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: price.currencyCode === 'TRY' ? 'TRY' : 'USD',
    }).format(price.amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen pb-24 pt-4">
        <div className="mx-auto max-w-[83rem] px-5 sm:px-6 space-y-6">
          <div className="h-10 w-48 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-6">
              <div className="h-96 rounded-[24px] animate-pulse border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]" />
              <div className="h-48 rounded-[24px] animate-pulse border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]" />
            </div>
            <div className="lg:col-span-8 space-y-6">
              <div className="h-64 rounded-[24px] animate-pulse border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]" />
              <div className="h-48 rounded-[24px] animate-pulse border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="min-h-screen pb-24 pt-4">
        <div className="mx-auto max-w-[83rem] px-5 sm:px-6 space-y-6">
          <PageBreadcrumb
            backHref="/eserler"
            backTitle="Eserlere Dön"
            items={[
              { label: 'Eserler', href: '/eserler' },
              { label: 'Hata', isCurrent: true },
            ]}
          />
          <div className="rounded-[24px] border border-red-500/20 bg-red-500/10 p-8 text-center text-red-600 dark:text-red-400 font-semibold text-sm">
            <CircleAlert size={28} className="mx-auto mb-2" />
            <span>{error || 'Kitap bulunamadı.'}</span>
          </div>
        </div>
      </div>
    );
  }

  const coverUrl = getBookImage(book);
  const v = book.volumeInfo;
  const tr = showTurkish;
  const year = v.publishedDate?.slice(0, 4);
  const facts = [
    v.pageCount ? { k: tr ? "Sayfa" : "Pages", val: String(v.pageCount) } : null,
    year ? { k: tr ? "Yıl" : "Year", val: year } : null,
    v.language ? { k: tr ? "Dil" : "Language", val: v.language.toUpperCase() } : null,
    v.averageRating ? { k: tr ? "Puan" : "Rating", val: `${v.averageRating}${v.ratingsCount ? ` · ${v.ratingsCount}` : ""}` } : null,
  ].filter(Boolean) as { k: string; val: string }[];
  const kunye = [
    v.authors?.length ? { k: tr ? "Yazar" : "Author", val: v.authors.join(", ") } : null,
    v.publisher ? { k: tr ? "Yayınevi" : "Publisher", val: v.publisher } : null,
    v.publishedDate ? { k: tr ? "Yayın tarihi" : "Published", val: v.publishedDate } : null,
    v.printType ? { k: tr ? "Tür" : "Type", val: v.printType === "BOOK" ? (tr ? "Kitap" : "Book") : v.printType } : null,
    ...(v.industryIdentifiers || []).map((i) => ({ k: i.type.replace("_", "-"), val: i.identifier, mono: true })),
  ].filter(Boolean) as { k: string; val: string; mono?: boolean }[];
  const CARD = "border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]";

  return (
    <div className="min-h-screen pb-28">
      <div className="mx-auto max-w-[83rem] px-5 lg:px-6">
        <PageBreadcrumb
          backHref="/eserler"
          backTitle="Eserlere Dön"
          className="w-full"
          items={[
            { label: "Eserler", href: "/eserler" },
            { label: v.title, isCurrent: true },
          ]}
        />

        {/* Üst bölüm */}
        <section className="mt-8 flex flex-col gap-8 md:flex-row lg:gap-12">
          <div className="mx-auto w-44 shrink-0 md:mx-0 md:w-56">
            <div className="relative aspect-[2/3] overflow-hidden rounded-[14px] bg-black/[0.04] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.45)] ring-1 ring-black/[0.06] dark:bg-white/[0.06] dark:ring-white/[0.08]">
              {coverUrl ? (
                <Image src={coverUrl} alt={v.title} fill sizes="224px" className="object-cover" priority />
              ) : (
                <div className="flex size-full items-center justify-center text-neutral-400">
                  <BookIcon className="size-10" strokeWidth={1.5} />
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">
              <Globe className="size-3.5" /> Google Kitaplar
            </p>
            <h1 className="mt-2 text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.04em] sm:text-[44px]">{v.title}</h1>
            {v.subtitle && <p className="mt-2 text-[18px] text-neutral-500 dark:text-neutral-400">{v.subtitle}</p>}
            {v.authors?.length ? <p className="mt-3 text-[17px] font-medium">{v.authors.join(", ")}</p> : null}

            {facts.length > 0 && (
              <div className={`mt-6 grid grid-cols-2 divide-black/[0.06] rounded-[20px] py-3 dark:divide-white/[0.07] sm:grid-cols-4 sm:divide-x ${CARD}`}>
                {facts.map((f) => (
                  <div key={f.k} className="px-4 py-1">
                    <p className="text-[12px] text-neutral-500">{f.k}</p>
                    <p className="flex items-center gap-1 text-[18px] font-semibold tabular-nums tracking-[-0.02em]">
                      {f.k === (tr ? "Puan" : "Rating") && <Star className="size-4 fill-amber-400 text-amber-400" />}
                      {f.val}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              <a
                href={`https://www.google.com.tr/books/edition/_/${book.id}?hl=tr&gbpv=0`}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex h-11 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[15px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900"
              >
                <Eye className="size-4" /> {tr ? "Önizle" : "Preview"}
                <ExternalLink className="size-3.5 opacity-60" />
              </a>
              {book.saleInfo?.buyLink && book.saleInfo.saleability !== "NOT_FOR_SALE" && (
                <a
                  href={book.saleInfo.buyLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press inline-flex h-11 items-center gap-2 rounded-full bg-black/[0.05] px-5 text-[15px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08]"
                >
                  <ShoppingCart className="size-4" />
                  {book.saleInfo.retailPrice ? formatPrice(book.saleInfo.retailPrice) : tr ? "Satın al" : "Buy"}
                  {book.saleInfo.listPrice && book.saleInfo.retailPrice && book.saleInfo.listPrice.amount > book.saleInfo.retailPrice.amount && (
                    <span className="text-[13px] text-neutral-400 line-through">{formatPrice(book.saleInfo.listPrice)}</span>
                  )}
                </a>
              )}
            </div>

            {v.categories?.length ? (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {v.categories.map((c) => (
                  <span key={c} className="rounded-full bg-black/[0.04] px-3 py-1 text-[13px] text-neutral-600 dark:bg-white/[0.06] dark:text-neutral-300">{c}</span>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        {/* Açıklama + künye */}
        <section className="mt-14 grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <h2 className="mb-4 text-[24px] font-semibold tracking-[-0.03em]">{tr ? "Kitap hakkında" : "About this book"}</h2>
            {v.description ? (
              <div
                className="max-w-none text-pretty text-[17px] leading-[1.75] text-neutral-700 dark:text-neutral-300 [&_p]:mb-4 [&_b]:font-semibold [&_i]:italic"
                dangerouslySetInnerHTML={{ __html: v.description }}
              />
            ) : (
              <p className="text-[15px] text-neutral-500">{tr ? "Bu kitap için açıklama yok." : "No description available."}</p>
            )}
          </div>

          {kunye.length > 0 && (
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <h2 className="mb-4 text-[24px] font-semibold tracking-[-0.03em]">{tr ? "Künye" : "Details"}</h2>
              <dl className={`divide-y divide-black/[0.06] rounded-[20px] text-[14.5px] dark:divide-white/[0.07] ${CARD}`}>
                {kunye.map((r) => (
                  <div key={r.k + r.val} className="flex items-baseline justify-between gap-4 px-4 py-3">
                    <dt className="shrink-0 text-neutral-500">{r.k}</dt>
                    <dd className={`text-right font-medium ${r.mono ? "font-mono text-[13.5px]" : ""}`}>{r.val}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          )}
        </section>
      </div>
    </div>
  );
}
