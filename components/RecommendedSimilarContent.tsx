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
  title = 'Bunlarada Bir Göz At',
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

  if (loading) {
    return (
      <div className="mt-12 space-y-4">
        <div className="h-6 w-64 bg-neutral-700/30 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 rounded-2xl dark:bg-white/[0.04] bg-black/[0.03] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <div className="mt-16 dark:border-white/10 border-black/10">
      <div className="flex items-center gap-3 mb-6">
        <div className="rounded-full bg-blue-600 p-2 text-white">
          <Brain size={20} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-semibold dark:text-white text-neutral-900">{title}</h3>
          </div>
          <p className="text-xs dark:text-neutral-400 text-neutral-600">
            Anlamsal ve tür bağıntılarına göre AI tarafından önerilen benzer edebi yapıtlar.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <Link
            key={item.id + item.type}
            href={item.url}
            className="block h-full"
          >
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -3 }}
              className="p-5 h-full rounded-[24px] bg-white border border-black/[0.06] dark:bg-white/[0.03] dark:border-white/[0.07] hover:border-blue-500/40 transition-all duration-200 flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h4 className="text-base font-semibold dark:text-white text-neutral-900 group-hover:text-blue-400 transition-colors line-clamp-1">
                    {item.title}
                  </h4>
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

                <p className="text-xs dark:text-neutral-400 text-neutral-500 line-clamp-2 mt-2 leading-relaxed">
                  {item.aiExplanation || item.description}
                </p>
              </div>
            </motion.div>
          </Link>
        ))}
      </div>
    </div>
  );
}
