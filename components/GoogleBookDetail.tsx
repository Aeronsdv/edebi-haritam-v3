'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { 
  Star, 
  Calendar, 
  User, 
  FileText, 
  Globe, 
  ExternalLink,
  Book as BookIcon,
  Eye,
  ShoppingCart,
  Loader2,
  CircleAlert
} from 'lucide-react';
import { Button } from '@/components/ui/button';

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
  showTurkish = true 
}: GoogleBookDetailProps) {
  const [book, setBook] = useState<GoogleBookItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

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

  const getBookImage = (book: GoogleBookItem) => {
    const imageLinks = book.volumeInfo.imageLinks;
    const imageUrl = imageLinks?.extraLarge || 
           imageLinks?.large || 
           imageLinks?.medium || 
           imageLinks?.thumbnail || 
           imageLinks?.smallThumbnail || 
           null;
    
    // HTTP URL'leri HTTPS'e dönüştür
    return imageUrl ? imageUrl.replace('http://', 'https://') : null;
  };

  const formatPrice = (price: { amount: number; currencyCode: string }) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: price.currencyCode === 'TRY' ? 'TRY' : 'USD'
    }).format(price.amount);
  };

  const openPreview = () => {
    if (book?.volumeInfo.previewLink) {
      setShowPreview(true);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="ml-2">Kitap detayları yükleniyor...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dark:bg-red-500/20 bg-red-100 border-2 dark:border-red-500/20 border-red-100 dark:text-red-400 text-red-700 p-4 rounded-xl">
        <div className="flex items-center gap-2">
          <CircleAlert className="w-5 h-5" />
          {error}
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="text-center py-8">
        <BookIcon className="w-12 h-12 mx-auto mb-4 text-gray-400" />
        <p className="text-gray-500">Kitap bulunamadı</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-5 py-6">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sol taraf - Kitap resmi ve temel bilgiler */}
        <div className="lg:w-1/3 lg:sticky lg:top-8 lg:self-start">
          {/* Kitap resmi */}
          <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-3 mb-6">
            <div className="relative h-[500px] w-full mb-4">
              {getBookImage(book) ? (
                <Image
                  src={getBookImage(book)!}
                  alt={`${book.volumeInfo.title} kitap kapağı`}
                  fill
                  className="rounded-xl object-cover"
                  priority={true}
                />
              ) : (
                <div className="h-full w-full dark:bg-white/5 bg-black/5 flex items-center justify-center rounded-2xl">
                  <BookIcon className="w-20 h-20 dark:text-neutral-400 text-neutral-500" />
                </div>
              )}
            </div>
            
            <h1 className="text-2xl font-bold mb-2 text-center">
              {book.volumeInfo.title}
            </h1>
            
            {book.volumeInfo.subtitle && (
              <h2 className="text-lg dark:text-neutral-400 text-neutral-500 mb-4 text-center">
                {book.volumeInfo.subtitle}
              </h2>
            )}
          </div>

          {/* Kitap bilgileri */}
          <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-4 mb-6">
            <h3 className="text-xl font-semibold mb-4">
              {showTurkish ? 'Kitap Bilgileri' : 'Book Information'}
            </h3>
            
            <div className="space-y-3">
              {book.volumeInfo.authors && (
                <div className="flex justify-between">
                  <span className="dark:text-neutral-400 text-neutral-500">
                    {showTurkish ? 'Yazar:' : 'Author:'}
                  </span>
                  <span className="font-medium">
                    {book.volumeInfo.authors.join(', ')}
                  </span>
                </div>
              )}
              
              {book.volumeInfo.publisher && (
                <div className="flex justify-between">
                  <span className="dark:text-neutral-400 text-neutral-500">
                    {showTurkish ? 'Yayıncı:' : 'Publisher:'}
                  </span>
                  <span className="font-medium">
                    {book.volumeInfo.publisher}
                  </span>
                </div>
              )}
              
              {book.volumeInfo.publishedDate && (
                <div className="flex justify-between">
                  <span className="dark:text-neutral-400 text-neutral-500">
                    {showTurkish ? 'Yayın Tarihi:' : 'Published:'}
                  </span>
                  <span className="font-medium">
                    {book.volumeInfo.publishedDate}
                  </span>
                </div>
              )}
              
              {book.volumeInfo.pageCount && (
                <div className="flex justify-between">
                  <span className="dark:text-neutral-400 text-neutral-500">
                    {showTurkish ? 'Sayfa Sayısı:' : 'Pages:'}
                  </span>
                  <span className="font-medium">
                    {book.volumeInfo.pageCount}
                  </span>
                </div>
              )}
              
              {book.volumeInfo.language && (
                <div className="flex justify-between">
                  <span className="dark:text-neutral-400 text-neutral-500">
                    {showTurkish ? 'Dil:' : 'Language:'}
                  </span>
                  <span className="font-medium">
                    {book.volumeInfo.language.toUpperCase()}
                  </span>
                </div>
              )}
              
              {book.volumeInfo.averageRating && (
                <div className="flex justify-between">
                  <span className="dark:text-neutral-400 text-neutral-500">
                    {showTurkish ? 'Değerlendirme:' : 'Rating:'}
                  </span>
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-medium">
                      {book.volumeInfo.averageRating}/5
                    </span>
                    {book.volumeInfo.ratingsCount && (
                      <span className="text-sm dark:text-neutral-400 text-neutral-500">
                        ({book.volumeInfo.ratingsCount})
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Fiyat ve satın alma */}
          {book.saleInfo && book.saleInfo.saleability !== 'NOT_FOR_SALE' && (
            <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-4 mb-6">
              <h3 className="text-xl font-semibold mb-4">
                {showTurkish ? 'Satın Al' : 'Purchase'}
              </h3>
              
              <div className="space-y-3">
                {book.saleInfo.listPrice && (
                  <div className="flex justify-between">
                    <span className="dark:text-neutral-400 text-neutral-500">
                      {showTurkish ? 'Liste Fiyatı:' : 'List Price:'}
                    </span>
                    <span className="font-medium">
                      {formatPrice(book.saleInfo.listPrice)}
                    </span>
                  </div>
                )}
                
                {book.saleInfo.retailPrice && (
                  <div className="flex justify-between">
                    <span className="dark:text-neutral-400 text-neutral-500">
                      {showTurkish ? 'Satış Fiyatı:' : 'Retail Price:'}
                    </span>
                    <span className="font-medium text-green-600">
                      {formatPrice(book.saleInfo.retailPrice)}
                    </span>
                  </div>
                )}
                
                {book.saleInfo.buyLink && (
                  <Button
                    className="w-full"
                    onClick={() => window.open(book.saleInfo!.buyLink, '_blank')}
                  >
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    {showTurkish ? 'Google Play\'den Satın Al' : 'Buy on Google Play'}
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Aksiyon butonları */}
          <div className="space-y-3">
            <Button
              variant="default"
              className="w-full rounded-3xl"
              onClick={() => {
                const googleBooksUrl = `https://www.google.com.tr/books/edition/_/${book.id}?hl=tr&gbpv=0`;
                window.open(googleBooksUrl, '_blank');
              }}
            >
              <Eye className="w-4 h-4 mr-2" />
              {showTurkish ? 'Önizleme' : 'Preview'}
            </Button>
            
          </div>
        </div>

        {/* Sağ taraf - İçerik */}
        <div className="lg:w-2/3">
          <div className="space-y-8">
            {/* Açıklama */}
            {book.volumeInfo.description && (
              <div>
                <h2 className="text-2xl font-bold mb-4">
                  {showTurkish ? 'Kitap Hakkında' : 'About This Book'}
                </h2>
                <div 
                  className="text-justify prose dark:prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ 
                    __html: book.volumeInfo.description 
                  }} 
                />
              </div>
            )}
            
            {/* Kategoriler */}
            {book.volumeInfo.categories && book.volumeInfo.categories.length > 0 && (
              <div>
                <h3 className="text-xl font-semibold mb-3">
                  {showTurkish ? 'Kategoriler' : 'Categories'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {book.volumeInfo.categories.map((category, index) => (
                    <span
                      key={index}
                      className="px-3 py-1.5 dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-700 rounded-full text-sm font-medium"
                    >
                      {category}
                    </span>
                  ))}
                </div>
              </div>
            )}
            
            {/* ISBN bilgileri */}
            {book.volumeInfo.industryIdentifiers && (
              <div>
                <h3 className="text-xl font-semibold mb-3">
                  {showTurkish ? 'Tanımlayıcılar' : 'Identifiers'}
                </h3>
                <div className="space-y-2">
                  {book.volumeInfo.industryIdentifiers.map((identifier, index) => (
                    <div key={index} className="flex justify-between">
                      <span className="dark:text-neutral-400 text-neutral-500">
                        {identifier.type}:
                      </span>
                      <span className="font-mono">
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