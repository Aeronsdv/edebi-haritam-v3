'use client';

import React, { useState, useEffect, useRef } from 'react';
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
import { PageBreadcrumb } from '@/components/ui/PageBreadcrumb';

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

const WORK_COLOR_ACCENTS = [
  { bg: 'bg-violet-500/10 dark:bg-violet-500/20', text: 'text-violet-600 dark:text-violet-400', border: 'border-violet-500/30', bar: 'bg-violet-500' },
  { bg: 'bg-blue-500/10 dark:bg-blue-500/20', text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-500/30', bar: 'bg-blue-500' },
  { bg: 'bg-orange-500/10 dark:bg-orange-500/20', text: 'text-orange-600 dark:text-orange-400', border: 'border-orange-500/30', bar: 'bg-orange-500' },
  { bg: 'bg-neutral-500/10 dark:bg-neutral-500/20', text: 'text-neutral-600 dark:text-neutral-400', border: 'border-neutral-500/30', bar: 'bg-neutral-500' },
];

export default function CompareWorksPage() {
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

  return (
    <div className="min-h-screen pb-24 pt-4">
      <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
        
        {/* Navigation Breadcrumb Bar */}
        <PageBreadcrumb
          backHref="/eserler"
          backTitle="Eserlere Dön"
          className="w-full"
          items={[
            { label: 'Eserler', href: '/eserler' },
            { label: 'Eser Karşılaştırma', isCurrent: true },
          ]}
        />

        {/* HERO HEADER CARD */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="p-6 sm:p-7 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 relative overflow-hidden"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 relative z-10">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-blue-500/10 px-3 py-1 text-xs font-bold text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
                <Sparkles size={13} />
                <span>Yapay Zeka Destekli Karşılaştırma</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
                Eser Karşılaştırma & Edebi Analiz
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                İki veya daha fazla edebi eseri seçin; tematik yapı, dönemsel bağlam, anlatım tekniği ve akım yönünden detaylı yapay zekâ analizini keşfedin.
              </p>
            </div>

            <button
              onClick={() => runComparison()}
              disabled={analyzing || selectedWorks.length < 2}
              className={`w-full sm:w-auto px-6 py-3 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md shrink-0 hover:scale-105 active:scale-95 ${
                analyzing || selectedWorks.length < 2
                  ? 'bg-black/5 dark:bg-white/5 text-neutral-400 cursor-not-allowed border-2 border-black/5 dark:border-white/5 hover:scale-100'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20'
              }`}
            >
              {analyzing ? (
                <>
                  <Image src={aiGif} alt="AI" width={20} height={20} unoptimized />
                  <span>Analiz Ediliyor...</span>
                </>
              ) : (
                <>
                  <Scale size={16} />
                  <span>Karşılaştır ({selectedWorks.length})</span>
                </>
              )}
            </button>
          </div>
        </motion.div>

        {/* QUICK PRESET BUTTONS */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="p-5 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 space-y-3"
        >
          <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-2">
            <BookMarked size={14} className="text-blue-500" /> Popüler Karşılaştırma İkilileri:
          </h3>
          <div className="flex flex-wrap gap-2">
            {PRESET_COMPARISONS.map((preset, idx) => (
              <motion.button
                key={idx}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setSelectedWorks(preset.works);
                  runComparison(preset.works);
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/40 text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-black/60 transition-colors flex items-center gap-1.5"
              >
                <Sparkle size={12} className="text-amber-500" />
                <span>{preset.label}</span>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* WORK SELECTOR SLOTS SECTION */}
        <div ref={dropdownRef}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AnimatePresence mode="popLayout">
              {selectedWorks.map((work, idx) => {
                const accent = WORK_COLOR_ACCENTS[idx % WORK_COLOR_ACCENTS.length];
                return (
                  <motion.div
                    key={work.id || `${work.name}-${idx}`}
                    layout
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 10 }}
                    transition={{ duration: 0.25 }}
                    whileHover={{ y: -3, scale: 1.01 }}
                    className="relative rounded-3xl p-5 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 hover:border-blue-500/40 flex flex-col justify-between group shadow-sm"
                  >
                    <button
                      onClick={() => removeWork(idx)}
                      className="absolute top-3.5 right-3.5 p-1.5 rounded-xl dark:bg-white/10 bg-black/10 hover:dark:bg-red-500/20 hover:bg-red-100 text-neutral-400 hover:text-red-500 transition-colors"
                      title="Eseri Kaldır"
                    >
                      <X size={15} />
                    </button>

                    <div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-lg dark:bg-white/10 bg-black/10 mb-3.5 text-neutral-700 dark:text-neutral-300">
                        <span className={`w-2 h-2 rounded-full ${accent.bar}`} /> Eser {idx + 1}
                      </div>

                      <div className="flex gap-3 items-start">
                        {work.image ? (
                          <div className="relative w-14 h-20 rounded-2xl overflow-hidden shadow-sm shrink-0 border dark:border-white/10 border-black/10">
                            <Image src={work.image} alt={work.name} fill className="object-cover transition-transform duration-500 group-hover:scale-105" />
                          </div>
                        ) : (
                          <div className="w-14 h-20 rounded-2xl dark:bg-white/10 bg-black/10 flex items-center justify-center shrink-0 border dark:border-white/10 border-black/10">
                            <BookOpen size={20} className="text-neutral-400" />
                          </div>
                        )}

                        <div className="pr-4">
                          <h4 className="font-bold text-sm dark:text-white text-neutral-900 line-clamp-2 leading-snug">
                            {work.name}
                          </h4>
                          <p className={`text-xs font-semibold ${accent.text} mt-1 flex items-center gap-1`}>
                            <Feather size={12} /> {work.artistName || 'Yazar Belirtilmedi'}
                          </p>

                          {work.book_date && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-neutral-400 mt-2 font-medium">
                              <Calendar size={11} /> {work.book_date}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t dark:border-white/5 border-black/5 flex justify-between items-center text-xs font-semibold">
                      <span className="text-neutral-400 text-[11px]">{work.book_type || 'Roman'}</span>
                      {work.id && !work.id.startsWith('custom-') && (
                        <Link
                          href={`/eser/${work.id}`}
                          target="_blank"
                          className="text-blue-500 hover:underline flex items-center gap-0.5 text-xs"
                        >
                          Detay <ArrowRightLeft size={10} />
                        </Link>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {/* Add Slot Button / Search Input */}
            {selectedWorks.length < 4 && (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.01 }}
                className="relative rounded-3xl border-2 border-dashed dark:border-white/10 border-black/10 p-5 min-h-[170px] flex flex-col items-center justify-center text-center hover:border-blue-500/50 dark:bg-white/5 bg-black/5"
              >
                {activeSlotIndex === null ? (
                  <button
                    onClick={() => setActiveSlotIndex(selectedWorks.length)}
                    className="w-full h-full flex flex-col items-center justify-center gap-2 text-neutral-400 hover:text-blue-500 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-2xl dark:bg-white/10 bg-black/10 flex items-center justify-center text-blue-500 shadow-sm">
                      <Plus size={20} />
                    </div>
                    <span className="font-bold text-xs sm:text-sm dark:text-neutral-200 text-neutral-800">Karşılaştırılacak Eser Ekle</span>
                    <span className="text-[11px] text-neutral-400">Veritabanından ara veya yaz</span>
                  </button>
                ) : (
                  <div className="w-full relative">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="relative w-full">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                        <input
                          type="text"
                          placeholder="Eser adı veya yazar yazın..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          autoFocus
                          className="w-full pl-9 pr-8 py-2 rounded-2xl dark:bg-neutral-900 bg-white border dark:border-white/10 border-black/10 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        {searchQuery && (
                          <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-200"
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Dropdown list */}
                    {(searchResults.length > 0 || searchQuery.trim().length > 0) && (
                      <div className="absolute top-full left-0 right-0 mt-2 max-h-60 overflow-y-auto rounded-2xl dark:bg-neutral-900 bg-white border dark:border-white/10 border-black/10 shadow-2xl z-50 p-2 space-y-1">
                        {searching && (
                          <div className="p-3 text-xs text-neutral-400 text-center">Aranıyor...</div>
                        )}

                        {searchResults.map((b) => (
                          <button
                            key={b.id}
                            onClick={() => addBookToSlot(b, activeSlotIndex)}
                            className="w-full text-left p-2.5 rounded-xl hover:dark:bg-white/10 hover:bg-neutral-100 flex items-center gap-3 transition-colors"
                          >
                            <div className="w-8 h-10 rounded-lg bg-neutral-200 dark:bg-neutral-800 relative overflow-hidden shrink-0">
                              {b.image ? (
                                <Image src={b.image} alt={b.name} fill className="object-cover" />
                              ) : (
                                <BookOpen size={14} className="m-auto text-neutral-400" />
                              )}
                            </div>
                            <div className="overflow-hidden">
                              <h5 className="font-bold text-xs text-neutral-900 dark:text-white truncate">
                                {b.name}
                              </h5>
                              <p className="text-[11px] text-neutral-500 truncate">{b.artist?.name}</p>
                            </div>
                          </button>
                        ))}

                        {searchQuery.trim().length > 0 && (
                          <button
                            onClick={() => addCustomBook(activeSlotIndex)}
                            className="w-full text-left p-2.5 rounded-xl dark:bg-blue-500/10 bg-blue-50 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-500/20 font-bold text-xs flex items-center gap-2 transition-colors border border-blue-500/20"
                          >
                            <Plus size={14} /> Özel Eser Olarak Ekle: "{searchQuery}"
                          </button>
                        )}
                      </div>
                    )}

                    <button
                      onClick={() => setActiveSlotIndex(null)}
                      className="mt-2 text-xs text-neutral-400 hover:underline font-semibold"
                    >
                      Vazgeç
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </div>

        {/* ERROR DISPLAY */}
        {analysisError && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 rounded-3xl dark:bg-red-500/10 bg-red-50 border-2 border-red-500/20 text-red-600 dark:text-red-400 text-xs sm:text-sm font-semibold flex items-center gap-2"
          >
            <Info size={18} /> {analysisError}
          </motion.div>
        )}

        {/* COMPARISON RESULTS CONTAINER */}
        {analysisResult && (
          <motion.div
            ref={resultsRef}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-6 scroll-mt-6 md:scroll-mt-8"
          >
            {/* OVERVIEW & ACTIONS CARD */}
            <div className="p-6 sm:p-7 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b dark:border-white/5 border-black/5">
                <div className="flex items-center gap-2 text-blue-500 font-bold text-sm sm:text-base">
                  <Sparkles size={18} /> AI Edebi Analiz Özeti
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyAnalysis}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold dark:bg-white/10 bg-black/10 hover:dark:bg-white/20 hover:bg-black/20 flex items-center gap-1.5 transition-all active:scale-95"
                  >
                    {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                    <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
                  </button>
                  <button
                    onClick={() => runComparison()}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold dark:bg-white/10 bg-black/10 hover:dark:bg-white/20 hover:bg-black/20 flex items-center gap-1.5 transition-all active:scale-95"
                  >
                    <RotateCcw size={13} /> Yeniden Analiz Et
                  </button>
                </div>
              </div>

              <p className="dark:text-neutral-200 text-neutral-800 text-sm sm:text-base leading-relaxed font-medium">
                {analysisResult.overview}
              </p>
            </div>

            {/* TABS NAVIGATION WITH ANIMATED INDICATOR */}
            <div className="p-1.5 rounded-2xl sm:rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'matrix' as const, label: 'Karşılaştırma Matrisi', icon: Scale },
                { id: 'thematic' as const, label: 'Tematik & İçerik', icon: BookOpen },
                { id: 'period' as const, label: 'Dönemsel Bağlam', icon: Calendar },
                { id: 'style' as const, label: 'Edebi Akım & Üslup', icon: Feather },
                { id: 'compare' as const, label: 'Benzerlik & Farklar', icon: ArrowRightLeft },
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-4 py-2.5 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm whitespace-nowrap transition-colors flex items-center justify-center gap-2 select-none shrink-0 ${
                      isActive
                        ? 'text-white font-bold'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeCompareTabIndicator"
                        className="absolute inset-0 rounded-xl sm:rounded-2xl bg-blue-600 shadow-md shadow-blue-500/20"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      <Icon size={15} />
                      <span>{tab.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENT WITH ANIMATE PRESENCE */}
            <AnimatePresence mode="wait">
              {/* TAB 1: COMPARISON MATRIX TABLE */}
              {activeTab === 'matrix' && (
                <motion.div
                  key="matrix"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-6"
                >
                  <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 overflow-hidden">
                    <div className="p-5 dark:bg-white/5 bg-black/5 border-b dark:border-white/5 border-black/5 flex justify-between items-center">
                      <h3 className="font-bold text-sm sm:text-base dark:text-white text-neutral-900 flex items-center gap-2">
                        <Scale size={18} className="text-blue-500" /> Kriter Bazlı Edebi Karşılaştırma Matrisi
                      </h3>
                      <span className="text-xs text-neutral-400 font-semibold">{analysisResult.works.length} Eser Karşılaştırılıyor</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[650px]">
                        <thead>
                          <tr className="border-b dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5">
                            <th className="py-3.5 px-5 text-xs font-bold uppercase tracking-wider text-neutral-400 w-1/4">Kriter</th>
                            {analysisResult.works.map((work, idx) => {
                              const accent = WORK_COLOR_ACCENTS[idx % WORK_COLOR_ACCENTS.length];
                              return (
                                <th key={work.id} className="py-3.5 px-5 font-bold text-xs sm:text-sm text-neutral-900 dark:text-white">
                                  <div className="flex items-center gap-2">
                                    <span className={`w-2.5 h-2.5 rounded-full ${accent.bar}`} />
                                    <div>
                                      <div className="leading-snug">{work.name}</div>
                                      <div className="text-[11px] font-normal text-neutral-400">{work.artistName}</div>
                                    </div>
                                  </div>
                                </th>
                              );
                            })}
                          </tr>
                        </thead>
                        <tbody className="divide-y dark:divide-white/5 divide-black/5 text-xs sm:text-sm">
                          {analysisResult.criteriaMatrix.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className="hover:dark:bg-white/5 hover:bg-neutral-100/50 transition-colors"
                            >
                              <td className="py-3.5 px-5 font-bold dark:text-neutral-200 text-neutral-800 dark:bg-white/5 bg-black/5 text-xs">
                                {row.criterion}
                              </td>
                              {analysisResult.works.map((work, wIdx) => {
                                const accent = WORK_COLOR_ACCENTS[wIdx % WORK_COLOR_ACCENTS.length];
                                const val = row.values[work.id] || 'Belirtilmedi';
                                return (
                                  <td key={work.id} className="py-3.5 px-5 dark:text-neutral-300 text-neutral-700 leading-relaxed text-xs">
                                    <span className={`inline-block font-semibold ${accent.text}`}>{val}</span>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* VISUAL DIMENSION BAR COMPARISON */}
                  {analysisResult.radarMetrics && analysisResult.radarMetrics.length > 0 && (
                    <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-6 space-y-6">
                      <h4 className="font-bold text-sm sm:text-base dark:text-white text-neutral-900 flex items-center gap-2">
                        📊 Edebi Boyut ve Yoğunluk Karşılaştırması (Puanlama)
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {analysisResult.radarMetrics.map((m, idx) => (
                          <div key={idx} className="p-4 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-3">
                            <h5 className="font-bold text-xs uppercase tracking-wider text-neutral-400">{m.metric}</h5>
                            <div className="space-y-2.5">
                              {analysisResult.works.map((work, wIdx) => {
                                const accent = WORK_COLOR_ACCENTS[wIdx % WORK_COLOR_ACCENTS.length];
                                const score = m.scores[work.id] || 75;
                                return (
                                  <div key={work.id} className="space-y-1">
                                    <div className="flex justify-between text-xs font-semibold">
                                      <span className="dark:text-neutral-300 text-neutral-700">{work.name}</span>
                                      <span className={accent.text}>{score} / 100</span>
                                    </div>
                                    <div className="w-full h-2 rounded-full dark:bg-white/10 bg-black/10 overflow-hidden">
                                      <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${score}%` }}
                                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: idx * 0.04 }}
                                        className={`h-full ${accent.bar} rounded-full`}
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
                </motion.div>
              )}

              {/* TAB 2: THEMATIC ANALYSIS */}
              {activeTab === 'thematic' && (
                <motion.div
                  key="thematic"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-6 sm:p-7 space-y-4"
                >
                  <h3 className="text-lg font-bold text-blue-500 flex items-center gap-2">
                    🎯 {analysisResult.thematicAnalysis.title}
                  </h3>
                  <p className="dark:text-neutral-300 text-neutral-700 text-sm leading-relaxed whitespace-pre-line">
                    {analysisResult.thematicAnalysis.content}
                  </p>
                </motion.div>
              )}

              {/* TAB 3: PERIOD CONTEXT */}
              {activeTab === 'period' && (
                <motion.div
                  key="period"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-6 sm:p-7 space-y-4"
                >
                  <h3 className="text-lg font-bold text-purple-500 flex items-center gap-2">
                    ⏳ {analysisResult.periodContext.title}
                  </h3>
                  <p className="dark:text-neutral-300 text-neutral-700 text-sm leading-relaxed whitespace-pre-line">
                    {analysisResult.periodContext.content}
                  </p>
                </motion.div>
              )}

              {/* TAB 4: MOVEMENT & STYLE */}
              {activeTab === 'style' && (
                <motion.div
                  key="style"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-6 sm:p-7 space-y-4"
                >
                  <h3 className="text-lg font-bold text-emerald-500 flex items-center gap-2">
                    ✍️ {analysisResult.movementAndStyle.title}
                  </h3>
                  <p className="dark:text-neutral-300 text-neutral-700 text-sm leading-relaxed whitespace-pre-line">
                    {analysisResult.movementAndStyle.content}
                  </p>
                </motion.div>
              )}

              {/* TAB 5: SIMILARITIES & DIFFERENCES */}
              {activeTab === 'compare' && (
                <motion.div
                  key="compare"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-5"
                >
                  {/* SIMILARITIES */}
                  <div className="rounded-3xl dark:bg-emerald-950/20 bg-emerald-50/50 border-2 border-emerald-500/20 p-5 sm:p-6 space-y-4">
                    <h4 className="font-bold text-base text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                      <CheckCircle2 size={18} /> Benzerlikler & Ortak Yönler
                    </h4>
                    <div className="space-y-2.5">
                      {analysisResult.similarities.map((item, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25, delay: idx * 0.04 }}
                          whileHover={{ y: -2, scale: 1.01 }}
                          className="p-3.5 rounded-2xl dark:bg-emerald-900/20 bg-emerald-100/40 border border-emerald-500/20"
                        >
                          <h5 className="font-bold text-xs sm:text-sm dark:text-emerald-200 text-emerald-900 mb-1">{item.title}</h5>
                          <p className="text-xs dark:text-emerald-300 text-emerald-800 leading-relaxed">{item.description}</p>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* DIFFERENCES */}
                  <div className="rounded-3xl dark:bg-indigo-950/20 bg-indigo-50/50 border-2 border-indigo-500/20 p-5 sm:p-6 space-y-4">
                    <h4 className="font-bold text-base text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                      <ArrowRightLeft size={18} /> Farklılıklar & Ayrışan Noktalar
                    </h4>
                    <div className="space-y-2.5">
                      {analysisResult.differences.map((item, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25, delay: idx * 0.04 }}
                          whileHover={{ y: -2, scale: 1.01 }}
                          className="p-3.5 rounded-2xl dark:bg-indigo-900/20 bg-indigo-100/40 border border-indigo-500/20"
                        >
                          <h5 className="font-bold text-xs sm:text-sm dark:text-indigo-200 text-indigo-900 mb-1">{item.title}</h5>
                          <p className="text-xs dark:text-indigo-300 text-indigo-800 leading-relaxed">{item.description}</p>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* FINAL VERDICT CARD */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-6 sm:p-7 space-y-2.5"
            >
              <h4 className="text-base font-bold text-amber-500 flex items-center gap-2">
                💡 Yapay Zeka Sonuç & Genel Edebi Değerlendirme
              </h4>
              <p className="dark:text-neutral-200 text-neutral-800 text-sm leading-relaxed italic">
                "{analysisResult.verdict}"
              </p>
            </motion.div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
