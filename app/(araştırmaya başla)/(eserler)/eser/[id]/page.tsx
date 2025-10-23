'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Brain, CircleAlert, Clock, Eye, Pencil, UserPen } from 'lucide-react';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';
import { useToast } from '@/components/ui/use-toast';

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
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const { data: session } = useSession();
  const params = useParams();
  const bookId = params.id as string;
  const { incrementBookView } = useViewIncrement();
  const { toast } = useToast();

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

  // Sayfa yüklendiğinde görüntülenme sayısını artır
  useEffect(() => {
    const recordView = async () => {
      if (bookId && session?.user) {
        await incrementBookView(bookId);
      }
    };
    
    recordView();
  }, [bookId, session, incrementBookView]);

  // Skeleton loader components
  const SidebarSkeleton = () => (
    <div className="md:w-1/3 sticky top-8 self-start hidden lg:block">
      <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl animate-pulse'>
        <div className="h-[500px] w-full mb-4 bg-black/5 dark:bg-white/5 rounded-3xl rounded-b-none"></div>
        <div className="h-8 bg-black/5 dark:bg-white/5 rounded-md mb-4 mx-4"></div>
      </div>
      
      <div className="mb-6 mt-6">
        <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-4 animate-pulse">
          <div className="h-6 bg-black/5 dark:bg-white/5 rounded-md mb-4"></div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <div className="h-4 bg-black/5 dark:bg-white/5 rounded-md w-1/3"></div>
              <div className="h-4 bg-black/5 dark:bg-white/5 rounded-md w-1/3"></div>
            </div>
            <div className="flex justify-between">
              <div className="h-4 bg-black/5 dark:bg-white/5 rounded-md w-1/3"></div>
              <div className="h-4 bg-black/5 dark:bg-white/5 rounded-md w-1/3"></div>
            </div>
            <div className="flex justify-between">
              <div className="h-4 bg-black/5 dark:bg-white/5 rounded-md w-1/3"></div>
              <div className="h-4 bg-black/5 dark:bg-white/5 rounded-md w-1/3"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const MobileHeaderSkeleton = () => (
    <div className="lg:hidden rounded-3xl animate-pulse">
      <div className="h-[500px] w-full bg-black/5 dark:bg-white/5 rounded-3xl rounded-b-none"></div>
      <div className="flex justify-between items-center dark:bg-white/5 border-2 dark:border-white/5 border-black/5 border-t-0 bg-black/5 rounded-3xl rounded-t-none p-3">          
        <div className="h-8 bg-black/5 dark:bg-white/5 rounded-md w-3/4 mx-auto"></div>
      </div>
    </div>
  );

  const ContentSkeleton = () => (
    <div className="lg:w-2/3 animate-pulse">
      <div className='flex justify-between items-center mb-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-3'>           
        <div className="h-12 bg-black/5 dark:bg-white/5 rounded-xl w-24"></div>
        <div className="h-12 bg-black/5 dark:bg-white/5 rounded-xl w-24 max-sm:hidden"></div>
        <div className="h-12 bg-black/5 dark:bg-white/5 rounded-xl w-32"></div>
      </div>

      <div className="lg:hidden mb-6">
        <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
          <div className="h-6 bg-black/5 dark:bg-white/5 rounded-md mb-4"></div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <div className="h-4 bg-black/5 dark:bg-white/5 rounded-md w-1/3"></div>
              <div className="h-4 bg-black/5 dark:bg-white/5 rounded-md w-1/3"></div>
            </div>
            <div className="flex justify-between">
              <div className="h-4 bg-black/5 dark:bg-white/5 rounded-md w-1/3"></div>
              <div className="h-4 bg-black/5 dark:bg-white/5 rounded-md w-1/3"></div>
            </div>
          </div>
        </div>
      </div>

      {[1, 2, 3, 4].map((section) => (
        <div key={section} className="mb-8">
          <div className="h-8 bg-black/20 dark:bg-white/20 rounded-md mb-4 w-1/3"></div>
          <div className="space-y-2">
            <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md"></div>
            <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md"></div>
            <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-4/5"></div>
            <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-3/5"></div>
          </div>
        </div>
      ))}
    </div>
  );

  if (loading) {
    return (
      <div className="container mx-auto px-5 py-6">
        <div className="flex flex-col lg:flex-row gap-8">
          <SidebarSkeleton />
          <MobileHeaderSkeleton />
          <ContentSkeleton />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-5 lg:-mt-20">
        <div className="dark:bg-red-500/20 bg-red-100 border-2 dark:border-red-500/20 border-red-100 dark:text-red-400 text-red-700 px-4 py-3 rounded-xl text-medium flex items-center gap-1">
          <CircleAlert size={20} />
          {error}
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="container mx-auto px-5 py-6">
        <div className="text-center py-10">
          <p className="dark:text-neuytral-400 text-neutral-500">Kitap bulunamadı.</p>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);
    setEditError(null);
    
    const formData = new FormData(e.currentTarget);
    
    try {
      const response = await fetch(`/api/book/${bookId}/edit`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Düzenleme işlemi başarısız oldu");
      }

      // Show success message
      toast({
        title: "Başarılı!",
        description: "Değişiklikler başarıyla gönderildi!",
        variant: "default",
      });
      setIsEditing(false);

      // Refresh book data
      const updatedBook = await fetch(`/api/book/${bookId}`).then(res => res.json());
      setBook(updatedBook);

    } catch (error) {
      console.error("Hata:", error);
      setEditError("Bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Edit form component
  const EditForm = () => (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-2xl font-bold mb-2">Bölüm İçeriği</label>
        <textarea 
          name="content_section" 
          defaultValue={book.content_section || ""}
          className="w-full p-2 px-3 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl h-32 dark:text-neutral-400 text-neutral-500" 
        />
      </div>
      <div>
        <label className="block text-2xl font-bold mb-2">Eleştiri İçeriği</label>
        <textarea 
          name="content_critism" 
          defaultValue={book.content_critism || ""}
          className="w-full p-2 px-3 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl h-32 dark:text-neutral-400 text-neutral-500" 
        />
      </div>
      <div>
        <label className="block text-2xl font-bold mb-2">Edebi İçerik</label>
        <textarea 
          name="content_edb" 
          defaultValue={book.content_edb || ""}
          className="w-full p-2 px-3 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl h-32 dark:text-neutral-400 text-neutral-500" 
        />
      </div>
      <div>
        <label className="block text-2xl font-bold mb-2">İçerik</label>
        <textarea 
          name="content" 
          defaultValue={book.content || ""}
          className="w-full p-2 px-3 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl h-32 dark:text-neutral-400 text-neutral-500" 
        />
      </div>
      <div>
        <label className="block text-2xl font-bold mb-2">Bilgi</label>
        <textarea 
          name="content_info" 
          defaultValue={book.content_info || ""}
          className="w-full p-2 px-3 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl h-32 dark:text-neutral-400 text-neutral-500" 
        />
      </div>
      <div>
        <label className="block text-2xl font-bold mb-2">Özet</label>
        <textarea 
          name="content_summary" 
          defaultValue={book.content_summary || ""}
          className="w-full p-2 px-3 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl h-32 dark:text-neutral-400 text-neutral-500" 
        />
      </div>
      <div>
        <label className="block text-2xl font-bold mb-2">Kullanıcı Notları</label>
        <textarea 
          name="userNotes" 
          className="w-full p-2 px-3 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl h-24 dark:text-neutral-400 text-neutral-500" 
          placeholder="Yaptığınız değişiklikler hakkında notlar..."
        />
      </div>
      <div className="flex justify-end gap-4">
        <button 
          type="button"
          onClick={() => setIsEditing(false)}
          className="dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 dark:hover:bg-white/10 hover:bg-black/10 px-4 py-3 font-medium rounded-xl"
          disabled={isSubmitting}
        >
          İptal
        </button>
        <button 
          type="submit"
          className="bg-blue-600 text-white px-4 py-3 font-medium rounded-xl hover:bg-blue-700"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
        </button>
      </div>
      {editError && (
        <div className="mt-4 p-3 dark:bg-red-500/20 dark:text-red-400 text-red-700 rounded-xl">
          {editError}
        </div>
      )}
    </form>
  );

  return (    
    <div className="container mx-auto px-5 py-6">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <div className={`md:w-1/3 sticky top-8 self-start hidden lg:block ${isEditing ? 'max-w-[250px]' : ''}`}>
          <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl'>
            <div className="relative h-[500px] w-full mb-4">
              {book.image ? (
                <Image
                  src={book.image}
                  alt={book.name}
                  fill
                  className="rounded-3xl rounded-b-none object-top object-cover"
                  priority={true}
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
                />
              ) : (
                <div className="h-full w-full dark:bg-white/5 bg-black/5 flex items-center justify-center rounded-3xl rounded-b-none">
                  
                </div>
              )}
            </div>
            
            <h1 className="text-2xl font-bold mb-4 text-center pb-4 dark:text-white text-neutral-900">{book.name}</h1>
          </div>
          
          <div className="mb-6 mt-6">
            <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
              {showTurkish ? (
                <h2 className="text-xl font-semibold mb-4 dark:text-white text-neutral-900">Kitap Bilgileri</h2>
              ) : (
                <h2 className="text-xl font-semibold mb-4 dark:text-white text-neutral-900">Book Information</h2>
              )}
              
              <div className="space-y-3">
                {book.book_type && (
                  <div className="flex justify-between">
                    <span className="dark:text-neutral-400 text-neutral-500">
                      {showTurkish ? 'Tür' : 'Type'}:
                    </span>
                    <span className="font-medium">{book.book_type}</span>
                  </div>
                )}
                
                {book.book_date && (
                  <div className="flex justify-between">
                    <span className="dark:text-neutral-400 text-neutral-500">
                      {showTurkish ? 'Yayın Tarihi' : 'Publication Date'}:
                    </span>
                    <span className="font-medium">{book.book_date}</span>
                  </div>
                )}
                
                {book.artist && (
                  <div className="flex justify-between">
                    <span className="dark:text-neutral-400 text-neutral-500">
                      {showTurkish ? 'Yazar' : 'Author'}:
                    </span>
                    <Link href={`/sanatci/${book.artistId}`} className="font-medium dark:text-blue-400 text-blue-500 hover:underline">
                      {book.artist.name}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {session?.user && (
            <div className="mb-6 text-sm dark:text-neutral-400 text-neutral-500">
              <p className='flex items-center gap-2 mb-2'><UserPen size={20} /> {book.lastUpdateUser.userName}</p>
              <p className='flex items-center gap-2 mb-2'><Clock size={20} /> {new Date(book.updatedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</p>
              <p className='flex items-center gap-2 mb-2'><Eye size={20} /> {book.views}</p>
            </div>
          )}
        </div>

        {/* MOBİL VERSİYON HEADER */}
        <div className="lg:hidden rounded-3xl">
          <div className="relative h-[500px] w-full">
            {book.image ? (
              <Image
                src={book.image}
                alt={book.name}
                fill
                className="object-cover object-top rounded-3xl rounded-b-none"
                priority={true}
                placeholder="blur"
                blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
              />
            ) : (
              <div className="h-full w-full dark:bg-white/5 border-2 dark:border-white/5 border-black/5 border-b-0 bg-black/10 flex items-center justify-center rounded-3xl rounded-b-none">
                <p className="dark:text-neutral-400 text-neutral-500">Görsel Yok</p>
              </div>
            )}
          </div>
          <div className="flex justify-between items-center dark:bg-white/5 border-2 dark:border-white/5 border-black/5 border-t-0 bg-black/5 rounded-3xl rounded-t-none p-3">          
            <h1 className="text-2xl w-full font-bold my-2 text-center">{book.name}</h1>
          </div>
        </div>
                
        {/* Main Content */}
        <div className="lg:w-2/3">
          <div className='flex justify-between items-center mb-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-3 transition-all'>           
            {showTurkish ? (
              <button 
                onClick={() => setIsEditing(!isEditing)} 
                className={`${isEditing ? 'dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-700' : 'hover:dark:bg-white/5 bg-black/5'} px-4 py-3 rounded-xl text-lg font-semibold transition-all flex gap-2 items-center`}
              >
                <Pencil size={18} /> {isEditing ? 'İptal' : 'Düzenle'}
              </button>
            ) : (
              <button 
                onClick={() => setIsEditing(!isEditing)} 
                className={`${isEditing ? 'dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-700' : 'hover:dark:bg-white/5 bg-black/5'} px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center`}
              >
                <Pencil size={18} /> {isEditing ? 'Close Edit' : 'Edit'}
              </button>
            )}
            {showTurkish ? (
              <button onClick={() => setShowTurkish(false)} className="dark:bg-white/5 bg-black/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden"><Eye size={18} /> English</button>
            ) : (
              <button onClick={() => setShowTurkish(true)} className="dark:bg-white/5 bg-black/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden"><Eye size={18} /> Türkçe</button>
            )}
            {showTurkish ? (
              <Link href={`/ai`} className="ai hover:dark:bg-white/5 bg-black/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all"><Brain size={18} /> Yapay Zeka</Link>
            ) : (
              <Link href={`/ai`} className="ai hover:dark:bg-white/5 bg-black/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all"><Brain size={18} /> AI</Link>
            )}
          </div>

          {/* Show either edit form or content */}
          {isEditing ? (
            <div className="mb-8">
              <EditForm />
            </div>
          ) : (
            <>            
              {/* Mobile book info and content sections */}
              <div className="lg:hidden mb-6">
                <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
                  {showTurkish ? (
                    <h2 className="text-xl font-semibold mb-4">Kitap Bilgileri</h2>
                  ) : (
                    <h2 className="text-xl font-semibold mb-4">Book Information</h2>
                  )}
                  
                  <div className="space-y-3">
                    {book.book_type && (
                      <div className="flex justify-between">
                        <span className="dark:text-neutral-400 text-neutral-500">
                          {showTurkish ? 'Tür' : 'Type'}:
                        </span>
                        <span className="font-medium">{book.book_type}</span>
                      </div>
                    )}
                    
                    {book.book_date && (
                      <div className="flex justify-between">
                        <span className="dark:text-neutral-400 text-neutral-500">
                          {showTurkish ? 'Yayın Tarihi' : 'Publication Date'}:
                        </span>
                        <span className="font-medium">{book.book_date}</span>
                      </div>
                    )}
                    
                    {book.artist && (
                      <div className="flex justify-between">
                        <span className="dark:text-neutral-400 text-neutral-500">
                          {showTurkish ? 'Yazar' : 'Author'}:
                        </span>
                        <Link href={`/sanatci/${book.artistId}`} className="font-medium dark:text-blue-400 text-blue-500 hover:underline">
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
                      <button onClick={() => setShowTurkish(false)} className="dark:bg-white/5 bg-black/5 px-4 py-2 rounded-xl text-base font-semibold flex gap-2 items-center sm:hidden"><Eye size={18} /> English</button>
                    ) : (
                      <button onClick={() => setShowTurkish(true)} className="dark:bg-white/5 bg-black/5 px-4 py-2 rounded-xl text-base font-semibold flex gap-2 items-center sm:hidden"><Eye size={18} /> Türkçe</button>
                    )}
                  </div>
                  <div className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none" dangerouslySetInnerHTML={{ __html: book.content }} />
                </div>
              )}
              
              {book.content_info && (
                <div className="mb-8 ">
                  <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Kitap Hakkında' : 'About the Book'}</h2>
                  <div className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none" dangerouslySetInnerHTML={{ __html: book.content_info }} />
                </div>
              )}
              
              {book.content_summary && (
                <div className="mb-8 ">
                  <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Özet' : 'Summary'}</h2>
                  <div className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none" dangerouslySetInnerHTML={{ __html: book.content_summary }} />
                </div>
              )}
              
              {book.content_section && (
                <div className="mb-8 ">
                  <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Bölümler' : 'Sections'}</h2>
                  <div className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none" dangerouslySetInnerHTML={{ __html: book.content_section }} />
                </div>
              )}
              
              {book.content_critism && (
                <div className="mb-8 ">
                  <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Eleştiriler' : 'Critiques'}</h2>
                  <div className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none" dangerouslySetInnerHTML={{ __html: book.content_critism }} />
                </div>
              )}
              
              {book.content_edb && (
                <div className="mb-8 ">
                  <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Edebi Değeri' : 'Literary Value'}</h2>
                  <div className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none" dangerouslySetInnerHTML={{ __html: book.content_edb }} />
                </div>
              )}

              {/* Diğer kitaplar bölümü */}
              {book.artist && (
                <div className="mb-8">
                  <h2 className="text-2xl font-bold mb-4">{showTurkish ? 'Yazarın Diğer Kitapları' : 'Other Books by Author'}</h2>
                  <Link href={`/sanatci/${book.artistId}`} className="dark:text-blue-400 text-blue-500 hover:underline mb-4 block font-medium">
                    {showTurkish ? 'Tüm kitapları gör' : 'See all books'}
                  </Link>
                </div>
              )}
              
              {session?.user && (
                <div className="mb-6 hidden gap-4 text-sm dark:text-neutral-400 text-neutral-500 max-lg:flex">
                  <p className='flex items-center gap-2 mb-2'><UserPen size={20} /> {book.lastUpdateUser.userName}</p>
                  <p className='flex items-center gap-2 mb-2'><Clock size={20} /> {new Date(book.updatedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</p>
                  <p className='flex items-center gap-2 mb-2'><Eye size={20} /> {book.views}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}