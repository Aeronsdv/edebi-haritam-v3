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
        <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
          <div className="h-10 w-48 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-6">
              <div className="h-96 rounded-3xl bg-black/5 dark:bg-white/5 animate-pulse" />
              <div className="h-48 rounded-3xl bg-black/5 dark:bg-white/5 animate-pulse" />
            </div>
            <div className="lg:col-span-8 space-y-6">
              <div className="h-64 rounded-3xl bg-black/5 dark:bg-white/5 animate-pulse" />
              <div className="h-48 rounded-3xl bg-black/5 dark:bg-white/5 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="min-h-screen pb-24 pt-4">
        <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
          <PageBreadcrumb
            backHref="/eserler"
            backTitle="Eserlere Dön"
            items={[
              { label: 'Eserler', href: '/eserler' },
              { label: 'Hata', isCurrent: true },
            ]}
          />
          <div className="rounded-3xl border-2 border-red-500/20 bg-red-500/10 p-8 text-center text-red-600 dark:text-red-400 font-bold text-sm">
            <CircleAlert size={28} className="mx-auto mb-2" />
            <span>{error || 'Kitap bulunamadı.'}</span>
          </div>
        </div>
      </div>
    );
  }

  const coverUrl = getBookImage(book);

  return (
    <div className="min-h-screen pb-24 pt-4">
      <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
        
        {/* Navigation Breadcrumb Bar with Google Books Actions */}
        <PageBreadcrumb
          backHref="/eserler"
          backTitle="Eserlere Dön"
          className="w-full"
          items={[
            { label: 'Eserler', href: '/eserler' },
            { label: book.volumeInfo.title, isCurrent: true },
          ]}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  const googleBooksUrl = `https://www.google.com.tr/books/edition/_/${book.id}?hl=tr&gbpv=0`;
                  window.open(googleBooksUrl, '_blank');
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-black/50 active:scale-95 transition-all shadow-sm"
              >
                <Eye size={14} className="text-blue-500" />
                <span>{showTurkish ? 'Google Kitaplar Önizlemesi' : 'Google Books Preview'}</span>
                <ExternalLink size={11} className="text-neutral-400" />
              </button>
            </div>
          }
        />

        {/* 2-COLUMN STUDIO LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT SIDEBAR (4 cols on lg) */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
            
            {/* BOOK COVER & IDENTITY CARD */}
            <div className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 overflow-hidden shadow-sm">
              <div className="relative h-80 sm:h-96 w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
                {coverUrl ? (
                  <Image
                    src={coverUrl}
                    alt={book.volumeInfo.title}
                    fill
                    className="object-cover object-top"
                    priority={true}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-neutral-400">
                    <BookIcon size={48} />
                  </div>
                )}

                {/* Gradient bottom overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                <div className="absolute bottom-0 left-0 right-0 p-5 space-y-1">
                  <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight drop-shadow-md">
                    {book.volumeInfo.title}
                  </h1>
                  {book.volumeInfo.subtitle && (
                    <p className="text-xs text-neutral-300 line-clamp-1">{book.volumeInfo.subtitle}</p>
                  )}
                </div>
              </div>

              {/* METADATA BAR */}
              <div className="p-4 sm:p-5 flex items-center justify-between border-t border-black/5 dark:border-white/5 text-xs text-neutral-500 font-bold">
                {book.volumeInfo.pageCount ? (
                  <div className="flex items-center gap-1.5">
                    <Layers size={14} className="text-neutral-400 dark:text-neutral-400" />
                    <span className="text-neutral-900 dark:text-white">{book.volumeInfo.pageCount}</span>
                    <span>sayfa</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <BookOpen size={14} className="text-neutral-400 dark:text-neutral-400" />
                    <span>Web Eseri</span>
                  </div>
                )}

                {book.volumeInfo.averageRating ? (
                  <div className="flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20 text-amber-600 dark:text-amber-400 font-bold text-xs">
                    <Star size={12} className="fill-amber-400 text-amber-400" />
                    <span>{book.volumeInfo.averageRating}</span>
                    {book.volumeInfo.ratingsCount && (
                      <span className="text-[10px] opacity-75">({book.volumeInfo.ratingsCount})</span>
                    )}
                  </div>
                ) : (
                  book.volumeInfo.language && (
                    <span className="text-neutral-400 dark:text-neutral-500 font-bold uppercase">{book.volumeInfo.language}</span>
                  )
                )}
              </div>

              {/* BOOK DETAILS LIST */}
              <div className="px-4 pb-4 pt-2 border-t border-black/5 dark:border-white/5 space-y-2 text-xs">
                {book.volumeInfo.authors && (
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400 font-bold">{showTurkish ? 'Yazar(lar)' : 'Author(s)'}:</span>
                    <span className="font-bold text-neutral-900 dark:text-white text-right">
                      {book.volumeInfo.authors.join(', ')}
                    </span>
                  </div>
                )}

                {book.volumeInfo.publisher && (
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400 font-bold">{showTurkish ? 'Yayınevi' : 'Publisher'}:</span>
                    <span className="font-bold text-neutral-700 dark:text-neutral-300">{book.volumeInfo.publisher}</span>
                  </div>
                )}

                {book.volumeInfo.publishedDate && (
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400 font-bold">{showTurkish ? 'Yayın Tarihi' : 'Published'}:</span>
                    <span className="font-bold text-neutral-700 dark:text-neutral-300">{book.volumeInfo.publishedDate}</span>
                  </div>
                )}

                {book.volumeInfo.language && (
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400 font-bold">{showTurkish ? 'Dil' : 'Language'}:</span>
                    <span className="font-bold uppercase text-neutral-700 dark:text-neutral-300">{book.volumeInfo.language}</span>
                  </div>
                )}
              </div>
            </div>

            {/* PURCHASE / SALE CARD (If available) */}
            {book.saleInfo && book.saleInfo.saleability !== 'NOT_FOR_SALE' && (
              <div className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 p-5 space-y-3 shadow-sm">
                <h3 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                  <ShoppingCart size={16} className="text-blue-500" />
                  <span>{showTurkish ? 'Satın Alma Seçenekleri' : 'Purchase Options'}</span>
                </h3>

                <div className="space-y-2 text-xs">
                  {book.saleInfo.listPrice && (
                    <div className="flex justify-between items-center">
                      <span className="text-neutral-400 font-bold">{showTurkish ? 'Liste Fiyatı' : 'List Price'}:</span>
                      <span className="line-through text-neutral-400 font-medium">{formatPrice(book.saleInfo.listPrice)}</span>
                    </div>
                  )}

                  {book.saleInfo.retailPrice && (
                    <div className="flex justify-between items-center">
                      <span className="text-neutral-400 font-bold">{showTurkish ? 'Satış Fiyatı' : 'Retail Price'}:</span>
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        {formatPrice(book.saleInfo.retailPrice)}
                      </span>
                    </div>
                  )}
                </div>

                {book.saleInfo.buyLink && (
                  <button
                    onClick={() => window.open(book.saleInfo!.buyLink, '_blank')}
                    className="w-full mt-2 py-2.5 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 active:scale-95 transition-all flex items-center justify-center gap-1.5"
                  >
                    <ShoppingCart size={14} />
                    <span>{showTurkish ? "Google Play'den Satın Al" : 'Buy on Google Play'}</span>
                    <ExternalLink size={11} className="opacity-75" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* RIGHT MAIN CONTENT (8 cols on lg) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* BOOK DESCRIPTION CARD */}
            {book.volumeInfo.description && (
              <div className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 p-6 sm:p-8 space-y-4 shadow-sm">
                <div className="border-b border-black/5 dark:border-white/5 pb-4">
                  <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    <BookOpen size={18} className="text-blue-500" />
                    <span>{showTurkish ? 'Kitap Hakkında' : 'About This Book'}</span>
                  </h2>
                </div>

                <div
                  className="text-justify text-neutral-700 dark:text-neutral-300 text-xs sm:text-sm leading-relaxed tracking-wide space-y-3 prose dark:prose-invert max-w-none"
                  dangerouslySetInnerHTML={{
                    __html: book.volumeInfo.description,
                  }}
                />
              </div>
            )}

            {/* CATEGORIES SECTION */}
            {book.volumeInfo.categories && book.volumeInfo.categories.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 px-1">
                  <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
                    <Layers size={16} />
                  </div>
                  <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
                    {showTurkish ? 'Kategoriler & Türler' : 'Categories & Genres'}
                  </h3>
                </div>

                <div className="flex flex-wrap gap-2">
                  {book.volumeInfo.categories.map((category, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-xs font-bold text-neutral-700 dark:text-neutral-300 shadow-sm"
                    >
                      <span>{category}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* IDENTIFIERS (ISBN) SECTION */}
            {book.volumeInfo.industryIdentifiers && book.volumeInfo.industryIdentifiers.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 px-1">
                  <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
                    <Hash size={16} />
                  </div>
                  <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
                    {showTurkish ? 'Tanımlayıcılar (ISBN)' : 'Identifiers'}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {book.volumeInfo.industryIdentifiers.map((identifier, index) => (
                    <div
                      key={index}
                      className="rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 p-3.5 flex items-center justify-between shadow-sm"
                    >
                      <span className="text-xs font-bold text-neutral-400">{identifier.type}</span>
                      <span className="font-mono text-xs font-bold text-neutral-900 dark:text-white">
                        {identifier.identifier}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}