'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Sparkles,
  BookOpen,
  Clock,
  UserCheck,
  Compass,
  BarChart3,
  Award,
  RefreshCw,
  ChevronRight,
  Brain,
  Quote,
  Feather,
} from 'lucide-react';
import { widthPct } from '@/lib/tw';
import aiGif from '@/public/ai.gif';
import { LiteraryIdentityData } from '@/app/api/ai/literary-identity/route';

interface LiteraryIdentityCardProps {
  userId: string;
  isOwnProfile?: boolean;
  userName?: string | null;
  themeColor?: string | null;
  buttonColor?: string | null;
}

// Helper to check if a color is white or near white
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

// Helper to convert hex color to rgba
function hexToRgba(hex: string | null | undefined, alpha: number) {
  if (!hex) return `rgba(59, 130, 246, ${alpha})`;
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

const BASE_GENRE_COLORS = [
  '#8b5cf6', // Violet
  '#3b82f6', // Blue
  '#f97316', // Orange
  '#737373', // Neutral
  '#ec4899', // Pink
  '#10b981', // Emerald
];

export function LiteraryIdentityCard({
  userId,
  isOwnProfile = true,
  userName,
  themeColor,
  buttonColor,
}: LiteraryIdentityCardProps) {
  const [data, setData] = useState<LiteraryIdentityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeBtnColor = buttonColor || themeColor || '#3b82f6';
  const activeThemeColor = themeColor || '#3b82f6';
  const isWhiteBtn = isWhiteOrNearWhite(activeBtnColor);

  const userThemeBg = hexToRgba(activeThemeColor, 0.08);
  const userThemeBorder = hexToRgba(activeThemeColor, 0.2);

  const genreColors = BASE_GENRE_COLORS;

  const buttonStyle = {
    backgroundColor: activeBtnColor,
    color: isWhiteBtn ? '#0f172a' : '#ffffff',
  };

  const fetchIdentity = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/ai/literary-identity?userId=${userId}`);
      if (!res.ok) throw new Error('Edebi kimlik verisi yüklenemedi.');
      const result = await res.json();
      if (result.success) {
        setData(result.data);
      } else {
        throw new Error(result.error || 'Veri yükleme başarısız.');
      }
    } catch (err: any) {
      console.error('LiteraryIdentity error:', err);
      setError(err?.message || 'Edebi kimlik analizi yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchIdentity();
  }, [fetchIdentity]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-64 animate-pulse rounded-[28px] bg-black/[0.04] dark:bg-white/[0.04]" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-48 animate-pulse rounded-[24px] bg-black/[0.04] dark:bg-white/[0.04]" />
          <div className="h-48 animate-pulse rounded-[24px] bg-black/[0.04] dark:bg-white/[0.04]" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-[28px] border border-dashed border-black/[0.08] p-10 text-center dark:border-white/[0.08]">
        <Feather className="w-12 h-12 mx-auto text-neutral-400 mb-3" />
        <h4 className="text-lg font-semibold dark:text-white text-neutral-800">
          Edebi Kimlik Analizi Yüklenemedi
        </h4>
        <p className="text-xs dark:text-neutral-400 text-neutral-500 max-w-md mx-auto mt-1 mb-4">
          {error || 'Kullanıcıya ait veriler analiz edilirken bir sorun oluştu.'}
        </p>
        <button
          type="button"
          onClick={() => fetchIdentity(true)}
          style={buttonStyle}
          className="press inline-flex h-10 items-center gap-2 rounded-full px-5 text-[14px] font-medium"
        >
          <RefreshCw className="w-4 h-4" />
          Tekrar Deneyin
        </button>
      </div>
    );
  }

  const {
    literaryType,
    favoriteGenre,
    favoriteEra,
    topMovement,
    focusArea,
    totalDiscovered,
    aiComment,
    genreBreakdown,
    unexploredSuggestions,
  } = data;

  const heading = isOwnProfile ? 'Edebî kimliğin' : `${userName || 'Okurun'} edebî kimliği`;
  // Tür dağılımı için sade tonlar (Tailwind sınıfları)
  const SHADES = ['bg-blue-600 dark:bg-blue-400', 'bg-neutral-900 dark:bg-white', 'bg-blue-300 dark:bg-blue-200', 'bg-neutral-400', 'bg-neutral-300 dark:bg-neutral-600', 'bg-blue-100 dark:bg-blue-900'];
  const total = Math.max(1, genreBreakdown.reduce((n, g) => n + g.percentage, 0));
  const attrs = [
    { icon: BookOpen, label: 'En sevdiği tür', value: favoriteGenre },
    { icon: Clock, label: 'Favori dönem', value: favoriteEra },
    { icon: UserCheck, label: 'Akım', value: topMovement },
    { icon: Compass, label: 'İlgi alanı', value: focusArea },
  ];

  return (
    <div className="space-y-8">
      {/* Kimlik kartı */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-[28px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03] sm:p-8"
        // Kullanıcının profilinde seçtiği kart rengi (serbest renk)
        style={themeColor ? { backgroundColor: userThemeBg, borderColor: userThemeBorder } : undefined}
      >
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
              <Sparkles className="size-4" /> {heading}
            </p>
            <h2 className="mt-2 text-balance font-serif text-[32px] leading-tight sm:text-[40px]">{literaryType}</h2>
            <p className="mt-2 text-[14px] text-neutral-500">Okunan eserler, incelenen yazarlar ve etkinliklerden yapay zekâ ile çıkarıldı.</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div className="text-right">
              <p className="text-[28px] font-semibold leading-none tabular-nums">{totalDiscovered}</p>
              <p className="mt-1 text-[12px] text-neutral-500">keşfedilen içerik</p>
            </div>
            {isOwnProfile && (
              <button
                type="button"
                onClick={() => fetchIdentity(true)}
                disabled={refreshing}
                title="Yeniden analiz et"
                aria-label="Yeniden analiz et"
                className="press flex size-10 items-center justify-center rounded-full bg-black/[0.05] text-neutral-600 hover:bg-black/[0.08] disabled:opacity-50 dark:bg-white/[0.08] dark:text-neutral-300"
              >
                <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>

        <dl className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {attrs.map((a) => (
            <div key={a.label} className="rounded-2xl bg-white/70 p-4 dark:bg-black/20">
              <dt className="flex items-center gap-1.5 text-[12.5px] text-neutral-500">
                <a.icon className="size-3.5" /> {a.label}
              </dt>
              <dd className="mt-1 text-[15.5px] font-semibold leading-snug">{a.value}</dd>
            </div>
          ))}
        </dl>

        {aiComment && isOwnProfile && (
          <blockquote className="mt-6 flex gap-3 rounded-2xl bg-white/70 p-5 dark:bg-black/20">
            <Quote className="size-5 shrink-0 text-neutral-400" />
            <p className="text-[15.5px] leading-relaxed text-neutral-700 dark:text-neutral-300">{aiComment}</p>
          </blockquote>
        )}
      </motion.section>

      {/* Tür dağılımı */}
      {genreBreakdown.length > 0 && (
        <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03]">
          <h3 className="text-[19px] font-semibold tracking-[-0.02em]">Tür dağılımı</h3>
          <p className="text-[13px] text-neutral-500">En çok okunan ve keşfedilen türler</p>
          <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/[0.07]">
            {genreBreakdown.map((g, i) => (
              <motion.div
                key={g.genre}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.08 }}
                className={`h-full ${SHADES[i % SHADES.length]} ${widthPct((g.percentage / total) * 100)}`}
                title={`${g.genre} %${g.percentage}`}
              />
            ))}
          </div>
          <ul className="mt-5 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
            {genreBreakdown.map((g, i) => (
              <li key={g.genre} className="flex items-center justify-between gap-3 text-[14px]">
                <span className="flex items-center gap-2">
                  <span className={`size-2.5 rounded-full ${SHADES[i % SHADES.length]}`} /> {g.genre}
                </span>
                <span className="tabular-nums text-neutral-500">
                  %{g.percentage} · {g.count}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Öneriler */}
      {unexploredSuggestions.length > 0 && (
        <section>
          <div className="mb-3 flex items-end justify-between">
            <h3 className="text-[19px] font-semibold tracking-[-0.02em]">{isOwnProfile ? 'Henüz keşfetmediklerin' : 'Bu kimliğe göre öneriler'}</h3>
            <span className="text-[12.5px] text-neutral-500">Kimliğe özel</span>
          </div>
          <ul className="divide-y divide-black/[0.05] overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:divide-white/[0.06] dark:border-white/[0.07] dark:bg-white/[0.03]">
            {unexploredSuggestions.map((item) => (
              <li key={item.id}>
                <Link href={item.url} className="group flex items-center gap-4 p-4 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                  <span className={`relative shrink-0 overflow-hidden bg-black/[0.05] dark:bg-white/[0.07] ${item.type === 'artist' ? 'size-12 rounded-full' : 'h-14 w-10 rounded-md'}`}>
                    {item.image ? <Image src={item.image} alt="" fill sizes="48px" className="object-cover" /> : <Feather className="absolute inset-0 m-auto size-4 text-neutral-400" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-medium uppercase tracking-[0.06em] text-neutral-500">{item.subtitle || (item.type === 'artist' ? 'Yazar' : 'Eser')}</span>
                    <span className="block truncate text-[15.5px] font-semibold">{item.title}</span>
                    <span className="line-clamp-1 block text-[13px] text-neutral-500">{item.reason}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-neutral-300 transition-transform group-hover:translate-x-0.5 dark:text-neutral-600" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
