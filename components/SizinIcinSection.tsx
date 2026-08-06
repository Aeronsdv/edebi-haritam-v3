'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Brain, BookOpen, UserPen, MapPin, Layers, ChevronRight, Info, RefreshCw, X } from 'lucide-react';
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

export function SizinIcinSection() {
  const [activeTab, setActiveTab] = useState<string>('all');
  const [recommendations, setRecommendations] = useState<RecommendedItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [selectedExplanationItem, setSelectedExplanationItem] = useState<RecommendedItem | null>(null);

  const fetchRecommendations = async (type: string) => {
    setLoading(true);
    try {
      const limitParam = type === 'all' ? 12 : 3;
      const res = await fetch(`/api/ai/recommendations?type=${type}&limit=${limitParam}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setRecommendations(data.summary?.recommendations || data.recommendations || []);
          setIsGuest(data.isGuest || false);
        }
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations(activeTab);
  }, [activeTab]);

  const tabs = [
    { id: 'all', label: 'Tümü', icon: Sparkles },
    { id: 'books', label: 'Eserler', icon: BookOpen },
    { id: 'artists', label: 'Sanatçılar', icon: UserPen },
    { id: 'collections', label: 'Koleksiyonlar', icon: Layers },
    { id: 'routes', label: 'Rotalar', icon: MapPin },
  ];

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

  const getTypeName = (type: string) => {
    switch (type) {
      case 'book':
        return 'Eser';
      case 'artist':
        return 'Sanatçı';
      case 'collection':
        return 'Koleksiyon';
      case 'route':
        return 'Rota';
      default:
        return 'İçerik';
    }
  };

  return (
    <section id="sizin-icin" className="flex gap-6 flex-col mx-auto items-start justify-start max-w-[98.6rem] mt-24 pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
      {/* Header Area */}
      <div className="w-full flex flex-col md:flex-row md:items-center justify-between gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-600 text-white ">
              <Brain size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-3xl dark:text-white text-neutral-900 font-semibold tracking-tight">
                  Sizin İçin Öneriler
                </h2>
              </div>
              <p className="text-sm dark:text-neutral-400 text-neutral-600 mt-1">
                {isGuest
                  ? 'Edebi Haritam\'da en çok ilgi gören ve öne çıkan popüler edebi içerikler.'
                  : 'Geçmiş edebi okuma ve inceleme alışkanlıklarınıza özel hazırlanmış kişisel tavsiyeler.'}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-2xl transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 scale-[1.02]'
                    : 'dark:bg-white/5 bg-black/5 hover:bg-black/10 dark:hover:bg-white/10 dark:text-neutral-300 text-neutral-700'
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Guest Notice */}
      {isGuest && (
        <div className="w-full p-4 rounded-2xl dark:bg-blue-950/30 bg-blue-50/80 border border-blue-500/20 flex items-center justify-between gap-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <Info size={20} className="text-blue-400 shrink-0" />
            <p className="text-sm dark:text-blue-200 text-blue-900">
              Şu anda trend içerikler gösterilmektedir. Kişiselleştirilmiş AI önerileri almak için sitemizde içerik gezebilir veya giriş yapabilirsiniz.
            </p>
          </div>
        </div>
      )}

      {/* Content Grid */}
      <div className="w-full">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-64 rounded-3xl dark:bg-white/5 bg-black/5 animate-pulse border dark:border-white/5 border-black/5 p-6 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="h-6 w-24 bg-neutral-700/30 rounded-full" />
                  <div className="h-7 w-3/4 bg-neutral-700/40 rounded-xl" />
                  <div className="h-4 w-full bg-neutral-700/20 rounded-lg" />
                </div>
                <div className="h-10 w-full bg-neutral-700/30 rounded-2xl" />
              </div>
            ))}
          </div>
        ) : recommendations.length === 0 ? (
          <div className="w-full text-center py-16 rounded-3xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5">
            <Brain size={48} className="mx-auto text-neutral-500 mb-3 opacity-50" />
            <h3 className="text-lg font-medium dark:text-neutral-300 text-neutral-700">İçerik Bulunamadı</h3>
            <p className="text-sm text-neutral-500 mt-1">Bu kategoride henüz uygun öneri oluşturulamadı.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.map((item, idx) => (
              <Link
                key={item.id + item.type}
                href={item.url}
                className="block h-full"
              >
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: idx * 0.08 }}
                  whileHover={{ y: -4 }}
                  className="group relative h-full rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 hover:border-blue-500/40 transition-all duration-300 flex flex-col justify-between overflow-hidden cursor-pointer"
                >
                  {/* Image Banner Header if available, or fallback abstract gradient aura for uniform height */}
                  {item.image ? (
                    <div className="relative h-36 w-full overflow-hidden">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/90 via-neutral-900/30 to-transparent" />
                    </div>
                  ) : (
                    <div className="relative h-36 w-full overflow-hidden bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-blue-500/5 dark:from-indigo-950/60 dark:via-purple-950/40 dark:to-neutral-900 border-b dark:border-white/5 border-black/5 flex items-center justify-center">
                      <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-gradient-to-br from-purple-500/25 to-blue-500/15 blur-2xl group-hover:scale-125 transition-transform duration-700 pointer-events-none" />
                      <div className="absolute -bottom-8 -left-8 w-32 h-32 rounded-full bg-gradient-to-tr from-blue-500/20 to-indigo-500/15 blur-xl pointer-events-none" />
                      <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/80 via-transparent to-transparent opacity-70" />
                      <span className="relative z-10 font-bold text-sm tracking-widest uppercase dark:text-white/40 text-neutral-800/40 group-hover:text-blue-400 dark:group-hover:text-blue-300 transition-colors select-none">
                        Edebi Haritam
                      </span>
                    </div>
                  )}

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Title & Eser/Yazar Badge Row */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <h3 className="text-xl font-bold dark:text-white text-neutral-900 group-hover:text-blue-400 transition-colors line-clamp-1">
                          {item.title}
                        </h3>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full dark:bg-white/5 bg-black/5 dark:text-neutral-200 text-neutral-800 shrink-0">
                          <span>{getTypeName(item.type)}</span>
                          {item.metadata.artistName ? (
                            <span className="text-blue-500"> • </span>
                          ) : null}
                          {item.metadata.artistName && (
                            <span className="font-normal opacity-85">{item.metadata.artistName}</span>
                          )}
                        </span>
                      </div>

                      {/* Metadata Subtitles if any non-artist metadata */}
                      {item.metadata.authorName && (
                        <p className="text-xs font-medium text-emerald-400 mt-1">
                          👤 Hazırlayan: {item.metadata.authorName}
                        </p>
                      )}
                      {item.metadata.markerCount !== undefined && (
                        <p className="text-xs font-medium text-amber-400 mt-1">
                          📍 {item.metadata.markerCount} Duraklı Rota
                        </p>
                      )}

                      {/* Description */}
                      <p className="text-sm dark:text-neutral-300 text-neutral-600 line-clamp-2 mt-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* AI Explanation Modal */}
      <AnimatePresence>
        {selectedExplanationItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg rounded-3xl dark:bg-neutral-900 bg-white border dark:border-white/10 border-black/10 p-6 shadow-2xl overflow-hidden"
            >
              {/* Modal Glow Gradient */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl -z-10" />

              <div className="flex items-center justify-between pb-4 border-b dark:border-white/10 border-black/10">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                    <Brain size={20} />
                  </div>
                  <h4 className="font-semibold dark:text-white text-neutral-900">Yapay Zeka Öneri Gerekçesi</h4>
                </div>
                <button
                  onClick={() => setSelectedExplanationItem(null)}
                  className="p-1.5 rounded-full dark:hover:bg-white/10 hover:bg-black/10 text-neutral-400 hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="py-6 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="p-2 rounded-xl dark:bg-white/5 bg-black/5 shrink-0">
                    {getTypeIcon(selectedExplanationItem.type)}
                  </span>
                  <div>
                    <h5 className="font-bold text-lg dark:text-white text-neutral-900">
                      {selectedExplanationItem.title}
                    </h5>
                    <span className="inline-block mt-1 text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-full">
                      {selectedExplanationItem.badgeReason}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 space-y-2">
                  <p className="text-xs font-medium text-purple-400 uppercase tracking-wider">AI Çıkarımı</p>
                  <p className="text-sm dark:text-neutral-200 text-neutral-800 leading-relaxed font-serif">
                    &ldquo;{selectedExplanationItem.aiExplanation}&rdquo;
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t dark:border-white/10 border-black/10 flex justify-end gap-3">
                <button
                  onClick={() => setSelectedExplanationItem(null)}
                  className="px-4 py-2 text-sm font-medium dark:bg-white/5 bg-black/5 hover:bg-black/10 dark:hover:bg-white/10 dark:text-neutral-300 text-neutral-700 rounded-xl transition-colors"
                >
                  Kapat
                </button>
                <Link
                  href={selectedExplanationItem.url}
                  onClick={() => setSelectedExplanationItem(null)}
                  className="px-5 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center gap-1.5"
                >
                  İçeriğe Git
                  <ChevronRight size={16} />
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
