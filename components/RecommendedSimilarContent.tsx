'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Sparkles, Brain, BookOpen, UserPen, ChevronRight } from 'lucide-react';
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
  };
}

interface RecommendedSimilarContentProps {
  itemId: string;
  itemType: 'book' | 'artist';
  title?: string;
}

export function RecommendedSimilarContent({
  itemId,
  itemType,
  title = 'Bu İçeriği İnceleyenler İçin AI Önerileri',
}: RecommendedSimilarContentProps) {
  const [items, setItems] = useState<RecommendedItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSimilar() {
      try {
        const res = await fetch(`/api/ai/recommendations?itemId=${itemId}&itemType=${itemType}&limit=4`);
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setItems(data.recommendations || []);
          }
        }
      } catch (err) {
        console.error('Error fetching similar recommendations:', err);
      } finally {
        setLoading(false);
      }
    }
    if (itemId) {
      fetchSimilar();
    }
  }, [itemId, itemType]);

  if (loading) {
    return (
      <div className="mt-12 space-y-4">
        <div className="h-6 w-64 bg-neutral-700/30 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 rounded-2xl dark:bg-white/5 bg-black/5 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <div className="mt-16 pt-8 border-t dark:border-white/10 border-black/10">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20">
          <Brain size={20} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-bold dark:text-white text-neutral-900">{title}</h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-full">
              <Image src={aiGif} alt="AI" width={12} height={12} unoptimized className="inline-block" />
              Yapay Zeka
            </span>
          </div>
          <p className="text-xs dark:text-neutral-400 text-neutral-600">
            Anlamsal ve tür bağıntılarına göre AI tarafından önerilen benzer edebi yapıtlar.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <motion.div
            key={item.id + item.type}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 rounded-2xl dark:bg-neutral-900/60 bg-white border dark:border-white/10 border-neutral-200 shadow-sm hover:border-blue-500/40 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-semibold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                  {item.badgeReason}
                </span>
                {item.metadata.bookType && (
                  <span className="text-[11px] font-medium text-neutral-400">
                    {item.metadata.bookType}
                  </span>
                )}
              </div>

              <h4 className="text-base font-bold dark:text-white text-neutral-900 line-clamp-1">
                {item.title}
              </h4>
              {item.metadata.artistName && (
                <p className="text-xs font-medium text-blue-400 mt-0.5">✍️ {item.metadata.artistName}</p>
              )}

              <p className="text-xs dark:text-neutral-300 text-neutral-600 line-clamp-2 mt-2 leading-relaxed font-serif italic">
                &ldquo;{item.aiExplanation}&rdquo;
              </p>
            </div>

            <div className="mt-4 pt-2 border-t dark:border-white/5 border-black/5 flex justify-end">
              <Link
                href={item.url}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-500 hover:text-blue-400 transition-colors"
              >
                İncele
                <ChevronRight size={14} />
              </Link>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
