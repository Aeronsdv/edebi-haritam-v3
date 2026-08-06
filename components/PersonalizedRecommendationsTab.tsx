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
        return <BookOpen size={15} className="text-blue-400" />;
      case 'artist':
        return <UserPen size={15} className="text-purple-400" />;
      case 'collection':
        return <Layers size={15} className="text-emerald-400" />;
      case 'route':
        return <MapPin size={15} className="text-amber-400" />;
      default:
        return <Sparkles size={15} className="text-blue-400" />;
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

  // Card custom theme styling
  const cardStyle: React.CSSProperties = themeColor ? {
    backgroundColor: isWhiteOrNearWhite(themeColor) ? 'rgba(0, 0, 0, 0.02)' : 'var(--user-theme-bg)',
    borderColor: isWhiteOrNearWhite(themeColor) ? 'rgba(0, 0, 0, 0.08)' : 'var(--user-theme-border)',
  } : {};

  // Custom button styling
  const buttonStyle: React.CSSProperties = buttonColor ? {
    backgroundColor: 'var(--user-button-bg)',
    color: 'var(--user-button-text)',
  } : {};

  // Accent color for highlights
  const accentColorHex = themeColor && !isWhiteOrNearWhite(themeColor) ? themeColor : '#8b5cf6';

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-32 rounded-3xl dark:bg-white/5 bg-black/5 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-56 rounded-3xl dark:bg-white/5 bg-black/5 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const recommendations = summary?.recommendations || [];

  return (
    <div className="space-y-8">
      {/* Overview Stats Bar */}
      <div
        className="p-6 md:p-8 rounded-3xl dark:bg-neutral-900/80 bg-white/90 border-2 dark:border-white/10 border-neutral-200/80 shadow-lg backdrop-blur-xl relative overflow-hidden transition-all"
        style={cardStyle}
      >
        {/* Subtle Ambient Futuristic Glow Aura */}
        <div
          className="absolute -top-10 -right-10 w-96 h-96 rounded-full blur-3xl pointer-events-none opacity-20 transition-all duration-500"
          style={{
            background: `radial-gradient(circle, ${hexToRgba(accentColorHex, 0.8)} 0%, rgba(99, 102, 241, 0) 70%)`
          }}
        />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div
              className="p-3.5 rounded-2xl flex items-center justify-center transition-transform hover:scale-105"
              style={buttonColor ? {
                backgroundColor: 'var(--user-button-bg)',
                color: 'var(--user-button-text)'
              } : {
                background: themeColor && !isWhiteOrNearWhite(themeColor)
                  ? `linear-gradient(135deg, ${themeColor}, ${hexToRgba(themeColor, 0.7)})`
                  : 'linear-gradient(135deg, #7c3aed, #2563eb)',
                color: '#ffffff'
              }}
            >
              <Brain size={28} className="animate-pulse" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-bold dark:text-white text-neutral-900 tracking-tight">
                  Edebi Öneri Radarınız
                </h3>
              </div>
              <p className="text-sm dark:text-neutral-400 text-neutral-500 mt-1 max-w-xl leading-relaxed">
                İncelediğiniz sanatçı, eser ve harita rotalarından derlenen kişisel edebiyat radarınız.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {summary?.topArtist && (
              <div className="px-4 py-2 rounded-xl dark:bg-white/5 bg-black/5">
                <p className="text-[10px] text-neutral-500 dark:text-neutral-400 uppercase font-medium tracking-wider">Odak Sanatçı</p>
                <p className="text-sm font-bold dark:text-white text-neutral-900">{summary.topArtist}</p>
              </div>
            )}
            {summary?.topGenre && (
              <div className="px-4 py-2 rounded-xl dark:bg-white/5 bg-black/5">
                <p className="text-[10px] text-neutral-500 dark:text-neutral-400 uppercase font-medium tracking-wider">Baskın Tür</p>
                <p className="text-sm font-bold dark:text-white text-neutral-900">{summary.topGenre}</p>
              </div>
            )}
            <div className="px-4 py-2 rounded-xl dark:bg-white/5 bg-black/5">
              <p className="text-[10px] text-neutral-500 dark:text-neutral-400 uppercase font-medium tracking-wider">İncelenen İçerik</p>
              <p className="text-sm font-bold dark:text-white text-neutral-900">{summary?.totalInteractions || 0} Adet</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Items Grid */}
      {recommendations.length === 0 ? (
        <div className="text-center py-20 rounded-3xl dark:bg-white/5 bg-neutral-50 border-2 border-dashed dark:border-white/10 border-neutral-200 p-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400">
            <Compass size={32} />
          </div>
          <h4 className="text-lg font-semibold dark:text-neutral-200 text-neutral-800">Henüz Kişisel Öneri Oluşmadı</h4>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-md mx-auto mt-2 leading-relaxed">
            Sitemizde sanatçıları, edebi eserleri ve rotaları keşfettikçe yapay zeka edebiyat radarınızı şekillendirecektir.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {recommendations.map((item, idx) => (
            <motion.div
              key={item.id + item.type}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.04 }}
              whileHover={{ y: -3, transition: { duration: 0.2 } }}
              className="p-6 rounded-3xl dark:bg-neutral-900/70 bg-white border-2 dark:border-white/10 border-neutral-200/80  transition-all duration-300 flex flex-col justify-between relative overflow-hidden group"
              style={cardStyle}
            >
              {/* Subtle top glow line on hover */}
              <div
                className="absolute top-0 left-0 right-0 h-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  background: `linear-gradient(90deg, transparent, ${accentColorHex}, transparent)`
                }}
              />

              <div>
                {/* Title & Eser/Yazar Badge Row */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <h4 className="text-xl font-bold dark:text-white text-neutral-900 tracking-tight group-hover:text-purple-500 dark:group-hover:text-purple-400 transition-colors">
                    {item.title}
                  </h4>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full dark:bg-white/5 bg-black/5 dark:text-neutral-200 text-neutral-200 shrink-0">                    
                    <span>{getTypeName(item.type)}</span>
                    {
                      item.metadata.artistName ? (
                        <span className='text-blue-500'> • </span>
                      ) : null
                    }
                    {item.metadata.artistName && (
                      <span className="font-normal opacity-85">{item.metadata.artistName}</span>
                    )}
                  </span>
                </div>

                {/* Description */}
                <p className="text-sm dark:text-neutral-300 text-neutral-600 line-clamp-2 mb-5 leading-relaxed">
                  {item.description}
                </p>

                {/* AI Explanation Glass Box */}
                <div className="p-3.5 rounded-2xl dark:bg-purple-950/30 bg-purple-50/90 border border-purple-500/20 dark:border-purple-500/30 mb-5 relative overflow-hidden border-l-4 border-l-purple-500">
                  <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-purple-600 dark:text-purple-300 uppercase tracking-wider">
                      <Bot size={13} className="text-purple-500" />
                      <span>Neden Önerildi?</span>
                    </div>
                    {item.badgeReason && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold text-purple-600 dark:text-purple-300 bg-purple-500/10 dark:bg-purple-500/20 rounded-full border border-purple-500/20">
                        {item.badgeReason}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-serif dark:text-purple-100 text-purple-950 italic leading-relaxed">
                    &ldquo;{item.aiExplanation}&rdquo;
                  </p>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-4 border-t dark:border-white/10 border-neutral-100 flex items-center justify-end">
                <Link
                  href={item.url}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-sm hover:shadow group/btn"
                  style={buttonStyle}
                >
                  <span>Keşfet & İncele</span>
                  <ChevronRight size={16} className="transition-transform group-hover/btn:translate-x-1" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
