'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  Sparkles,
  Search,
  Plus,
  X,
  ArrowRightLeft,
  CheckCircle2,
  BookOpen,
  Calendar,
  Feather,
  Copy,
  Check,
  RotateCcw,
  Scale,
  Sparkle,
  BookMarked,
  Info,
} from 'lucide-react';
import aiGif from '@/public/ai.gif';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';
import { PageShell, PageHero, Segmented, pillBtn } from '@/components/site/kit';
import { BookCover } from '@/components/site/BookCover';
import { promptSignInIfNeeded } from "@/lib/sign-in-prompt";

interface WorkSlot {
  id?: string;
  name: string;
  artistName?: string;
  image?: string | null;
  book_date?: string | null;
  book_type?: string | null;
}

interface DbBook {
  id: string;
  name: string;
  image?: string | null;
  book_date?: string | null;
  book_type?: string | null;
  artist?: {
    id: string;
    name: string;
  };
}

interface ComparisonCriterion {
  criterion: string;
  values: Record<string, string>;
}

interface RadarMetric {
  metric: string;
  scores: Record<string, number>;
}

interface CompareWorksData {
  works: Array<{
    id: string;
    name: string;
    artistName: string;
    image?: string | null;
    book_date?: string | null;
    book_type?: string | null;
  }>;
  overview: string;
  criteriaMatrix: ComparisonCriterion[];
  thematicAnalysis: {
    title: string;
    content: string;
  };
  periodContext: {
    title: string;
    content: string;
  };
  movementAndStyle: {
    title: string;
    content: string;
  };
  similarities: Array<{
    title: string;
    description: string;
  }>;
  differences: Array<{
    title: string;
    description: string;
  }>;
  verdict: string;
  radarMetrics: RadarMetric[];
}

const PRESET_COMPARISONS: Array<{ label: string; works: WorkSlot[] }> = [
  {
    label: 'İnce Memed vs Kuyucaklı Yusuf',
    works: [
      { name: 'İnce Memed', artistName: 'Yaşar Kemal', book_date: '1955', book_type: 'Roman' },
      { name: 'Kuyucaklı Yusuf', artistName: 'Sabahattin Ali', book_date: '1937', book_type: 'Roman' },
    ],
  },
  {
    label: 'Tutunamayanlar vs Huzur',
    works: [
      { name: 'Tutunamayanlar', artistName: 'Oğuz Atay', book_date: '1972', book_type: 'Roman' },
      { name: 'Huzur', artistName: 'Ahmet Hamdi Tanpınar', book_date: '1949', book_type: 'Roman' },
    ],
  },
  {
    label: 'Aşk-ı Memnu vs Eylül',
    works: [
      { name: 'Aşk-ı Memnu', artistName: 'Halit Ziya Uşaklıgil', book_date: '1900', book_type: 'Roman' },
      { name: 'Eylül', artistName: 'Mehmet Rauf', book_date: '1901', book_type: 'Psikolojik Roman' },
    ],
  },
  {
    label: 'Çalıkuşu vs Sinekli Bakkal',
    works: [
      { name: 'Çalıkuşu', artistName: 'Reşat Nuri Güntekin', book_date: '1922', book_type: 'Roman' },
      { name: 'Sinekli Bakkal', artistName: 'Halide Edib Adıvar', book_date: '1936', book_type: 'Roman' },
    ],
  },
];

// Sade vurgu tonları: eserleri ayırt etmek için yalnızca nokta ve çubuklarda
const WORK_COLOR_ACCENTS = [
  { bar: 'bg-blue-600 dark:bg-blue-400' },
  { bar: 'bg-neutral-900 dark:bg-white' },
  { bar: 'bg-neutral-400' },
  { bar: 'bg-blue-300 dark:bg-blue-200' },
];

export default function CompareWorksPage() {
  return (
    <Suspense fallback={null}>
      <CompareWorksInner />
    </Suspense>
  );
}

function CompareWorksInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const [selectedWorks, setSelectedWorks] = useState<WorkSlot[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<DbBook[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<CompareWorksData | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'matrix' | 'thematic' | 'period' | 'style' | 'compare'>('matrix');
  const [copied, setCopied] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const isInitialLoaded = useRef(false);

  // Auto-scroll to results area when comparison is generated
  useEffect(() => {
    if (analysisResult && resultsRef.current) {
      const timer = setTimeout(() => {
        resultsRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [analysisResult]);

  // Load initial books from URL query param `ids` once on mount
  useEffect(() => {
    if (isInitialLoaded.current) return;
    const idsParam = searchParams.get('ids') || searchParams.get('works');
    if (idsParam) {
      isInitialLoaded.current = true;
      const ids = idsParam.split(',').filter(Boolean);
      fetchInitialBooksByIds(ids);
    } else if (selectedWorks.length === 0) {
      isInitialLoaded.current = true;
      setSelectedWorks(PRESET_COMPARISONS[0].works);
    }
  }, [searchParams]);

  const fetchInitialBooksByIds = async (ids: string[]) => {
    try {
      const slots: WorkSlot[] = [];
      for (const id of ids) {
        const res = await fetch(`/api/book/${id}`);
        if (res.ok) {
          const b = await res.json();
          slots.push({
            id: b.id,
            name: b.name,
            artistName: b.artist?.name || 'Yazar',
            image: b.image,
            book_date: b.book_date,
            book_type: b.book_type,
          });
        }
      }
      if (slots.length >= 1) {
        setSelectedWorks(slots);
      }
    } catch (err) {
      console.error('Initial books fetch error:', err);
    }
  };

  // Search DB books when searching
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/book?search=${encodeURIComponent(searchQuery)}&limit=6`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.books || []);
        }
      } catch (err) {
        console.error('Book search error:', err);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Handle click outside search dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setActiveSlotIndex(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addBookToSlot = (book: DbBook, slotIdx?: number) => {
    const newSlot: WorkSlot = {
      id: book.id,
      name: book.name,
      artistName: book.artist?.name || 'Yazar',
      image: book.image,
      book_date: book.book_date,
      book_type: book.book_type,
    };

    let updated = [...selectedWorks];
    if (typeof slotIdx === 'number' && slotIdx < updated.length) {
      updated[slotIdx] = newSlot;
    } else {
      updated.push(newSlot);
    }

    setSelectedWorks(updated);
    setSearchQuery('');
    setActiveSlotIndex(null);
  };

  const addCustomBook = (slotIdx?: number) => {
    if (!searchQuery.trim()) return;
    const parts = searchQuery.split('-');
    const name = parts[0].trim();
    const artistName = parts[1] ? parts[1].trim() : 'Bilinmeyen Yazar';

    const newSlot: WorkSlot = {
      name,
      artistName,
    };

    let updated = [...selectedWorks];
    if (typeof slotIdx === 'number' && slotIdx < updated.length) {
      updated[slotIdx] = newSlot;
    } else {
      updated.push(newSlot);
    }

    setSelectedWorks(updated);
    setSearchQuery('');
    setActiveSlotIndex(null);
  };

  const removeWork = (index: number) => {
    const updated = selectedWorks.filter((_, i) => i !== index);
    setSelectedWorks(updated);
    if (updated.length < 2) {
      setAnalysisResult(null);
    }
  };

  const runComparison = async (worksToCompare = selectedWorks) => {
    if (worksToCompare.length < 2) {
      toast({
        title: 'Yetersiz Eser',
        description: 'Karşılaştırma yapmak için lütfen en az 2 eser seçin.',
        variant: 'destructive',
      });
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);

    try {
      const dbWorkIds = worksToCompare.filter((w) => w.id && !w.id.startsWith('custom-')).map((w) => w.id as string);
      const customWorks = worksToCompare
        .filter((w) => !w.id || w.id.startsWith('custom-'))
        .map((w) => ({
          name: w.name,
          artistName: w.artistName,
        }));

      const res = await fetch('/api/ai/compare-works', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workIds: dbWorkIds,
          customWorks,
        }),
      });
      if (await promptSignInIfNeeded(res)) return;

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Karşılaştırma analizi alınamadı.');
      }

      setAnalysisResult(data.data);

      if (dbWorkIds.length > 0) {
        router.replace(`/karsilastir?ids=${dbWorkIds.join(',')}`, { scroll: false });
      }
    } catch (err) {
      console.error('Comparison trigger error:', err);
      setAnalysisError(err instanceof Error ? err.message : 'Karşılaştırma sırasında hata oluştu.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCopyAnalysis = () => {
    if (!analysisResult) return;
    const text = `📖 ESER KARŞILAŞTIRMA VE EDEBİ ANALİZİ
${analysisResult.works.map((w) => `${w.name} (${w.artistName})`).join(' VS ')}

📌 Özet: ${analysisResult.overview}

📊 Dönemsel & Tematik Matrix:
${analysisResult.criteriaMatrix.map((row) => `${row.criterion}: ${Object.values(row.values).join(' | ')}`).join('\n')}

💡 Sonuç: ${analysisResult.verdict}

Edebi Haritam - edebiharitam.com.tr`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({ title: 'Kopyalandı!', description: 'Karşılaştırma özeti panoya kopyalandı.' });
    setTimeout(() => setCopied(false), 2000);
  };

  const canCompare = selectedWorks.length >= 2 && !analyzing;
  const TABS = [
    { value: 'matrix' as const, label: 'Matris' },
    { value: 'thematic' as const, label: 'Tema' },
    { value: 'period' as const, label: 'Dönem' },
    { value: 'style' as const, label: 'Akım ve üslup' },
    { value: 'compare' as const, label: 'Benzerlik ve fark' },
  ];

  return (
    <PageShell>
      <PageHero
        eyebrow="Yapay zekâ destekli"
        title="Karşılaştır"
        description="İki ila dört eser seçin; tema, dönem, anlatım ve üslup bakımından yan yana inceleyin."
      >
        <button onClick={() => runComparison()} disabled={!canCompare} className={pillBtn.accent}>
          {analyzing ? <Image src={aiGif} alt="" width={18} height={18} unoptimized /> : <Scale className="size-4" />}
          {analyzing ? 'Analiz ediliyor…' : `Karşılaştır${selectedWorks.length ? ` (${selectedWorks.length})` : ''}`}
        </button>
      </PageHero>

      {/* Hazır ikililer */}
      <div className="no-scrollbar -mx-5 mb-6 flex items-center gap-2 overflow-x-auto px-5 lg:-mx-6 lg:px-6">
        <span className="shrink-0 text-[13px] font-medium text-neutral-500">Popüler:</span>
        {PRESET_COMPARISONS.map((preset) => (
          <button
            key={preset.label}
            onClick={() => {
              setSelectedWorks(preset.works);
              runComparison(preset.works);
            }}
            className="press h-9 shrink-0 rounded-full bg-black/[0.04] px-4 text-[13.5px] font-medium text-neutral-700 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-300 dark:hover:bg-white/[0.1]"
          >
            {preset.label.replace(' vs ', ' · ')}
          </button>
        ))}
      </div>

      {/* Eser seçimi */}
      <div ref={dropdownRef} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {selectedWorks.map((work, idx) => {
            const accent = WORK_COLOR_ACCENTS[idx % WORK_COLOR_ACCENTS.length];
            const isDb = work.id && !work.id.startsWith('custom-');
            return (
              <motion.div
                key={work.id || `${work.name}-${idx}`}
                layout
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="group relative flex flex-col rounded-[24px] border border-black/[0.06] bg-white p-4 dark:border-white/[0.07] dark:bg-white/[0.03]"
              >
                <button
                  onClick={() => removeWork(idx)}
                  className="absolute right-3 top-3 z-10 flex size-7 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 opacity-100 transition-opacity hover:bg-black/[0.1] dark:bg-white/[0.08] sm:opacity-0 sm:group-hover:opacity-100"
                  aria-label="Eseri kaldır"
                >
                  <X className="size-3.5" />
                </button>
                <div className="mx-auto w-24 sm:w-28">
                  <BookCover src={work.image} title={work.name} sizes="112px" className="shadow-[0_12px_30px_-12px_rgba(0,0,0,0.35)]" />
                </div>
                <div className="mt-4 text-center">
                  <p className="flex items-center justify-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-neutral-400">
                    <span className={`size-2 rounded-full ${accent.bar}`} /> Eser {idx + 1}
                  </p>
                  <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.01em]">
                    {isDb ? (
                      <Link href={`/eser/${work.id}`} target="_blank" className="hover:underline">
                        {work.name}
                      </Link>
                    ) : (
                      work.name
                    )}
                  </h3>
                  <p className="mt-0.5 truncate text-[13px] text-neutral-500">
                    {work.artistName || 'Yazar belirtilmedi'}
                    {work.book_date && ` · ${work.book_date}`}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {selectedWorks.length < 4 && (
          <motion.div
            layout
            className={`relative flex min-h-[260px] flex-col rounded-[24px] border border-dashed border-black/[0.12] p-4 transition-colors dark:border-white/[0.12] ${
              activeSlotIndex === null ? 'items-center justify-center hover:border-blue-500/50 hover:bg-blue-500/[0.03]' : 'bg-white dark:bg-white/[0.03]'
            }`}
          >
            {activeSlotIndex === null ? (
              <button onClick={() => setActiveSlotIndex(selectedWorks.length)} className="flex size-full flex-col items-center justify-center gap-3 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 dark:bg-white/[0.08]">
                  <Plus className="size-5" />
                </span>
                <span className="text-[14.5px] font-medium">Eser ekle</span>
                <span className="text-[12.5px] text-neutral-500">Kütüphaneden seçin ya da yazın</span>
              </button>
            ) : (
              <div className="w-full">
                <label className="flex h-10 items-center gap-2 rounded-[14px] bg-black/[0.04] px-3 dark:bg-white/[0.06]">
                  <Search className="size-4 text-neutral-400" />
                  <input
                    type="text"
                    placeholder="Eser ya da yazar…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setActiveSlotIndex(null);
                      if (e.key === 'Enter' && searchResults[0]) addBookToSlot(searchResults[0], activeSlotIndex);
                    }}
                    autoFocus
                    className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-neutral-400"
                  />
                </label>
                <div className="mt-2 max-h-56 space-y-0.5 overflow-y-auto">
                  {searching && <p className="p-3 text-center text-[13px] text-neutral-400">Aranıyor…</p>}
                  {searchResults.map((b) => (
                    <button key={b.id} onClick={() => addBookToSlot(b, activeSlotIndex)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]">
                      <BookCover src={b.image} title={b.name} sizes="32px" className="w-8 shrink-0 rounded-[4px]" />
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-medium">{b.name}</span>
                        <span className="block truncate text-[12px] text-neutral-500">{b.artist?.name}</span>
                      </span>
                    </button>
                  ))}
                  {searchQuery.trim() && (
                    <button onClick={() => addCustomBook(activeSlotIndex)} className="flex w-full items-center gap-2 rounded-xl p-2.5 text-left text-[13px] font-medium text-blue-600 hover:bg-blue-500/[0.06] dark:text-blue-400">
                      <Plus className="size-4" /> &ldquo;{searchQuery}&rdquo; olarak ekle
                    </button>
                  )}
                </div>
                <p className="mt-2 text-[11.5px] text-neutral-400">İpucu: kütüphanede yoksa &ldquo;Eser - Yazar&rdquo; biçiminde yazın.</p>
                <button onClick={() => setActiveSlotIndex(null)} className="mt-2 text-[13px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
                  Vazgeç
                </button>
              </div>
            )}
          </motion.div>
        )}
      </div>

      {selectedWorks.length === 1 && !analysisResult && (
        <p className="mt-4 text-center text-[14px] text-neutral-500">Karşılaştırmak için bir eser daha ekleyin.</p>
      )}

      {analysisError && (
        <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex items-center gap-2 rounded-2xl bg-red-500/10 px-4 py-3 text-[14px] text-red-600 dark:text-red-400">
          <Info className="size-4" /> {analysisError}
        </motion.p>
      )}

      {/* Analiz iskeleti */}
      {analyzing && (
        <div className="mt-12 animate-pulse space-y-4">
          <div className="h-5 w-40 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
          <div className="h-4 w-full rounded-full bg-black/[0.05] dark:bg-white/[0.05]" />
          <div className="h-4 w-5/6 rounded-full bg-black/[0.05] dark:bg-white/[0.05]" />
          <div className="h-48 rounded-[24px] bg-black/[0.04] dark:bg-white/[0.04]" />
        </div>
      )}

      {/* ───────── Sonuç ───────── */}
      {analysisResult && !analyzing && (
        <motion.div ref={resultsRef} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="mt-14 scroll-mt-28 space-y-8">
          <section className="relative overflow-hidden rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-[0_10px_40px_-12px_rgba(69,82,230,0.2)] dark:border-white/[0.08] dark:bg-white/[0.04] sm:p-8">
            <span aria-hidden className="absolute -right-24 -top-24 size-64 rounded-full bg-blue-500/10 blur-3xl" />
            <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">
                <Sparkles className="size-4" /> Genel bakış
              </p>
              <div className="flex gap-2">
                <button onClick={handleCopyAnalysis} className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-black/[0.05] px-4 text-[13px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08]">
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? 'Kopyalandı' : 'Kopyala'}
                </button>
                <button onClick={() => runComparison()} className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-black/[0.05] px-4 text-[13px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08]">
                  <RotateCcw className="size-4" /> Yeniden
                </button>
              </div>
            </div>
            <p className="relative mt-4 max-w-4xl text-pretty text-[17px] leading-relaxed text-neutral-800 dark:text-neutral-200">{analysisResult.overview}</p>
          </section>

          <div className="flex justify-center">
            <Segmented layoutId="compare-tab" value={activeTab} onChange={setActiveTab} options={TABS} />
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}>
              {activeTab === 'matrix' && (
                <div className="space-y-8">
                  <div className="overflow-hidden rounded-[24px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] border-collapse text-left">
                        <thead>
                          <tr className="border-b border-black/[0.06] dark:border-white/[0.07]">
                            <th className="w-1/5 px-5 py-4 text-[12px] font-semibold uppercase tracking-[0.06em] text-neutral-400">Ölçüt</th>
                            {analysisResult.works.map((w, i) => (
                              <th key={w.id} className="px-5 py-4">
                                <span className="flex items-center gap-2 text-[14px] font-semibold">
                                  <span className={`size-2 shrink-0 rounded-full ${WORK_COLOR_ACCENTS[i % WORK_COLOR_ACCENTS.length].bar}`} />
                                  {w.name}
                                </span>
                                <span className="ml-4 block text-[12px] font-normal text-neutral-500">{w.artistName}</span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.05] text-[14px] dark:divide-white/[0.06]">
                          {analysisResult.criteriaMatrix.map((row, r) => (
                            <tr key={r} className="align-top">
                              <td className="px-5 py-4 font-medium text-neutral-500">{row.criterion}</td>
                              {analysisResult.works.map((w) => (
                                <td key={w.id} className="px-5 py-4 leading-relaxed text-neutral-800 dark:text-neutral-200">
                                  {row.values[w.id] || <span className="text-neutral-400">—</span>}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {analysisResult.radarMetrics?.length > 0 && (
                    <div>
                      <h3 className="mb-4 text-[22px] font-semibold tracking-[-0.02em]">Boyutlar</h3>
                      <div className="grid gap-4 md:grid-cols-2">
                        {analysisResult.radarMetrics.map((m, mi) => (
                          <div key={mi} className="rounded-[22px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03]">
                            <p className="mb-4 text-[14px] font-semibold">{m.metric}</p>
                            <div className="space-y-3">
                              {analysisResult.works.map((w, wi) => {
                                const score = m.scores[w.id] ?? 0;
                                return (
                                  <div key={w.id}>
                                    <div className="mb-1 flex justify-between text-[12.5px]">
                                      <span className="truncate text-neutral-600 dark:text-neutral-400">{w.name}</span>
                                      <span className="font-semibold tabular-nums">{score}</span>
                                    </div>
                                    <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                                      <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${score}%` }}
                                        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: mi * 0.05 }}
                                        className={`h-full rounded-full ${WORK_COLOR_ACCENTS[wi % WORK_COLOR_ACCENTS.length].bar}`}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {(['thematic', 'period', 'style'] as const).includes(activeTab as 'thematic') && (() => {
                const block = activeTab === 'thematic' ? analysisResult.thematicAnalysis : activeTab === 'period' ? analysisResult.periodContext : analysisResult.movementAndStyle;
                return (
                  <article className="mx-auto max-w-3xl">
                    <h3 className="text-[28px] font-semibold tracking-[-0.03em]">{block.title}</h3>
                    <p className="mt-4 whitespace-pre-line text-[17px] leading-[1.75] text-neutral-700 dark:text-neutral-300">{block.content}</p>
                  </article>
                );
              })()}

              {activeTab === 'compare' && (
                <div className="grid gap-6 md:grid-cols-2">
                  {[
                    { title: 'Benzerlikler', icon: CheckCircle2, items: analysisResult.similarities },
                    { title: 'Farklılıklar', icon: ArrowRightLeft, items: analysisResult.differences },
                  ].map((col) => (
                    <section key={col.title}>
                      <h3 className="mb-3 flex items-center gap-2 text-[20px] font-semibold tracking-[-0.02em]">
                        <col.icon className="size-5 text-neutral-400" /> {col.title}
                      </h3>
                      <ul className="divide-y divide-black/[0.05] overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:divide-white/[0.06] dark:border-white/[0.07] dark:bg-white/[0.03]">
                        {col.items.map((it, i) => (
                          <motion.li key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.04 }} className="p-4">
                            <p className="text-[14.5px] font-semibold">{it.title}</p>
                            <p className="mt-1 text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">{it.description}</p>
                          </motion.li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <section className="rounded-[28px] bg-neutral-900 p-7 text-white dark:bg-white dark:text-neutral-900 sm:p-9">
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] opacity-60">Sonuç</p>
            <p className="mt-3 max-w-4xl font-serif text-[22px] leading-snug sm:text-[26px]">&ldquo;{analysisResult.verdict}&rdquo;</p>
          </section>
        </motion.div>
      )}

      {/* Mobilde altta sabit karşılaştır düğmesi */}
      {selectedWorks.length >= 2 && !analysisResult && !analyzing && (
        <div className="fixed inset-x-4 bottom-[8.75rem] z-40 sm:hidden">
          <button onClick={() => runComparison()} className="press flex h-12 w-full items-center justify-center gap-2 rounded-full bg-blue-600 text-[15px] font-medium text-white shadow-[0_10px_30px_-8px_rgba(69,82,230,0.6)]">
            <Scale className="size-4" /> {selectedWorks.length} eseri karşılaştır
          </button>
        </div>
      )}
    </PageShell>
  );
}
