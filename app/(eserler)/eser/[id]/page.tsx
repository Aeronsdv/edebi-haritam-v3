'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Brain, Clock, Eye, Pencil, UserPen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface Book {
  id: string;
  name: string;
  image: string;
  content: string;
  content_info: string;
  content_summary: string;
  content_section: string;
  content_critism: string;
  content_edb: string;
  book_type: string;
  book_date: string;
  createdAt: Date;
  updatedAt: Date;
  lastUpdateUser: {
    userId: string;
    userName: string;
  };
  isPublished: boolean;
  views: number;
  artistId: string;
  artist: Artist;
}

interface Artist {
  id: string;
  name: string;
  image: string;
}

export default function BookDetailPage() {
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTurkish, setShowTurkish] = useState(true);
  const { data: session } = useSession();
  const params = useParams();
  const bookId = params.id as string;
  const [collections, setCollections] = useState<any[]>([]);
  const [isAddingToCollection, setIsAddingToCollection] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState<string>('');

  useEffect(() => {
    const fetchBook = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/book/${bookId}`);
        
        if (!response.ok) {
          throw new Error('Eser bilgileri yüklenirken bir hata oluştu');
        }
        
        const data = await response.json();
        setBook(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    if (bookId) {
      fetchBook();
    }
  }, [bookId]);

  useEffect(() => {
    if (session?.user) {
      // Fetch user's collections
      fetch('/api/collections?type=mine')
        .then((res) => res.json())
        .then((data) => setCollections(data))
        .catch((error) => console.error('Error fetching collections:', error));
    }
  }, [session]);

  const addToCollection = async () => {
    if (!selectedCollection) return;

    try {
      const response = await fetch(`/api/collections/${selectedCollection}/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId: bookId,
          itemType: 'BOOK',
        }),
      });

      if (response.ok) {
        setIsAddingToCollection(false);
        setSelectedCollection('');
      }
    } catch (error) {
      console.error('Error adding to collection:', error);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-64">
        <div className="loader">Yükleniyor...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-500/15 border-2 border-red-500/15 text-red-500 px-4 py-3 rounded-xl">
          {error}
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-10">
          <p className="text-gray-500">Kitap bulunamadı.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 ">
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="md:w-1/3 sticky top-8 self-start hidden lg:block">
          <div className='bg-neutral-900 rounded-3xl'>
            <div className="relative h-[500px] w-full mb-4">
              {book.image ? (
                <Image
                  src={book.image}
                  alt={book.name}
                  fill
                  className="rounded-3xl rounded-b-none object-top object-cover"
                />
              ) : (
                <div className="h-full w-full bg-white/5 flex items-center justify-center rounded-3xl rounded-b-none">
                  
                </div>
              )}
            </div>
            
            <h1 className="text-2xl font-bold mb-4 text-center pb-4">{book.name}</h1>
          </div>
          
          <div className="mb-6 mt-6">
            <div className="bg-neutral-900 rounded-3xl p-4">
              {showTurkish ? (
                <h2 className="text-xl font-semibold mb-4">Kitap Bilgileri</h2>
              ) : (
                <h2 className="text-xl font-semibold mb-4">Book Information</h2>
              )}
              
              <div className="space-y-3">
                {book.book_type && (
                  <div className="flex justify-between">
                    <span className="text-neutral-400">
                      {showTurkish ? 'Tür' : 'Type'}:
                    </span>
                    <span className="font-medium">{book.book_type}</span>
                  </div>
                )}
                
                {book.book_date && (
                  <div className="flex justify-between">
                    <span className="text-neutral-400">
                      {showTurkish ? 'Yayın Tarihi' : 'Publication Date'}:
                    </span>
                    <span className="font-medium">{book.book_date}</span>
                  </div>
                )}
                
                {book.artist && (
                  <div className="flex justify-between">
                    <span className="text-neutral-400">
                      {showTurkish ? 'Yazar' : 'Author'}:
                    </span>
                    <Link href={`/sanatci/${book.artistId}`} className="font-medium text-blue-500 hover:underline">
                      {book.artist.name}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {session?.user && (
            <div className="mb-6 text-sm text-gray-500">
              <p className='flex items-center gap-2 mb-2'><UserPen size={20} /> {book.lastUpdateUser.userName}</p>
              <p className='flex items-center gap-2 mb-2'><Clock size={20} /> {new Date(book.updatedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</p>
              <p className='flex items-center gap-2 mb-2'><Eye size={20} /> {book.views}</p>
            </div>
          )}
        </div>

        {/* MOBİL VERSİYON HEADER */}
        <div className="lg:hidden max-lg:mt-20">
          <div className="relative h-[500px] w-full">
            {book.image ? (
              <Image
                src={book.image}
                alt={book.name}
                fill
                className="object-cover object-top rounded-3xl rounded-b-none"
              />
            ) : (
              <div className="h-full w-full bg-white/5 flex items-center justify-center rounded-3xl rounded-b-none">
                
              </div>
            )}
          </div>
          <div className="flex justify-between items-center bg-neutral-900 rounded-3xl rounded-t-none p-3">          
            <h1 className="text-2xl w-full font-bold my-2 text-center">{book.name}</h1>
          </div>
        </div>    

        <div className="lg:w-2/3 ">
          <div className='flex justify-between items-center mb-6 bg-neutral-900 rounded-3xl p-3'>  
            {showTurkish ? (
              <Link href={`/duzenle/kitap/${book.id}`} className="hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center"><Pencil size={18} /> Düzenle</Link>
            ) : (
              <Link href={`/duzenle/kitap/${book.id}`} className="hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center"><Pencil size={18} /> Edit</Link>
            )}
            {showTurkish ? (
              <button onClick={() => setShowTurkish(false)} className="bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden"><Eye size={18} /> English</button>
            ) : (
              <button onClick={() => setShowTurkish(true)} className="bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden"><Eye size={18} /> Türkçe</button>
            )}
            {showTurkish ? (
              <Link href={`/ai`} className="ai hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all"><Brain size={18} /> Yapay Zeka</Link>
            ) : (
              <Link href={`/ai`} className="ai hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all"><Brain size={18} /> AI</Link>
            )}
          </div>

          {/* Mobil kitap bilgileri */}
          <div className="lg:hidden mb-6">
            <div className="bg-neutral-900 rounded-3xl p-4">
              {showTurkish ? (
                <h2 className="text-xl font-semibold mb-4">Kitap Bilgileri</h2>
              ) : (
                <h2 className="text-xl font-semibold mb-4">Book Information</h2>
              )}
              
              <div className="space-y-3">
                {book.book_type && (
                  <div className="flex justify-between">
                    <span className="text-neutral-400">
                      {showTurkish ? 'Tür' : 'Type'}:
                    </span>
                    <span className="font-medium">{book.book_type}</span>
                  </div>
                )}
                
                {book.book_date && (
                  <div className="flex justify-between">
                    <span className="text-neutral-400">
                      {showTurkish ? 'Yayın Tarihi' : 'Publication Date'}:
                    </span>
                    <span className="font-medium">{book.book_date}</span>
                  </div>
                )}
                
                {book.artist && (
                  <div className="flex justify-between">
                    <span className="text-neutral-400">
                      {showTurkish ? 'Yazar' : 'Author'}:
                    </span>
                    <Link href={`/sanatci/${book.artistId}`} className="font-medium text-blue-500 hover:underline">
                      {book.artist.name}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {book.content && (
            <div className="mb-8 ">
              <div className='flex justify-between items-center mb-4'>
                <h2 className="text-2xl font-bold">{showTurkish ? 'İçerik' : 'Content'}</h2>
                {showTurkish ? (
                  <button onClick={() => setShowTurkish(false)} className="bg-white/5 px-4 py-2 rounded-xl text-base font-semibold flex gap-2 items-center sm:hidden"><Eye size={18} /> English</button>
                ) : (
                  <button onClick={() => setShowTurkish(true)} className="bg-white/5 px-4 py-2 rounded-xl text-base font-semibold flex gap-2 items-center sm:hidden"><Eye size={18} /> Türkçe</button>
                )}
              </div>
              <div className="text-justify text-neutral-200 max-w-none" dangerouslySetInnerHTML={{ __html: book.content }} />
            </div>
          )}
          
          {book.content_info && (
            <div className="mb-8 ">
              <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Kitap Hakkında' : 'About the Book'}</h2>
              <div className="text-justify text-neutral-200 max-w-none" dangerouslySetInnerHTML={{ __html: book.content_info }} />
            </div>
          )}
          
          {book.content_summary && (
            <div className="mb-8 ">
              <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Özet' : 'Summary'}</h2>
              <div className="text-justify text-neutral-200 max-w-none" dangerouslySetInnerHTML={{ __html: book.content_summary }} />
            </div>
          )}
          
          {book.content_section && (
            <div className="mb-8 ">
              <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Bölümler' : 'Sections'}</h2>
              <div className="text-justify text-neutral-200 max-w-none" dangerouslySetInnerHTML={{ __html: book.content_section }} />
            </div>
          )}
          
          {book.content_critism && (
            <div className="mb-8 ">
              <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Eleştiriler' : 'Critiques'}</h2>
              <div className="text-justify text-neutral-200 max-w-none" dangerouslySetInnerHTML={{ __html: book.content_critism }} />
            </div>
          )}
          
          {book.content_edb && (
            <div className="mb-8 ">
              <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Edebi Değeri' : 'Literary Value'}</h2>
              <div className="text-justify text-neutral-200 max-w-none" dangerouslySetInnerHTML={{ __html: book.content_edb }} />
            </div>
          )}

          {/* Diğer kitaplar bölümü */}
          {book.artist && (
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Yazarın Diğer Kitapları' : 'Other Books by Author'}</h2>
              <Link href={`/sanatci/${book.artistId}`} className="text-blue-500 hover:underline mb-4 block">
                {showTurkish ? 'Tüm kitapları gör' : 'See all books'}
              </Link>
            </div>
          )}
          
          {session?.user && (
            <div className="mb-6 hidden gap-4 text-sm text-gray-500 max-lg:flex">
              <p className='flex items-center gap-2 mb-2'><UserPen size={20} /> {book.lastUpdateUser.userName}</p>
              <p className='flex items-center gap-2 mb-2'><Clock size={20} /> {new Date(book.updatedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</p>
              <p className='flex items-center gap-2 mb-2'><Eye size={20} /> {book.views}</p>
            </div>
          )}

          {session?.user && (
            <div className="mt-4">
              <Dialog open={isAddingToCollection} onOpenChange={setIsAddingToCollection}>
                <DialogTrigger asChild>
                  <Button variant="outline">Koleksiyona Ekle</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Koleksiyona Ekle</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <select
                      className="w-full p-2 border rounded"
                      value={selectedCollection}
                      onChange={(e) => setSelectedCollection(e.target.value)}
                    >
                      <option value="">Koleksiyon Seçin</option>
                      {collections.map((collection) => (
                        <option key={collection.id} value={collection.id}>
                          {collection.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setIsAddingToCollection(false)}>
                        İptal
                      </Button>
                      <Button onClick={addToCollection}>Ekle</Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}