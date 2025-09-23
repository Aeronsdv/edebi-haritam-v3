'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Brain, Clock, Eye, Pencil, UserPen, VolumeX, Volume2, Languages, CircleAlert } from 'lucide-react';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';
import { useToast } from '@/components/ui/use-toast';
import dynamic from 'next/dynamic';
import { MarkerCategory } from '@prisma/client';
import L from 'leaflet';
import { useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';

// Dynamic imports for map components
const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
);

const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
);

const Marker = dynamic(
  () => import('react-leaflet').then((mod) => mod.Marker),
  { ssr: false }
);

const Popup = dynamic(
  () => import('react-leaflet').then((mod) => mod.Popup),
  { ssr: false }
);

// Map bounds helper component
function MapBounds({ markers }: { markers: MarkerData[] }) {
  const map = useMap();
  
  useEffect(() => {
    if (markers.length > 0) {
      const bounds = L.latLngBounds(markers.map(marker => [marker.lat, marker.lng]));
      map.fitBounds(bounds);
    }
  }, [markers, map]);

  return null;
}

// Kategori simgeleri
const getCategoryIcon = (category: MarkerCategory) => {
  const iconSize: [number, number] = [25, 25];
  
  const iconMap: Record<MarkerCategory, L.Icon> = {
    [MarkerCategory.LIVING_PLACE]: L.icon({
      iconUrl: '/icons/home.svg',
      iconSize: iconSize,
    }),
    [MarkerCategory.EDUCATION_RECEIVED]: L.icon({
      iconUrl: '/icons/student.svg',
      iconSize: iconSize,
    }),
    [MarkerCategory.WORKING_PLACE]: L.icon({
      iconUrl: '/icons/briefcase.svg',
      iconSize: iconSize,
    }),
    [MarkerCategory.EDUCATION_GIVEN]: L.icon({
      iconUrl: '/icons/teacher.svg',
      iconSize: iconSize,
    }),
    [MarkerCategory.BURIAL_PLACE]: L.icon({
      iconUrl: '/icons/tombstone.svg',
      iconSize: iconSize,
    }),
  };

  return iconMap[category] || iconMap[MarkerCategory.LIVING_PLACE];
};

interface MapLocation {
  lat: number;
  lng: number;
  title: string;
  description: string;
  date?: string;
  category: MarkerCategory;
}

interface MarkerData {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
  artistId: string;
}

interface Artist {
  id: string;
  name: string;
  image: string;
  gallery: string[];
  content_tr: string;
  content_en: string;
  content_edb: string;
  content_edb_en: string;
  map: MapLocation[];
  markers?: MarkerData[];
  source: Array<{source: string; source_des?: string}> | string;
  isPublished: boolean;
  lastUpdateUser: {
    userId: string;
    userName: string;
  };
  books?: Book[];
  updatedAt: string;
  views: number;
}

interface Book {
  id: string;
  name: string;
  image?: string;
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
  const [, setCurrentSentence] = useState<string>('');
  const [parsedContentAbout, setParsedContentAbout] = useState<string>('');
  const [parsedContentLiterary, setParsedContentLiterary] = useState<string>('');
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const { data: session } = useSession();
  const params = useParams();
  const artistId = params.id as string;
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const aboutContentRef = useRef<HTMLDivElement>(null);
  const literaryContentRef = useRef<HTMLDivElement>(null);
  const { incrementArtistView } = useViewIncrement();
  const { toast } = useToast();

  // Vurgulanan metni görünür yapacak scroll fonksiyonu
  const scrollToHighlight = (type: 'about' | 'literary') => {
    const contentRef = type === 'about' ? aboutContentRef : literaryContentRef;
    if (!contentRef.current) return;

    const highlightedElement = contentRef.current.querySelector('span[style*="background-color: yellow"]');
    if (highlightedElement) {
      highlightedElement.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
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
    const escapedSentence = sentenceToHighlight
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .trim();
    
    // HTML tagları olmadan cümle eşleşmesi için regex
    const sentenceRegex = new RegExp(`(${escapedSentence})`, 'gi');
    
    // Cümleyi sarı arka planla değiştir, ancak HTML yapısını koru
    return htmlContent.replace(sentenceRegex, '<span class="bg-yellow-500/15 text-yellow-500 py-0.5 px-1.5 rounded-lg">$1</span>');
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
  }, [showTurkish, artist]);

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

