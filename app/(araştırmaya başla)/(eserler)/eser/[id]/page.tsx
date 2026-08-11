'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Brain, CircleAlert, ChevronRight, Clock, Eye, Pencil, Scale, Sparkles, UserPen, Volume2, VolumeX, X } from 'lucide-react';
import aiGif from '@/public/ai.gif';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';
import { useToast } from '@/components/ui/use-toast';
import { RecommendedSimilarContent } from '@/components/RecommendedSimilarContent';
import dynamic from 'next/dynamic';

const MarkdownPreview = dynamic(
  () => import('@uiw/react-markdown-preview').then((mod) => mod.default),
  { ssr: false }
);

const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);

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
  const [editContentSection, setEditContentSection] = useState('');
  const [editContentCritism, setEditContentCritism] = useState('');
  const [editContentEdb, setEditContentEdb] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editContentInfo, setEditContentInfo] = useState('');
  const [editContentSummary, setEditContentSummary] = useState('');
  const [readingSection, setReadingSection] = useState<string | null>(null);
  const [parsedContents, setParsedContents] = useState<Record<string, string>>({});
  const [aiExploreLoading, setAiExploreLoading] = useState(false);
  const [aiExploreResult, setAiExploreResult] = useState<string | null>(null);
  const [aiExploreError, setAiExploreError] = useState<string | null>(null);
  const { data: session } = useSession();
  const params = useParams();
  const bookId = params.id as string;
  const { incrementBookView } = useViewIncrement();
  const { toast } = useToast();
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const contentRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Metni cümlelere ayıran fonksiyon
  const splitIntoSentences = (text: string): string[] => {
    const cleanText = text.replace(/<[^>]*>/g, '');
    return cleanText.match(/[^.!?]+[.!?]+/g) || [];
  };

  // Cümle vurgulama fonksiyonu
  const highlightSentence = (htmlContent: string, sentenceToHighlight: string): string => {
    if (!sentenceToHighlight || !htmlContent) return htmlContent;
    const escapedSentence = sentenceToHighlight
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .trim();
    const sentenceRegex = new RegExp(`(${escapedSentence})`, 'gi');
    return htmlContent.replace(sentenceRegex, '<span class="dark:bg-yellow-500/20 dark:text-yellow-400 bg-yellow-100 text-yellow-700 py-0.5 px-1.5 rounded-lg">$1</span>');
  };

  // Vurgulanan metni görünür yapacak scroll fonksiyonu
  const scrollToHighlight = (section: string) => {
    const ref = contentRefs.current[section];
    if (!ref) return;
    const highlightedElement = ref.querySelector('span[style*="background-color: yellow"]');
    if (highlightedElement) {
      highlightedElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Text-to-speech fonksiyonu
  const speak = (text: string, section: string) => {
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/<[^>]*>/g, '');
    const sentences = splitIntoSentences(cleanText);
    if (sentences.length === 0) return;

    setParsedContents(prev => ({ ...prev, [section]: highlightSentence(text, sentences[0]) }));
    scrollToHighlight(section);

    let currentIndex = 0;
    const speakNextSentence = () => {
      if (currentIndex < sentences.length) {
        const sentence = sentences[currentIndex];
        utteranceRef.current = new SpeechSynthesisUtterance(sentence);
        utteranceRef.current.lang = 'tr-TR';
        utteranceRef.current.rate = 1.5;
        utteranceRef.current.pitch = 0.5;

        utteranceRef.current.onstart = () => {
          setParsedContents(prev => ({ ...prev, [section]: highlightSentence(text, sentence) }));
          scrollToHighlight(section);
        };

        utteranceRef.current.onend = () => {
          currentIndex++;
          if (currentIndex < sentences.length) {
            speakNextSentence();
          } else {
            setReadingSection(null);
            setParsedContents(prev => ({ ...prev, [section]: text }));
          }
        };

        window.speechSynthesis.speak(utteranceRef.current);
      }
    };

    setReadingSection(section);
    speakNextSentence();
  };

  const stopSpeaking = (section: string) => {
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setReadingSection(null);
    if (book) {
      const contentMap: Record<string, string> = {
        content: book.content || '',
        content_info: book.content_info || '',
        content_summary: book.content_summary || '',
        content_section: book.content_section || '',
        content_critism: book.content_critism || '',
        content_edb: book.content_edb || '',
      };
      setParsedContents(prev => ({ ...prev, [section]: contentMap[section] || '' }));
    }
  };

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
        setEditContentSection(data.content_section || '');
        setEditContentCritism(data.content_critism || '');
        setEditContentEdb(data.content_edb || '');
        setEditContent(data.content || '');
        setEditContentInfo(data.content_info || '');
        setEditContentSummary(data.content_summary || '');
        setParsedContents({
          content: data.content || '',
          content_info: data.content_info || '',
          content_summary: data.content_summary || '',
          content_section: data.content_section || '',
          content_critism: data.content_critism || '',
          content_edb: data.content_edb || '',
        });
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
    formData.set('content_section', editContentSection);
    formData.set('content_critism', editContentCritism);
    formData.set('content_edb', editContentEdb);
    formData.set('content', editContent);
    formData.set('content_info', editContentInfo);
    formData.set('content_summary', editContentSummary);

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
      setEditContentSection(updatedBook.content_section || '');
      setEditContentCritism(updatedBook.content_critism || '');
      setEditContentEdb(updatedBook.content_edb || '');
      setEditContent(updatedBook.content || '');
      setEditContentInfo(updatedBook.content_info || '');
      setEditContentSummary(updatedBook.content_summary || '');

    } catch (error) {
      console.error("Hata:", error);
      setEditError("Bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Edit form JSX is inlined directly to avoid re-mount on state change

  // AI Explore function
  const handleAiExplore = async () => {
    if (aiExploreLoading || !book) return;

    setAiExploreLoading(true);
    setAiExploreError(null);
    setAiExploreResult(null);

    try {
      const response = await fetch('/api/ai/explore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          artistName: book.name,
          artistContent: book.content,
          artistContentEdb: book.content_edb,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Bir hata oluştu');
      }

      setAiExploreResult(data.summary);
    } catch (err) {
      setAiExploreError(err instanceof Error ? err.message : 'Bir hata oluştu');
    } finally {
      setAiExploreLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-5 py-6">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <div className={`md:w-1/3 sticky top-8 self-start hidden lg:block ${isEditing ? 'max-w-[250px]' : ''}`}>
          <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden'>
            <div className="relative h-[500px] w-full">
              {book.image ? (
                <Image
                  src={book.image}
                  alt={book.name}
                  fill
                  className="object-top object-cover"
                  priority={true}
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
                />
              ) : (
                <div className="h-full w-full dark:bg-white/5 bg-black/5 flex items-center justify-center">
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <h1 className="text-2xl font-bold text-white drop-shadow-lg">{book.name}</h1>
              </div>
            </div>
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
              <p className='flex items-center gap-2 mb-2'><UserPen size={20} /> {(book.lastUpdateUser as any)?.userName || 'Sistem / Admin'}</p>
              <p className='flex items-center gap-2 mb-2'><Clock size={20} /> {new Date(book.updatedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</p>
              <p className='flex items-center gap-2 mb-2'><Eye size={20} /> {book.views}</p>
            </div>
          )}
        </div>

        {/* MOBİL VERSİYON HEADER */}
        <div className="lg:hidden">
          <div className="relative h-[500px] w-full rounded-3xl overflow-hidden dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
            {book.image ? (
              <Image
                src={book.image}
                alt={book.name}
                fill
                className="object-cover object-top"
                priority={true}
                placeholder="blur"
                blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <p className="dark:text-neutral-400 text-neutral-500">Görsel Yok</p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5">
              <h1 className="text-2xl font-bold text-white drop-shadow-lg">{book.name}</h1>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:w-2/3">
          <div className='flex justify-between items-center mb-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-3 transition-all'>
            {showTurkish ? (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className={`${isEditing ? 'dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-700 scale-95 hover:scale-100 dark:hover:bg-blue-500/30 hover:bg-blue-200' : 'hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105'} px-4 py-3 rounded-xl text-lg font-semibold transition-all duration-200 flex gap-2 items-center active:scale-95 active:rounded-3xl `}
              >
                <Pencil size={18} /> {isEditing ? 'İptal' : 'Düzenle'}
              </button>
            ) : (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className={`${isEditing ? 'dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-700 scale-95 hover:scale-100 dark:hover:bg-blue-500/30 hover:bg-blue-200' : 'hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105'} px-4 py-3 rounded-xl text-lg font-semibold transition-all duration-200 flex gap-2 items-center active:scale-95 active:rounded-3xl `}
              >
                <Pencil size={18} /> {isEditing ? 'Close Edit' : 'Edit'}
              </button>
            )}
            {showTurkish ? (
              <button onClick={() => setShowTurkish(false)} className="hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden transition-all duration-200 active:scale-95 active:rounded-3xl "><Eye size={18} /> English</button>
            ) : (
              <button onClick={() => setShowTurkish(true)} className="hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden transition-all duration-200 active:scale-95 active:rounded-3xl "><Eye size={18} /> Türkçe</button>
            )}
            <Link
              href={`/karsilastir?ids=${book.id}`}
              className="hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl text-white"
              title={showTurkish ? 'Bu eseri başka bir eserle AI ile karşılaştır' : 'Compare this work with AI'}
            >
              <Scale size={18} /> {showTurkish ? 'Karşılaştır' : 'Compare'}
            </Link>
            {showTurkish ? (
              <button
                onClick={handleAiExplore}
                disabled={aiExploreLoading || !!aiExploreResult}
                className={`${aiExploreLoading ? 'ai-active ai-active-text' : aiExploreResult ? 'ai-active opacity-60 cursor-not-allowed' : 'hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 ai'} px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl disabled:cursor-wait`}
                aria-label="Yapay Zeka ile Keşfet"
              >
                {aiExploreLoading ? (
                  <><Image src={aiGif} alt="AI" width={22} height={22} unoptimized /> <span className="ai-active-text">Düşünüyor...</span></>
                ) : (
                  <><Sparkles size={18} /> Keşfet</>
                )}
              </button>
            ) : (
              <button
                onClick={handleAiExplore}
                disabled={aiExploreLoading || !!aiExploreResult}
                className={`${aiExploreLoading ? 'ai-active ai-active-text' : aiExploreResult ? 'ai-active opacity-60 cursor-not-allowed' : 'hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 ai'} px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl disabled:cursor-wait`}
                aria-label="Explore with AI"
              >
                {aiExploreLoading ? (
                  <><Image src={aiGif} alt="AI" width={22} height={22} unoptimized /> <span className="ai-active-text">Thinking...</span></>
                ) : (
                  <><Sparkles size={18} /> Explore</>
                )}
              </button>
            )}
          </div>

          {/* AI Explore Result Panel */}
          {(aiExploreResult || aiExploreError) && (
            <div className="mb-8 ai-card ai-card-border border-2 rounded-3xl p-6 animate-in fade-in slide-in-from-top-2 duration-300 relative">
              <div className="flex justify-end items-start mb-2  w-full absolute -top-3 -right-3">
                <button
                  onClick={() => { setAiExploreResult(null); setAiExploreError(null); }}
                  className="dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-black transition-colors p-1 rounded-lg hover:dark:bg-white/10 hover:bg-black/10 absolute "
                  aria-label="Kapat"
                >
                  <X size={18} />
                </button>
              </div>
              {aiExploreError ? (
                <div className="dark:bg-red-500/20 bg-red-100 border dark:border-red-500/20 border-red-200 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl flex items-center gap-2">
                  <CircleAlert size={18} />
                  {aiExploreError}
                </div>
              ) : (
                <>
                  <div className="artist-markdown dark:text-neutral-300 text-neutral-600 leading-relaxed">
                    <MarkdownPreview source={aiExploreResult || ''} style={{ background: 'transparent', padding: 0 }} />
                  </div>
                  <div className="mt-5 flex justify-end">
                    <Link
                      href={`/ai/${bookId}`}
                      className="inline-flex items-center gap-2 dark:bg-white dark:text-black hover:scale-105 font-semibold px-5 py-3 rounded-xl transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"
                    >
                      {showTurkish ? 'Daha Fazla Detay' : 'More Details'}
                      <ChevronRight size={18} />
                    </Link>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Show either edit form or content */}
          {isEditing ? (
            <div className="mb-8">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-2xl font-bold mb-2">İçerik</label>
                  <div data-color-mode="auto">
                    <MDEditor
                      value={editContent}
                      onChange={(val) => setEditContent(val || '')}
                      height={250}
                      preview="edit"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-2xl font-bold mb-2">Bilgi</label>
                  <div data-color-mode="auto">
                    <MDEditor
                      value={editContentInfo}
                      onChange={(val) => setEditContentInfo(val || '')}
                      height={250}
                      preview="edit"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-2xl font-bold mb-2">Özet</label>
                  <div data-color-mode="auto">
                    <MDEditor
                      value={editContentSummary}
                      onChange={(val) => setEditContentSummary(val || '')}
                      height={250}
                      preview="edit"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-2xl font-bold mb-2">Bölüm İçeriği</label>
                  <div data-color-mode="auto">
                    <MDEditor
                      value={editContentSection}
                      onChange={(val) => setEditContentSection(val || '')}
                      height={250}
                      preview="edit"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-2xl font-bold mb-2">Eleştiri İçeriği</label>
                  <div data-color-mode="auto">
                    <MDEditor
                      value={editContentCritism}
                      onChange={(val) => setEditContentCritism(val || '')}
                      height={250}
                      preview="edit"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-2xl font-bold mb-2">Edebi İçerik</label>
                  <div data-color-mode="auto">
                    <MDEditor
                      value={editContentEdb}
                      onChange={(val) => setEditContentEdb(val || '')}
                      height={250}
                      preview="edit"
                    />
                  </div>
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
                    className="dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 dark:hover:bg-white/10 hover:bg-black/10 px-4 py-3 font-medium rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl  active:rounded-3xl transition-all"
                    disabled={isSubmitting}
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="bg-blue-600 text-white px-4 py-3 font-medium rounded-xl hover:bg-blue-700 hover:scale-105 active:scale-95 active:rounded-3xl  active:rounded-3xl transition-all "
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
                  <div className='flex justify-between items-center mb-4 flex-wrap gap-3'>
                    <h2 className="text-2xl font-bold">{showTurkish ? 'İçerik' : 'Content'}</h2>
                    <div className="flex gap-2 items-center">
                      {showTurkish ? (
                        <button onClick={() => setShowTurkish(false)} className="hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 px-4 py-2 rounded-xl text-base font-semibold flex gap-2 items-center sm:hidden transition-all duration-200 active:scale-95 active:rounded-3xl"><Eye size={18} /> English</button>
                      ) : (
                        <button onClick={() => setShowTurkish(true)} className="hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 px-4 py-2 rounded-xl text-base font-semibold flex gap-2 items-center sm:hidden transition-all duration-200 active:scale-95 active:rounded-3xl"><Eye size={18} /> Türkçe</button>
                      )}
                      {readingSection === 'content' ? (
                        <button onClick={() => stopSpeaking('content')} className="dark:bg-red-500/20 dark:text-red-400 bg-red-100 text-red-700 dark:hover:bg-red-500/30 hover:bg-red-200 hover:scale-105 font-semibold px-4 py-2 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><VolumeX size={18} className="animate-pulse" /> {showTurkish ? 'Durdur' : 'Stop'}</button>
                      ) : (
                        <button onClick={() => speak(book.content, 'content')} className="dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><Volume2 size={18} /> {showTurkish ? 'Dinle' : 'Listen'}</button>
                      )}
                    </div>
                  </div>
                  <div ref={el => { contentRefs.current['content'] = el; }} className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none leading-relaxed tracking-wide">
                    {readingSection === 'content' ? (
                      <span dangerouslySetInnerHTML={{ __html: parsedContents['content'] || '' }} />
                    ) : (
                      <div data-color-mode="auto" className="book-markdown">
                        <MarkdownPreview source={book.content || ''} style={{ background: 'transparent', padding: 0 }} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {book.content_info && (
                <div className="mb-8 ">
                  <div className='flex justify-between items-center mb-4 flex-wrap gap-3'>
                    <h2 className="text-2xl font-bold">{showTurkish ? 'Kitap Hakkında' : 'About the Book'}</h2>
                    <div>
                      {readingSection === 'content_info' ? (
                        <button onClick={() => stopSpeaking('content_info')} className="dark:bg-red-500/20 dark:text-red-400 bg-red-100 text-red-700 dark:hover:bg-red-500/30 hover:bg-red-200 hover:scale-105 font-semibold px-4 py-2 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><VolumeX size={18} className="animate-pulse" /> {showTurkish ? 'Durdur' : 'Stop'}</button>
                      ) : (
                        <button onClick={() => speak(book.content_info, 'content_info')} className="dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><Volume2 size={18} /> {showTurkish ? 'Dinle' : 'Listen'}</button>
                      )}
                    </div>
                  </div>
                  <div ref={el => { contentRefs.current['content_info'] = el; }} className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none leading-relaxed tracking-wide">
                    {readingSection === 'content_info' ? (
                      <span dangerouslySetInnerHTML={{ __html: parsedContents['content_info'] || '' }} />
                    ) : (
                      <div data-color-mode="auto" className="book-markdown">
                        <MarkdownPreview source={book.content_info || ''} style={{ background: 'transparent', padding: 0 }} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {book.content_summary && (
                <div className="mb-8 ">
                  <div className='flex justify-between items-center mb-4 flex-wrap gap-3'>
                    <h2 className="text-2xl font-bold">{showTurkish ? 'Özet' : 'Summary'}</h2>
                    <div>
                      {readingSection === 'content_summary' ? (
                        <button onClick={() => stopSpeaking('content_summary')} className="dark:bg-red-500/20 dark:text-red-400 bg-red-100 text-red-700 dark:hover:bg-red-500/30 hover:bg-red-200 hover:scale-105 font-semibold px-4 py-2 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><VolumeX size={18} className="animate-pulse" /> {showTurkish ? 'Durdur' : 'Stop'}</button>
                      ) : (
                        <button onClick={() => speak(book.content_summary, 'content_summary')} className="dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><Volume2 size={18} /> {showTurkish ? 'Dinle' : 'Listen'}</button>
                      )}
                    </div>
                  </div>
                  <div ref={el => { contentRefs.current['content_summary'] = el; }} className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none leading-relaxed tracking-wide">
                    {readingSection === 'content_summary' ? (
                      <span dangerouslySetInnerHTML={{ __html: parsedContents['content_summary'] || '' }} />
                    ) : (
                      <div data-color-mode="auto" className="book-markdown">
                        <MarkdownPreview source={book.content_summary || ''} style={{ background: 'transparent', padding: 0 }} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {book.content_section && (
                <div className="mb-8 ">
                  <div className='flex justify-between items-center mb-4 flex-wrap gap-3'>
                    <h2 className="text-2xl font-bold">{showTurkish ? 'Bölümler' : 'Sections'}</h2>
                    <div>
                      {readingSection === 'content_section' ? (
                        <button onClick={() => stopSpeaking('content_section')} className="dark:bg-red-500/20 dark:text-red-400 bg-red-100 text-red-700 dark:hover:bg-red-500/30 hover:bg-red-200 hover:scale-105 font-semibold px-4 py-2 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><VolumeX size={18} className="animate-pulse" /> {showTurkish ? 'Durdur' : 'Stop'}</button>
                      ) : (
                        <button onClick={() => speak(book.content_section, 'content_section')} className="dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><Volume2 size={18} /> {showTurkish ? 'Dinle' : 'Listen'}</button>
                      )}
                    </div>
                  </div>
                  <div ref={el => { contentRefs.current['content_section'] = el; }} className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none leading-relaxed tracking-wide">
                    {readingSection === 'content_section' ? (
                      <span dangerouslySetInnerHTML={{ __html: parsedContents['content_section'] || '' }} />
                    ) : (
                      <div data-color-mode="auto" className="book-markdown">
                        <MarkdownPreview source={book.content_section || ''} style={{ background: 'transparent', padding: 0 }} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {book.content_critism && (
                <div className="mb-8 ">
                  <div className='flex justify-between items-center mb-4 flex-wrap gap-3'>
                    <h2 className="text-2xl font-bold">{showTurkish ? 'Eleştiriler' : 'Critiques'}</h2>
                    <div>
                      {readingSection === 'content_critism' ? (
                        <button onClick={() => stopSpeaking('content_critism')} className="dark:bg-red-500/20 dark:text-red-400 bg-red-100 text-red-700 dark:hover:bg-red-500/30 hover:bg-red-200 hover:scale-105 font-semibold px-4 py-2 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><VolumeX size={18} className="animate-pulse" /> {showTurkish ? 'Durdur' : 'Stop'}</button>
                      ) : (
                        <button onClick={() => speak(book.content_critism, 'content_critism')} className="dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><Volume2 size={18} /> {showTurkish ? 'Dinle' : 'Listen'}</button>
                      )}
                    </div>
                  </div>
                  <div ref={el => { contentRefs.current['content_critism'] = el; }} className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none leading-relaxed tracking-wide">
                    {readingSection === 'content_critism' ? (
                      <span dangerouslySetInnerHTML={{ __html: parsedContents['content_critism'] || '' }} />
                    ) : (
                      <div data-color-mode="auto" className="book-markdown">
                        <MarkdownPreview source={book.content_critism || ''} style={{ background: 'transparent', padding: 0 }} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {book.content_edb && (
                <div className="mb-8 ">
                  <div className='flex justify-between items-center mb-4 flex-wrap gap-3'>
                    <h2 className="text-2xl font-bold">{showTurkish ? 'Edebi Değeri' : 'Literary Value'}</h2>
                    <div>
                      {readingSection === 'content_edb' ? (
                        <button onClick={() => stopSpeaking('content_edb')} className="dark:bg-red-500/20 dark:text-red-400 bg-red-100 text-red-700 dark:hover:bg-red-500/30 hover:bg-red-200 hover:scale-105 font-semibold px-4 py-2 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><VolumeX size={18} className="animate-pulse" /> {showTurkish ? 'Durdur' : 'Stop'}</button>
                      ) : (
                        <button onClick={() => speak(book.content_edb, 'content_edb')} className="dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm"><Volume2 size={18} /> {showTurkish ? 'Dinle' : 'Listen'}</button>
                      )}
                    </div>
                  </div>
                  <div ref={el => { contentRefs.current['content_edb'] = el; }} className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none leading-relaxed tracking-wide">
                    {readingSection === 'content_edb' ? (
                      <span dangerouslySetInnerHTML={{ __html: parsedContents['content_edb'] || '' }} />
                    ) : (
                      <div data-color-mode="auto" className="book-markdown">
                        <MarkdownPreview source={book.content_edb || ''} style={{ background: 'transparent', padding: 0 }} />
                      </div>
                    )}
                  </div>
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
                  <p className='flex items-center gap-2 mb-2'><UserPen size={20} /> {(book.lastUpdateUser as any)?.userName || 'Sistem / Admin'}</p>
                  <p className='flex items-center gap-2 mb-2'><Clock size={20} /> {new Date(book.updatedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</p>
                  <p className='flex items-center gap-2 mb-2'><Eye size={20} /> {book.views}</p>
                </div>
              )}

              <RecommendedSimilarContent itemId={book.id} itemType="book" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}