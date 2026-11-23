'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Sparkles, Brain, BookOpen, UserPen, MapPin, Layers, ChevronRight, Compass, Bot } from 'lucide-react';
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

interface PersonalizedRecommendationsTabProps {
  themeColor?: string | null;
  buttonColor?: string | null;
}

// Helper to check if a color is white or near white (YIQ threshold >= 240)
function isWhiteOrNearWhite(hex: string | null | undefined) {
  if (!hex) return false;
  const cleanHex = hex.trim().toLowerCase();
  if (cleanHex === '#ffffff' || cleanHex === '#fff' || cleanHex === '#f8fafc' || cleanHex === '#f1f5f9' || cleanHex === '#f3f4f6') {
    return true;
  }
  let r = 0, g = 0, b = 0;
  if (cleanHex.length === 4) {
    r = parseInt(cleanHex[1] + cleanHex[1], 16);
    g = parseInt(cleanHex[2] + cleanHex[2], 16);
    b = parseInt(cleanHex[3] + cleanHex[3], 16);
  } else if (cleanHex.length === 7) {
    r = parseInt(cleanHex.slice(1, 3), 16);
    g = parseInt(cleanHex.slice(3, 5), 16);
    b = parseInt(cleanHex.slice(5, 7), 16);
  }
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return yiq >= 240;
}

// Helper to convert hex color to rgba for glassmorphism
function hexToRgba(hex: string | null | undefined, alpha: number) {
  if (!hex) return `rgba(99, 102, 241, ${alpha})`;
  const clean = hex.trim();
  let r = 0, g = 0, b = 0;
  if (clean.length === 4) {
    r = parseInt(clean[1] + clean[1], 16);
    g = parseInt(clean[2] + clean[2], 16);
    b = parseInt(clean[3] + clean[3], 16);
  } else if (clean.length === 7) {
    r = parseInt(clean.slice(1, 3), 16) || 0;
    g = parseInt(clean.slice(3, 5), 16) || 0;
    b = parseInt(clean.slice(5, 7), 16) || 0;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function PersonalizedRecommendationsTab({
  themeColor,
  buttonColor,
}: PersonalizedRecommendationsTabProps) {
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
        return <BookOpen size={15} className="text-neutral-400" />;
      case 'artist':
        return <UserPen size={15} className="text-neutral-400" />;
      case 'collection':
        return <Layers size={15} className="text-neutral-400" />;
      case 'route':
        return <MapPin size={15} className="text-neutral-400" />;
      default:
        return <Sparkles size={15} className="text-neutral-400" />;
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
        return 'Öneri';
    }
  };

  // Kullanıcının profilinde seçtiği kart rengi (serbest renk)
  const cardStyle: React.CSSProperties | undefined = themeColor
    ? {
        backgroundColor: isWhiteOrNearWhite(themeColor) ? 'rgba(0, 0, 0, 0.02)' : 'var(--user-theme-bg)',
        borderColor: isWhiteOrNearWhite(themeColor) ? 'rgba(0, 0, 0, 0.08)' : 'var(--user-theme-border)',
      }
    : undefined;
  const buttonStyle: React.CSSProperties | undefined = buttonColor ? { backgroundColor: 'var(--user-button-bg)', color: 'var(--user-button-text)' } : undefined;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-[24px] bg-black/[0.04] dark:bg-white/[0.04]" />
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-[22px] bg-black/[0.04] dark:bg-white/[0.04]" />
          ))}
        </div>
      </div>
    );
  }

  const recommendations = summary?.recommendations || [];
  const facts = [
    summary?.topArtist && { l: 'Odak sanatçı', v: summary.topArtist },
    summary?.topGenre && { l: 'Baskın tür', v: summary.topGenre },
    { l: 'İncelenen içerik', v: `${summary?.totalInteractions || 0}` },
  ].filter(Boolean) as { l: string; v: string }[];

  return (
    <div className="space-y-8">
      {/* Özet */}
      <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03]" style={cardStyle}>
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <span className="flex size-12 items-center justify-center rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" style={buttonStyle}>
              <Sparkles className="size-5" />
            </span>
            <div>
              <h3 className="text-[19px] font-semibold tracking-[-0.02em]">Sana özel öneriler</h3>
              <p className="text-[13.5px] text-neutral-500">İncelediğin sanatçı, eser ve rotalardan derlendi.</p>
            </div>
          </div>
          <dl className="flex flex-wrap gap-2">
            {facts.map((f) => (
              <div key={f.l} className="rounded-2xl bg-black/[0.04] px-4 py-2 dark:bg-white/[0.06]">
                <dt className="text-[11.5px] text-neutral-500">{f.l}</dt>
                <dd className="text-[14px] font-semibold">{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {recommendations.length === 0 ? (
        <div className="flex flex-col items-center rounded-[28px] border border-dashed border-black/[0.08] px-6 py-16 text-center dark:border-white/[0.08]">
          <Compass className="size-8 text-neutral-400" strokeWidth={1.5} />
          <p className="mt-3 text-[17px] font-semibold">Henüz öneri yok</p>
          <p className="mt-1 max-w-sm text-[14px] text-neutral-500">Sanatçıları, eserleri ve rotaları keşfettikçe öneriler burada belirecek.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {recommendations.map((item, idx) => (
            <motion.div key={item.id + item.type} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: Math.min(idx, 8) * 0.04, ease: [0.16, 1, 0.3, 1] }}>
              <Link href={item.url} className="lift group flex h-full gap-4 rounded-[22px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03]" style={cardStyle}>
                <span className={`relative shrink-0 overflow-hidden bg-black/[0.05] dark:bg-white/[0.07] ${item.type === 'artist' ? 'size-16 rounded-full' : 'h-24 w-16 rounded-lg'}`}>
                  {item.image ? <Image src={item.image} alt="" fill sizes="64px" className="object-cover" /> : <span className="absolute inset-0 flex items-center justify-center text-neutral-400">{getTypeIcon(item.type)}</span>}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-neutral-500">
                    {getTypeName(item.type)}
                    {item.metadata.artistName && <> · {item.metadata.artistName}</>}
                  </p>
                  <h4 className="mt-0.5 line-clamp-1 text-[17px] font-semibold tracking-[-0.015em] group-hover:underline">{item.title}</h4>
                  {item.aiExplanation && <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">{item.aiExplanation}</p>}
                  {item.badgeReason && (
                    <span className="mt-auto inline-flex w-fit items-center gap-1 pt-3 text-[12.5px] font-medium text-neutral-500">
                      <Sparkles className="size-3.5" /> {item.badgeReason}
                    </span>
                  )}
                </div>
                <ChevronRight className="size-4 shrink-0 self-center text-neutral-300 transition-transform group-hover:translate-x-0.5 dark:text-neutral-600" />
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