  // Sayfa yüklendiğinde görüntülenme sayısını artır
  useEffect(() => {
    const recordView = async () => {
      if (artistId && session?.user) {
        await incrementArtistView(artistId);
      }
    };
    
    recordView();
  }, [artistId, session, incrementArtistView]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);
    setEditError(null);
    
    const formData = new FormData(e.currentTarget);
    
    try {
      const response = await fetch(`/api/artist/${artistId}/edit`, {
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
      setIsEditing(false); // Close edit mode
      
      // Refresh artist data
      const updatedArtist = await fetch(`/api/artist/${artistId}`).then(res => res.json());
      setArtist(updatedArtist);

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
        <label className="block text-2xl font-bold mb-2">Hakkında (Türkçe)</label>
        <textarea 
          name="content_tr" 
          defaultValue={artist?.content_tr || ""}
          className="w-full p-2 px-3 border-2 dark:border-white/5 border-black/5 rounded-3xl h-32 dark:text-neutral-400 text-neutral-500" 
        />
      </div>
      <div>
        <label className="block text-2xl font-bold mb-2">Hakkında (İngilizce)</label>
        <textarea 
          name="content_en" 
          defaultValue={artist?.content_en || ""}
          className="w-full p-2 px-3 border-2 dark:border-white/5 border-black/5 rounded-3xl h-32 dark:text-neutral-400 text-neutral-500" 
        />
      </div>
      <div>
        <label className="block text-2xl font-bold mb-2">Edebi Kişiliği (Türkçe)</label>
        <textarea 
          name="content_edb" 
          defaultValue={artist?.content_edb || ""}
          className="w-full p-2 px-3 border-2 dark:border-white/5 border-black/5 rounded-3xl h-32 dark:text-neutral-400 text-neutral-500" 
        />
      </div>
      <div>
        <label className="block text-2xl font-bold mb-2">Edebi Kişiliği (İngilizce)</label>
        <textarea 
          name="content_edb_en" 
          defaultValue={artist?.content_edb_en || ""}
          className="w-full p-2 px-3 border-2 dark:border-white/5 border-black/5 rounded-3xl h-32 dark:text-neutral-400 text-neutral-500" 
        />
      </div>
      <div>
        <label className="block text-2xl font-bold mb-2">Kullanıcı Notları</label>
        <textarea 
          name="userNotes" 
          className="w-full p-2 px-3 border-2 dark:border-white/5 border-black/5 rounded-3xl h-24 dark:text-neutral-400 text-neutral-500" 
          placeholder="Yaptığınız değişiklikler hakkında notlar..."
        />
      </div>
      <div className="flex justify-end gap-4">
        <button 
          type="button"
          onClick={() => setIsEditing(false)}
          className="bg-neutral-800 text-white px-4 py-3 font-medium rounded-xl hover:bg-neutral-600"
          disabled={isSubmitting}
        >
          İptal
        </button>
        <button 
          type="submit"
          className="bg-blue-500 text-white px-4 py-3 font-medium rounded-xl hover:bg-blue-600"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
        </button>
      </div>
      {editError && (
        <div className="mt-4 p-3 bg-red-500/15 text-red-500 rounded-xl">
          {editError}
        </div>
      )}
    </form>
  );

  // Skeleton loader components
  const SidebarSkeleton = () => (
    <div className="md:w-1/3 sticky top-8 self-start hidden lg:block animate-pulse">
      <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl mb-9'>
        <div className="h-64 w-full mb-4 bg-black/5 dark:bg-white/5 rounded-3xl rounded-b-none"></div>
        <div className="h-8 bg-black/5 dark:bg-white/5 rounded-md mb-4 mx-4"></div>
      </div>
      
      <div className="mb-9 relative">
        <div className="h-6 bg-black/20 dark:bg-white/20 rounded-md mb-2 text-center"></div>
        <div className="rounded-3xl overflow-hidden h-64 bg-black/10 dark:bg-white/10"></div>
      </div>

      <div className="mb-9">
        <div className="h-6 bg-black/20 dark:bg-white/20 rounded-md mb-2 text-center"></div>
        <div className="space-y-2">
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md"></div>
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-3/4"></div>
        </div>
      </div>
    </div>
  );

  const MobileHeaderSkeleton = () => (
    <div className="lg:hidden animate-pulse">
      <div className="h-64 w-full bg-black/5 dark:bg-white/5 rounded-3xl rounded-b-none"></div>
      <div className="flex justify-between items-center dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 border-t-0 rounded-3xl rounded-t-none p-3">          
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

      {[1, 2, 3].map((section) => (
        <div key={section} className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <div className="h-8 bg-black/20 dark:bg-white/5 rounded-md w-1/4"></div>
            <div className="h-8 bg-black/20 dark:bg-white/5 rounded-md w-16"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md"></div>
            <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md"></div>
            <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-4/5"></div>
            <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-3/5"></div>
          </div>
        </div>
      ))}

      <div className="mb-8">
        <div className="h-8 bg-black/20 dark:bg-white/20 rounded-md mb-4 w-1/4"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-32 bg-black/10 dark:bg-white/10 rounded-xl"></div>
          ))}
        </div>
      </div>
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
        <div className="bg-red-500/15 border-2 border-red-500/15 text-red-500 px-4 py-3 rounded-xl text-medium flex items-center gap-1">
          <CircleAlert size={20} />
          {error}
        </div>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="container mx-auto px-5 py-6">
        <div className="text-center py-10">
          <p className="dark:text-neutral-400 text-neutral-500">Sanatçı bulunamadı.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-5 py-6 ">
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="md:w-1/3 sticky top-8 self-start hidden lg:block">
          <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl mb-9'>
            <div className="relative h-64 w-full mb-4">
              {artist.image ? (
                <Image
                  src={artist.image}
                  alt={artist.name}
                  fill
                  className="object-cover rounded-3xl rounded-b-none"
                  priority={true}
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
                />
              ) : (
                <div className="h-full w-full dark:bg-white/5 bg-black/5 flex items-center justify-center rounded-3xl rounded-b-none">
                  
                </div>
              )}
            </div>
            
