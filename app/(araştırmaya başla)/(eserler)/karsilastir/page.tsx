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
  Share2,
  Copy,
  Check,
  RotateCcw,
  Scale,
  Sparkle,
  BookMarked,
  Info,
} from 'lucide-react';
import aiGif from '@/public/ai.gif';
import { useToast } from '@/components/ui/use-toast';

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
  { bg: 'bg-blue-500/10 dark:bg-blue-500/20', text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-500/30', bar: 'bg-blue-500' },
  { bg: 'bg-emerald-500/10 dark:bg-emerald-500/20', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/30', bar: 'bg-emerald-500' },
  { bg: 'bg-purple-500/10 dark:bg-purple-500/20', text: 'text-purple-600 dark:text-purple-400', border: 'border-purple-500/30', bar: 'bg-purple-500' },
  { bg: 'bg-amber-500/10 dark:bg-amber-500/20', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/30', bar: 'bg-amber-500' },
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

  // Load initial books from URL query param `ids` or pre-select preset
  useEffect(() => {
    const idsParam = searchParams.get('ids') || searchParams.get('works');
    if (idsParam) {
      const ids = idsParam.split(',').filter(Boolean);
      fetchInitialBooksByIds(ids);
    } else if (selectedWorks.length === 0) {
      // Default to preset 1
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
        // If 1 book passed via URL, add a slot for user to select 2nd work
        if (slots.length === 1) {
          setSelectedWorks([slots[0]]);
        } else {
          setSelectedWorks(slots);
          runComparison(slots);
        }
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

      // Update URL query with selected work IDs if available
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
    const text = `📖 ESER KARŞILAŞTIRMA VE EDERİ ANALİZİ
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
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* HERO BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900/40 via-purple-900/30 to-black/60 border border-white/10 p-6 md:p-10 mb-8 shadow-2xl backdrop-blur-xl">
        <div className="absolute -right-10 -bottom-10 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20 text-xs font-semibold uppercase tracking-wider mb-4">
              <Sparkles size={14} className="animate-spin-slow" /> Yapay Zeka Edebi Analiz Aracı
            </div>
            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-tight mb-3">
              Eser Karşılaştırma & Analiz
            </h1>
            <p className="text-neutral-300 text-sm md:text-base leading-relaxed">
              İki veya daha fazla eseri seçin; tematik, dönemsel, anlatım tekniği ve edebi akım açısından derinlemesine AI destekli karşılaştırma matrisini keşfedin.
            </p>
          </div>

          <div className="flex items-center gap-3 self-stretch md:self-auto">
            <button
              onClick={() => runComparison()}
              disabled={analyzing || selectedWorks.length < 2}
              className={`w-full md:w-auto px-6 py-3.5 rounded-2xl font-bold text-sm md:text-base flex items-center justify-center gap-2.5 transition-all duration-300 shadow-xl ${
                analyzing || selectedWorks.length < 2
                  ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed border border-white/5'
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/25 hover:scale-105 active:scale-95'
              }`}
            >
              {analyzing ? (
                <>
                  <Image src={aiGif} alt="AI" width={22} height={22} unoptimized />
                  <span>Analiz Ediliyor...</span>
                </>
              ) : (
                <>
                  <Scale size={20} />
                  <span>Karşılaştır ({selectedWorks.length})</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* QUICK PRESET BUTTONS */}
      <div className="mb-8">
        <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3 flex items-center gap-2">
          <BookMarked size={14} /> Popüler Karşılaştırma İkilileri:
        </h3>
        <div className="flex flex-wrap gap-2.5">
          {PRESET_COMPARISONS.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => {
                setSelectedWorks(preset.works);
                runComparison(preset.works);
              }}
              className="px-4 py-2 rounded-xl text-xs md:text-sm font-medium dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 dark:text-neutral-200 text-neutral-700 border dark:border-white/10 border-black/10 transition-all duration-200 hover:scale-105 active:scale-95 flex items-center gap-1.5"
            >
              <Sparkle size={12} className="text-amber-400" />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* WORK SELECTOR SLOTS SECTION */}
      <div className="mb-10" ref={dropdownRef}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {selectedWorks.map((work, idx) => {
            const accent = WORK_COLOR_ACCENTS[idx % WORK_COLOR_ACCENTS.length];
            return (
              <div
                key={idx}
                className={`relative rounded-3xl border ${accent.border} ${accent.bg} p-5 transition-all duration-300 flex flex-col justify-between group shadow-lg`}
              >
                <button
                  onClick={() => removeWork(idx)}
                  className="absolute top-3 right-3 p-1.5 rounded-full dark:bg-black/40 bg-white/40 hover:dark:bg-red-500/20 hover:bg-red-100 hover:text-red-500 transition-colors"
                  title="Eseri Kaldır"
                >
                  <X size={16} />
                </button>

                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full dark:bg-black/30 bg-white/40 mb-3 w-fit">
                    <span className={`w-2 h-2 rounded-full ${accent.bar}`} /> Eser {idx + 1}
                  </div>

                  <div className="flex gap-3 items-start">
                    {work.image ? (
                      <div className="relative w-14 h-20 rounded-xl overflow-hidden shadow-md shrink-0 border border-white/10">
                        <Image src={work.image} alt={work.name} fill className="object-cover" />
                      </div>
                    ) : (
                      <div className="w-14 h-20 rounded-xl dark:bg-neutral-800 bg-neutral-200 flex items-center justify-center shrink-0 border border-white/10">
                        <BookOpen size={20} className="text-neutral-400" />
                      </div>
                    )}

                    <div className="pr-6">
                      <h4 className="font-bold text-base dark:text-white text-neutral-900 line-clamp-2 leading-snug">
                        {work.name}
                      </h4>
                      <p className={`text-xs font-medium ${accent.text} mt-0.5 flex items-center gap-1`}>
                        <Feather size={12} /> {work.artistName || 'Yazar Belirtilmedi'}
                      </p>

                      {work.book_date && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-neutral-400 mt-2">
                          <Calendar size={11} /> {work.book_date}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/5 flex justify-between items-center text-xs">
                  <span className="text-neutral-400">{work.book_type || 'Roman'}</span>
                  {work.id && !work.id.startsWith('custom-') && (
                    <Link
                      href={`/eser/${work.id}`}
                      target="_blank"
                      className="text-blue-500 hover:underline flex items-center gap-0.5"
                    >
                      Detay <ArrowRightLeft size={10} />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}

          {/* Add Slot Button / Search Input */}
          {selectedWorks.length < 4 && (
            <div className="relative rounded-3xl border-2 border-dashed dark:border-white/15 border-black/15 p-5 min-h-[160px] flex flex-col items-center justify-center text-center transition-all hover:border-blue-500/50 dark:bg-white/5 bg-black/5">
              {activeSlotIndex === null ? (
                <button
                  onClick={() => setActiveSlotIndex(selectedWorks.length)}
                  className="w-full h-full flex flex-col items-center justify-center gap-2 text-neutral-400 hover:text-blue-500 transition-colors"
                >
                  <div className="w-12 h-12 rounded-full dark:bg-white/10 bg-black/10 flex items-center justify-center text-blue-500">
                    <Plus size={24} />
                  </div>
                  <span className="font-semibold text-sm">Karşılaştırılacak Eser Ekle</span>
                  <span className="text-xs text-neutral-500">Veritabanından ara veya yaz</span>
                </button>
              ) : (
                <div className="w-full relative">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="relative w-full">
                      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="text"
                        placeholder="Eser adı veya yazar yazın..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        autoFocus
                        className="w-full pl-9 pr-8 py-2 rounded-xl dark:bg-neutral-900 bg-white border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-200"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Dropdown list */}
                  {(searchResults.length > 0 || searchQuery.trim().length > 0) && (
                    <div className="absolute top-full left-0 right-0 mt-2 max-h-60 overflow-y-auto rounded-2xl dark:bg-neutral-900 bg-white border border-neutral-200 dark:border-neutral-800 shadow-2xl z-50 p-2 space-y-1">
                      {searching && (
                        <div className="p-3 text-xs text-neutral-400 text-center">Aranıyor...</div>
                      )}

                      {searchResults.map((b) => (
                        <button
                          key={b.id}
                          onClick={() => addBookToSlot(b, activeSlotIndex)}
                          className="w-full text-left p-2.5 rounded-xl hover:dark:bg-white/10 hover:bg-neutral-100 flex items-center gap-3 transition-colors"
                        >
                          <div className="w-8 h-10 rounded bg-neutral-200 dark:bg-neutral-800 relative overflow-hidden shrink-0">
                            {b.image ? (
                              <Image src={b.image} alt={b.name} fill className="object-cover" />
                            ) : (
                              <BookOpen size={14} className="m-auto text-neutral-400" />
                            )}
                          </div>
                          <div className="overflow-hidden">
                            <h5 className="font-semibold text-xs text-neutral-900 dark:text-white truncate">
                              {b.name}
                            </h5>
                            <p className="text-[11px] text-neutral-500 truncate">{b.artist?.name}</p>
                          </div>
                        </button>
                      ))}

                      {searchQuery.trim().length > 0 && (
                        <button
                          onClick={() => addCustomBook(activeSlotIndex)}
                          className="w-full text-left p-2.5 rounded-xl dark:bg-blue-500/10 bg-blue-50 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-500/20 font-medium text-xs flex items-center gap-2 transition-colors border border-blue-500/20"
                        >
                          <Plus size={14} /> Özel Eser Olarak Ekle: "{searchQuery}"
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    onClick={() => setActiveSlotIndex(null)}
                    className="mt-2 text-xs text-neutral-500 hover:underline"
                  >
                    Vazgeç
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ERROR DISPLAY */}
      {analysisError && (
        <div className="mb-8 p-4 rounded-2xl dark:bg-red-500/15 bg-red-50 border border-red-500/30 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
          <Info size={18} /> {analysisError}
        </div>
      )}

      {/* COMPARISON RESULTS CONTAINER */}
      {analysisResult && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* OVERVIEW & ACTIONS BAR */}
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border dark:border-white/10 border-black/10 p-6 shadow-xl relative backdrop-blur-md">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4 pb-4 border-b dark:border-white/10 border-black/10">
              <div className="flex items-center gap-2 text-purple-400 font-bold text-lg">
                <Sparkles size={20} /> AI Edebi Analiz Özeti
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyAnalysis}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold dark:bg-white/10 bg-black/10 hover:dark:bg-white/20 hover:bg-black/20 flex items-center gap-1.5 transition-all"
                >
                  {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
                </button>
                <button
                  onClick={() => runComparison()}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold dark:bg-white/10 bg-black/10 hover:dark:bg-white/20 hover:bg-black/20 flex items-center gap-1.5 transition-all"
                >
                  <RotateCcw size={14} /> Yeniden Analiz Et
                </button>
              </div>
            </div>

            <p className="dark:text-neutral-200 text-neutral-800 text-base leading-relaxed font-medium">
              {analysisResult.overview}
            </p>
          </div>

          {/* TABS NAVIGATION */}
          <div className="flex border-b dark:border-white/10 border-black/10 overflow-x-auto gap-2 pb-1">
            <button
              onClick={() => setActiveTab('matrix')}
              className={`px-5 py-3 rounded-2xl font-bold text-sm whitespace-nowrap transition-all flex items-center gap-2 ${
                activeTab === 'matrix'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                  : 'dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5'
              }`}
            >
              <Scale size={16} /> Karşılaştırma Matrisi
            </button>
            <button
              onClick={() => setActiveTab('thematic')}
              className={`px-5 py-3 rounded-2xl font-bold text-sm whitespace-nowrap transition-all flex items-center gap-2 ${
                activeTab === 'thematic'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                  : 'dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5'
              }`}
            >
              🎯 Tematik & İçerik
            </button>
            <button
              onClick={() => setActiveTab('period')}
              className={`px-5 py-3 rounded-2xl font-bold text-sm whitespace-nowrap transition-all flex items-center gap-2 ${
                activeTab === 'period'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                  : 'dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5'
              }`}
            >
              ⏳ Dönemsel Bağlam
            </button>
            <button
              onClick={() => setActiveTab('style')}
              className={`px-5 py-3 rounded-2xl font-bold text-sm whitespace-nowrap transition-all flex items-center gap-2 ${
                activeTab === 'style'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                  : 'dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5'
              }`}
            >
              ✍️ Edebi Akım & Üslup
            </button>
            <button
              onClick={() => setActiveTab('compare')}
              className={`px-5 py-3 rounded-2xl font-bold text-sm whitespace-nowrap transition-all flex items-center gap-2 ${
                activeTab === 'compare'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                  : 'dark:text-neutral-400 text-neutral-600 hover:dark:bg-white/5 hover:bg-black/5'
              }`}
            >
              ⚡ Benzerlik & Farklar
            </button>
          </div>

          {/* TAB 1: COMPARISON MATRIX TABLE (USER SPECIFIED DESIGN) */}
          {activeTab === 'matrix' && (
            <div className="space-y-8">
              {/* ASCII TABLE SPEC EQUIVALENT COMPONENT */}
              <div className="rounded-3xl dark:bg-neutral-900/80 bg-white border dark:border-white/10 border-black/10 overflow-hidden shadow-2xl">
                <div className="p-5 dark:bg-white/5 bg-black/5 border-b dark:border-white/10 border-black/10 flex justify-between items-center">
                  <h3 className="font-bold text-lg dark:text-white text-neutral-900 flex items-center gap-2">
                    <Scale size={20} className="text-blue-500" /> Kriter Bazlı Edebi Karşılaştırma Matrisi
                  </h3>
                  <span className="text-xs text-neutral-400">{analysisResult.works.length} Eser Karşılaştırılıyor</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[650px]">
                    <thead>
                      <tr className="border-b dark:border-white/10 border-black/10 dark:bg-black/40 bg-neutral-100">
                        <th className="py-4 px-6 text-xs font-black uppercase text-neutral-400 w-1/4">Kriter</th>
                        {analysisResult.works.map((work, idx) => {
                          const accent = WORK_COLOR_ACCENTS[idx % WORK_COLOR_ACCENTS.length];
                          return (
                            <th key={work.id} className="py-4 px-6 font-bold text-sm text-neutral-900 dark:text-white">
                              <div className="flex items-center gap-2">
                                <span className={`w-3 h-3 rounded-full ${accent.bar}`} />
                                <div>
                                  <div className="leading-snug">{work.name}</div>
                                  <div className="text-xs font-normal text-neutral-400">{work.artistName}</div>
                                </div>
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-white/5 divide-black/5 text-sm">
                      {analysisResult.criteriaMatrix.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="hover:dark:bg-white/5 hover:bg-neutral-50 transition-colors"
                        >
                          <td className="py-4 px-6 font-bold dark:text-neutral-200 text-neutral-800 dark:bg-white/[0.02] bg-neutral-50/50">
                            {row.criterion}
                          </td>
                          {analysisResult.works.map((work, wIdx) => {
                            const accent = WORK_COLOR_ACCENTS[wIdx % WORK_COLOR_ACCENTS.length];
                            const val = row.values[work.id] || 'Belirtilmedi';
                            return (
                              <td key={work.id} className="py-4 px-6 dark:text-neutral-300 text-neutral-700 leading-relaxed">
                                <span className={`inline-block font-medium ${accent.text}`}>{val}</span>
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
                <div className="rounded-3xl dark:bg-neutral-900/80 bg-white border dark:border-white/10 border-black/10 p-6 shadow-xl space-y-6">
                  <h4 className="font-bold text-base dark:text-white text-neutral-900 flex items-center gap-2">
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
                                <div className="w-full h-2.5 rounded-full dark:bg-neutral-800 bg-neutral-200 overflow-hidden">
                                  <div
                                    className={`h-full ${accent.bar} transition-all duration-1000 rounded-full`}
                                    style={{ width: `${score}%` }}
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

          {/* TAB 2: THEMATIC ANALYSIS */}
          {activeTab === 'thematic' && (
            <div className="rounded-3xl dark:bg-neutral-900/80 bg-white border dark:border-white/10 border-black/10 p-8 shadow-xl space-y-4">
              <h3 className="text-xl font-bold text-blue-500 flex items-center gap-2">
                🎯 {analysisResult.thematicAnalysis.title}
              </h3>
              <p className="dark:text-neutral-300 text-neutral-700 text-base leading-relaxed whitespace-pre-line">
                {analysisResult.thematicAnalysis.content}
              </p>
            </div>
          )}

          {/* TAB 3: PERIOD CONTEXT */}
          {activeTab === 'period' && (
            <div className="rounded-3xl dark:bg-neutral-900/80 bg-white border dark:border-white/10 border-black/10 p-8 shadow-xl space-y-4">
              <h3 className="text-xl font-bold text-purple-500 flex items-center gap-2">
                ⏳ {analysisResult.periodContext.title}
              </h3>
              <p className="dark:text-neutral-300 text-neutral-700 text-base leading-relaxed whitespace-pre-line">
                {analysisResult.periodContext.content}
              </p>
            </div>
          )}

          {/* TAB 4: MOVEMENT & STYLE */}
          {activeTab === 'style' && (
            <div className="rounded-3xl dark:bg-neutral-900/80 bg-white border dark:border-white/10 border-black/10 p-8 shadow-xl space-y-4">
              <h3 className="text-xl font-bold text-emerald-500 flex items-center gap-2">
                ✍️ {analysisResult.movementAndStyle.title}
              </h3>
              <p className="dark:text-neutral-300 text-neutral-700 text-base leading-relaxed whitespace-pre-line">
                {analysisResult.movementAndStyle.content}
              </p>
            </div>
          )}

          {/* TAB 5: SIMILARITIES & DIFFERENCES */}
          {activeTab === 'compare' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* SIMILARITIES */}
              <div className="rounded-3xl dark:bg-emerald-950/20 bg-emerald-50/50 border border-emerald-500/30 p-6 shadow-xl space-y-4">
                <h4 className="font-bold text-lg text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 size={20} /> Benzerlikler & Ortak Yönler
                </h4>
                <div className="space-y-3">
                  {analysisResult.similarities.map((item, idx) => (
                    <div key={idx} className="p-4 rounded-2xl dark:bg-emerald-900/20 bg-emerald-100/40 border border-emerald-500/20">
                      <h5 className="font-bold text-sm dark:text-emerald-200 text-emerald-900 mb-1">{item.title}</h5>
                      <p className="text-xs dark:text-emerald-300 text-emerald-800 leading-relaxed">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* DIFFERENCES */}
              <div className="rounded-3xl dark:bg-indigo-950/20 bg-indigo-50/50 border border-indigo-500/30 p-6 shadow-xl space-y-4">
                <h4 className="font-bold text-lg text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                  <ArrowRightLeft size={20} /> Farklılıklar & Ayrışan Noktalar
                </h4>
                <div className="space-y-3">
                  {analysisResult.differences.map((item, idx) => (
                    <div key={idx} className="p-4 rounded-2xl dark:bg-indigo-900/20 bg-indigo-100/40 border border-indigo-500/20">
                      <h5 className="font-bold text-sm dark:text-indigo-200 text-indigo-900 mb-1">{item.title}</h5>
                      <p className="text-xs dark:text-indigo-300 text-indigo-800 leading-relaxed">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* FINAL VERDICT CARD */}
          <div className="rounded-3xl bg-gradient-to-r from-blue-900/30 via-purple-900/30 to-black/60 border border-purple-500/30 p-8 shadow-2xl space-y-3 backdrop-blur-xl">
            <h4 className="text-lg font-bold text-amber-400 flex items-center gap-2">
              💡 Yapay Zeka Sonuç & Genel Edebi Değerlendirme
            </h4>
            <p className="dark:text-neutral-200 text-neutral-800 text-base leading-relaxed italic">
              "{analysisResult.verdict}"
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
