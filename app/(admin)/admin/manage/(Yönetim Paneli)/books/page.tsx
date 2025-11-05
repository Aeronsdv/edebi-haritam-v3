'use client'

import React, { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import BackButton from '@/components/BackButton';

interface Book {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  isPublished: boolean;
  artistId: string;
  artist: {
    id: string;
    name: string;
  };
  book_type?: string;
  selected?: boolean;
}


const BookList = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [displayedBooks, setDisplayedBooks] = useState<Book[]>([]);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [filter, setFilter] = useState<string>('all');
  const [sort, setSort] = useState<string>('name-asc');
  const [artistFilter, setArtistFilter] = useState<string>('all');
  const [artists, setArtists] = useState<{ id: string; name: string }[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);
  const [isDeleteLoading, setIsDeleteLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const ITEMS_PER_PAGE = 10;
  const router = useRouter();

  // Veri getirme
  useEffect(() => {
    const fetchBooks = async () => {
      try {
        // Admin için tüm eserleri getir (yüksek limit ile)
        const response = await fetch('/api/book?limit=10000');
        if (!response.ok) {
          throw new Error('Eserler getirilemedi');
        }
        const data = await response.json();
        // API'den dönen veri { books: [...], pagination: {...} } formatında
        const booksList: Book[] = data.books || [];
        const booksWithSelection = booksList.map(book => ({
          ...book,
          selected: false
        }));
        setBooks(booksWithSelection);
      } catch (error) {
        console.error('Eser verisi alınırken hata oluştu:', error);
      }
    };

    const fetchArtists = async () => {
      try {
        // Admin için tüm sanatçıları getir (yüksek limit ile)
        const response = await fetch('/api/artist?limit=10000');
        if (!response.ok) {
          throw new Error('Sanatçılar getirilemedi');
        }
        const data = await response.json();
        // API'den dönen veri { artists: [...], pagination: {...} } formatında
        setArtists(data.artists || []);
      } catch (error) {
        console.error('Sanatçı verisi alınırken hata oluştu:', error);
      }
    };

    fetchBooks();
    fetchArtists();
  }, []);

  // Filtreleme işlemi
  const filteredBooks = books.filter(book => {
    if (filter === 'unpublished' && book.isPublished) return false;
    if (artistFilter !== 'all' && book.artistId !== artistFilter) return false;
    return true;
  });

  // Sıralama işlemi
  const sortedBooks = filteredBooks.sort((a, b) => {
    switch (sort) {
      case 'name-asc':
        return a.name.localeCompare(b.name);
      case 'name-desc':
        return b.name.localeCompare(a.name);
      case 'date-asc':
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case 'date-desc':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      default:
        return 0;
    }
  });
  
  // Lazy loading için kitapları sayfalama  
  useEffect(() => {
    // Filtre veya sıralama değiştiğinde sayfayı sıfırla
    setPage(1);
    const initialItems = sortedBooks.slice(0, ITEMS_PER_PAGE);
    setDisplayedBooks(initialItems);
    setHasMore(sortedBooks.length > ITEMS_PER_PAGE);
  }, [filter, sort, artistFilter, books]);

  // Daha fazla öğe yükleme
  const loadMoreItems = useCallback(() => {
    if (loadingMore || !hasMore) return;
    
    setLoadingMore(true);
    
    setTimeout(() => {
      const nextPage = page + 1;
      const startIndex = (nextPage - 1) * ITEMS_PER_PAGE;
      const endIndex = nextPage * ITEMS_PER_PAGE;
      
      const newItems = sortedBooks.slice(startIndex, endIndex);
      
      if (newItems.length > 0) {
        setDisplayedBooks(prev => [...prev, ...newItems]);
        setPage(nextPage);
        setHasMore(endIndex < sortedBooks.length);
      } else {
        setHasMore(false);
      }
      
      setLoadingMore(false);
    }, 500); // Yükleme animasyonunu görebilmek için küçük bir gecikme
  }, [page, loadingMore, hasMore, sortedBooks]);

  // Infinite scroll için Intersection Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMoreItems();
        }
      },
      { threshold: 1.0 }
    );

    const currentRef = loadMoreRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [loadMoreItems, hasMore, loadingMore]);

  const handleFilterChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setFilter(event.target.value);
  };

  const handleSortChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setSort(event.target.value);
  };

  const handleArtistFilterChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setArtistFilter(event.target.value);
  };

  // Tek bir eseri seçme/seçimi kaldırma
  const handleSelectBook = (id: string) => {
    const updatedBooks = books.map(book => {
      if (book.id === id) {
        return { ...book, selected: !book.selected };
      }
      return book;
    });
    setBooks(updatedBooks);
    
    // Tüm filtrelenmiş eserler seçili mi kontrolü
    const allSelected = filteredBooks.every(book => 
      updatedBooks.find(b => b.id === book.id)?.selected
    );
    setSelectAll(allSelected);
  };

  // Tümünü seç/seçimi kaldır
  const handleSelectAll = () => {
    const newSelectAll = !selectAll;
    setSelectAll(newSelectAll);
    
    const updatedBooks = books.map(book => {
      // Sadece filtrelenen eserlerin seçim durumlarını değiştir
      if (filteredBooks.some(filteredBook => filteredBook.id === book.id)) {
        return { ...book, selected: newSelectAll };
      }
      return book;
    });
    
    setBooks(updatedBooks);
  };

  // Seçili eserleri silme işlemi
  const handleDeleteSelected = async () => {
    const selectedIds = books.filter(book => book.selected).map(book => book.id);
    
    if (selectedIds.length === 0) {
      alert('Lütfen silmek için en az bir eser seçin.');
      return;
    }
    
    if (window.confirm(`${selectedIds.length} eseri silmek istediğinizden emin misiniz?`)) {
      setIsDeleteLoading(true);
      
      try {
        // Seçili her bir eser için DELETE isteği gönder
        const deletePromises = selectedIds.map(id => 
          fetch(`/api/admin/book/${id}/delete`, {
            method: 'DELETE',
          }).then(response => {
            if (!response.ok) {
              throw new Error(`Eser silme hatası: ${id}`);
            }
            return response.json();
          })
        );
        
        await Promise.all(deletePromises);
        
        // Silinen eserleri listeden çıkar
        const remainingBooks = books.filter(book => !selectedIds.includes(book.id));
        setBooks(remainingBooks);
        setSelectAll(false);
        
        alert('Seçili eserler başarıyla silindi.');
      } catch (error) {
        console.error('Eserleri silerken hata oluştu:', error);
        alert('Silme işlemi sırasında bir hata oluştu.');
      } finally {
        setIsDeleteLoading(false);
      }
    }
  };

  // Seçili eser sayısı
  const selectedCount = books.filter(book => book.selected).length;

  return (
    <div className="pb-24">
      <section className="flex flex-col mx-auto gap-6 items-center justify-center max-w-[98.6rem] max-sm:pl-5 max-sm:pr-5">
        <div className="flex justify-between items-center w-full">
          <div className='flex items-center'>
            <BackButton />
            <h4 className='text-4xl font-semibold mx-4'>Eserler</h4>
          </div>
          <div className="flex gap-4">
            {selectedCount > 0 && (
              <button 
                onClick={handleDeleteSelected}
                disabled={isDeleteLoading}
                className="bg-red-600 px-6 py-3 rounded-xl font-semibold"
              >
                {isDeleteLoading ? 'Siliniyor...' : `Seçilenleri Sil (${selectedCount})`}
              </button>
            )}
            <button 
              onClick={() => router.push('/admin/add/books')}
              className="bg-white/5 px-6 py-3 rounded-xl font-semibold"
            >
              Yeni Eser Ekle
            </button>
          </div>
        </div>
        <div className='bg-neutral-900 p-3 px-4 rounded-3xl w-full'>
          <div className="mb-4 flex gap-4 items-center flex-wrap">
            {/* Hepsini Seç Checkbox */}
            <div className="flex items-center space-x-3 bg-neutral-800 p-2 rounded-xl">
              <input
                type="checkbox"
                id="selectAll"
                checked={selectAll}
                onChange={handleSelectAll}
                className="w-5.5 h-5.5 cursor-pointer appearance-none bg-transparent checked:bg-blue-600 checked:rounded-sm border-0 focus:ring-0 focus:outline-none"
              />
            </div>
            
            {/* Filtreleme dropdown */}
            <select
              value={filter}
              onChange={handleFilterChange}
              className="bg-neutral-800 text-white p-2 rounded-lg"
            >
              <option value="unpublished">Yayında Değil</option>
              <option value="all">Hepsi</option>
            </select>

            {/* Sanatçı seçme dropdown */}
            <select
              value={artistFilter}
              onChange={handleArtistFilterChange}
              className="bg-neutral-800 text-white p-2 rounded-lg"
            >
              <option value="all">Tüm Sanatçılar</option>
              {artists.map(artist => (
                <option key={artist.id} value={artist.id}>
                  {artist.name}
                </option>
              ))}
            </select>

            {/* Sıralama dropdown */}
            <select
              value={sort}
              onChange={handleSortChange}
              className="bg-neutral-800 text-white p-2 rounded-lg"
            >
              <option value="name-asc">A&#39;dan Z&#39;ye</option>
              <option value="name-desc">Z&#39;den A&#39;ya</option>
              <option value="date-asc">Tarihe Göre (Eski Önce)</option>
              <option value="date-desc">Tarihe Göre (Yeni Önce)</option>
            </select>
          </div>

          <div>
            <ul className='flex flex-col'>
              {displayedBooks.length > 0 ? (
                displayedBooks.map((book) => (
                  <li key={book.id} className='flex items-center justify-between w-full py-4 border-t border-white/10'>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center bg-white/5 p-2 rounded-xl">
                        <input
                          type="checkbox"
                          id={`book-${book.id}`}
                          checked={book.selected || false}
                          onChange={() => handleSelectBook(book.id)}
                          className="w-5.5 h-5.5 cursor-pointer appearance-none bg-transparent checked:bg-blue-600 checked:rounded-sm border-0 focus:ring-0 focus:outline-none"
                        />
                      </div>
                      
                      <div>
                        <h3 className='text-xl font-semibold'>{book.name}</h3>
                        <p className='text-neutral-400'>{new Date(book.createdAt).toLocaleString()}</p>
                        <p className='text-sm text-gray-400'>Sanatçı: {book.artist.name}</p>
                        {book.book_type && <p className='text-neutral-500'>Tür: {book.book_type}</p>}
                      </div>
                    </div>
                    <div className="flex items-center">
                      {!book.isPublished && (
                        <span className="text-red-500 font-semibold text-sm mr-4">Yayında Değil</span>
                      )}
                      <Link href={`/admin/edit/books/${book.id}`} className='bg-blue-600 px-4 py-2 rounded-xl font-medium'>
                        Düzenle
                      </Link>
                    </div>
                  </li>
                ))
              ) : (
                <li className="p-4 text-center">Hiç eser bulunamadı.</li>
              )}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};

export default BookList;