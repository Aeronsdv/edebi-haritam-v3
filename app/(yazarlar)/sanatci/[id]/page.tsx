'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Brain, Clock, Eye, Pencil, UserPen, VolumeX, Volume2, Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface Artist {
  id: string;
  name: string;
  image: string;
  gallery: string[];
  content_tr: string;
  content_en: string;
  content_edb: string;
  content_edb_en: string;
  map: string;
  source: Array<{ source: string; source_des?: string }> | string;
  isPublished: boolean;
  lastUpdateUser: {
    userId: string;
    userName: string;
  };
  books?: Book[];
}

interface Book {
  id: string;
  title: string;
  artistId: string;
}

export default function ArtistDetailPage() {
  const [artist, setArtist] = useState<Artist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTurkish, setShowTurkish] = useState(true);
  const [isReadingAbout, setIsReadingAbout] = useState(false);
  const [isReadingLiterary, setIsReadingLiterary] = useState(false);
  const [currentSentence, setCurrentSentence] = useState<string>('');
  const [parsedContentAbout, setParsedContentAbout] = useState<string>('');
  const [parsedContentLiterary, setParsedContentLiterary] = useState<string>('');
  const [collections, setCollections] = useState<any[]>([]);
  const [isAddingToCollection, setIsAddingToCollection] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState<string>('');
  const { data: session } = useSession();
  const params = useParams();
  const router = useRouter();
  const artistId = params.id as string;
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const aboutContentRef = useRef<HTMLDivElement>(null);
  const literaryContentRef = useRef<HTMLDivElement>(null);

  // Vurgulanan metni görünür yapacak scroll fonksiyonu
  const scrollToHighlight = (type: 'about' | 'literary') => {
    const contentRef = type === 'about' ? aboutContentRef : literaryContentRef;
    if (!contentRef.current) return;

    const highlightedElement = contentRef.current.querySelector('span[style*="background-color: yellow"]');
    if (highlightedElement) {
      highlightedElement.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  };

  // Metni cümlelere ayıran fonksiyon
  const splitIntoSentences = (text: string): string[] => {
    // HTML etiketlerini temizle
    const cleanText = text.replace(/<[^>]*>/g, '');
    // Metin içindeki cümleleri ayır
    return cleanText.match(/[^.!?]+[.!?]+/g) || [];
  };

  // HTML metni içinde cümleleri vurgulama fonksiyonu
  const highlightSentence = (htmlContent: string, sentenceToHighlight: string): string => {
    if (!sentenceToHighlight || !htmlContent) return htmlContent;

    // Temizlenmiş cümle için regex karakterlerini escape et
    const escapedSentence = sentenceToHighlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').trim();

    // HTML tagları olmadan cümle eşleşmesi için regex
    const sentenceRegex = new RegExp(`(${escapedSentence})`, 'gi');

    // Cümleyi sarı arka planla değiştir, ancak HTML yapısını koru
    return htmlContent.replace(
      sentenceRegex,
      '<span class="bg-yellow-500/15 text-yellow-500 py-0.5 px-1.5 rounded-lg">$1</span>'
    );
  };

  // Text-to-speech fonksiyonu
  const speak = (text: string, type: 'about' | 'literary') => {
    // Önceki konuşmaları durdur
    window.speechSynthesis.cancel();

    // HTML etiketlerini temizle
    const cleanText = text.replace(/<[^>]*>/g, '');
    const sentences = splitIntoSentences(cleanText);

    if (sentences.length === 0) return;

    setCurrentSentence(sentences[0]);

    // İlk cümle için arka planı güncelle
    if (type === 'about') {
      const htmlContent = showTurkish ? artist?.content_tr : artist?.content_en;
      if (htmlContent) {
        setParsedContentAbout(highlightSentence(htmlContent, sentences[0]));
        scrollToHighlight('about');
      }
    } else {
      const htmlContent = showTurkish ? artist?.content_edb : artist?.content_edb_en;
      if (htmlContent) {
        setParsedContentLiterary(highlightSentence(htmlContent, sentences[0]));
        scrollToHighlight('literary');
      }
    }

    let currentIndex = 0;
    const speakNextSentence = () => {
      if (currentIndex < sentences.length) {
        const sentence = sentences[currentIndex];

        utteranceRef.current = new SpeechSynthesisUtterance(sentence);
        utteranceRef.current.lang = showTurkish ? 'tr-TR' : 'en-US';
        utteranceRef.current.rate = 1.5;
        utteranceRef.current.pitch = 0.5;

        // Cümle başladığında
        utteranceRef.current.onstart = () => {
          setCurrentSentence(sentence);
          // Şu anki cümlenin arka planını güncelle
          if (type === 'about') {
            const htmlContent = showTurkish ? artist?.content_tr : artist?.content_en;
            if (htmlContent) {
              setParsedContentAbout(highlightSentence(htmlContent, sentence));
              scrollToHighlight('about');
            }
          } else {
            const htmlContent = showTurkish ? artist?.content_edb : artist?.content_edb_en;
            if (htmlContent) {
              setParsedContentLiterary(highlightSentence(htmlContent, sentence));
              scrollToHighlight('literary');
            }
          }
        };

        // Cümle bittiğinde
        utteranceRef.current.onend = () => {
          currentIndex++;
          if (currentIndex < sentences.length) {
            speakNextSentence();
          } else {
            // Okuma tamamlandığında
            if (type === 'about') {
              setIsReadingAbout(false);
              // Vurgulamayı kaldır
              const htmlContent = showTurkish ? artist?.content_tr : artist?.content_en;
              if (htmlContent) {
                setParsedContentAbout(htmlContent);
              }
            } else {
              setIsReadingLiterary(false);
              // Vurgulamayı kaldır
              const htmlContent = showTurkish ? artist?.content_edb : artist?.content_edb_en;
              if (htmlContent) {
                setParsedContentLiterary(htmlContent);
              }
            }
          }
        };

        window.speechSynthesis.speak(utteranceRef.current);
      }
    };

    if (type === 'about') {
      setIsReadingAbout(true);
    } else {
      setIsReadingLiterary(true);
    }

    speakNextSentence();
  };

  const stopSpeaking = (type: 'about' | 'literary') => {
    window.speechSynthesis.cancel();
    utteranceRef.current = null;

    if (type === 'about') {
      setIsReadingAbout(false);
      // Vurgulamayı kaldır
      const htmlContent = showTurkish ? artist?.content_tr : artist?.content_en;
      if (htmlContent) {
        setParsedContentAbout(htmlContent);
      }
    } else {
      setIsReadingLiterary(false);
      // Vurgulamayı kaldır
      const htmlContent = showTurkish ? artist?.content_edb : artist?.content_edb_en;
      if (htmlContent) {
        setParsedContentLiterary(htmlContent);
      }
    }
  };

  // Dil değiştiğinde konuşmayı durdur
  useEffect(() => {
    window.speechSynthesis.cancel();
    setIsReadingAbout(false);
    setIsReadingLiterary(false);

    // İçerikleri sıfırla
    if (artist) {
      setParsedContentAbout(showTurkish ? artist.content_tr : artist.content_en);
      setParsedContentLiterary(showTurkish ? artist.content_edb : artist.content_edb_en);
    }
  }, [showTurkish]);

  // İçerik yüklendiğinde parsedContent'i ayarla
  useEffect(() => {
    if (artist) {
      setParsedContentAbout(showTurkish ? artist.content_tr : artist.content_en);
      setParsedContentLiterary(showTurkish ? artist.content_edb : artist.content_edb_en);
    }
  }, [artist, showTurkish]);

  useEffect(() => {
    const fetchArtist = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/artist/${artistId}`);

        if (!response.ok) {
          throw new Error('Sanatçı bilgileri yüklenirken bir hata oluştu');
        }

        const data = await response.json();
        setArtist(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    if (artistId) {
      fetchArtist();
    }
  }, [artistId]);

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
          itemId: artistId,
          itemType: 'ARTIST',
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

  const handlePublishToggle = async () => {
    if (!artist) return;

    try {
      const response = await fetch(`/api/artists/${artistId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isPublished: !artist.isPublished }),
      });

      if (!response.ok) {
        throw new Error('Yayınlama durumu değiştirilirken bir hata oluştu');
      }

      setArtist((prev) => (prev ? { ...prev, isPublished: !prev.isPublished } : null));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bir hata oluştu');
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
        <div className="bg-red-500/15 border-red-500/15 border-2 text-red-500 px-4 py-3 rounded-xl">
          {error}
        </div>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-10">
          <p className="text-gray-500">Sanatçı bulunamadı.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 ">
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="md:w-1/3 sticky top-8 self-start hidden lg:block">
          <div className="bg-neutral-900 rounded-3xl">
            <div className="relative h-64 w-full mb-4">
              {artist.image ? (
                <Image
                  src={artist.image}
                  alt={artist.name}
                  fill
                  className="object-cover rounded-3xl rounded-b-none"
                />
              ) : (
                <div className="h-full w-full bg-white/5 flex items-center justify-center rounded-3xl rounded-b-none"></div>
              )}
            </div>

            <h1 className="text-2xl font-bold mb-4 text-center pb-4">{artist.name}</h1>
          </div>

          {artist.map && (
            <div className="mb-9 relative">
              {showTurkish ? (
                <h2 className="text-2xl font-semibold mb-2 text-center">Haritalar</h2>
              ) : (
                <h2 className="text-2xl font-semibold mb-2 text-center">Maps</h2>
              )}

              {/* Harita iframe */}

              {Array.isArray(artist.map) ? (
                <div className="space-y-4">
                  {artist.map.map((mapItem, index) => (
                    <div
                      key={index}
                      className="rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-lg group relative"
                    >
                      {showTurkish ? (
                        <div className="absolute bottom-3 left-3 bg-neutral-900 bg-opacity-50 font-medium text-white px-3 py-1.5 text-sm rounded-xl">
                          {mapItem.map_des || `Harita ${index + 1}`}
                        </div>
                      ) : (
                        <div className="absolute bottom-3 left-3 bg-neutral-900 bg-opacity-50 font-medium text-white px-3 py-1.5 text-sm rounded-xl">
                          {mapItem.map_des_en || `Map ${index + 1}`}
                        </div>
                      )}

                      <div className="w-full h-32 group-hover:h-64 transition-all duration-300">
                        <iframe
                          src={mapItem.map}
                          width="100%"
                          height="100%"
                          style={{ border: 0 }}
                          allowFullScreen={false}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          title={mapItem.map_des || `Harita ${index + 1}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border rounded-3xl overflow-hidden relative">
                  {/* Tek harita olduğunda başlık */}
                  <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white px-3 py-1 text-sm rounded-md">
                    {artist.map_des || 'Konum'}
                  </div>
                  {/* Harita iframe */}
                  <div className="w-full h-32 hover:h-64 transition-all duration-300">
                    <iframe
                      src={artist.map}
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen={false}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      title={artist.map_des || 'Konum'}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {artist.source && (
            <div className="mb-9">
              {showTurkish ? (
                <h2 className="text-2xl font-semibold mb-2 text-center">Kaynaklar</h2>
              ) : (
                <h2 className="text-2xl font-semibold mb-2 text-center">Sources</h2>
              )}

              {Array.isArray(artist.source) ? (
                <ul className="flex flex-wrap gap-4">
                  {artist.source.map((src, index) => (
                    <li key={index} className="mt-4">
                      {src.source_des ? (
                        <a
                          href={src.source}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl hover:underline"
                        >
                          {src.source_des}
                        </a>
                      ) : (
                        <a
                          href={src.source}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl hover:underline"
                        >
                          {src.source}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{String(artist.source)}</p>
              )}
            </div>
          )}

          {session?.user && (
            <div className="mb-6 text-sm text-gray-500">
              <p className="flex items-center gap-2 mb-2">
                <UserPen size={20} /> {artist.lastUpdateUser.userName}
              </p>
              <p className="flex items-center gap-2 mb-2">
                <Clock size={20} />{' '}
                {new Date(artist.updatedAt).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}
              </p>
              <p className="flex items-center gap-2 mb-2">
                <Eye size={20} /> {artist.views}
              </p>
            </div>
          )}
        </div>

        {/* MOBİL VERSİYON HEADER */}
        <div className="lg:hidden max-lg:mt-20">
          <div className="relative h-64 w-full">
            {artist.image ? (
              <Image
                src={artist.image}
                alt={artist.name}
                fill
                className="object-cover rounded-3xl rounded-b-none"
              />
            ) : (
              <div className="h-full w-full bg-white/5 flex items-center justify-center rounded-3xl rounded-b-none"></div>
            )}
          </div>
          <div className="flex justify-between items-center bg-neutral-900 rounded-3xl rounded-t-none p-3">
            <h1 className="text-2xl w-full font-bold my-2 text-center">{artist.name}</h1>
          </div>
        </div>

        <div className="lg:w-2/3 ">
          <div className="flex justify-between items-center mb-6 bg-neutral-900 rounded-3xl p-3">
            {showTurkish ? (
              <Link
                href={`/duzenle/sanatci/${artist.id}`}
                className="hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center"
              >
                <Pencil size={18} /> Düzenle
              </Link>
            ) : (
              <Link
                href={`/duzenle/sanatci/${artist.id}`}
                className="hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center"
              >
                <Pencil size={18} /> Edit
              </Link>
            )}
            {showTurkish ? (
              <button
                onClick={() => setShowTurkish(false)}
                className="bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden"
              >
                <Languages size={18} /> English
              </button>
            ) : (
              <button
                onClick={() => setShowTurkish(true)}
                className="bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden"
              >
                <Languages size={18} /> Türkçe
              </button>
            )}
            {showTurkish ? (
              <Link
                href={`/ai`}
                className="ai hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all"
              >
                <Brain size={18} /> Yapay Zeka
              </Link>
            ) : (
              <Link
                href={`/ai`}
                className="ai hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all"
              >
                <Brain size={18} /> AI
              </Link>
            )}
          </div>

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

          {showTurkish ? (
            <div className="mb-8 ">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Hakkında</h2>
                {showTurkish === true && (
                  <button
                    onClick={() => setShowTurkish(false)}
                    className="bg-white/5 px-4 py-3 rounded-xl text-base font-semibold max-sm:flex gap-2 items-center hidden"
                  >
                    <Languages size={18} /> English
                  </button>
                )}

                <div className="">
                  {isReadingAbout ? (
                    <button
                      onClick={() => stopSpeaking('about')}
                      className="bg-red-500/15 text-red-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"
                    >
                      <VolumeX size={18} /> Durdur
                    </button>
                  ) : (
                    <button
                      onClick={() => speak(artist.content_tr, 'about')}
                      className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"
                    >
                      <Volume2 size={18} /> Dinle
                    </button>
                  )}
                </div>
              </div>
              <div
                ref={aboutContentRef}
                className="text-justify text-neutral-200 max-w-none"
                dangerouslySetInnerHTML={{ __html: parsedContentAbout || artist.content_tr }}
              />
            </div>
          ) : (
            <div className="mb-8 ">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">About</h2>
                {showTurkish === false && (
                  <button
                    onClick={() => setShowTurkish(true)}
                    className="bg-white/5 px-4 py-3 rounded-xl text-base font-semibold max-sm:flex gap-2 items-center hidden"
                  >
                    <Languages size={18} /> Türkçe
                  </button>
                )}

                <div>
                  {isReadingAbout ? (
                    <button
                      onClick={() => stopSpeaking('about')}
                      className="bg-red-500/15 text-red-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"
                    >
                      <VolumeX size={18} /> Stop
                    </button>
                  ) : (
                    <button
                      onClick={() => speak(artist.content_en, 'about')}
                      className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"
                    >
                      <Volume2 size={18} /> Listen
                    </button>
                  )}
                </div>
              </div>
              <div
                ref={aboutContentRef}
                className="text-justify text-neutral-200 max-w-none"
                dangerouslySetInnerHTML={{ __html: parsedContentAbout || artist.content_en }}
              />
            </div>
          )}

          {showTurkish ? (
            <div className="mb-8 ">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Edebi Kişiliği</h2>
                <div>
                  {isReadingLiterary ? (
                    <button
                      onClick={() => stopSpeaking('literary')}
                      className="bg-red-500/15 text-red-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"
                    >
                      <VolumeX size={18} /> Durdur
                    </button>
                  ) : (
                    <button
                      onClick={() => speak(artist.content_edb, 'literary')}
                      className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"
                    >
                      <Volume2 size={18} /> Dinle
                    </button>
                  )}
                </div>
              </div>
              <div
                ref={literaryContentRef}
                className="text-justify text-neutral-200 max-w-none"
                dangerouslySetInnerHTML={{ __html: parsedContentLiterary || artist.content_edb }}
              />
            </div>
          ) : (
            <div className="mb-8 ">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Literary personality</h2>
                <div>
                  {isReadingLiterary ? (
                    <button
                      onClick={() => stopSpeaking('literary')}
                      className="bg-red-500/15 text-red-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"
                    >
                      <VolumeX size={18} /> Stop
                    </button>
                  ) : (
                    <button
                      onClick={() => speak(artist.content_edb_en, 'literary')}
                      className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"
                    >
                      <Volume2 size={18} /> Listen
                    </button>
                  )}
                </div>
              </div>
              <div
                ref={literaryContentRef}
                className="text-justify text-neutral-200 max-w-none"
                dangerouslySetInnerHTML={{ __html: parsedContentLiterary || artist.content_edb_en }}
              />
            </div>
          )}

          {artist.books && artist.books.length > 0 && (
            <div className="mb-8">
              {showTurkish ? (
                <h2 className="text-2xl font-bold mb-4">Eserleri</h2>
              ) : (
                <h2 className="text-2xl font-bold mb-4">Books</h2>
              )}

              <ul className="hidden flex-wrap gap-6 justify-between 2xl:flex">
                {artist.books.slice(0, 3).map((book) => (
                  <Link key={book.id} href={`/eser/${book.id}`}>
                    <li className="bg-neutral-900 p-3 rounded-3xl flex flex-col">
                      {book.image ? (
                        <img
                          src={book.image}
                          className="bg-white/5 w-[282px] h-[350px] relative rounded-xl"
                        ></img>
                      ) : (
                        <span className="bg-white/5 w-[282px] h-[350px] relative rounded-xl"></span>
                      )}
                      <div className="px-1">
                        <h3 className="mt-4 mb-1 text-white font-medium text-xl">{book.name}</h3>
                        <p className="text-base text-justify text-neutral-400">{artist.name}</p>
                      </div>
                    </li>
                  </Link>
                ))}
              </ul>

              <ul className="hidden flex-wrap gap-6 justify-between max-2xl:flex">
                {artist.books.slice(0, 2).map((book) => (
                  <Link key={book.id} href={`/eser/${book.id}`} className="max-sm:w-full">
                    <li className="bg-neutral-900 p-3 rounded-3xl flex flex-col max-sm:w-full">
                      {book.image ? (
                        <img
                          src={book.image}
                          className="bg-white/5 w-[282px] h-[350px] max-md:w-[265px] max-sm:w-full relative rounded-xl"
                        ></img>
                      ) : (
                        <span className="bg-white/5 w-[282px] h-[350px] max-md:w-[265px] max-sm:w-full relative rounded-xl"></span>
                      )}
                      <div className="px-1">
                        <h3 className="mt-4 mb-1 text-white font-medium text-xl">{book.name}</h3>
                        <p className="text-base text-justify text-neutral-400">{artist.name}</p>
                      </div>
                    </li>
                  </Link>
                ))}
              </ul>
              {artist.books.length > 2 && (
                <div className="mt-4 w-full">
                  <Link href={`/eserler`} className="text-blue-500 text-center text-sm">
                    <p>Tüm kitapları gör ({artist.books.length})</p>
                  </Link>
                </div>
              )}
            </div>
          )}

          {artist.map && (
            <div className="mb-9 relative hidden max-lg:block">
              {showTurkish ? (
                <h2 className="text-2xl font-bold mb-4">Haritalar</h2>
              ) : (
                <h2 className="text-2xl font-bold mb-4">Maps</h2>
              )}

              {/* Harita iframe */}

              {Array.isArray(artist.map) ? (
                <div className="space-y-6 4hidden max-lg:block">
                  {artist.map.map((mapItem, index) => (
                    <div
                      key={index}
                      className="rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-lg group relative"
                    >
                      {showTurkish ? (
                        <div className="absolute bottom-3 left-3 bg-neutral-900 bg-opacity-50 font-medium text-white px-3 py-1.5 text-sm rounded-xl">
                          {mapItem.map_des || `Harita ${index + 1}`}
                        </div>
                      ) : (
                        <div className="absolute bottom-3 left-3 bg-neutral-900 bg-opacity-50 font-medium text-white px-3 py-1.5 text-sm rounded-xl">
                          {mapItem.map_des_en || `Map ${index + 1}`}
                        </div>
                      )}

                      <div className="w-full h-32 group-hover:h-64 transition-all duration-300">
                        <iframe
                          src={mapItem.map}
                          width="100%"
                          height="100%"
                          style={{ border: 0 }}
                          allowFullScreen={false}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          title={mapItem.map_des || `Harita ${index + 1}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border rounded-3xl overflow-hidden relative">
                  {/* Tek harita olduğunda başlık */}
                  <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white px-3 py-1 text-sm rounded-md">
                    {artist.map_des || 'Konum'}
                  </div>
                  {/* Harita iframe */}
                  <div className="w-full h-32 hover:h-64 transition-all duration-300">
                    <iframe
                      src={artist.map}
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen={false}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      title={artist.map_des || 'Konum'}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="mb-8">
            {showTurkish ? (
              <h2 className="text-2xl font-bold mb-4">Galeri</h2>
            ) : (
              <h2 className="text-2xl font-bold mb-4">Gallery</h2>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {artist.gallery && artist.gallery.length > 0 ? (
                artist.gallery.map((img, index) => (
                  <div key={index} className="relative h-64 w-full">
                    <Image
                      src={img}
                      alt={`${artist.name} - ${index + 1}`}
                      fill
                      className="object-cover rounded-3xl hover:scale-150 hover:z-50 transition-all"
                    />
                  </div>
                ))
              ) : (
                <p className="text-gray-500">Galeri boş.</p>
              )}
            </div>
          </div>

          {artist.source && (
            <div className="mb-8 hidden max-lg:block">
              {showTurkish ? (
                <h2 className="text-2xl font-bold mb-4">Kaynaklar</h2>
              ) : (
                <h2 className="text-2xl font-bold mb-4">Sources</h2>
              )}

              {Array.isArray(artist.source) ? (
                <ul className="flex flex-wrap justify-between gap-4">
                  {artist.source.map((src, index) => (
                    <li key={index} className="mt-4">
                      {src.source_des ? (
                        <a
                          href={src.source}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl hover:underline"
                        >
                          {src.source_des}
                        </a>
                      ) : (
                        <a
                          href={src.source}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl hover:underline"
                        >
                          {src.source}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{String(artist.source)}</p>
              )}
            </div>
          )}

          {session?.user && (
            <div className="mb-6 hidden gap-4 text-sm text-gray-500 max-lg:flex">
              <p className="flex items-center gap-2 mb-2">
                <UserPen size={20} /> {artist.lastUpdateUser.userName}
              </p>
              <p className="flex items-center gap-2 mb-2">
                <Clock size={20} />{' '}
                {new Date(artist.updatedAt).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}
              </p>
              <p className="flex items-center gap-2 mb-2">
                <Eye size={20} /> {artist.views}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}