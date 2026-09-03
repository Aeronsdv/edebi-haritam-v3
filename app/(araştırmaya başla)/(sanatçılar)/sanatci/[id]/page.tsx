'use client';

import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Clock,
  Eye,
  Pencil,
  UserPen,
  VolumeX,
  Volume2,
  Languages,
  CircleAlert,
  ChevronRight,
  X,
  Sparkles,
  BookOpen,
  MapPin,
  Image as ImageIcon,
  ExternalLink,
  Feather,
  Quote,
  Check,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';
import aiGif from '@/public/ai.gif';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';
import { useToast } from '@/components/ui/use-toast';
import { RecommendedSimilarContent } from '@/components/RecommendedSimilarContent';
import { PageBreadcrumb } from '@/components/ui/PageBreadcrumb';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { motion, AnimatePresence } from 'framer-motion';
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

const LeafletTooltip = dynamic(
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

interface MapLocation {
  lat: number;
  lng: number;
  title: string;
  description: string;
  date?: string;
  category: MarkerCategory;
}

interface Book {
  id: string;
  name: string;
  image?: string;
  title: string;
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

// Map bounds helper component
function MapBounds({ markers }: { markers: MarkerData[] }) {
  const map = useMap();

  useEffect(() => {
    if (markers && markers.length > 0) {
      const bounds = L.latLngBounds(markers.map((marker) => [marker.lat, marker.lng]));
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [markers, map]);

  return null;
}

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

export default function ArtistDetailPage() {
  const [artist, setArtist] = useState<Artist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTurkish, setShowTurkish] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  // Audio Speech Synthesis
  const [isReadingAbout, setIsReadingAbout] = useState(false);
  const [isReadingLiterary, setIsReadingLiterary] = useState(false);
  const [, setCurrentSentence] = useState<string>('');
  const [parsedContentAbout, setParsedContentAbout] = useState<string>('');
  const [parsedContentLiterary, setParsedContentLiterary] = useState<string>('');

  // Editing State
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editContentTr, setEditContentTr] = useState('');
  const [editContentEn, setEditContentEn] = useState('');
  const [editContentEdb, setEditContentEdb] = useState('');
  const [editContentEdbEn, setEditContentEdbEn] = useState('');

  // AI Explore
  const [aiExploreLoading, setAiExploreLoading] = useState(false);
  const [aiExploreResult, setAiExploreResult] = useState<string | null>(null);
  const [aiExploreError, setAiExploreError] = useState<string | null>(null);

  // Mobile action menu state
  const [isMobileActionsOpen, setIsMobileActionsOpen] = useState(false);

  const { data: session } = useSession();
  const params = useParams();
  const artistId = params.id as string;
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const aboutContentRef = useRef<HTMLDivElement>(null);
  const literaryContentRef = useRef<HTMLDivElement>(null);
  const aiResultRef = useRef<HTMLDivElement>(null);
  const { incrementArtistView, incrementMarkerView } = useViewIncrement();
  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const scrollToHighlight = (type: 'about' | 'literary') => {
    const contentRef = type === 'about' ? aboutContentRef : literaryContentRef;
    if (!contentRef.current) return;

    const highlightedElement = contentRef.current.querySelector('span[class*="bg-yellow-100"]');
    if (highlightedElement) {
      highlightedElement.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  };

  const splitIntoSentences = (text: string): string[] => {
    const cleanText = text.replace(/<[^>]*>/g, '');
    return cleanText.match(/[^.!?]+[.!?]+/g) || [];
  };

  const highlightSentence = (htmlContent: string, sentenceToHighlight: string): string => {
    if (!sentenceToHighlight || !htmlContent) return htmlContent;

    const escapedSentence = sentenceToHighlight
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .trim();

    const sentenceRegex = new RegExp(`(${escapedSentence})`, 'gi');

    return htmlContent.replace(
      sentenceRegex,
      '<span class="dark:bg-yellow-500/20 dark:text-yellow-300 bg-yellow-100 text-yellow-800 py-0.5 px-1.5 rounded-lg">$1</span>'
    );
  };

  const speak = (text: string, type: 'about' | 'literary') => {
    window.speechSynthesis.cancel();

    const cleanText = text.replace(/<[^>]*>/g, '');
    const sentences = splitIntoSentences(cleanText);

    if (sentences.length === 0) return;

    setCurrentSentence(sentences[0]);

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

        utteranceRef.current.onstart = () => {
          setCurrentSentence(sentence);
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

        utteranceRef.current.onend = () => {
          currentIndex++;
          if (currentIndex < sentences.length) {
            speakNextSentence();
          } else {
            if (type === 'about') {
              setIsReadingAbout(false);
              const htmlContent = showTurkish ? artist?.content_tr : artist?.content_en;
              if (htmlContent) {
                setParsedContentAbout(htmlContent);
              }
            } else {
              setIsReadingLiterary(false);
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
      const htmlContent = showTurkish ? artist?.content_tr : artist?.content_en;
      if (htmlContent) {
        setParsedContentAbout(htmlContent);
      }
    } else {
      setIsReadingLiterary(false);
      const htmlContent = showTurkish ? artist?.content_edb : artist?.content_edb_en;
      if (htmlContent) {
        setParsedContentLiterary(htmlContent);
      }
    }
  };

  useEffect(() => {
    window.speechSynthesis.cancel();
    setIsReadingAbout(false);
    setIsReadingLiterary(false);

    if (artist) {
      setParsedContentAbout(showTurkish ? artist.content_tr : artist.content_en);
      setParsedContentLiterary(showTurkish ? artist.content_edb : artist.content_edb_en);
    }
  }, [showTurkish, artist]);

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
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Düzenleme işlemi başarısız oldu');
      }

      toast({
        title: 'Başarılı!',
        description: 'Değişiklikler başarıyla gönderildi!',
        variant: 'default',
      });
      setIsEditing(false);

      const updatedArtist = await fetch(`/api/artist/${artistId}`).then((res) => res.json());
      setArtist(updatedArtist);
      setEditContentTr(updatedArtist.content_tr || '');
      setEditContentEn(updatedArtist.content_en || '');
      setEditContentEdb(updatedArtist.content_edb || '');
      setEditContentEdbEn(updatedArtist.content_edb_en || '');
    } catch (error) {
      console.error('Hata:', error);
      setEditError('Bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const handleAiExplore = async () => {
    if (aiExploreLoading || !artist) return;

    setAiExploreLoading(true);
    setAiExploreError(null);
    setAiExploreResult(null);

    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      toast({
        title: showTurkish ? 'AI Özeti Hazırlanıyor' : 'Preparing AI Summary',
        description: showTurkish
          ? 'Analiz tamamlandığında sonuca otomatik yönlendirileceksiniz.'
          : 'You will be automatically scrolled to the result once ready.',
      });
    }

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

  useEffect(() => {
    if (aiExploreResult || aiExploreError) {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        const timer = setTimeout(() => {
          aiResultRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 150);
        return () => clearTimeout(timer);
      }
    }
  }, [aiExploreResult, aiExploreError]);

  // Skeleton Loaders
  if (loading) {
    return (
      <div className="min-h-screen pb-24 pt-4">
        <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
          <div className="h-10 w-48 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-6">
              <div className="h-80 rounded-3xl bg-black/5 dark:bg-white/5 animate-pulse" />
              <div className="h-64 rounded-3xl bg-black/5 dark:bg-white/5 animate-pulse" />
            </div>
            <div className="lg:col-span-8 space-y-6">
              <div className="h-20 rounded-3xl bg-black/5 dark:bg-white/5 animate-pulse" />
              <div className="h-64 rounded-3xl bg-black/5 dark:bg-white/5 animate-pulse" />
              <div className="h-64 rounded-3xl bg-black/5 dark:bg-white/5 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div className="min-h-screen pb-24 pt-4">
        <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
          <PageBreadcrumb
            backHref="/sanatcilar"
            backTitle="Sanatçılara Dön"
            items={[
              { label: 'Sanatçılar', href: '/sanatcilar' },
              { label: 'Hata', isCurrent: true },
            ]}
          />
          <div className="rounded-3xl border-2 border-red-500/20 bg-red-500/10 p-8 text-center text-red-600 dark:text-red-400 font-bold text-sm">
            <CircleAlert size={28} className="mx-auto mb-2" />
            <span>{error || 'Sanatçı bulunamadı.'}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 pt-4">
      <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
        
        {/* Navigation Breadcrumb Bar with Interactive Actions */}
        <PageBreadcrumb
          backHref="/sanatcilar"
          backTitle="Sanatçılara Dön"
          className="w-full"
          items={[
            { label: 'Sanatçılar', href: '/sanatcilar' },
            { label: artist.name, isCurrent: true },
          ]}
          actions={
            <div className="flex items-center gap-2">
              {/* MOBILE ACTIONS POPOVER (Bundled into 1 compact menu) */}
              <div className="sm:hidden">
                <Popover open={isMobileActionsOpen} onOpenChange={setIsMobileActionsOpen}>
                  <PopoverTrigger asChild>
                    <button
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-xs font-bold text-neutral-800 dark:text-neutral-200 active:scale-95 transition-all shadow-sm"
                      aria-label="Sanatçı İşlemleri"
                    >
                      {aiExploreLoading ? (
                        <>
                          <Image src={aiGif} alt="AI" width={14} height={14} unoptimized />
                          <span className="text-orange-600 dark:text-orange-400">Düşünüyor...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={14} className="text-blue-500" />
                          <span>İşlemler</span>
                          <ChevronDown size={12} className="text-neutral-400" />
                        </>
                      )}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    className="w-56 p-2 rounded-2xl border-2 border-black/5 dark:border-white/5 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl shadow-xl space-y-1 z-50"
                  >
                    {/* 1. Language Switch (Violet) */}
                    <button
                      onClick={() => {
                        setShowTurkish(!showTurkish);
                        setIsMobileActionsOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-violet-500/10 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Languages size={15} className="text-violet-500 dark:text-violet-400" />
                        <span>{showTurkish ? 'İngilizceye Geç' : 'Türkçeye Geç'}</span>
                      </div>
                      <span className="text-[10px] uppercase font-bold text-neutral-400">{showTurkish ? 'EN' : 'TR'}</span>
                    </button>

                    {/* 2. AI Explore (Orange) */}
                    <button
                      onClick={() => {
                        handleAiExplore();
                        setIsMobileActionsOpen(false);
                      }}
                      disabled={aiExploreLoading || !!aiExploreResult}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-orange-500/10 hover:text-orange-600 dark:hover:text-orange-400 transition-colors disabled:opacity-50"
                    >
                      {aiExploreLoading ? (
                        <>
                          <Image src={aiGif} alt="AI" width={15} height={15} unoptimized />
                          <span>Düşünüyor...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={15} className="text-orange-500 dark:text-orange-400" />
                          <span>{showTurkish ? 'AI ile Keşfet' : 'Explore with AI'}</span>
                        </>
                      )}
                    </button>

                    {/* 3. Edit (Neutral) */}
                    <button
                      onClick={() => {
                        setIsEditing(!isEditing);
                        setIsMobileActionsOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/5 transition-colors border-t border-black/5 dark:border-white/5 pt-2"
                    >
                      <Pencil size={14} className="text-neutral-500 dark:text-neutral-400" />
                      <span>{isEditing ? (showTurkish ? 'Düzenlemeyi İptal Et' : 'Cancel Edit') : (showTurkish ? 'İçeriği Düzenle' : 'Edit Content')}</span>
                    </button>
                  </PopoverContent>
                </Popover>
              </div>

              {/* DESKTOP ACTIONS (Discrete buttons: Violet, Orange, Neutral) */}
              <div className="hidden sm:flex items-center gap-2">
                {/* 1. Language Switch (Violet) */}
                <button
                  onClick={() => setShowTurkish(!showTurkish)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:border-violet-500/30 hover:bg-violet-500/5 dark:hover:bg-violet-500/10 active:scale-95 transition-all shadow-sm"
                  title={showTurkish ? 'İngilizceye Geç' : 'Türkçeye Geç'}
                >
                  <Languages size={14} className="text-violet-500 dark:text-violet-400" />
                  <span>{showTurkish ? 'EN' : 'TR'}</span>
                </button>

                {/* 2. AI Explore Button (Orange) */}
                <button
                  onClick={handleAiExplore}
                  disabled={aiExploreLoading || !!aiExploreResult}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:border-orange-500/30 hover:bg-orange-500/5 dark:hover:bg-orange-500/10 active:scale-95 transition-all shadow-sm disabled:opacity-50"
                  title="Yapay Zeka ile Edebi Özeti Keşfet"
                >
                  {aiExploreLoading ? (
                    <>
                      <Image src={aiGif} alt="AI" width={16} height={16} unoptimized />
                      <span>Düşünüyor...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={14} className="text-orange-500 dark:text-orange-400" />
                      <span>{showTurkish ? 'AI Keşfet' : 'AI Explore'}</span>
                    </>
                  )}
                </button>

                {/* 3. Edit Toggle Button (Neutral) */}
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all shadow-sm active:scale-95 border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-black/50 ${
                    isEditing
                      ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black shadow-md'
                      : ''
                  }`}
                  title={isEditing ? 'Düzenlemeyi Kapat' : 'İçeriği Düzenle'}
                >
                  <Pencil size={13} className={isEditing ? 'text-white dark:text-black' : 'text-neutral-500 dark:text-neutral-400'} />
                  <span>{isEditing ? (showTurkish ? 'İptal' : 'Cancel') : (showTurkish ? 'Düzenle' : 'Edit')}</span>
                </button>
              </div>
            </div>
          }
        />

        {/* 2-COLUMN STUDIO LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT SIDEBAR (4 cols on lg) */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-4 space-y-6 lg:sticky lg:top-6"
          >
            
            {/* PORTRAIT & IDENTITY CARD */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ duration: 0.2 }}
              className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 overflow-hidden shadow-sm"
            >
              <div className="relative h-72 sm:h-80 w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
                {artist.image ? (
                  <Image
                    src={artist.image}
                    alt={artist.name}
                    fill
                    className="object-cover transition-transform duration-700 hover:scale-105"
                    priority={true}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-neutral-400">
                    <Feather size={48} />
                  </div>
                )}
                
                {/* Gradient bottom overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                
                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight drop-shadow-md">
                    {artist.name}
                  </h1>
                </div>
              </div>

              {/* METADATA BAR */}
              <div className="p-4 sm:p-5 flex items-center justify-between border-t border-black/5 dark:border-white/5 text-xs text-neutral-500 font-bold">
                <div className="flex items-center gap-1.5">
                  <Eye size={14} className="text-neutral-400 dark:text-neutral-400" />
                  <span className="text-neutral-900 dark:text-white">{artist.views || 0}</span>
                  <span>görüntülenme</span>
                </div>

                {artist.books && (
                  <div className="flex items-center gap-1.5">
                    <BookOpen size={14} className="text-neutral-400 dark:text-neutral-400" />
                    <span className="text-neutral-900 dark:text-white">{artist.books.length}</span>
                    <span>eser</span>
                  </div>
                )}
              </div>

              {session?.user && (
                <div className="mt-1 px-4 pb-4 pt-3 text-[11px] text-neutral-400 border-t border-black/5 dark:border-white/5 space-y-1.5">
                  <p className="flex items-center gap-1.5">
                    <UserPen size={13} className="text-neutral-400 dark:text-neutral-400" />
                    <span>Son güncelleyen: <strong>{(artist.lastUpdateUser as any)?.userName || 'Admin'}</strong></span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock size={13} className="text-neutral-400 dark:text-neutral-400" />
                    <span>{new Date(artist.updatedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                  </p>
                </div>
              )}
            </motion.div>

            {/* MAP OF LOCATIONS (If artist markers exist) */}
            {isMounted && artist.markers && artist.markers.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
                      <MapPin size={16} />
                    </div>
                    <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
                      {showTurkish ? 'Önemli Konumlar' : 'Key Locations'}
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-neutral-400">
                    {artist.markers.length} {showTurkish ? 'Nokta' : 'Spots'}
                  </span>
                </div>

                <div className="rounded-3xl overflow-hidden border-2 border-black/5 dark:border-white/5 h-64 relative shadow-sm">
                  <MapContainer
                    center={[artist.markers[0].lat, artist.markers[0].lng]}
                    zoom={10}
                    className="w-full h-full z-0"
                    preferCanvas={true}
                    zoomControl={true}
                    scrollWheelZoom={false}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      maxZoom={18}
                      tileSize={256}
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
                        <LeafletTooltip permanent direction="bottom" offset={[0, 10]} className="leaflet-marker-label">
                          {marker.title}
                        </LeafletTooltip>
                        <Popup>
                          <div className="w-[260px] font-sans overflow-hidden p-3 space-y-2">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${categoryBadgeStyles[marker.category] || 'bg-blue-500/20 text-blue-600'}`}>
                              {showTurkish ? categoryLabels[marker.category] || marker.category : categoryLabelsEn[marker.category] || marker.category}
                            </span>
                            <h4 className="text-xs font-bold text-neutral-900 leading-snug">
                              {marker.title}
                            </h4>
                            {marker.description && (
                              <p className="text-[11px] text-neutral-600 leading-relaxed line-clamp-3">
                                {marker.description}
                              </p>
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

            {/* SOURCES & REFERENCES */}
            {artist.source && (
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 px-1">
                  <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
                    <ExternalLink size={15} />
                  </div>
                  <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
                    {showTurkish ? 'Kaynaklar' : 'Sources'}
                  </h3>
                </div>

                {Array.isArray(artist.source) ? (
                  <div className="flex flex-wrap gap-2">
                    {artist.source.map((src: any, index: number) => {
                      const url = typeof src === 'string' ? src : src.source || src.link || '#';
                      const title = typeof src === 'string' ? src : src.source_des || src.title || src.source || 'Kaynak';
                      return (
                        <motion.a
                          key={index}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.97 }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-white dark:hover:bg-black/50 transition-all shadow-sm break-all"
                        >
                          <span>{title}</span>
                          <ExternalLink size={11} className="shrink-0 text-neutral-400" />
                        </motion.a>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-500 leading-relaxed px-1">{String(artist.source)}</p>
                )}
              </div>
            )}
          </motion.div>

          {/* RIGHT MAIN CONTENT (8 cols on lg) */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="lg:col-span-8 space-y-6"
          >
            
            {/* AI EXPLORE RESULT ACCORDION CARD */}
            <div ref={aiResultRef} id="ai-explore-result" className="scroll-mt-6">
              <AnimatePresence>
                {(aiExploreResult || aiExploreError) && (
                  <motion.div
                    initial={{ opacity: 0, y: -12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.98 }}
                    transition={{ duration: 0.3 }}
                    className="rounded-3xl border-2 border-blue-500/30 bg-blue-500/5 dark:bg-blue-500/10 p-6 space-y-4 relative shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-bold text-blue-600 dark:text-blue-400">
                        <Sparkles size={18} />
                        <span>Yapay Zeka Analiz Özeti</span>
                      </div>
                      <button
                        onClick={() => {
                          setAiExploreResult(null);
                          setAiExploreError(null);
                        }}
                        className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-white transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {aiExploreError ? (
                      <div className="text-xs text-red-500 font-bold">{aiExploreError}</div>
                    ) : (
                      <>
                        <div className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                          <MarkdownPreview source={aiExploreResult || ''} style={{ background: 'transparent', padding: 0 }} />
                        </div>
                        <div className="pt-2 flex justify-end">
                          <Link
                            href={`/ai/${artistId}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-sm hover:bg-blue-700 active:scale-95 transition-all"
                          >
                            <span>{showTurkish ? 'Daha Fazla Detay' : 'More Details'}</span>
                            <ChevronRight size={14} />
                          </Link>
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* EDITING FORM VIEW */}
            {isEditing ? (
              <div className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-4">
                  <h2 className="text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    <Pencil size={18} className="text-blue-500" />
                    <span>Sanatçı İçeriğini Düzenle</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="text-xs font-bold text-neutral-400 hover:underline"
                  >
                    İptal
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">Hakkında (Türkçe)</label>
                    <div data-color-mode="auto">
                      <MDEditor
                        value={editContentTr}
                        onChange={(val) => setEditContentTr(val || '')}
                        height={260}
                        preview="edit"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">Hakkında (İngilizce)</label>
                    <div data-color-mode="auto">
                      <MDEditor
                        value={editContentEn}
                        onChange={(val) => setEditContentEn(val || '')}
                        height={260}
                        preview="edit"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">Edebi Kişiliği (Türkçe)</label>
                    <div data-color-mode="auto">
                      <MDEditor
                        value={editContentEdb}
                        onChange={(val) => setEditContentEdb(val || '')}
                        height={260}
                        preview="edit"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">Edebi Kişiliği (İngilizce)</label>
                    <div data-color-mode="auto">
                      <MDEditor
                        value={editContentEdbEn}
                        onChange={(val) => setEditContentEdbEn(val || '')}
                        height={260}
                        preview="edit"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">Kullanıcı Değişiklik Notları</label>
                    <textarea
                      name="userNotes"
                      className="w-full p-3.5 border-2 dark:border-white/10 border-black/10 rounded-2xl h-24 text-xs dark:text-neutral-300 text-neutral-700 dark:bg-black/30 bg-white focus:border-blue-500 outline-none resize-y"
                      placeholder="Yaptığınız düzenleme hakkında kısa bir not bırakın..."
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-5 py-2.5 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/40 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-white active:scale-95 transition-all"
                      disabled={isSubmitting}
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-50"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
                    </button>
                  </div>

                  {editError && (
                    <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-bold flex items-center gap-2">
                      <CircleAlert size={16} />
                      <span>{editError}</span>
                    </div>
                  )}
                </form>
              </div>
            ) : (
              <>
                {/* ABOUT / BIOGRAPHY CARD */}
                <motion.div
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 p-6 sm:p-8 space-y-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 dark:border-white/5 pb-4">
                    <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                      <Quote size={18} className="text-blue-500" />
                      <span>{showTurkish ? 'Hakkında' : 'About'}</span>
                    </h2>

                    <div>
                      {isReadingAbout ? (
                        <button
                          onClick={() => stopSpeaking('about')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/20 text-xs font-bold hover:bg-red-500/25 active:scale-95 transition-all"
                        >
                          <VolumeX size={14} className="animate-pulse" />
                          <span>{showTurkish ? 'Durdur' : 'Stop'}</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => speak(showTurkish ? artist.content_tr : artist.content_en, 'about')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-neutral-700 dark:text-neutral-300 text-xs font-bold hover:bg-white dark:hover:bg-black/50 active:scale-95 transition-all shadow-sm"
                        >
                          <Volume2 size={14} className="text-blue-500" />
                          <span>{showTurkish ? 'Sesli Dinle' : 'Listen'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div ref={aboutContentRef} className="text-justify text-neutral-700 dark:text-neutral-300 text-xs sm:text-sm leading-relaxed tracking-wide">
                    {isReadingAbout ? (
                      <span dangerouslySetInnerHTML={{ __html: parsedContentAbout }} />
                    ) : (
                      <div data-color-mode="auto" className="artist-markdown">
                        <MarkdownPreview
                          source={(showTurkish ? artist.content_tr : artist.content_en) || (showTurkish ? 'Biyografi bilgisi bulunmuyor.' : 'No biography available.')}
                          style={{ background: 'transparent', padding: 0 }}
                        />
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* LITERARY PERSONALITY CARD */}
                <motion.div
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 p-6 sm:p-8 space-y-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 dark:border-white/5 pb-4">
                    <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                      <Feather size={18} className="text-blue-500" />
                      <span>{showTurkish ? 'Edebi Kişiliği' : 'Literary Personality'}</span>
                    </h2>

                    <div>
                      {isReadingLiterary ? (
                        <button
                          onClick={() => stopSpeaking('literary')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/20 text-xs font-bold hover:bg-red-500/25 active:scale-95 transition-all"
                        >
                          <VolumeX size={14} className="animate-pulse" />
                          <span>{showTurkish ? 'Durdur' : 'Stop'}</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => speak(showTurkish ? artist.content_edb : artist.content_edb_en, 'literary')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-neutral-700 dark:text-neutral-300 text-xs font-bold hover:bg-white dark:hover:bg-black/50 active:scale-95 transition-all shadow-sm"
                        >
                          <Volume2 size={14} className="text-blue-500" />
                          <span>{showTurkish ? 'Sesli Dinle' : 'Listen'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div ref={literaryContentRef} className="text-justify text-neutral-700 dark:text-neutral-300 text-xs sm:text-sm leading-relaxed tracking-wide">
                    {isReadingLiterary ? (
                      <span dangerouslySetInnerHTML={{ __html: parsedContentLiterary }} />
                    ) : (
                      <div data-color-mode="auto" className="artist-markdown">
                        <MarkdownPreview
                          source={(showTurkish ? artist.content_edb : artist.content_edb_en) || (showTurkish ? 'Edebi kişilik bilgisi bulunmuyor.' : 'No literary personality information.')}
                          style={{ background: 'transparent', padding: 0 }}
                        />
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* ARTIST'S BOOKS GRID */}
                {artist.books && artist.books.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
                          <BookOpen size={18} />
                        </div>
                        <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                          {showTurkish ? 'Eserleri ve Kitapları' : 'Books & Works'}
                        </h2>
                      </div>
                      <span className="text-xs font-bold text-neutral-400">{artist.books.length} {showTurkish ? 'Eser' : 'Works'}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {artist.books.slice(0, 3).map((book) => (
                        <motion.div
                          key={book.id}
                          whileHover={{ y: -4, scale: 1.02 }}
                          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                        >
                          <Link href={`/eser/${book.id}`} className="group block h-full">
                            <div className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 overflow-hidden transition-all duration-300 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md flex flex-col h-full">
                              <div className="relative h-48 w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
                                {book.image ? (
                                  <Image
                                    fill
                                    src={book.image}
                                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                                    alt={book.name}
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-neutral-400">
                                    <BookOpen size={28} />
                                  </div>
                                )}
                              </div>
                              <div className="p-3.5 flex flex-col flex-1 justify-between gap-2">
                                <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white line-clamp-1">
                                  {book.name}
                                </h3>
                                <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                                  İncele <ArrowRight size={10} />
                                </span>
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </div>

                    {artist.books.length > 3 && (
                      <div className="pt-2 flex justify-center">
                        <Link
                          href={`/eserler?search=${encodeURIComponent(artist.name)}`}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 active:scale-95 transition-all"
                        >
                          <span>{showTurkish ? `Tüm Eserleri Gör (${artist.books.length})` : `View All Books (${artist.books.length})`}</span>
                          <ArrowRight size={13} />
                        </Link>
                      </div>
                    )}
                  </div>
                )}

                {/* PHOTO GALLERY */}
                {artist.gallery && artist.gallery.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
                          <ImageIcon size={18} />
                        </div>
                        <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                          {showTurkish ? 'Fotoğraf Galerisi' : 'Photo Gallery'}
                        </h2>
                      </div>
                      <span className="text-xs font-bold text-neutral-400">{artist.gallery.length} Fotoğraf</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {artist.gallery.map((img, index) => (
                        <motion.div
                          key={index}
                          whileHover={{ scale: 1.03 }}
                          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                          className="relative h-48 w-full overflow-hidden rounded-3xl border-2 border-black/5 dark:border-white/5 bg-neutral-200 dark:bg-neutral-800 group shadow-sm"
                        >
                          <Image
                            src={img}
                            alt={`${artist.name} - ${index + 1}`}
                            fill
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                          />
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* RECOMMENDED SIMILAR CONTENT */}
                <RecommendedSimilarContent itemId={artist.id} itemType="artist" />
              </>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}