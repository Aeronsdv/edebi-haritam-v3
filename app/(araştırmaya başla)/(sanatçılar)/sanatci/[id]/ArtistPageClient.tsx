'use client';

import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { SKELETON_WIDTHS } from '@/lib/tw';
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
  Share,
} from 'lucide-react';
import aiGif from '@/public/ai.gif';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';
import { useToast } from '@/components/ui/use-toast';
import { RecommendedSimilarContent } from '@/components/RecommendedSimilarContent';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';
import { BookCover } from '@/components/site/BookCover';
import { promptSignInIfNeeded } from "@/lib/sign-in-prompt";

const ArtistLocationsMap = dynamic(() => import('@/components/maps/ArtistLocationsMap'), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-black/[0.04] dark:bg-white/[0.05]" />,
});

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
  category: string;
  image?: string;
  artistId?: string;
}

interface MapLocation {
  lat: number;
  lng: number;
  title: string;
  description: string;
  date?: string;
  category: string;
}

interface Book {
  id: string;
  name: string;
  image?: string;
  title: string;
  artistId: string;
}

export interface Artist {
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

/** initialArtist sunucuda (önbellekten) hazırlanır; sayfa ilk HTML'le dolu gelir ve ayrıca istek atılmaz. */
export default function ArtistPageClient({ initialArtist }: { initialArtist: Artist | null }) {
  const [artist, setArtist] = useState<Artist | null>(initialArtist);
  const [loading, setLoading] = useState(!initialArtist);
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
  const [editContentTr, setEditContentTr] = useState(initialArtist?.content_tr || '');
  const [editContentEn, setEditContentEn] = useState(initialArtist?.content_en || '');
  const [editContentEdb, setEditContentEdb] = useState(initialArtist?.content_edb || '');
  const [editContentEdbEn, setEditContentEdbEn] = useState(initialArtist?.content_edb_en || '');

  // AI Explore
  const [aiExploreLoading, setAiExploreLoading] = useState(false);
  const [aiExploreResult, setAiExploreResult] = useState<string | null>(null);
  const [aiExploreError, setAiExploreError] = useState<string | null>(null);

  // Galeri ışık kutusu
  const [lightbox, setLightbox] = useState<number | null>(null);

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

  useEffect(() => {
    if (lightbox === null) return;
    const n = artist?.gallery?.length ?? 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight') setLightbox((i) => (i === null ? i : (i + 1) % n));
      if (e.key === 'ArrowLeft') setLightbox((i) => (i === null ? i : (i - 1 + n) % n));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox, artist?.gallery?.length]);

  const scrollToHighlight = (type: 'about' | 'literary') => {
    const contentRef = type === 'about' ? aboutContentRef : literaryContentRef;
    if (!contentRef.current) return;

    const highlightedElement = contentRef.current.querySelector('span[class*="bg-blue-600/10"]');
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
      '<span class="bg-blue-600/10 text-neutral-900 dark:bg-blue-400/20 dark:text-white rounded-md px-1">$1</span>'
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
        const response = await fetch(`/api/artists/${artistId}`);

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

    // Sunucudan gelen veri bu sanatçıya aitse tekrar çekme
    if (artistId && !initialArtist) {
      fetchArtist();
    }
  }, [artistId, initialArtist]);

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
      const response = await fetch(`/api/artists/${artistId}/edit`, {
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

      const updatedArtist = await fetch(`/api/artists/${artistId}`).then((res) => res.json());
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
      if (await promptSignInIfNeeded(response)) return;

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

  // Okuma süresi (yaklaşık, dakika)
  const readingMinutes = (() => {
    if (!artist) return 0;
    const t = `${showTurkish ? artist.content_tr : artist.content_en} ${showTurkish ? artist.content_edb : artist.content_edb_en}`;
    return Math.max(1, Math.round((t.split(/\s+/).length || 0) / 200));
  })();

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: artist?.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast({ title: showTurkish ? 'Bağlantı kopyalandı' : 'Link copied' });
    } catch {}
  };

