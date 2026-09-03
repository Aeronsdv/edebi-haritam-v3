'use client';

import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Brain,
  CircleAlert,
  ChevronRight,
  Clock,
  Eye,
  Pencil,
  Scale,
  Sparkles,
  UserPen,
  Volume2,
  VolumeX,
  X,
  BookOpen,
  Calendar,
  Layers,
  MessageSquare,
  Award,
  BookMarked,
  Quote,
  Feather,
  ArrowRight,
  Languages,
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

const MarkdownPreview = dynamic(
  () => import('@uiw/react-markdown-preview').then((mod) => mod.default),
  { ssr: false }
);

const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);

interface Artist {
  id: string;
  name: string;
  image: string;
}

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

export default function BookDetailPage() {
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTurkish, setShowTurkish] = useState(true);

  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editContentSection, setEditContentSection] = useState('');
  const [editContentCritism, setEditContentCritism] = useState('');
  const [editContentEdb, setEditContentEdb] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editContentInfo, setEditContentInfo] = useState('');
  const [editContentSummary, setEditContentSummary] = useState('');

  // Audio Speech Synthesis
  const [readingSection, setReadingSection] = useState<string | null>(null);
  const [parsedContents, setParsedContents] = useState<Record<string, string>>({});

  // AI Explore
  const [aiExploreLoading, setAiExploreLoading] = useState(false);
  const [aiExploreResult, setAiExploreResult] = useState<string | null>(null);
  const [aiExploreError, setAiExploreError] = useState<string | null>(null);

  // Mobile action menu state
  const [isMobileActionsOpen, setIsMobileActionsOpen] = useState(false);

  const { data: session } = useSession();
  const params = useParams();
  const bookId = params.id as string;
  const { incrementBookView } = useViewIncrement();
  const { toast } = useToast();
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const contentRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const aiResultRef = useRef<HTMLDivElement>(null);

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

  const scrollToHighlight = (section: string) => {
    const ref = contentRefs.current[section];
    if (!ref) return;
    const highlightedElement = ref.querySelector('span[class*="bg-yellow-100"]');
    if (highlightedElement) {
      highlightedElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const speak = (text: string, section: string) => {
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/<[^>]*>/g, '');
    const sentences = splitIntoSentences(cleanText);
    if (sentences.length === 0) return;

    setParsedContents((prev) => ({ ...prev, [section]: highlightSentence(text, sentences[0]) }));
    scrollToHighlight(section);

    let currentIndex = 0;
    const speakNextSentence = () => {
      if (currentIndex < sentences.length) {
        const sentence = sentences[currentIndex];
        utteranceRef.current = new SpeechSynthesisUtterance(sentence);
        utteranceRef.current.lang = 'tr-TR';
        utteranceRef.current.rate = 1.4;
        utteranceRef.current.pitch = 0.9;

        utteranceRef.current.onstart = () => {
          setParsedContents((prev) => ({ ...prev, [section]: highlightSentence(text, sentence) }));
          scrollToHighlight(section);
        };

        utteranceRef.current.onend = () => {
          currentIndex++;
          if (currentIndex < sentences.length) {
            speakNextSentence();
          } else {
            setReadingSection(null);
            setParsedContents((prev) => ({ ...prev, [section]: text }));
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
      setParsedContents((prev) => ({ ...prev, [section]: contentMap[section] || '' }));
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

  useEffect(() => {
    const recordView = async () => {
      if (bookId) {
        await incrementBookView(bookId);
      }
    };

    recordView();
  }, [bookId, incrementBookView]);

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

      const updatedBook = await fetch(`/api/book/${bookId}`).then((res) => res.json());
      setBook(updatedBook);
      setEditContentSection(updatedBook.content_section || '');
      setEditContentCritism(updatedBook.content_critism || '');
      setEditContentEdb(updatedBook.content_edb || '');
      setEditContent(updatedBook.content || '');
      setEditContentInfo(updatedBook.content_info || '');
      setEditContentSummary(updatedBook.content_summary || '');
    } catch (error) {
      console.error('Hata:', error);
      setEditError('Bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const handleAiExplore = async () => {
    if (aiExploreLoading || !book) return;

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

  if (loading) {
    return (
      <div className="min-h-screen pb-24 pt-4">
        <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
          <div className="h-10 w-48 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-6">
              <div className="h-96 rounded-3xl bg-black/5 dark:bg-white/5 animate-pulse" />
              <div className="h-48 rounded-3xl bg-black/5 dark:bg-white/5 animate-pulse" />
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

  if (error || !book) {
    return (
      <div className="min-h-screen pb-24 pt-4">
        <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
          <PageBreadcrumb
            backHref="/eserler"
            backTitle="Eserlere Dön"
            items={[
              { label: 'Eserler', href: '/eserler' },
              { label: 'Hata', isCurrent: true },
            ]}
          />
          <div className="rounded-3xl border-2 border-red-500/20 bg-red-500/10 p-8 text-center text-red-600 dark:text-red-400 font-bold text-sm">
            <CircleAlert size={28} className="mx-auto mb-2" />
            <span>{error || 'Eser bulunamadı.'}</span>
          </div>
        </div>
      </div>
    );
  }

  const contentSections = [
    { key: 'content', title: showTurkish ? 'İçerik & Metin' : 'Content & Text', content: book.content, icon: BookMarked },
    { key: 'content_info', title: showTurkish ? 'Kitap Hakkında' : 'About the Book', content: book.content_info, icon: Quote },
    { key: 'content_summary', title: showTurkish ? 'Eser Özeti' : 'Summary', content: book.content_summary, icon: Layers },
    { key: 'content_section', title: showTurkish ? 'Bölümler & Yapı' : 'Sections & Structure', content: book.content_section, icon: BookOpen },
    { key: 'content_critism', title: showTurkish ? 'Eleştiriler & Değerlendirme' : 'Critiques', content: book.content_critism, icon: MessageSquare },
    { key: 'content_edb', title: showTurkish ? 'Edebi Değeri & Önemi' : 'Literary Value', content: book.content_edb, icon: Award },
  ].filter((sec) => !!sec.content);

  return (
    <div className="min-h-screen pb-24 pt-4">
      <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
        
        {/* Navigation Breadcrumb Bar with Interactive Actions */}
        <PageBreadcrumb
          backHref="/eserler"
          backTitle="Eserlere Dön"
          className="w-full"
          items={[
            { label: 'Eserler', href: '/eserler' },
            { label: book.name, isCurrent: true },
          ]}
          actions={
            <div className="flex items-center gap-2">
              {/* MOBILE ACTIONS POPOVER (Bundled into 1 compact menu) */}
              <div className="sm:hidden">
                <Popover open={isMobileActionsOpen} onOpenChange={setIsMobileActionsOpen}>
                  <PopoverTrigger asChild>
                    <button
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-xs font-bold text-neutral-800 dark:text-neutral-200 active:scale-95 transition-all shadow-sm"
                      aria-label="Eser İşlemleri"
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

                    {/* 2. Compare (Blue) */}
                    <Link
                      href={`/karsilastir?ids=${book.id}`}
                      onClick={() => setIsMobileActionsOpen(false)}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      <Scale size={15} className="text-blue-500 dark:text-blue-400" />
                      <span>{showTurkish ? 'Eseri Karşılaştır' : 'Compare Work'}</span>
                    </Link>

                    {/* 3. AI Explore (Orange) */}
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

                    {/* 4. Edit (Neutral) */}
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

              {/* DESKTOP ACTIONS (4 discrete buttons: Violet, Blue, Orange, Neutral) */}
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

                {/* 2. Compare Work Button (Blue) */}
                <Link
                  href={`/karsilastir?ids=${book.id}`}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:border-blue-500/30 hover:bg-blue-500/5 dark:hover:bg-blue-500/10 active:scale-95 transition-all shadow-sm"
                  title="Bu eseri başka bir eserle karşılaştır"
                >
                  <Scale size={14} className="text-blue-500 dark:text-blue-400" />
                  <span>{showTurkish ? 'Karşılaştır' : 'Compare'}</span>
                </Link>

                {/* 3. AI Explore Button (Orange) */}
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

                {/* 4. Edit Toggle Button (Neutral) */}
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
            {/* BOOK COVER & IDENTITY CARD */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ duration: 0.2 }}
              className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 overflow-hidden shadow-sm"
            >
              <div className="relative h-80 sm:h-96 w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
                {book.image ? (
                  <Image
                    src={book.image}
                    alt={book.name}
                    fill
                    className="object-cover object-top transition-transform duration-700 hover:scale-105"
                    priority={true}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-neutral-400">
                    <BookOpen size={48} />
                  </div>
                )}

                {/* Gradient bottom overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight drop-shadow-md">
                    {book.name}
                  </h1>
                </div>
              </div>

              {/* METADATA BAR */}
              <div className="p-4 sm:p-5 flex items-center justify-between border-t border-black/5 dark:border-white/5 text-xs text-neutral-500 font-bold">
                <div className="flex items-center gap-1.5">
                  <Eye size={14} className="text-neutral-400 dark:text-neutral-400" />
                  <span className="text-neutral-900 dark:text-white">{book.views || 0}</span>
                  <span>görüntülenme</span>
                </div>

                {book.book_type && (
                  <div className="flex items-center gap-1.5">
                    <BookOpen size={14} className="text-neutral-400 dark:text-neutral-400" />
                    <span className="text-neutral-900 dark:text-white">{book.book_type}</span>
                  </div>
                )}
              </div>

              {/* BOOK DETAILS LIST */}
              <div className="px-4 pb-4 pt-2 border-t border-black/5 dark:border-white/5 space-y-2 text-xs">
                {book.artist && (
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400 font-bold">{showTurkish ? 'Yazar' : 'Author'}:</span>
                    <Link
                      href={`/sanatci/${book.artistId}`}
                      className="font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                    >
                      <span>{book.artist.name}</span>
                      <ArrowRight size={12} />
                    </Link>
                  </div>
                )}

                {book.book_date && (
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400 font-bold">{showTurkish ? 'Yayın Tarihi' : 'Publication'}:</span>
                    <span className="font-bold text-neutral-700 dark:text-neutral-300">{book.book_date}</span>
                  </div>
                )}
              </div>

              {session?.user && (
                <div className="mt-1 px-4 pb-4 pt-3 text-[11px] text-neutral-400 border-t border-black/5 dark:border-white/5 space-y-1.5">
                  <p className="flex items-center gap-1.5">
                    <UserPen size={13} className="text-neutral-400 dark:text-neutral-400" />
                    <span>Son güncelleyen: <strong>{(book.lastUpdateUser as any)?.userName || 'Admin'}</strong></span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock size={13} className="text-neutral-400 dark:text-neutral-400" />
                    <span>{new Date(book.updatedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                  </p>
                </div>
              )}
            </motion.div>

            {/* AUTHOR MINI PROFILE CARD (If artist info exists) */}
            {book.artist && (
              <motion.div
                whileHover={{ scale: 1.02 }}
                transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 p-4 sm:p-5 flex items-center justify-between gap-3 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="relative h-12 w-12 rounded-2xl overflow-hidden border border-black/5 dark:border-white/5 bg-neutral-200 dark:bg-neutral-800 shrink-0">
                    {book.artist.image ? (
                      <Image
                        src={book.artist.image}
                        alt={book.artist.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-neutral-400">
                        <Feather size={18} />
                      </div>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Yazar</span>
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white leading-tight">
                      {book.artist.name}
                    </h3>
                  </div>
                </div>

                <Link
                  href={`/sanatci/${book.artistId}`}
                  className="px-3 py-1.5 rounded-xl border border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shadow-sm shrink-0 inline-flex items-center gap-1"
                >
                  <span>İncele</span>
                  <ArrowRight size={11} />
                </Link>
              </motion.div>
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
                            href={`/ai/${bookId}`}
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
                    <span>Eser İçeriğini Düzenle</span>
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
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">İçerik & Metin</label>
                    <div data-color-mode="auto">
                      <MDEditor
                        value={editContent}
                        onChange={(val) => setEditContent(val || '')}
                        height={240}
                        preview="edit"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">Kitap Hakkında (Bilgi)</label>
                    <div data-color-mode="auto">
                      <MDEditor
                        value={editContentInfo}
                        onChange={(val) => setEditContentInfo(val || '')}
                        height={240}
                        preview="edit"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">Özet</label>
                    <div data-color-mode="auto">
                      <MDEditor
                        value={editContentSummary}
                        onChange={(val) => setEditContentSummary(val || '')}
                        height={240}
                        preview="edit"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">Bölüm İçeriği</label>
                    <div data-color-mode="auto">
                      <MDEditor
                        value={editContentSection}
                        onChange={(val) => setEditContentSection(val || '')}
                        height={240}
                        preview="edit"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">Eleştiriler</label>
                    <div data-color-mode="auto">
                      <MDEditor
                        value={editContentCritism}
                        onChange={(val) => setEditContentCritism(val || '')}
                        height={240}
                        preview="edit"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">Edebi Değer</label>
                    <div data-color-mode="auto">
                      <MDEditor
                        value={editContentEdb}
                        onChange={(val) => setEditContentEdb(val || '')}
                        height={240}
                        preview="edit"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">Kullanıcı Notları</label>
                    <textarea
                      name="userNotes"
                      className="w-full p-3.5 border-2 dark:border-white/10 border-black/10 rounded-2xl h-24 text-xs dark:text-neutral-300 text-neutral-700 dark:bg-black/30 bg-white focus:border-blue-500 outline-none resize-y"
                      placeholder="Yaptığınız değişiklikler hakkında kısa bir not bırakın..."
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
                {/* DYNAMIC CONTENT SECTIONS */}
                {contentSections.map((sec) => {
                  const Icon = sec.icon;
                  const isCurrentReading = readingSection === sec.key;

                  return (
                    <motion.div
                      key={sec.key}
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.2 }}
                      className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 p-6 sm:p-8 space-y-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 dark:border-white/5 pb-4">
                        <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                          <Icon size={18} className="text-blue-500" />
                          <span>{sec.title}</span>
                        </h2>

                        <div>
                          {isCurrentReading ? (
                            <button
                              onClick={() => stopSpeaking(sec.key)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/20 text-xs font-bold hover:bg-red-500/25 active:scale-95 transition-all"
                            >
                              <VolumeX size={14} className="animate-pulse" />
                              <span>{showTurkish ? 'Durdur' : 'Stop'}</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => speak(sec.content, sec.key)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-neutral-700 dark:text-neutral-300 text-xs font-bold hover:bg-white dark:hover:bg-black/50 active:scale-95 transition-all shadow-sm"
                            >
                              <Volume2 size={14} className="text-blue-500" />
                              <span>{showTurkish ? 'Sesli Dinle' : 'Listen'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div
                        ref={(el) => {
                          contentRefs.current[sec.key] = el;
                        }}
                        className="text-justify text-neutral-700 dark:text-neutral-300 text-xs sm:text-sm leading-relaxed tracking-wide"
                      >
                        {isCurrentReading ? (
                          <span dangerouslySetInnerHTML={{ __html: parsedContents[sec.key] || '' }} />
                        ) : (
                          <div data-color-mode="auto" className="book-markdown">
                            <MarkdownPreview source={sec.content || ''} style={{ background: 'transparent', padding: 0 }} />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}

                {/* RECOMMENDED SIMILAR CONTENT */}
                <RecommendedSimilarContent itemId={book.id} itemType="book" />
              </>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}