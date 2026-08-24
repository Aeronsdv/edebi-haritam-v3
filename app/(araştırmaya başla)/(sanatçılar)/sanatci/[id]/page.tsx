'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Brain, Clock, Eye, Pencil, UserPen, VolumeX, Volume2, Languages, CircleAlert, Loader2, ChevronRight, X, Sparkles } from 'lucide-react';
import aiGif from '@/public/ai.gif';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';
import { useToast } from '@/components/ui/use-toast';
import { RecommendedSimilarContent } from '@/components/RecommendedSimilarContent';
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

const Tooltip = dynamic(
  () => import('react-leaflet').then((mod) => mod.Tooltip),
  { ssr: false }
);

const MarkdownPreview = dynamic(
  () => import('@uiw/react-markdown-preview').then((mod) => mod.default),
  { ssr: false }
);

const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);

// Map bounds helper component
function MapBounds({ markers }: { markers: MarkerData[] }) {
  const map = useMap();

  useEffect(() => {
    if (markers && markers.length > 0) {
      const bounds = L.latLngBounds(markers.map(marker => [marker.lat, marker.lng]));
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [markers, map]);

  return null;
}

// Kategori simgeleri
const categoryIcons: Record<MarkerCategory, L.Icon> = {
  [MarkerCategory.LIVING_PLACE]: L.icon({
    iconUrl: '/icons/home.svg',
    iconSize: [30, 30],
  }),
  [MarkerCategory.BURIAL_PLACE]: L.icon({
    iconUrl: '/icons/tombstone.svg',
    iconSize: [30, 30],
  }),
  [MarkerCategory.WORKING_PLACE]: L.icon({
    iconUrl: '/icons/briefcase.svg',
    iconSize: [30, 30],
  }),
  [MarkerCategory.EDUCATION_RECEIVED]: L.icon({
    iconUrl: '/icons/student.svg',
    iconSize: [30, 30],
  }),
  [MarkerCategory.EDUCATION_GIVEN]: L.icon({
    iconUrl: '/icons/teacher.svg',
    iconSize: [30, 30],
  }),
};

const categoryLabels: Record<string, string> = {
  LIVING_PLACE: 'Yaşadığı Yer',
  BURIAL_PLACE: 'Defnedildiği Yer',
  WORKING_PLACE: 'Çalıştığı Yer',
  EDUCATION_RECEIVED: 'Eğitim Aldığı Yer',
  EDUCATION_GIVEN: 'Eğitim Verdiği Yer',
};

const categoryLabelsEn: Record<string, string> = {
  LIVING_PLACE: 'Living Place',
  BURIAL_PLACE: 'Burial Place',
  WORKING_PLACE: 'Working Place',
  EDUCATION_RECEIVED: 'Education Received',
  EDUCATION_GIVEN: 'Education Given',
};

const categoryBadgeStyles: Record<string, string> = {
  LIVING_PLACE: 'dark:bg-blue-500/20 bg-blue-100 dark:text-blue-300 text-blue-700 dark:border-blue-500/30 border-blue-200',
  BURIAL_PLACE: 'dark:bg-neutral-500/20 bg-neutral-200 dark:text-neutral-300 text-neutral-700 dark:border-neutral-500/30 border-neutral-300',
  WORKING_PLACE: 'dark:bg-emerald-500/20 bg-emerald-100 dark:text-emerald-300 text-emerald-700 dark:border-emerald-500/30 border-emerald-200',
  EDUCATION_RECEIVED: 'dark:bg-purple-500/20 bg-purple-100 dark:text-purple-300 text-purple-700 dark:border-purple-500/30 border-purple-200',
  EDUCATION_GIVEN: 'dark:bg-amber-500/20 bg-amber-100 dark:text-amber-300 text-amber-700 dark:border-amber-500/30 border-amber-200',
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
  image?: string;
  artistId?: string;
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
  source: Array<{ source: string; source_des?: string }> | string;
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
  const [editContentTr, setEditContentTr] = useState('');
  const [editContentEn, setEditContentEn] = useState('');
  const [editContentEdb, setEditContentEdb] = useState('');
  const [editContentEdbEn, setEditContentEdbEn] = useState('');
  const [aiExploreLoading, setAiExploreLoading] = useState(false);
  const [aiExploreResult, setAiExploreResult] = useState<string | null>(null);
  const [aiExploreError, setAiExploreError] = useState<string | null>(null);
  const { data: session } = useSession();
  const params = useParams();
  const artistId = params.id as string;
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const aboutContentRef = useRef<HTMLDivElement>(null);
  const literaryContentRef = useRef<HTMLDivElement>(null);
  const { incrementArtistView, incrementMarkerView } = useViewIncrement();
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
    return htmlContent.replace(sentenceRegex, '<span class="dark:bg-yellow-500/20 dark:text-yellow-400 bg-yellow-100 text-yellow-700 py-0.5 px-1.5 rounded-lg">$1</span>');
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
        utteranceRef.current.pitch = 0.9;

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
        setEditContentTr(data.content_tr || '');
        setEditContentEn(data.content_en || '');
        setEditContentEdb(data.content_edb || '');
        setEditContentEdbEn(data.content_edb_en || '');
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
      if (artistId) {
        await incrementArtistView(artistId);
      }
    };

    recordView();
  }, [artistId, incrementArtistView]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);
    setEditError(null);

    const formData = new FormData(e.currentTarget);
    formData.set('content_tr', editContentTr);
    formData.set('content_en', editContentEn);
    formData.set('content_edb', editContentEdb);
    formData.set('content_edb_en', editContentEdbEn);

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
      setEditContentTr(updatedArtist.content_tr || '');
      setEditContentEn(updatedArtist.content_en || '');
      setEditContentEdb(updatedArtist.content_edb || '');
      setEditContentEdbEn(updatedArtist.content_edb_en || '');

    } catch (error) {
      console.error("Hata:", error);
      setEditError("Bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // AI Explore function
  const handleAiExplore = async () => {
    if (aiExploreLoading || !artist) return;
    
    setAiExploreLoading(true);
    setAiExploreError(null);
    setAiExploreResult(null);

    try {
      const response = await fetch('/api/ai/explore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          artistName: artist.name,
          artistContent: artist.content_tr,
          artistContentEdb: artist.content_edb,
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

  // Edit form JSX is inlined directly to avoid re-mount on state change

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
        <div className="dark:bg-red-500/20 bg-red-100 border-2 dark:border-red-500/20 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-medium flex items-center gap-1">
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
          <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl mb-9 overflow-hidden'>
            <div className="relative h-64 w-full">
              {artist.image ? (
                <Image
                  src={artist.image}
                  alt={artist.name}
                  fill
                  className="object-cover"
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
                <h1 className="text-2xl font-bold text-white drop-shadow-lg">{artist.name}</h1>
              </div>
            </div>
          </div>
          {artist.markers && artist.markers.length > 0 && (
            <div className="mb-9 relative">
              {showTurkish ? (
                <h2 className="text-2xl font-semibold mb-2 text-center">Konumlar</h2>
              ) : (
                <h2 className="text-2xl font-semibold mb-2 text-center">Locations</h2>
              )}

              {/* Harita iframe */}
              <div className="rounded-3xl overflow-hidden">
                <MapContainer
                  center={artist.markers.length > 0 ? [artist.markers[0].lat, artist.markers[0].lng] : [41.1, 29]}
                  zoom={10}
                  className="w-full h-64 z-0 rounded-3xl"
                  preferCanvas={true}
                  zoomControl={true}
                  scrollWheelZoom={true}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkısıyla Edebi Haritam tarafından hazırlandı.'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    maxZoom={18}
                    tileSize={256}
                    updateWhenIdle={false}
                    updateWhenZooming={false}
                    keepBuffer={2}
                  />

                  {artist.markers.map((marker, index) => (
                    <Marker
                      key={marker.id || index}
                      position={[marker.lat, marker.lng]}
                      icon={categoryIcons[marker.category] || categoryIcons[MarkerCategory.LIVING_PLACE]}
                      eventHandlers={{
                        click: () => {
                          if (marker.id) incrementMarkerView(marker.id);
                        },
                      }}
                    >
                      <Tooltip permanent direction="bottom" offset={[0, 10]} className="leaflet-marker-label">
                        {marker.title}
                      </Tooltip>
                      <Popup>
                        <div className="w-[270px] font-sans overflow-hidden">
                          {/* Visual Header Image if exists */}
                          {marker.image ? (
                            <div className="relative w-full h-32 bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={marker.image}
                                alt={marker.title}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                              <span className={`absolute bottom-2 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border backdrop-blur-md ${categoryBadgeStyles[marker.category] || 'bg-blue-500/20 text-blue-600'}`}>
                                {showTurkish ? (categoryLabels[marker.category] || marker.category) : (categoryLabelsEn[marker.category] || marker.category)}
                              </span>
                            </div>
                          ) : (
                            <div className="pt-3.5 px-3.5 pb-1 flex items-center justify-between">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${categoryBadgeStyles[marker.category] || 'bg-blue-500/20 text-blue-600'}`}>
                                {showTurkish ? (categoryLabels[marker.category] || marker.category) : (categoryLabelsEn[marker.category] || marker.category)}
                              </span>
                            </div>
                          )}

                          {/* Details Section */}
                          <div className="p-3.5 space-y-1.5">
                            <h3 className="text-sm font-bold text-neutral-900 dark:text-white leading-snug tracking-tight">
                              {marker.title}
                            </h3>
                            {marker.description && (
                              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-3">
                                {marker.description}
                              </p>
                            )}
                          </div>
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
                  {artist.source.map((src: any, index: number) => {
                    const url = typeof src === 'string' ? src : (src.source || src.link || '#');
                    const title = typeof src === 'string' ? src : (src.source_des || src.title || src.source || src.link || 'Kaynak');
                    return (
                      <li key={index}>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-700 hover:bg-blue-200 dark:hover:bg-blue-500/30 font-semibold px-4 py-3 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95 active:rounded-3xl shadow-sm break-all">
                          {title}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="dark:text-neutral-400 text-neutral-500">{String(artist.source)}</p>
              )}
            </div>
          )}

          {session?.user && (
            <div className="mb-6 text-sm text-gray-500">
              <p className='flex items-center gap-2 mb-2'><UserPen size={20} /> {(artist.lastUpdateUser as any)?.userName || 'Sistem / Admin'}</p>
              <p className='flex items-center gap-2 mb-2'><Clock size={20} /> {new Date(artist.updatedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</p>
              <p className='flex items-center gap-2 mb-2'><Eye size={20} /> {artist.views}</p>
            </div>
          )}
        </div>

        {/* MOBİL VERSİYON HEADER */}
        <div className="lg:hidden">
          <div className="relative h-64 w-full rounded-3xl overflow-hidden dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
            {artist.image ? (
              <Image
                src={artist.image}
                alt={artist.name}
                fill
                className="object-cover"
                priority={true}
                placeholder="blur"
                blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5">
              <h1 className="text-2xl font-bold text-white drop-shadow-lg">{artist.name}</h1>
            </div>
          </div>
        </div>

        {/* MAİN */}
        <div className="lg:w-2/3 ">
          <div className='flex flex-wrap justify-between items-center gap-3 mb-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-3'>
            {showTurkish ? (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className={`${isEditing ? 'dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 scale-95 hover:scale-100 dark:hover:bg-blue-500/30 hover:bg-blue-200' : 'hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105'} px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 transition-all duration-200 items-center active:scale-95 active:rounded-3xl`}
                aria-label={isEditing ? 'İptal' : 'Düzenle'}
              >
                <Pencil size={18} className="transition-transform group-hover:rotate-12" /> {isEditing ? 'İptal' : 'Düzenle'}
              </button>
            ) : (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className={`${isEditing ? 'dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 scale-95 hover:scale-100 dark:hover:bg-blue-500/30 hover:bg-blue-200' : 'hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105'} px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 transition-all duration-200 items-center active:scale-95 active:rounded-3xl`}
                aria-label={isEditing ? 'Close Edit' : 'Edit'}
              >
                <Pencil size={18} className="transition-transform group-hover:rotate-12" /> {isEditing ? 'Close Edit' : 'Edit'}
              </button>
            )}
            {showTurkish ? (
              <button onClick={() => setShowTurkish(false)} className="hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden transition-all duration-200 active:scale-95 active:rounded-3xl" aria-label="Switch to English"><Languages size={18} /> English</button>
            ) : (
              <button onClick={() => setShowTurkish(true)} className="hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center max-sm:hidden transition-all duration-200 active:scale-95 active:rounded-3xl" aria-label="Türkçe'ye geç"><Languages size={18} /> Türkçe</button>
            )}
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
                className={`${aiExploreLoading ? 'ai-active ai-active-text' : aiExploreResult ? 'ai-active opacity-60 cursor-not-allowed' : 'hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 ai'}  px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl disabled:cursor-wait`}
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
                  <div  className="artist-markdown dark:text-neutral-300 text-neutral-600 leading-relaxed">
                    <MarkdownPreview source={aiExploreResult || ''} style={{ background: 'transparent', padding: 0 }} />
                  </div>
                  <div className="mt-5 flex justify-end">
                    <Link
                      href={`/ai/${artistId}`}
                      className="inline-flex items-center gap-2 dark:bg-white dark:text-black hover:scale-105 font-semibold px-5 py-3 rounded-xl transition-all duration-200 active:scale-95 active:rounded-3xl shadow-sm "
                    >
                      {showTurkish ? 'Daha Fazla Detay' : 'More Details'}
                      <ChevronRight size={18} />
                    </Link>
                  </div>
                </>
              )}
            </div>
          )}

          {isEditing ? (
            <div className="mb-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="block text-xl font-bold mb-2 dark:text-neutral-200 text-neutral-800">Hakkında (Türkçe)</label>
                  <div data-color-mode="auto">
                    <MDEditor
                      value={editContentTr}
                      onChange={(val) => setEditContentTr(val || '')}
                      height={250}
                      preview="edit"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xl font-bold mb-2 dark:text-neutral-200 text-neutral-800">Hakkında (İngilizce)</label>
                  <div data-color-mode="auto">
                    <MDEditor
                      value={editContentEn}
                      onChange={(val) => setEditContentEn(val || '')}
                      height={250}
                      preview="edit"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xl font-bold mb-2 dark:text-neutral-200 text-neutral-800">Edebi Kişiliği (Türkçe)</label>
                  <div data-color-mode="auto">
                    <MDEditor
                      value={editContentEdb}
                      onChange={(val) => setEditContentEdb(val || '')}
                      height={250}
                      preview="edit"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xl font-bold mb-2 dark:text-neutral-200 text-neutral-800">Edebi Kişiliği (İngilizce)</label>
                  <div data-color-mode="auto">
                    <MDEditor
                      value={editContentEdbEn}
                      onChange={(val) => setEditContentEdbEn(val || '')}
                      height={250}
                      preview="edit"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xl font-bold mb-2 dark:text-neutral-200 text-neutral-800">Kullanıcı Notları</label>
                  <textarea
                    name="userNotes"
                    className="w-full p-4 px-5 border-2 dark:border-white/10 border-black/10 rounded-2xl h-28 dark:text-neutral-300 text-neutral-600 dark:bg-white/5 bg-black/5 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none resize-y"
                    placeholder="Yaptığınız değişiklikler hakkında notlar..."
                  />
                </div>
                <div className="flex justify-end gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="bg-black/5 dark:bg-white/5 text-white px-6 py-3 font-semibold rounded-xl hover:bg-neutral-600 dark:hover:bg-neutral-600 transition-all duration-200 hover:scale-105 active:scale-95 active:rounded-3xl active:rounded-3xl disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    disabled={isSubmitting}
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="bg-blue-500 text-white px-6 py-3 font-semibold rounded-xl hover:bg-blue-600 transition-all duration-200 hover:scale-105 active:scale-95 active:rounded-3xl active:rounded-3xl disabled:opacity-50 disabled:cursor-not-allowed shadow-sm flex items-center gap-2"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                        Kaydediliyor...
                      </>
                    ) : (
                      'Değişiklikleri Kaydet'
                    )}
                  </button>
                </div>
                {editError && (
                  <div className="mt-4 p-4 dark:bg-red-500/20 bg-red-100 border-2 dark:border-red-500/20 text-red-700 dark:text-red-400 rounded-xl flex items-start gap-2 animate-in fade-in slide-in-from-top-2">
                    <CircleAlert size={20} className="flex-shrink-0 mt-0.5" />
                    <span>{editError}</span>
                  </div>
                )}
              </form>
            </div>
          ) : showTurkish ? (
            <div className="mb-8 ">
              <div className='flex justify-between items-center mb-4 flex-wrap gap-3'>
                <h2 className="text-2xl font-bold">Hakkında</h2>
                {showTurkish === true && (
                  <button onClick={() => setShowTurkish(false)} className="hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 px-4 py-3 rounded-xl text-base font-semibold max-sm:flex gap-2 items-center hidden transition-all duration-200 active:scale-95 active:rounded-3xl"><Languages size={18} /> English</button>
                )}

                <div className="">
                  {isReadingAbout ? (
                    <button onClick={() => stopSpeaking('about')} className="dark:bg-red-500/20 dark:text-red-400 bg-red-100 text-red-700 dark:hover:bg-red-500/30 hover:bg-red-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl" aria-label="Okumayı durdur"><VolumeX size={18} className="animate-pulse" /> Durdur</button>
                  ) : (
                    <button onClick={() => speak(artist.content_tr, 'about')} className="dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl" aria-label="Sesli oku"><Volume2 size={18} /> Dinle</button>
                  )}
                </div>
              </div>
              <div ref={aboutContentRef} className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none leading-relaxed tracking-wide">
                {isReadingAbout ? (
                  <span dangerouslySetInnerHTML={{ __html: parsedContentAbout }} />
                ) : (
                  <div data-color-mode="auto" className="artist-markdown">
                    <MarkdownPreview source={artist.content_tr || ''} style={{ background: 'transparent', padding: 0 }} />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="mb-8 ">
              <div className='flex justify-between items-center mb-4 flex-wrap gap-3'>
                <h2 className="text-2xl font-bold">About</h2>
                {showTurkish === false && (
                  <button onClick={() => setShowTurkish(true)} className="hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 px-4 py-3 rounded-xl text-base font-semibold max-sm:flex gap-2 items-center hidden transition-all duration-200 active:scale-95 active:rounded-3xl "><Languages size={18} /> Türkçe</button>
                )}

                <div>
                  {isReadingAbout ? (
                    <button onClick={() => stopSpeaking('about')} className="dark:bg-red-500/20 dark:text-red-400 bg-red-100 text-red-700 dark:hover:bg-red-500/30 hover:bg-red-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl " aria-label="Stop reading"><VolumeX size={18} className="animate-pulse" /> Stop</button>
                  ) : (
                    <button onClick={() => speak(artist.content_en, 'about')} className="dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl " aria-label="Read aloud"><Volume2 size={18} /> Listen</button>
                  )}
                </div>
              </div>
              <div ref={aboutContentRef} className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none leading-relaxed tracking-wide">
                {isReadingAbout ? (
                  <span dangerouslySetInnerHTML={{ __html: parsedContentAbout }} />
                ) : (
                  <div data-color-mode="auto" className="artist-markdown">
                    <MarkdownPreview source={artist.content_en || ''} style={{ background: 'transparent', padding: 0 }} />
                  </div>
                )}
              </div>
            </div>
          )}
          {!isEditing && (showTurkish ? (
            <div className="mb-8 ">
              <div className='flex justify-between items-center mb-4 flex-wrap gap-3'>
                <h2 className="text-2xl font-bold">Edebi Kişiliği</h2>
                <div>
                  {isReadingLiterary ? (
                    <button onClick={() => stopSpeaking('literary')} className="dark:bg-red-500/20 dark:text-red-400 bg-red-100 text-red-700 dark:hover:bg-red-500/30 hover:bg-red-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl " aria-label="Okumayı durdur"><VolumeX size={18} className="animate-pulse" /> Durdur</button>
                  ) : (
                    <button onClick={() => speak(artist.content_edb, 'literary')} className="dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl " aria-label="Sesli oku"><Volume2 size={18} /> Dinle</button>
                  )}
                </div>
              </div>
              <div ref={literaryContentRef} className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none leading-relaxed tracking-wide">
                {isReadingLiterary ? (
                  <span dangerouslySetInnerHTML={{ __html: parsedContentLiterary }} />
                ) : (
                  <div data-color-mode="auto" className="artist-markdown">
                    <MarkdownPreview source={artist.content_edb || ''} style={{ background: 'transparent', padding: 0 }} />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="mb-8 ">
              <div className='flex justify-between items-center mb-4 flex-wrap gap-3'>
                <h2 className="text-2xl font-bold">Literary personality</h2>
                <div>
                  {isReadingLiterary ? (
                    <button onClick={() => stopSpeaking('literary')} className="dark:bg-red-500/20 dark:text-red-400 bg-red-100 text-red-700 dark:hover:bg-red-500/30 hover:bg-red-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl " aria-label="Stop reading"><VolumeX size={18} className="animate-pulse" /> Stop</button>
                  ) : (
                    <button onClick={() => speak(artist.content_edb_en, 'literary')} className="dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl flex gap-2 items-center transition-all duration-200 active:scale-95 active:rounded-3xl " aria-label="Read aloud"><Volume2 size={18} /> Listen</button>
                  )}
                </div>
              </div>
              <div ref={literaryContentRef} className="text-justify dark:text-neutral-400 text-neutral-500 max-w-none leading-relaxed tracking-wide">
                {isReadingLiterary ? (
                  <span dangerouslySetInnerHTML={{ __html: parsedContentLiterary }} />
                ) : (
                  <div data-color-mode="auto" className="artist-markdown">
                    <MarkdownPreview source={artist.content_edb_en || ''} style={{ background: 'transparent', padding: 0 }} />
                  </div>
                )}
              </div>
            </div>
          ))}

          {artist.books && artist.books.length > 0 && (
            <div className="mb-8">
              {showTurkish ? (
                <h2 className="text-2xl font-bold mb-4">Eserleri</h2>
              ) : (
                <h2 className="text-2xl font-bold mb-4">Books</h2>
              )}

              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {artist.books.slice(0, 3).map(book => (
                  <Link key={book.id} href={`/eser/${book.id}`} className="group block">
                    <li className="h-full dark:bg-white/5 bg-black/5 p-3 border-2 dark:border-white/5 border-black/5 rounded-3xl flex flex-col transition-all duration-300 hover:scale-105 hover:shadow-xl hover:dark:bg-white/10 hover:bg-black/10">
                      {book.image ? (
                        <div className="relative overflow-hidden rounded-xl w-full h-[350px]">
                          <Image fill src={book.image} className="dark:bg-white/5 bg-black/5 object-cover rounded-xl transition-transform duration-300 group-hover:scale-110" alt={book.name}></Image>
                        </div>
                      ) : (
                        <span className="dark:bg-white/5 bg-black/5 w-full h-[350px] relative rounded-xl block"></span>
                      )}
                      <div className="px-1 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="mt-4 mb-1 dark:text-white text-neutral-900 font-medium text-xl transition-colors group-hover:text-blue-500">{book.name}</h3>
                          <p className="text-base text-justify dark:text-neutral-400 text-neutral-500">{artist.name}</p>
                        </div>
                      </div>
                    </li>
                  </Link>
                ))}
              </ul>
              {artist.books.length > 3 && (
                <div className="mt-6 w-full text-center">
                  <Link href={`/eserler`} className="inline-flex items-center gap-2 dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-6 py-3 rounded-xl transition-all duration-200 active:scale-95 active:rounded-3xl">
                    {showTurkish ? `Tüm kitapları gör (${artist.books.length})` : `View all books (${artist.books.length})`}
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
                  className="w-full h-[400px] z-0 rounded-3xl"
                  preferCanvas={true}
                  zoomControl={true}
                  scrollWheelZoom={true}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkısıyla Edebi Haritam tarafından hazırlandı.'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    maxZoom={18}
                    tileSize={256}
                    updateWhenIdle={false}
                    updateWhenZooming={false}
                    keepBuffer={2}
                  />
                  {artist.markers.map((marker, index) => (
                    <Marker
                      key={marker.id || index}
                      position={[marker.lat, marker.lng]}
                      icon={categoryIcons[marker.category] || categoryIcons[MarkerCategory.LIVING_PLACE]}
                      eventHandlers={{
                        click: () => {
                          if (marker.id) incrementMarkerView(marker.id);
                        },
                      }}
                    >
                      <Tooltip permanent direction="bottom" offset={[0, 10]} className="leaflet-marker-label">
                        {marker.title}
                      </Tooltip>
                      <Popup>
                        <div className="w-[270px] font-sans overflow-hidden">
                          {/* Visual Header Image if exists */}
                          {marker.image ? (
                            <div className="relative w-full h-32 bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={marker.image}
                                alt={marker.title}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                              <span className={`absolute bottom-2 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border backdrop-blur-md ${categoryBadgeStyles[marker.category] || 'bg-blue-500/20 text-blue-600'}`}>
                                {showTurkish ? (categoryLabels[marker.category] || marker.category) : (categoryLabelsEn[marker.category] || marker.category)}
                              </span>
                            </div>
                          ) : (
                            <div className="pt-3.5 px-3.5 pb-1 flex items-center justify-between">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${categoryBadgeStyles[marker.category] || 'bg-blue-500/20 text-blue-600'}`}>
                                {showTurkish ? (categoryLabels[marker.category] || marker.category) : (categoryLabelsEn[marker.category] || marker.category)}
                              </span>
                            </div>
                          )}

                          {/* Details Section */}
                          <div className="p-3.5 space-y-1.5">
                            <h3 className="text-sm font-bold text-neutral-900 dark:text-white leading-snug tracking-tight">
                              {marker.title}
                            </h3>
                            {marker.description && (
                              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-3">
                                {marker.description}
                              </p>
                            )}
                          </div>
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
                  <div key={index} className="relative h-64 w-full overflow-hidden rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 group cursor-zoom-in">
                    <Image
                      src={img}
                      alt={`${artist.name} - ${index + 1}`}
                      fill
                      className="object-cover rounded-3xl transition-all duration-500 ease-in-out group-hover:scale-110 group-hover:brightness-110"
                      priority={false}
                      loading="lazy"
                      placeholder="blur"
                      blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-8">
                  <p className="dark:text-neutral-400 text-neutral-500">{showTurkish ? 'Galeri boş.' : 'Gallery is empty.'}</p>
                </div>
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
                  {artist.source.map((src: any, index: number) => {
                    const url = typeof src === 'string' ? src : (src.source || src.link || '#');
                    const title = typeof src === 'string' ? src : (src.source_des || src.title || src.source || src.link || 'Kaynak');
                    return (
                      <li key={index}>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 dark:bg-blue-500/20 dark:text-blue-400 bg-blue-100 text-blue-700 dark:hover:bg-blue-500/30 hover:bg-blue-200 hover:scale-105 font-semibold px-4 py-3 rounded-xl transition-all duration-200 active:scale-95 active:rounded-3xl break-all">
                          {title}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="dark:text-neutral-400 text-neutral-500">{String(artist.source)}</p>
              )}
            </div>
          )}

          {session?.user && (
            <div className="mb-6 hidden gap-4 text-sm dark:text-neutral-400 text-neutral-500 max-lg:flex">
              <p className='flex items-center gap-2 mb-2'><UserPen size={20} /> {(artist.lastUpdateUser as any)?.userName || 'Sistem / Admin'}</p>
              <p className='flex items-center gap-2 mb-2'><Clock size={20} /> {new Date(artist.updatedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</p>
              <p className='flex items-center gap-2 mb-2'><Eye size={20} /> {artist.views}</p>
            </div>
          )}

          <RecommendedSimilarContent itemId={artist.id} itemType="artist" />
        </div>
      </div>
    </div>
  );
}