  // Yükleniyor
  if (loading) {
    return (
      <div className="mx-auto max-w-[83rem] px-5 pb-24 lg:px-6">
        <div className="mt-6 flex animate-pulse flex-col gap-8 rounded-[32px] bg-black/[0.03] p-6 dark:bg-white/[0.03] sm:flex-row sm:p-10">
          <div className="aspect-[3/4] w-48 shrink-0 rounded-[24px] bg-black/[0.06] dark:bg-white/[0.06] sm:w-60" />
          <div className="flex-1 space-y-4 pt-8">
            <div className="h-3 w-24 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
            <div className="h-12 w-2/3 rounded-2xl bg-black/[0.07] dark:bg-white/[0.08]" />
            <div className="h-4 w-1/3 rounded-full bg-black/[0.05] dark:bg-white/[0.06]" />
          </div>
        </div>
        <div className="mt-10 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={`h-4 animate-pulse rounded-full bg-black/[0.05] dark:bg-white/[0.05] ${SKELETON_WIDTHS[i]}`} />
          ))}
        </div>
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-32 text-center">
        <span className="flex size-14 items-center justify-center rounded-[18px] bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
          <CircleAlert className="size-7" strokeWidth={1.5} />
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Sanatçı bulunamadı</h1>
        <p className="mt-1 text-[15px] text-neutral-500">{error || 'Aradığınız sayfa kaldırılmış olabilir.'}</p>
        <Link href="/sanatcilar" className="press mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white dark:bg-white dark:text-neutral-900">
          Sanatçılara dön
        </Link>
      </div>
    );
  }

  const t = (tr: string, en: string) => (showTurkish ? tr : en);
  const books = artist.books ?? [];
  const markers = artist.markers ?? [];
  const sources = Array.isArray(artist.source) ? artist.source : artist.source ? [String(artist.source)] : [];
  const sections = [
    { id: 'hakkinda', label: t('Hakkında', 'About'), show: true },
    { id: 'edebi-kisilik', label: t('Edebi kişiliği', 'Literary'), show: true },
    { id: 'eserler', label: t('Eserler', 'Works'), show: books.length > 0 },
    { id: 'konumlar', label: t('Konumlar', 'Places'), show: markers.length > 0 },
    { id: 'galeri', label: t('Galeri', 'Gallery'), show: (artist.gallery?.length ?? 0) > 0 },
    { id: 'kaynaklar', label: t('Kaynaklar', 'Sources'), show: sources.length > 0 },
  ].filter((s) => s.show);

  const ListenButton = ({ type }: { type: 'about' | 'literary' }) => {
    const reading = type === 'about' ? isReadingAbout : isReadingLiterary;
    const text = type === 'about' ? (showTurkish ? artist.content_tr : artist.content_en) : showTurkish ? artist.content_edb : artist.content_edb_en;
    if (!text) return null;
    return (
      <button
        onClick={() => (reading ? stopSpeaking(type) : speak(text, type))}
        className={`press inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors ${
          reading ? 'bg-blue-600 text-white' : 'bg-black/[0.05] text-neutral-700 hover:bg-black/[0.08] dark:bg-white/[0.08] dark:text-neutral-200 dark:hover:bg-white/[0.12]'
        }`}
      >
        {reading ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
        {reading ? t('Durdur', 'Stop') : t('Dinle', 'Listen')}
      </button>
    );
  };

  return (
    <div className="pb-24">
      {/* ───────── Başlık ───────── */}
      <section className="mx-auto max-w-[83rem] px-3 pt-2 lg:px-6">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-neutral-100 dark:bg-white/[0.04]">
          {artist.image && (
            <>
              <Image src={artist.image} alt="" fill sizes="96px" className="-z-10 scale-125 object-cover opacity-50 blur-3xl saturate-150 dark:opacity-35" priority />
              <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/30 to-white/85 dark:from-black/20 dark:to-black/70" />
            </>
          )}
          <div className="flex flex-col items-center gap-7 px-6 pb-8 pt-10 text-center sm:flex-row sm:items-end sm:gap-10 sm:px-10 sm:pb-10 sm:text-left lg:px-14 lg:pt-16">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="relative aspect-[3/4] w-44 shrink-0 overflow-hidden rounded-[24px] bg-neutral-200 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.35)] dark:bg-white/[0.06] sm:w-56 lg:w-64"
            >
              {artist.image ? (
                <Image src={artist.image} alt={artist.name} fill sizes="256px" className="object-cover" priority />
              ) : (
                <Feather className="absolute inset-0 m-auto size-12 text-neutral-400" strokeWidth={1.3} />
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="min-w-0 flex-1"
            >
              <Link href="/sanatcilar" className="text-[13px] font-semibold uppercase tracking-[0.08em] text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
                {t('Sanatçı', 'Artist')}
              </Link>
              <h1 className="mt-1 text-balance text-4xl font-semibold tracking-[-0.04em] sm:text-5xl lg:text-[64px] lg:leading-[1.02]">{artist.name}</h1>
              <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[14px] text-neutral-600 dark:text-neutral-400 sm:justify-start">
                <span className="flex items-center gap-1.5"><BookOpen className="size-4" /> {books.length} {t('eser', 'works')}</span>
                {markers.length > 0 && <span className="flex items-center gap-1.5"><MapPin className="size-4" /> {markers.length} {t('konum', 'places')}</span>}
                <span className="flex items-center gap-1.5"><Eye className="size-4" /> {(artist.views || 0).toLocaleString('tr-TR')}</span>
                <span className="flex items-center gap-1.5"><Clock className="size-4" /> {readingMinutes} {t('dk okuma', 'min read')}</span>
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <button
                  onClick={handleAiExplore}
                  disabled={aiExploreLoading || !!aiExploreResult}
                  className="press inline-flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white hover:bg-neutral-700 disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                >
                  {aiExploreLoading ? <Image src={aiGif} alt="" width={16} height={16} unoptimized /> : <Sparkles className="size-4" />}
                  {aiExploreLoading ? t('Düşünüyor…', 'Thinking…') : t('AI ile keşfet', 'Explore with AI')}
                </button>
                <div className="inline-flex rounded-full bg-black/[0.06] p-1 dark:bg-white/[0.1]">
                  {[
                    { v: true, l: 'TR' },
                    { v: false, l: 'EN' },
                  ].map((o) => (
                    <button
                      key={o.l}
                      onClick={() => setShowTurkish(o.v)}
                      className={`relative h-8 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${showTurkish === o.v ? 'text-neutral-900 dark:text-white' : 'text-neutral-500'}`}
                    >
                      {showTurkish === o.v && (
                        <motion.span layoutId="artist-lang" transition={{ type: 'spring', stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-white/[0.16]" />
                      )}
                      <span className="relative">{o.l}</span>
                    </button>
                  ))}
                </div>
                <button onClick={handleShare} className="press inline-flex size-10 items-center justify-center rounded-full bg-black/[0.06] text-neutral-700 hover:bg-black/[0.09] dark:bg-white/[0.1] dark:text-neutral-200" title={t('Paylaş', 'Share')} aria-label={t('Paylaş', 'Share')}>
                  <Share className="size-4" />
                </button>
                {session?.user && (
                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className={`press inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-colors ${
                      isEditing ? 'bg-blue-600 text-white' : 'bg-black/[0.06] text-neutral-700 hover:bg-black/[0.09] dark:bg-white/[0.1] dark:text-neutral-200'
                    }`}
                  >
                    <Pencil className="size-4" /> {isEditing ? t('Vazgeç', 'Cancel') : t('Düzenle', 'Edit')}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ───────── Bölüm gezintisi ───────── */}
      {!isEditing && sections.length > 2 && (
        <nav className="sticky top-[4.75rem] z-30 mx-auto mt-4 max-w-[83rem] px-5 lg:top-[5rem] lg:px-6">
          <div className="no-scrollbar mx-auto flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-black/[0.06] bg-white/75 p-1 shadow-[0_8px_30px_rgba(0,0,0,0.05)] backdrop-blur-xl backdrop-saturate-[1.8] dark:border-white/[0.07] dark:bg-neutral-900/70">
            {sections.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-neutral-600 transition-colors hover:bg-black/[0.05] hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white">
                {s.label}
              </a>
            ))}
          </div>
        </nav>
      )}

      <div className="mx-auto mt-10 max-w-[83rem] px-5 lg:px-6">
        {/* AI özeti */}
        <div ref={aiResultRef} className="scroll-mt-32">
          <AnimatePresence>
            {(aiExploreResult || aiExploreError) && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="relative mb-10 overflow-hidden rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-[0_10px_40px_-12px_rgba(69,82,230,0.25)] dark:border-white/[0.08] dark:bg-white/[0.04] sm:p-8"
              >
                <span aria-hidden className="absolute -right-20 -top-20 size-56 rounded-full bg-blue-500/15 blur-3xl" />
                <div className="relative flex items-center justify-between">
                  <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">
                    <Sparkles className="size-4" /> {t('Yapay zekâ özeti', 'AI summary')}
                  </p>
                  <button
                    onClick={() => {
                      setAiExploreResult(null);
                      setAiExploreError(null);
                    }}
                    className="flex size-8 items-center justify-center rounded-full text-neutral-400 hover:bg-black/[0.05] hover:text-neutral-700 dark:hover:bg-white/[0.08]"
                    aria-label="Kapat"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                {aiExploreError ? (
                  <p className="relative mt-3 text-[14px] text-red-600 dark:text-red-400">{aiExploreError}</p>
                ) : (
                  <>
                    <div data-color-mode="auto" className="artist-markdown reading relative mt-3">
                      <MarkdownPreview source={aiExploreResult || ''} className="!bg-transparent !p-0" />
                    </div>
                    <Link href={`/ai/${artistId}`} className="press relative mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-blue-600 px-5 text-[14px] font-medium text-white hover:bg-blue-500">
                      {t('Ayrıntılı analiz', 'Full analysis')} <ChevronRight className="size-4" />
                    </Link>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {isEditing ? (
          /* ───────── Düzenleme formu ───────── */
          <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-6">
            <div>
              <h2 className="text-3xl font-semibold tracking-[-0.03em]">{t('İçeriği düzenle', 'Edit content')}</h2>
              <p className="mt-1 text-[15px] text-neutral-500">{t('Değişiklikleriniz yönetici onayından sonra yayına alınır.', 'Your changes go live after review.')}</p>
            </div>
            {[
              { label: 'Hakkında · Türkçe', value: editContentTr, set: setEditContentTr },
              { label: 'Hakkında · İngilizce', value: editContentEn, set: setEditContentEn },
              { label: 'Edebi kişiliği · Türkçe', value: editContentEdb, set: setEditContentEdb },
              { label: 'Edebi kişiliği · İngilizce', value: editContentEdbEn, set: setEditContentEdbEn },
            ].map((f) => (
              <div key={f.label} className="space-y-2">
                <label className="text-[13px] font-medium text-neutral-600 dark:text-neutral-300">{f.label}</label>
                <div data-color-mode="auto" className="overflow-hidden rounded-2xl border border-black/[0.08] dark:border-white/10">
                  <MDEditor value={f.value} onChange={(val) => f.set(val || '')} height={260} preview="edit" />
                </div>
              </div>
            ))}
            <div className="space-y-2">
              <label className="text-[13px] font-medium text-neutral-600 dark:text-neutral-300">{t('Düzenleme notu', 'Edit note')}</label>
              <textarea
                name="userNotes"
                rows={3}
                placeholder={t('Ne değiştirdiğinizi kısaca yazın…', 'Briefly describe your change…')}
                className="w-full resize-none rounded-2xl border border-black/[0.08] bg-white px-4 py-3 text-[14px] outline-none ring-blue-500/30 focus:border-blue-500/50 focus:ring-4 dark:border-white/10 dark:bg-white/[0.04]"
              />
            </div>
            {editError && (
              <p className="flex items-center gap-2 rounded-2xl bg-red-500/10 px-4 py-3 text-[14px] text-red-600 dark:text-red-400">
                <CircleAlert className="size-4" /> {editError}
              </p>
            )}
            <div className="sticky bottom-[8.75rem] z-20 flex justify-end gap-2 rounded-full border border-black/[0.06] bg-white/80 p-2 shadow-lg backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/80 lg:bottom-6">
              <button type="button" onClick={() => setIsEditing(false)} disabled={isSubmitting} className="press h-10 rounded-full px-5 text-[14px] font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.08]">
                {t('Vazgeç', 'Cancel')}
              </button>
              <button type="submit" disabled={isSubmitting} className="press h-10 rounded-full bg-blue-600 px-6 text-[14px] font-medium text-white hover:bg-blue-500 disabled:opacity-50">
                {isSubmitting ? t('Gönderiliyor…', 'Submitting…') : t('Gönder', 'Submit')}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-20">
            {/* ───────── Metin ───────── */}
            <article className="min-w-0 max-w-3xl">
              <section id="hakkinda" className="scroll-mt-36">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-[28px] font-semibold tracking-[-0.03em]">{t('Hakkında', 'About')}</h2>
                  <ListenButton type="about" />
                </div>
                <div ref={aboutContentRef} className="artist-markdown reading" data-color-mode="auto">
                  {isReadingAbout ? (
                    <div className="wmde-markdown" dangerouslySetInnerHTML={{ __html: parsedContentAbout }} />
                  ) : (
                    <MarkdownPreview source={(showTurkish ? artist.content_tr : artist.content_en) || t('Biyografi bilgisi bulunmuyor.', 'No biography available.')} className="!bg-transparent !p-0" />
                  )}
                </div>
              </section>

              <section id="edebi-kisilik" className="mt-14 scroll-mt-36">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-[28px] font-semibold tracking-[-0.03em]">{t('Edebi kişiliği', 'Literary personality')}</h2>
                  <ListenButton type="literary" />
                </div>
                <div ref={literaryContentRef} className="artist-markdown reading" data-color-mode="auto">
                  {isReadingLiterary ? (
                    <div className="wmde-markdown" dangerouslySetInnerHTML={{ __html: parsedContentLiterary }} />
                  ) : (
                    <MarkdownPreview source={(showTurkish ? artist.content_edb : artist.content_edb_en) || t('Edebi kişilik bilgisi bulunmuyor.', 'No information yet.')} className="!bg-transparent !p-0" />
                  )}
                </div>
              </section>
            </article>

            {/* ───────── Yan sütun ───────── */}
            <aside className="space-y-8 lg:sticky lg:top-36 lg:self-start">
              {isMounted && markers.length > 0 && (
                <section id="konumlar" className="scroll-mt-36">
                  <div className="mb-3 flex items-baseline justify-between">
                    <h2 className="text-[19px] font-semibold tracking-[-0.02em]">{t('Şehirdeki izleri', 'Places in the city')}</h2>
                    <Link href="/harita" className="text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400">{t('Haritada aç', 'Open map')}</Link>
                  </div>
                  <div className="relative isolate h-64 overflow-hidden rounded-[24px] border border-black/[0.06] dark:border-white/[0.08]">
                    <ArtistLocationsMap
                      markers={markers}
                      labels={showTurkish ? categoryLabels : categoryLabelsEn}
                      onMarkerClick={(id) => incrementMarkerView(id)}
                    />
                  </div>
                  <ul className="mt-3 divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                    {markers.slice(0, 6).map((m) => (
                      <li key={m.id} className="flex items-center gap-3 py-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black/[0.04] dark:bg-white/[0.06]">
                          <MapPin className="size-4 text-neutral-500" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-medium">{m.title}</p>
                          <p className="text-[12px] text-neutral-500">{showTurkish ? categoryLabels[m.category] : categoryLabelsEn[m.category]}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {sources.length > 0 && (
                <section id="kaynaklar" className="scroll-mt-36">
                  <h2 className="mb-3 text-[19px] font-semibold tracking-[-0.02em]">{t('Kaynaklar', 'Sources')}</h2>
                  <ul className="overflow-hidden rounded-[20px] border border-black/[0.06] dark:border-white/[0.08]">
                    {sources.map((src: any, i: number) => {
                      const url = typeof src === 'string' ? src : src.source || src.link || '';
                      const title = typeof src === 'string' ? src : src.source_des || src.title || src.source || 'Kaynak';
                      const isLink = /^https?:\/\//.test(url);
                      let host = '';
                      try {
                        host = isLink ? new URL(url).hostname.replace(/^www\./, '') : '';
                      } catch {}
                      // Başlık yalnızca bağlantının kendisiyse, okunur bir ad göster
                      const titleIsUrl = !title || title === url || /^https?:\/\//.test(title);
                      const shown = titleIsUrl && host ? host : title;
                      let path = '';
                      try {
                        path = isLink ? decodeURIComponent(new URL(url).pathname).replace(/^\/|\/$/g, '').replace(/[_-]/g, ' ') : '';
                      } catch {}
                      const inner = (
                        <>
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 block text-[14px] font-medium">{shown}</span>
                            {(titleIsUrl ? path : host) && <span className="line-clamp-1 block text-[12px] text-neutral-500">{titleIsUrl ? path : host}</span>}
                          </span>
                          {isLink && <ExternalLink className="size-4 shrink-0 text-neutral-400" />}
                        </>
                      );
                      return (
                        <li key={i} className="border-b border-black/[0.05] last:border-0 dark:border-white/[0.06]">
                          {isLink ? (
                            <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                              {inner}
                            </a>
                          ) : (
                            <div className="flex items-center gap-3 px-4 py-3">{inner}</div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {session?.user && (
                <p className="flex items-center gap-2 text-[12.5px] text-neutral-500">
                  <UserPen className="size-4" />
                  {(artist.lastUpdateUser as any)?.userName || 'Admin'} · {new Date(artist.updatedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              )}
            </aside>
          </div>
        )}

        {!isEditing && (
          <>
            {/* ───────── Eser rafı ───────── */}
            {books.length > 0 && (
              <section id="eserler" className="mt-20 scroll-mt-36">
                <div className="mb-5 flex items-end justify-between gap-4">
                  <h2 className="text-[28px] font-semibold tracking-[-0.03em]">{t('Eserleri', 'Works')}</h2>
                  {books.length > 6 && (
                    <Link href={`/eserler?search=${encodeURIComponent(artist.name)}`} className="flex items-center gap-1 text-[14px] font-medium text-blue-600 hover:underline dark:text-blue-400">
                      {t('Tümünü gör', 'See all')} <ChevronRight className="size-4" />
                    </Link>
                  )}
                </div>
                <div className="no-scrollbar -mx-5 flex snap-x gap-5 overflow-x-auto px-5 pb-2 lg:-mx-6 lg:px-6">
                  {books.map((book, i) => (
                    <motion.div
                      key={book.id}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.5, delay: Math.min(i, 8) * 0.04, ease: [0.16, 1, 0.3, 1] }}
                      className="w-36 shrink-0 snap-start sm:w-44"
                    >
                      <Link href={`/eser/${book.id}`} className="group block">
                        <BookCover src={book.image} title={book.name} sizes="176px" className="shadow-[0_10px_30px_-10px_rgba(0,0,0,0.35)] transition-transform duration-500 group-hover:-translate-y-1" />
                        <p className="mt-3 line-clamp-2 text-[14px] font-medium leading-snug">{book.name}</p>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {/* ───────── Galeri ───────── */}
            {artist.gallery && artist.gallery.length > 0 && (
              <section id="galeri" className="mt-20 scroll-mt-36">
                <h2 className="mb-5 text-[28px] font-semibold tracking-[-0.03em]">{t('Galeri', 'Gallery')}</h2>
                <div className="columns-2 gap-4 md:columns-3 lg:columns-4">
                  {artist.gallery.map((img, index) => (
                    <button
                      key={index}
                      onClick={() => setLightbox(index)}
                      className="group relative mb-4 block w-full overflow-hidden rounded-[18px] bg-neutral-200 dark:bg-white/[0.05]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img} alt={`${artist.name} ${index + 1}`} loading="lazy" className="w-full transition-transform duration-700 group-hover:scale-[1.03]" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            <div className="mt-20">
              <RecommendedSimilarContent itemId={artist.id} itemType="artist" />
            </div>
          </>
        )}
      </div>

      {/* ───────── Galeri ışık kutusu ───────── */}
      <AnimatePresence>
        {lightbox !== null && artist.gallery?.[lightbox] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl"
            onClick={() => setLightbox(null)}
          >
            <motion.img
              key={lightbox}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              src={artist.gallery[lightbox]}
              alt=""
              className="max-h-[85vh] max-w-full rounded-2xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
            <button onClick={() => setLightbox(null)} className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25" aria-label="Kapat">
              <X className="size-5" />
            </button>
            {artist.gallery.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox((lightbox - 1 + artist.gallery.length) % artist.gallery.length);
                  }}
                  className="absolute left-4 flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                  aria-label="Önceki"
                >
                  <ChevronRight className="size-5 rotate-180" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox((lightbox + 1) % artist.gallery.length);
                  }}
                  className="absolute right-4 flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                  aria-label="Sonraki"
                >
                  <ChevronRight className="size-5" />
                </button>
                <span className="absolute bottom-6 rounded-full bg-white/15 px-3 py-1 text-[13px] tabular-nums text-white">
                  {lightbox + 1} / {artist.gallery.length}
                </span>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
