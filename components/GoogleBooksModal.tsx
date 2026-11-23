'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import { 
  Search, 
  Loader2, 
  CircleAlert, 
  Book, 
  Star, 
  Calendar, 
  User, 
  FileText,
  Globe,
  Eye
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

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
  };
  saleInfo?: {
    country: string;
    saleability: string;
    isEbook: boolean;
    buyLink?: string;
  };
  accessInfo?: {
    country: string;
    viewability: string;
    embeddable: boolean;
    publicDomain: boolean;
    webReaderLink?: string;
    accessViewStatus: string;
  };
}

interface GoogleBooksResponse {
  kind: string;
  totalItems: number;
  items?: GoogleBookItem[];
}

interface GoogleBooksModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBookSelect?: (book: GoogleBookItem) => void;
}

export default function GoogleBooksModal({
  open,
  onOpenChange,
  onBookSelect
}: GoogleBooksModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [books, setBooks] = useState<GoogleBookItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedBook, setSelectedBook] = useState<GoogleBookItem | null>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [startIndex, setStartIndex] = useState(0);

  const searchBooks = async (query: string, index: number = 0) => {
    if (!query.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/book/web?q=${encodeURIComponent(query)}&startIndex=${index}&maxResults=20`
      );

      if (!response.ok) {
        throw new Error('Kitap arama sırasında bir hata oluştu');
      }

      const data: GoogleBooksResponse = await response.json();
      
      // Tekrarlanan ID'leri filtrele
      const uniqueBooks = data.items ? data.items.filter((book, index, arr) => 
        arr.findIndex(b => b.id === book.id) === index
      ) : [];
      
      if (index === 0) {
        setBooks(uniqueBooks);
      } else {
        setBooks(prev => {
          const existingIds = new Set(prev.map(book => book.id));
          const newBooks = uniqueBooks.filter(book => !existingIds.has(book.id));
          return [...prev, ...newBooks];
        });
      }
      
      setTotalItems(data.totalItems);
      setStartIndex(index);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      setBooks([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await searchBooks(searchQuery, 0);
  };

  const loadMore = async () => {
    if (!searchQuery.trim()) return;
    const nextIndex = startIndex + 20;
    await searchBooks(searchQuery, nextIndex);
  };

  const selectBook = (book: GoogleBookItem) => {
    setSelectedBook(book);
    if (onBookSelect) {
      onBookSelect(book);
    }
  };

  const getBookImage = (book: GoogleBookItem) => {
    const imageLinks = book.volumeInfo.imageLinks;
    const imageUrl = imageLinks?.large || 
           imageLinks?.medium || 
           imageLinks?.thumbnail || 
           imageLinks?.smallThumbnail || 
           null;
    
    // HTTP URL'leri HTTPS'e dönüştür
    return imageUrl ? imageUrl.replace('http://', 'https://') : null;
  };

  const BookSkeleton = () => (
    <div className="bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07] p-4 rounded-2xl animate-pulse">
      <div className="flex gap-4">
        <div className="w-20 h-28 bg-black/10 dark:bg-white/10 rounded-lg flex-shrink-0"></div>
        <div className="flex-1 min-w-0">
          <div className="h-5 bg-black/10 dark:bg-white/10 rounded mb-2"></div>
          <div className="h-4 bg-black/5 dark:bg-white/5 rounded w-3/4 mb-2"></div>
          <div className="h-3 bg-black/5 dark:bg-white/5 rounded w-1/2 mb-2"></div>
          <div className="h-3 bg-black/5 dark:bg-white/5 rounded w-2/3"></div>
        </div>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0 mb-2">
          <DialogTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5" />
            Google Books'tan Kitap Ara
          </DialogTitle>
          <DialogDescription>
            Google Books veritabanından kitap arayın. Kitaba tıklayarak detaylarını görüntüleyin.
          </DialogDescription>
        </DialogHeader>

        {/* Arama formu */}
        <div className="flex-shrink-0">
          {/* Arama input */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 w-4 h-4 dark:bg-white/5 bg-black/5" />
              <Input
                type="text"
                placeholder="Kitap adı, yazar adı veya ISBN girin..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-black/5 dark:bg-white/5"
                disabled={loading}
              />
            </div>
            <Button type="submit" disabled={loading || !searchQuery.trim()}>
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
            </Button>
          </form>
        </div>

        {/* Sonuçlar */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {error && (
            <div className="bg-red-500/15 border border-red-500/15 text-red-500 p-3 rounded-xl flex items-center gap-2 mb-4">
              <CircleAlert className="w-5 h-5" />
              {error}
            </div>
          )}

          {loading && books.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <BookSkeleton key={`skeleton-${index}`} />
              ))}
            </div>
          ) : books.length === 0 && searchQuery ? (
            <div className="text-center py-8">
              <Book className="w-12 h-12 mx-auto mb-4 text-blue-500" />
              <h3 className="text-lg font-semibold mb-2">Kitap bulunamadı</h3>
              <p className="text-muted-foreground">
                Farklı arama terimleri deneyebilirsiniz
              </p>
            </div>
          ) : (
            <>
              {books.length > 0 && (
                <div className="text-sm text-muted-foreground mb-4">
                  {totalItems} sonuçtan {books.length} tanesi gösteriliyor
                </div>
              )}

              <div className="flex-1 overflow-y-auto space-y-3">
                {books.map((book, index) => (
                  <Link
                    key={`${book.id}-${index}`}
                    href={`/eser/web/${book.id}`}
                    className={`block dark:bg-white/5 bg-black/5 p-4 rounded-2xl hover:dark:bg-white/10 hover:bg-black/10 transition-all cursor-pointer ${
                      selectedBook?.id === book.id ? 'ring-2 ring-blue-500' : ''
                    }`}
                    onClick={() => {
                      onOpenChange(false); // Modal'ı kapat
                    }}
                  >
                    <div className="flex gap-4">
                      {/* Kitap resmi */}
                      <div className="w-20 h-28 flex-shrink-0">
                        {getBookImage(book) ? (
                          <Image
                            src={getBookImage(book)!}
                            alt={`${book.volumeInfo.title} kitap kapağı`}
                            width={80}
                            height={112}
                            className="w-full h-full object-cover rounded-lg"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full dark:bg-white/5 bg-black/5 flex items-center justify-center rounded-lg">
                            <Book className="w-8 h-8 text-muted-foreground" />
                          </div>
                        )}
                      </div>

                      {/* Kitap bilgileri */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-lg mb-1 line-clamp-2">
                          {book.volumeInfo.title}
                          {book.volumeInfo.subtitle && (
                            <span className="text-sm font-normal text-muted-foreground">
                              : {book.volumeInfo.subtitle}
                            </span>
                          )}
                        </h3>

                        {book.volumeInfo.authors && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mb-1">
                            <User className="w-3 h-3" />
                            {book.volumeInfo.authors.join(', ')}
                          </div>
                        )}

                        {book.volumeInfo.publishedDate && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mb-1">
                            <Calendar className="w-3 h-3" />
                            {book.volumeInfo.publishedDate}
                          </div>
                        )}

                        {!!book.volumeInfo.averageRating && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mb-1">
                            <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                            {book.volumeInfo.averageRating}/5
                            {!!book.volumeInfo.ratingsCount && (
                              <span>({book.volumeInfo.ratingsCount} değerlendirme)</span>
                            )}
                          </div>
                        )}

                        {!!book.volumeInfo.pageCount && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mb-1">
                            <FileText className="w-3 h-3" />
                            {book.volumeInfo.pageCount} sayfa
                          </div>
                        )}

                        {book.volumeInfo.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2 mt-2">
                            {book.volumeInfo.description.replace(/<[^>]*>/g, '')}
                          </p>
                        )}
                      </div>

                      {/* Aksiyon butonları */}
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const googleBooksUrl = `https://www.google.com.tr/books/edition/_/${book.id}?hl=tr&gbpv=0`;
                            window.open(googleBooksUrl, '_blank');
                          }}
                          title="Google Books'ta Önizle"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </Link>
                ))}

                {/* Daha fazla yükle butonu */}
                {books.length < totalItems && searchQuery && (
                  <div className="text-center py-4">
                    <Button
                      variant="outline"
                      onClick={loadMore}
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Yükleniyor...
                        </>
                      ) : (
                        'Daha fazla göster'
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}