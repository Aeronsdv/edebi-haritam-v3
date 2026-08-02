'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Sparkles, Brain, BookOpen, UserPen, MapPin, Layers, ChevronRight, Compass } from 'lucide-react';
import aiGif from '@/public/ai.gif';

interface RecommendedItem {
  id: string;
  type: 'book' | 'artist' | 'collection' | 'route';
  title: string;
  description: string;
  image: string | null;
  url: string;
  score: number;
  badgeReason: string;
  aiExplanation: string;
  metadata: {
    artistName?: string;
    bookType?: string;
    views?: number;
    markerCount?: number;
    authorName?: string;
  };
}

interface SummaryData {
  topGenre?: string;
  topArtist?: string;
  totalInteractions: number;
  recommendations: RecommendedItem[];
}

export function PersonalizedRecommendationsTab() {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/ai/recommendations?limit=8');
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setSummary(data.summary || { totalInteractions: 0, recommendations: data.recommendations || [] });
          }
        }
      } catch (err) {
        console.error('Error loading profile recommendations:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'book':
        return <BookOpen size={16} className="text-blue-400" />;
      case 'artist':
        return <UserPen size={16} className="text-purple-400" />;
      case 'collection':
        return <Layers size={16} className="text-emerald-400" />;
      case 'route':
        return <MapPin size={16} className="text-amber-400" />;
      default:
        return <Sparkles size={16} className="text-blue-400" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 rounded-3xl dark:bg-white/5 bg-black/5 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-48 rounded-3xl dark:bg-white/5 bg-black/5 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const recommendations = summary?.recommendations || [];

  return (
    <div className="space-y-8">
      {/* Overview Stats Bar */}
      <div className="p-6 rounded-3xl dark:bg-neutral-900/80 bg-white/80 border dark:border-white/10 border-neutral-200/80 shadow-md backdrop-blur-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl -z-10" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-gradient-to-tr from-purple-600 to-blue-600 text-white shadow-lg shadow-purple-600/20">
              <Brain size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold dark:text-white text-neutral-900">
                  Edebi Öneri Radarınız
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/20 rounded-full">
                  <Image src={aiGif} alt="AI" width={14} height={14} unoptimized className="inline-block" />
                  Yapay Zeka Analizi
                </span>
              </div>
              <p className="text-sm dark:text-neutral-400 text-neutral-600 mt-0.5">
                İncelediğiniz sanatçı, eser ve harita rotalarından derlenen kişisel tercih profili.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {summary?.topArtist && (
              <div className="px-3.5 py-2 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/10 border-black/10">
                <p className="text-[10px] text-neutral-400 uppercase font-semibold">Odak Sanatçı</p>
                <p className="text-sm font-bold text-purple-400">{summary.topArtist}</p>
              </div>
            )}
            {summary?.topGenre && (
              <div className="px-3.5 py-2 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/10 border-black/10">
                <p className="text-[10px] text-neutral-400 uppercase font-semibold">Baskın Tür</p>
                <p className="text-sm font-bold text-blue-400">{summary.topGenre}</p>
              </div>
            )}
            <div className="px-3.5 py-2 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/10 border-black/10">
              <p className="text-[10px] text-neutral-400 uppercase font-semibold">İncelenen İçerik</p>
              <p className="text-sm font-bold dark:text-white text-neutral-900">{summary?.totalInteractions || 0} Adet</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Items Grid */}
      {recommendations.length === 0 ? (
        <div className="text-center py-16 rounded-3xl dark:bg-white/5 bg-black/5 border border-dashed dark:border-white/10 border-neutral-300">
          <Compass size={44} className="mx-auto text-neutral-500 mb-3 opacity-60" />
          <h4 className="text-lg font-semibold dark:text-neutral-300 text-neutral-700">Henüz Kişisel Öneri Oluşmadı</h4>
          <p className="text-sm text-neutral-500 max-w-md mx-auto mt-1">
            Sitemizde sanatçıları, edebi eserleri ve rotaları keşfettikçe yapay zeka buraya size özel öneriler ekleyecektir.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {recommendations.map((item, idx) => (
            <motion.div
              key={item.id + item.type}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              className="p-6 rounded-3xl dark:bg-neutral-900/60 bg-white border dark:border-white/10 border-neutral-200 shadow-sm hover:border-purple-500/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full dark:bg-white/10 bg-black/5 dark:text-white text-neutral-800">
                    {getTypeIcon(item.type)}
                    {item.type === 'book' ? 'Eser' : item.type === 'artist' ? 'Sanatçı' : item.type === 'route' ? 'Rota' : 'Koleksiyon'}
                  </span>
                  <span className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">
                    {item.badgeReason}
                  </span>
                </div>

                <h4 className="text-lg font-bold dark:text-white text-neutral-900 mb-1">
                  {item.title}
                </h4>

                {item.metadata.artistName && (
                  <p className="text-xs font-medium text-blue-400 mb-2">
                    ✍️ {item.metadata.artistName} {item.metadata.bookType ? `• ${item.metadata.bookType}` : ''}
                  </p>
                )}

                <p className="text-xs dark:text-neutral-300 text-neutral-600 line-clamp-2 mb-4 leading-relaxed">
                  {item.description}
                </p>

                <div className="p-3 rounded-2xl dark:bg-purple-950/20 bg-purple-50/80 border border-purple-500/15 mb-4">
                  <p className="text-[11px] font-semibold text-purple-400 mb-0.5">🤖 Neden Önerildi?</p>
                  <p className="text-xs font-serif dark:text-purple-200 text-purple-900 italic">
                    &ldquo;{item.aiExplanation}&rdquo;
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t dark:border-white/5 border-black/5 flex justify-end">
                <Link
                  href={item.url}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-500 hover:text-blue-400 transition-colors"
                >
                  Keşfet & İncele
                  <ChevronRight size={14} />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
