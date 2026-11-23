import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/api-gateway/session';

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
    maturityRating?: string;
    allowAnonLogging?: boolean;
    contentVersion?: string;
    panelizationSummary?: {
      containsEpubBubbles: boolean;
      containsImageBubbles: boolean;
    };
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
    listPrice?: {
      amount: number;
      currencyCode: string;
    };
    retailPrice?: {
      amount: number;
      currencyCode: string;
    };
    buyLink?: string;
    offers?: Array<{
      finskyOfferType: number;
      listPrice: {
        amountInMicros: number;
        currencyCode: string;
      };
      retailPrice: {
        amountInMicros: number;
        currencyCode: string;
      };
    }>;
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

interface GoogleBooksResponse {
  kind: string;
  totalItems: number;
  items?: GoogleBookItem[];
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const startIndex = searchParams.get('startIndex') || '0';
    const maxResults = searchParams.get('maxResults') || '20';
    const id = searchParams.get('id');

    if (!query && !id) {
      return NextResponse.json(
        { error: 'Arama sorgusu veya kitap ID\'si gerekli' },
        { status: 400 }
      );
    }

    // Tek bir kitabın detaylarını getir
    if (id) {
      const response = await fetch(
        `https://www.googleapis.com/books/v1/volumes/${id}?key=${process.env.GOOGLE_BOOKS_API_KEY}&country=TR`,
        {
          next: { revalidate: 3600 } // 1 saat cache
        }
      );

      if (!response.ok) {
        throw new Error(`Google Books API hatası: ${response.status}`);
      }

      const book: GoogleBookItem = await response.json();
      return NextResponse.json(book);
    }

    // Kitap arama - query null olamaz çünkü yukarıda kontrol edildi
    const encodedQuery = encodeURIComponent(query!);
    const apiUrl = `https://www.googleapis.com/books/v1/volumes?q=${encodedQuery}&startIndex=${startIndex}&maxResults=${maxResults}&langRestrict=tr&country=TR&key=${process.env.GOOGLE_BOOKS_API_KEY}`;

    const response = await fetch(apiUrl, {
      next: { revalidate: 3600 } // 1 saat cache
    });

    if (!response.ok) {
      throw new Error(`Google Books API hatası: ${response.status}`);
    }

    const data: GoogleBooksResponse = await response.json();

    // Türkçe kitapları önceleyerek sırala
    if (data.items) {
      data.items = data.items.sort((a, b) => {
        const aIsTurkish = a.volumeInfo.language === 'tr';
        const bIsTurkish = b.volumeInfo.language === 'tr';
        
        if (aIsTurkish && !bIsTurkish) return -1;
        if (!aIsTurkish && bIsTurkish) return 1;
        
        // Eğer ikisi de aynı dil ise, rating'e göre sırala
        const aRating = a.volumeInfo.averageRating || 0;
        const bRating = b.volumeInfo.averageRating || 0;
        return bRating - aRating;
      });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Google Books API hatası:', error);
    return NextResponse.json(
      { 
        error: 'Kitap arama sırasında bir hata oluştu',
        details: error instanceof Error ? error.message : 'Bilinmeyen hata'
      },
      { status: 500 }
    );
  }
}

// POST endpoint: Seçilen kitabı veritabanına kaydet
// Google Books'tan veritabanına eser ekler: yalnızca yöneticiler.
export async function POST(request: NextRequest) {
  const authCheck = await requireAdminSession();
  if (authCheck.error) return authCheck.error;

  try {
    const body = await request.json();
    const { googleBookId, artistId } = body;

    if (!googleBookId || !artistId) {
      return NextResponse.json(
        { error: 'Google Book ID ve Artist ID gerekli' },
        { status: 400 }
      );
    }

    // Google Books'tan kitap detaylarını al
    const googleBookResponse = await fetch(
      `https://www.googleapis.com/books/v1/volumes/${googleBookId}?key=${process.env.GOOGLE_BOOKS_API_KEY}&country=TR`
    );

    if (!googleBookResponse.ok) {
      throw new Error('Google Books\'tan kitap bilgileri alınamadı');
    }

    const googleBook: GoogleBookItem = await googleBookResponse.json();
    const { volumeInfo } = googleBook;

    // Veritabanına kaydet
    const bookData = {
      name: volumeInfo.title,
      image: (volumeInfo.imageLinks?.large || 
             volumeInfo.imageLinks?.medium || 
             volumeInfo.imageLinks?.thumbnail || 
             volumeInfo.imageLinks?.smallThumbnail || null)?.replace('http://', 'https://') || null,
      content: volumeInfo.description || '',
      content_info: `
        <p><strong>Yayıncı:</strong> ${volumeInfo.publisher || 'Belirtilmemiş'}</p>
        <p><strong>Yayın Tarihi:</strong> ${volumeInfo.publishedDate || 'Belirtilmemiş'}</p>
        <p><strong>Sayfa Sayısı:</strong> ${volumeInfo.pageCount || 'Belirtilmemiş'}</p>
        <p><strong>Dil:</strong> ${volumeInfo.language || 'Belirtilmemiş'}</p>
        ${volumeInfo.categories ? `<p><strong>Kategoriler:</strong> ${volumeInfo.categories.join(', ')}</p>` : ''}
        ${volumeInfo.averageRating ? `<p><strong>Ortalama Puan:</strong> ${volumeInfo.averageRating}/5 (${volumeInfo.ratingsCount || 0} değerlendirme)</p>` : ''}
      `,
      content_summary: volumeInfo.description || '',
      content_section: '',
      content_critism: '',
      content_edb: '',
      book_type: volumeInfo.categories?.[0] || 'Roman',
      book_date: volumeInfo.publishedDate || null,
      artistId: artistId,
      isPublished: true,
      googleBooksId: googleBookId, // Google Books ID'sini kaydet
      lastUpdateUserId: 'system' // Sistem tarafından eklendi
    };

    // Book API endpoint'ini çağır
    const createBookResponse = await fetch(`${process.env.NEXTAUTH_URL}/api/book`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(bookData),
    });

    if (!createBookResponse.ok) {
      const errorData = await createBookResponse.json();
      throw new Error(errorData.error || 'Kitap kaydedilemedi');
    }

    const savedBook = await createBookResponse.json();
    return NextResponse.json({ 
      success: true, 
      book: savedBook,
      message: 'Kitap başarıyla kaydedildi'
    });

  } catch (error) {
    console.error('Kitap kaydetme hatası:', error);
    return NextResponse.json(
      { 
        error: 'Kitap kaydedilirken bir hata oluştu',
        details: error instanceof Error ? error.message : 'Bilinmeyen hata'
      },
      { status: 500 }
    );
  }
}