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
import MarkAsReadButton from '@/components/reading/MarkAsReadButton';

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

  // Yazarın diğer eserleri
  const [otherBooks, setOtherBooks] = useState<{ id: string; name: string; image: string | null }[]>([]);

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
      '<span class="bg-blue-600/10 text-neutral-900 dark:bg-blue-400/20 dark:text-white rounded-md px-1">$1</span>'
    );
  };

  const scrollToHighlight = (section: string) => {
    const ref = contentRefs.current[section];
    if (!ref) return;
    const highlightedElement = ref.querySelector('span[class*="bg-blue-600/10"]');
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
    if (!book?.artistId) return;
    fetch(`/api/book?isPublished=true&artistId=${encodeURIComponent(book.artistId)}&limit=8`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setOtherBooks((d?.books ?? []).filter((b: { id: string }) => b.id !== book.id)))
      .catch(() => {});
  }, [book?.artistId, book?.id]);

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

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: book?.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast({ title: showTurkish ? 'Bağlantı kopyalandı' : 'Link copied' });
    } catch {}
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[83rem] px-5 pb-24 lg:px-6">
        <div className="mt-6 flex animate-pulse flex-col gap-8 rounded-[32px] bg-black/[0.03] p-6 dark:bg-white/[0.03] sm:flex-row sm:p-10">
          <div className="aspect-[2/3] w-44 shrink-0 rounded-[12px] bg-black/[0.06] dark:bg-white/[0.06] sm:w-56" />
          <div className="flex-1 space-y-4 pt-10">
            <div className="h-3 w-24 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
            <div className="h-12 w-2/3 rounded-2xl bg-black/[0.07] dark:bg-white/[0.08]" />
            <div className="h-4 w-1/3 rounded-full bg-black/[0.05] dark:bg-white/[0.06]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-32 text-center">
        <span className="flex size-14 items-center justify-center rounded-[18px] bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
          <CircleAlert className="size-7" strokeWidth={1.5} />
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Eser bulunamadı</h1>
        <p className="mt-1 text-[15px] text-neutral-500">{error || 'Aradığınız sayfa kaldırılmış olabilir.'}</p>
        <Link href="/eserler" className="press mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white dark:bg-white dark:text-neutral-900">
          Eserlere dön
        </Link>
      </div>
    );
  }

  const t = (tr: string, en: string) => (showTurkish ? tr : en);

  // Okuma sırasına göre bölümler: önce tanıtım, sonra özet, yapı, eleştiri, değer, metin
  const contentSections = [
    { key: 'content_info', id: 'hakkinda', title: t('Eser hakkında', 'About the book'), content: book.content_info },
    { key: 'content_summary', id: 'ozet', title: t('Özet', 'Summary'), content: book.content_summary },
    { key: 'content_section', id: 'yapi', title: t('Bölümler ve yapı', 'Structure'), content: book.content_section },
    { key: 'content_critism', id: 'elestiri', title: t('Eleştiriler', 'Criticism'), content: book.content_critism },
    { key: 'content_edb', id: 'edebi-deger', title: t('Edebi değeri', 'Literary value'), content: book.content_edb },
    { key: 'content', id: 'metin', title: t('Metin', 'Text'), content: book.content },
  ].filter((s) => !!s.content);

  const words = contentSections.reduce((n, s) => n + (s.content?.split(/\s+/).length ?? 0), 0);
  const readingMinutes = Math.max(1, Math.round(words / 200));

  return (
    <div className="pb-24">
      {/* ───────── Başlık ───────── */}
      <section className="mx-auto max-w-[83rem] px-3 pt-2 lg:px-6">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-neutral-100 dark:bg-white/[0.04]">
          {book.image && (
            <>
              <Image src={book.image} alt="" fill sizes="96px" className="-z-10 scale-125 object-cover opacity-55 blur-3xl saturate-150 dark:opacity-35" priority />
              <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/30 to-white/85 dark:from-black/20 dark:to-black/70" />
            </>
          )}
          <div className="flex flex-col items-center gap-8 px-6 pb-8 pt-10 text-center sm:flex-row sm:items-end sm:gap-12 sm:px-10 sm:pb-10 sm:text-left lg:px-14 lg:pt-16">
            <motion.div
              initial={{ opacity: 0, y: 14, rotate: -2 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="relative aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-[10px] bg-neutral-200 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.5)] ring-1 ring-black/5 dark:bg-white/[0.06] dark:ring-white/10 sm:w-52 lg:w-60"
            >
              {book.image ? (
                <Image src={book.image} alt={book.name} fill sizes="240px" className="object-cover" priority />
              ) : (
                <div className="flex size-full flex-col justify-between p-4 text-left">
                  <BookOpen className="size-6 text-neutral-400" strokeWidth={1.4} />
                  <span className="font-serif text-lg leading-tight text-neutral-600 dark:text-neutral-300">{book.name}</span>
                </div>
              )}
              <span className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 via-black/5 to-transparent" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="min-w-0 flex-1"
            >
              <Link href="/eserler" className="text-[13px] font-semibold uppercase tracking-[0.08em] text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
                {book.book_type || t('Eser', 'Work')}
              </Link>
              <h1 className="mt-1 text-balance text-4xl font-semibold tracking-[-0.04em] sm:text-5xl lg:text-[60px] lg:leading-[1.03]">{book.name}</h1>
              {book.artist && (
                <Link href={`/sanatci/${book.artistId}`} className="mt-3 inline-flex items-center gap-2 text-[17px] font-medium text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white">
                  <span className="relative size-7 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/[0.08]">
                    {book.artist.image ? <Image src={book.artist.image} alt="" fill sizes="28px" className="object-cover" /> : <Feather className="absolute inset-0 m-auto size-3.5 text-neutral-400" />}
                  </span>
                  {book.artist.name}
                  <ChevronRight className="size-4 text-neutral-400" />
                </Link>
              )}
              <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[14px] text-neutral-600 dark:text-neutral-400 sm:justify-start">
                {book.book_date && <span className="flex items-center gap-1.5"><Calendar className="size-4" /> {book.book_date}</span>}
                <span className="flex items-center gap-1.5"><Eye className="size-4" /> {(book.views || 0).toLocaleString('tr-TR')}</span>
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
                <Link
                  href={`/karsilastir?ids=${encodeURIComponent(book.id)}`}
                  className="press inline-flex h-10 items-center gap-2 rounded-full bg-black/[0.06] px-4 text-[14px] font-medium text-neutral-700 hover:bg-black/[0.09] dark:bg-white/[0.1] dark:text-neutral-200"
                >
                  <Scale className="size-4" /> {t('Karşılaştır', 'Compare')}
                </Link>
                <MarkAsReadButton bookId={book.id} bookName={book.name} />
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
                        <motion.span layoutId="book-lang" transition={{ type: 'spring', stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-white/[0.16]" />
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
      {!isEditing && contentSections.length > 2 && (
        <nav className="sticky top-[4.75rem] z-30 mx-auto mt-4 max-w-[83rem] px-5 lg:top-[5rem] lg:px-6">
          <div className="no-scrollbar mx-auto flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-black/[0.06] bg-white/75 p-1 shadow-[0_8px_30px_rgba(0,0,0,0.05)] backdrop-blur-xl backdrop-saturate-[1.8] dark:border-white/[0.07] dark:bg-neutral-900/70">
            {contentSections.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-neutral-600 transition-colors hover:bg-black/[0.05] hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white">
                {s.title}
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
                  <div data-color-mode="auto" className="artist-markdown reading relative mt-3">
                    <MarkdownPreview source={aiExploreResult || ''} className="!bg-transparent !p-0" />
                  </div>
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
              { label: 'Eser hakkında', value: editContentInfo, set: setEditContentInfo },
              { label: 'Özet', value: editContentSummary, set: setEditContentSummary },
              { label: 'Bölümler ve yapı', value: editContentSection, set: setEditContentSection },
              { label: 'Eleştiriler', value: editContentCritism, set: setEditContentCritism },
              { label: 'Edebi değeri', value: editContentEdb, set: setEditContentEdb },
              { label: 'Metin', value: editContent, set: setEditContent },
            ].map((f) => (
              <div key={f.label} className="space-y-2">
                <label className="text-[13px] font-medium text-neutral-600 dark:text-neutral-300">{f.label}</label>
                <div data-color-mode="auto" className="overflow-hidden rounded-2xl border border-black/[0.08] dark:border-white/10">
                  <MDEditor value={f.value} onChange={(val) => f.set(val || '')} height={240} preview="edit" />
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
            <article className="min-w-0 max-w-3xl space-y-14">
              {contentSections.length === 0 && (
                <p className="rounded-[24px] border border-dashed border-black/[0.08] px-6 py-14 text-center text-[15px] text-neutral-500 dark:border-white/[0.08]">
                  {t('Bu eser için henüz içerik eklenmemiş.', 'No content yet.')}
                </p>
              )}
              {contentSections.map((sec) => {
                const reading = readingSection === sec.key;
                return (
                  <section key={sec.key} id={sec.id} className="scroll-mt-36">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h2 className="text-[28px] font-semibold tracking-[-0.03em]">{sec.title}</h2>
                      <button
                        onClick={() => (reading ? stopSpeaking(sec.key) : speak(sec.content, sec.key))}
                        className={`press inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors ${
                          reading ? 'bg-blue-600 text-white' : 'bg-black/[0.05] text-neutral-700 hover:bg-black/[0.08] dark:bg-white/[0.08] dark:text-neutral-200 dark:hover:bg-white/[0.12]'
                        }`}
                      >
                        {reading ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
                        {reading ? t('Durdur', 'Stop') : t('Dinle', 'Listen')}
                      </button>
                    </div>
                    <div
                      ref={(el) => {
                        contentRefs.current[sec.key] = el;
                      }}
                      data-color-mode="auto"
                      className="artist-markdown reading"
                    >
                      {reading ? (
                        <div className="wmde-markdown" dangerouslySetInnerHTML={{ __html: parsedContents[sec.key] || '' }} />
                      ) : (
                        <MarkdownPreview source={sec.content || ''} className="!bg-transparent !p-0" />
                      )}
                    </div>
                  </section>
                );
              })}
            </article>

            {/* ───────── Yan sütun ───────── */}
            <aside className="space-y-8 lg:sticky lg:top-36 lg:self-start">
              <section>
                <h2 className="mb-3 text-[19px] font-semibold tracking-[-0.02em]">{t('Künye', 'Details')}</h2>
                <dl className="divide-y divide-black/[0.05] overflow-hidden rounded-[20px] border border-black/[0.06] text-[14px] dark:divide-white/[0.06] dark:border-white/[0.08]">
                  {[
                    { k: t('Yazar', 'Author'), v: book.artist?.name, href: book.artist ? `/sanatci/${book.artistId}` : undefined },
                    { k: t('Tür', 'Genre'), v: book.book_type },
                    { k: t('Yıl', 'Year'), v: book.book_date },
                    { k: t('Görüntülenme', 'Views'), v: (book.views || 0).toLocaleString('tr-TR') },
                  ]
                    .filter((r) => r.v)
                    .map((r) => (
                      <div key={r.k} className="flex items-center justify-between gap-4 px-4 py-3">
                        <dt className="text-neutral-500">{r.k}</dt>
                        <dd className="truncate text-right font-medium">
                          {r.href ? (
                            <Link href={r.href} className="text-blue-600 hover:underline dark:text-blue-400">
                              {r.v}
                            </Link>
                          ) : (
                            r.v
                          )}
                        </dd>
                      </div>
                    ))}
                </dl>
              </section>

              {otherBooks.length > 0 && (
                <section>
                  <div className="mb-3 flex items-baseline justify-between">
                    <h2 className="text-[19px] font-semibold tracking-[-0.02em]">{t('Yazarın diğer eserleri', 'More by the author')}</h2>
                    <Link href={`/sanatci/${book.artistId}#eserler`} className="text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400">
                      {t('Tümü', 'All')}
                    </Link>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {otherBooks.slice(0, 6).map((b) => (
                      <Link key={b.id} href={`/eser/${b.id}`} className="group block" title={b.name}>
<BookCover src={b.image} title={b.name} sizes="100px" className="rounded-[8px] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.3)] transition-transform duration-500 group-hover:-translate-y-1" />
                        <p className="mt-1.5 line-clamp-2 text-[12px] leading-snug text-neutral-600 dark:text-neutral-400">{b.name}</p>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {session?.user && (
                <p className="flex items-center gap-2 text-[12.5px] text-neutral-500">
                  <UserPen className="size-4" />
                  {(book.lastUpdateUser as any)?.userName || 'Admin'} · {new Date(book.updatedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              )}
            </aside>
          </div>
        )}

        {!isEditing && (
          <div className="mt-20">
            <RecommendedSimilarContent itemId={book.id} itemType="book" />
          </div>
        )}
      </div>
    </div>
  );
}