            <h1 className="text-2xl font-bold mb-4 text-center ">{artist.name}</h1>
          </div>
          {artist.markers && artist.markers.length > 0 && (
            <div className="mb-9 relative">
              {showTurkish ? (
                <h2 className="text-2xl font-semibold mb-2 text-center">Konumlar</h2>
              ) : (
                <h2 className="text-2xl font-semibold mb-2 text-center">Locations</h2>
              )}
              
                {/* Harita iframe */}              
                <div className="rounded-3xl overflow-hidden ">
                <MapContainer
                  center={artist.markers.length > 0 ? [artist.markers[0].lat, artist.markers[0].lng] : [41.1, 29]}
                  zoom={10}
                  className="w-full h-64"
                >
                  
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  
                  {artist.markers.map((marker, index) => (
                    <Marker 
                      key={marker.id || index} 
                      position={[marker.lat, marker.lng]}
                      icon={getCategoryIcon(marker.category)}
                    >
                      <Popup>
                        <div>
                          <h4 className="font-medium mb-1">{marker.title}</h4>
                          <p className="text-sm text-gray-600 mb-2">{marker.description}</p>
                          {showTurkish ? (
                            <div className="text-xs text-gray-500">
                              {marker.category === MarkerCategory.LIVING_PLACE && "Yaşadığı Yer"}
                              {marker.category === MarkerCategory.BURIAL_PLACE && "Mezar Yeri"}
                              {marker.category === MarkerCategory.WORKING_PLACE && "Çalıştığı Yer"}
                              {marker.category === MarkerCategory.EDUCATION_RECEIVED && "Eğitim Aldığı Yer"}
                              {marker.category === MarkerCategory.EDUCATION_GIVEN && "Eğitim Verdiği Yer"}
                            </div>
                          ) : (
                            <div className="text-xs text-gray-500">
                              {marker.category === MarkerCategory.LIVING_PLACE && "Living Place"}
                              {marker.category === MarkerCategory.BURIAL_PLACE && "Burial Place"}
                              {marker.category === MarkerCategory.WORKING_PLACE && "Working Place"}
                              {marker.category === MarkerCategory.EDUCATION_RECEIVED && "Education Received"}
                              {marker.category === MarkerCategory.EDUCATION_GIVEN && "Education Given"}
                            </div>
                          )}
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                  <MapBounds markers={artist.markers} />
                </MapContainer>
              </div>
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
                        <a href={src.source} target="_blank" rel="noopener noreferrer" className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl hover:underline">
                          {src.source_des}
                        </a>
                      ) : (
                        <a href={src.source} target="_blank" rel="noopener noreferrer" className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl hover:underline">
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
              <p className='flex items-center gap-2 mb-2'><UserPen size={20} /> {artist.lastUpdateUser.userName}</p>
              <p className='flex items-center gap-2 mb-2'><Clock size={20} /> {new Date(artist.updatedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</p>
              <p className='flex items-center gap-2 mb-2'><Eye size={20} /> {artist.views}</p>
            </div>
          )}
        </div>

        {/* MOBİL VERSİYON HEADER */}
        <div className="lg:hidden">
          <div className="relative h-64 w-full">
            {artist.image ? (
              <Image
                src={artist.image}
                alt={artist.name}
                fill
                className="object-cover rounded-3xl rounded-b-none"
                priority={true}
                placeholder="blur"
                blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
              />
            ) : (
              <div className="h-full w-full dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 border-b-0 flex items-center justify-center rounded-3xl rounded-b-none">
                
              </div>
            )}
          </div>
          <div className="flex justify-between items-center dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 border-t-0 rounded-3xl rounded-t-none p-3">          
            <h1 className="text-2xl w-full font-bold my-2 text-center">{artist.name}</h1>
          </div>
        </div>    

        {/* MAİN */}
        <div className="lg:w-2/3 ">          
          <div className='flex justify-between items-center mb-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-3'>  
            {showTurkish ? (
              <button 
                onClick={() => setIsEditing(!isEditing)} 
                className={`${isEditing ? 'bg-blue-500/15 text-blue-500' : 'hover:dark:bg-white/5 bg-black/5'} px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 transition-all items-center`}
              >
                <Pencil size={18} /> {isEditing ? 'İptal' : 'Düzenle'}
              </button>
            ) : (
              <button 
                onClick={() => setIsEditing(!isEditing)} 
                className={`${isEditing ? 'bg-blue-500/15 text-blue-500' : 'hover:dark:bg-white/5 bg-black/5'} px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center`}
              >
                <Pencil size={18} /> {isEditing ? 'Close Edit' : 'Edit'}
              </button>
            )}
            {showTurkish ? (
              <button onClick={() => setShowTurkish(false)} className="dark:bg-white/5 bg-black/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden"><Languages size={18} /> English</button>
            ) : (
              <button onClick={() => setShowTurkish(true)} className="dark:bg-white/5 bg-black/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden"><Languages size={18} /> Türkçe</button>
            )}
            {showTurkish ? (
              <Link href={`/ai`} className="ai hover:dark:bg-white/5 bg-black/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all"><Brain size={18} /> Yapay Zeka</Link>
            ) : (
              <Link href={`/ai`} className="ai hover:dark:bg-white/5 bg-black/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all"><Brain size={18} /> AI</Link>
            )}
          </div>

          {isEditing ? (
            <div className="mb-8">
              <EditForm />
            </div>
          ) : showTurkish ? (
            <div className="mb-8 ">
              <div className='flex justify-between items-center mb-4'>
                <h2 className="text-2xl font-bold">Hakkında</h2>
                {showTurkish === true && (
                  <button onClick={() => setShowTurkish(false)} className="dark:bg-white/5 bg-black/5 px-4 py-3 rounded-xl text-base font-semibold max-sm:flex gap-2 items-center hidden"><Languages size={18} /> English</button>
                )}

                <div className="">
                  {isReadingAbout ? (
                    <button onClick={() => stopSpeaking('about')} className="bg-red-500/15 text-red-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"><VolumeX size={18} /> Durdur</button>
                  ) : (
                    <button onClick={() => speak(artist.content_tr, 'about')} className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"><Volume2 size={18} /> Dinle</button>
                  )}
                </div>
              </div>
              <div 
                ref={aboutContentRef}
                className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none" 
                dangerouslySetInnerHTML={{ __html: parsedContentAbout || artist.content_tr }} 
              />
            </div>
          ) : (
            <div className="mb-8 ">
              <div className='flex justify-between items-center mb-4'>
                <h2 className="text-2xl font-bold">About</h2>
                {showTurkish === false && (
                  <button onClick={() => setShowTurkish(true)} className="dark:bg-white/5 bg-black/5 px-4 py-3 rounded-xl text-base font-semibold max-sm:flex gap-2 items-center hidden"><Languages size={18} /> Türkçe</button>
                )}

                <div>
                  {isReadingAbout ? (
                    <button onClick={() => stopSpeaking('about')} className="bg-red-500/15 text-red-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"><VolumeX size={18} /> Stop</button>
                  ) : (
                    <button onClick={() => speak(artist.content_en, 'about')} className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"><Volume2 size={18} /> Listen</button>
                  )}
                </div>
              </div>
              <div 
                ref={aboutContentRef}
                className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none" 
                dangerouslySetInnerHTML={{ __html: parsedContentAbout || artist.content_en }} 
              />
            </div>
          )}
            {!isEditing && (showTurkish ? (
            <div className="mb-8 ">
              <div className='flex justify-between items-center mb-4'>
                <h2 className="text-2xl font-bold">Edebi Kişiliği</h2>
                <div>
                  {isReadingLiterary ? (
                    <button onClick={() => stopSpeaking('literary')} className="bg-red-500/15 text-red-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"><VolumeX size={18} /> Durdur</button>
                  ) : (
                    <button onClick={() => speak(artist.content_edb, 'literary')} className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"><Volume2 size={18} /> Dinle</button>
                  )}
                </div>
              </div>
              <div 
                ref={literaryContentRef}
                className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none" 
                dangerouslySetInnerHTML={{ __html: parsedContentLiterary || artist.content_edb }} 
              />
            </div>
          ) : (
            <div className="mb-8 ">
              <div className='flex justify-between items-center mb-4'>
                <h2 className="text-2xl font-bold">Literary personality</h2>
                <div>
                  {isReadingLiterary ? (
                    <button onClick={() => stopSpeaking('literary')} className="bg-red-500/15 text-red-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"><VolumeX size={18} /> Stop</button>
                  ) : (
                    <button onClick={() => speak(artist.content_edb_en, 'literary')} className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center"><Volume2 size={18} /> Listen</button>
                  )}
                </div>
              </div>
              <div 
                ref={literaryContentRef}
                className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none" 
                dangerouslySetInnerHTML={{ __html: parsedContentLiterary || artist.content_edb_en }} 
              />
            </div>
          ))}
          
          {artist.books && artist.books.length > 0 && (
            <div className="mb-8">
              {showTurkish ? (
                <h2 className="text-2xl font-bold mb-4">Eserleri</h2>
              ) : (
                <h2 className="text-2xl font-bold mb-4">Books</h2>
              )}

              <ul className="hidden flex-wrap gap-6 justify-between 2xl:flex">
                {artist.books.slice(0, 3).map(book => (
                  <Link key={book.id} href={`/eser/${book.id}`}>
                    <li className="dark:bg-white/5 bg-black/5 p-3 border-2 dark:border-white/5 border-black/5 rounded-3xl flex flex-col">
                      {book.image ? (
                        <Image width={150} height={250} src={book.image} className="dark:bg-white/5 bg-black/5 w-[282px] h-[350px] relative rounded-xl" alt={book.name}></Image>
                      ) : (
                        <span className="dark:bg-white/5 bg-black/5 w-[282px] h-[350px] relative rounded-xl"></span>
                      )}
                      <div className="px-1">
                        <h3 className="mt-4 mb-1 dark:text-white text-neutral-900 font-medium text-xl">{book.name}</h3>
                        <p className="text-base text-justify dark:text-neutral-400 text-neutral-500">{artist.name}</p>
                      </div>
                    </li> 
                  </Link>
                ))}
              </ul>

              <ul className="hidden flex-wrap gap-6 justify-between max-2xl:flex">
                {artist.books.slice(0, 2).map(book => (
                  <Link key={book.id} href={`/eser/${book.id}`} className='max-sm:w-full'>
                    <li className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl flex flex-col max-sm:w-full">
                      {book.image ? (
                        <Image width={150} height={250} src={book.image} className="dark:bg-white/5 bg-black/5 w-[282px] h-[350px] max-md:w-[265px] max-sm:w-full relative rounded-xl" alt={book.name}></Image>
                      ) : (
                        <span className="dark:bg-white/5 bg-black/5 w-[282px] h-[350px] max-md:w-[265px] max-sm:w-full relative rounded-xl"></span>
                      )}
                      <div className="px-1">
                        <h3 className="mt-4 mb-1 dark:text-white text-neutral-900 font-medium text-xl">{book.name}</h3>
                        <p className="text-base text-justify dark:text-neutral-400 text-neutral-500">{artist.name}</p>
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

        {artist.markers && artist.markers.length > 0 && (
            <div className="mb-9 relative hidden max-lg:block">
              {showTurkish ? (
                <h2 className="text-2xl font-bold mb-4">Konumlar</h2>
              ) : (
                <h2 className="text-2xl font-bold mb-4">Locations</h2>
              )}
              
              <div className="rounded-3xl overflow-hidden">
                <MapContainer
                  center={artist.markers.length > 0 ? [artist.markers[0].lat, artist.markers[0].lng] : [39.9334, 32.8597]}
                  zoom={10}
                  className="w-full h-[400px] z-0"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {artist.markers.map((marker, index) => (
                    <Marker 
                      key={marker.id || index} 
                      position={[marker.lat, marker.lng]}
                      icon={getCategoryIcon(marker.category)}
                    >
                      <Popup>
                        <div>
                          <h4 className="font-medium mb-1">{marker.title}</h4>
                          <p className="text-sm text-gray-600 mb-2">{marker.description}</p>
                          {showTurkish ? (
                            <div className="text-xs text-gray-500">
                              {marker.category === MarkerCategory.LIVING_PLACE && "Yaşadığı Yer"}
                              {marker.category === MarkerCategory.BURIAL_PLACE && "Mezar Yeri"}
                              {marker.category === MarkerCategory.WORKING_PLACE && "Çalıştığı Yer"}
                              {marker.category === MarkerCategory.EDUCATION_RECEIVED && "Eğitim Aldığı Yer"}
                              {marker.category === MarkerCategory.EDUCATION_GIVEN && "Eğitim Verdiği Yer"}
                            </div>
                          ) : (
                            <div className="text-xs text-gray-500">
                              {marker.category === MarkerCategory.LIVING_PLACE && "Living Place"}
                              {marker.category === MarkerCategory.BURIAL_PLACE && "Burial Place"}
                              {marker.category === MarkerCategory.WORKING_PLACE && "Working Place"}
                              {marker.category === MarkerCategory.EDUCATION_RECEIVED && "Education Received"}
                              {marker.category === MarkerCategory.EDUCATION_GIVEN && "Education Given"}
                            </div>
                          )}
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                  <MapBounds markers={artist.markers} />
                </MapContainer>
              </div>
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
                      priority={false}
                      loading="lazy"
                      placeholder="blur"
                      blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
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
                        <a href={src.source} target="_blank" rel="noopener noreferrer" className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl hover:underline">
                          {src.source_des}
                        </a>
                      ) : (
                        <a href={src.source} target="_blank" rel="noopener noreferrer" className="bg-blue-500/15 text-blue-500 font-semibold px-4 py-3 rounded-xl hover:underline">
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
            <div className="mb-6 hidden gap-4 text-sm dark:text-neutral-400 text-neutral-500 max-lg:flex">
              <p className='flex items-center gap-2 mb-2'><UserPen size={20} /> {artist.lastUpdateUser.userName}</p>
              <p className='flex items-center gap-2 mb-2'><Clock size={20} /> {new Date(artist.updatedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</p>
              <p className='flex items-center gap-2 mb-2'><Eye size={20} /> {artist.views}</p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}