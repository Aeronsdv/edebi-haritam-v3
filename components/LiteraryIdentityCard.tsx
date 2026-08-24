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
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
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
        <div className="h-64 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-48 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 animate-pulse" />
          <div className="h-48 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 rounded-3xl text-center dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
        <Feather className="w-12 h-12 mx-auto text-neutral-400 mb-3" />
        <h4 className="text-lg font-bold dark:text-white text-neutral-800">
          Edebi Kimlik Analizi Yüklenemedi
        </h4>
        <p className="text-xs dark:text-neutral-400 text-neutral-500 max-w-md mx-auto mt-1 mb-4">
          {error || 'Kullanıcıya ait veriler analiz edilirken bir sorun oluştu.'}
        </p>
        <button
          type="button"
          onClick={() => fetchIdentity(true)}
          style={buttonStyle}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl font-bold text-xs shadow-md transition-transform hover:scale-105 active:scale-95"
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

  const titlePrefix = isOwnProfile ? 'Senin Edebi Kimliğin' : `${userName || 'Kullanıcının'} Edebi Kimliği`;

  const genreSummaryText = genreBreakdown
    .map((g) => `${g.genre} (%${g.percentage})`)
    .join(' > ');

  const chartData = genreBreakdown.map((g) => ({
    name: g.genre,
    value: g.percentage,
  }));

  return (
    <div className="space-y-8">
      {/* MAIN HERO CARD */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{
          backgroundColor: userThemeBg,
          borderColor: userThemeBorder,
        }}
        className="relative overflow-hidden rounded-3xl border-2 backdrop-blur-xl p-6 sm:p-8 transition-all"
      >
        {/* Ambient Glow */}
        <div
          aria-hidden
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none -z-10"
          style={{ backgroundColor: activeThemeColor }}
        />

        {/* Card Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 mb-6 border-b dark:border-white/10 border-black/10">
          <div className="flex items-center gap-3.5">
            <div
              style={buttonStyle}
              className="p-3 rounded-2xl shadow-lg shrink-0"
            >
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl font-bold dark:text-white text-neutral-900 tracking-tight">
                  {titlePrefix}
                </h2>
                <span
                  style={buttonStyle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1 text-xs font-black rounded-full shadow-md shrink-0"
                >
                  🏆 &ldquo;{literaryType}&rdquo;
                </span>
              </div>
              <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">
                Görüntüleme geçmişi, eser tercihleri ve etkileşimlerden yapay zekâ ile derlendi.
              </p>
            </div>
          </div>

          <div
            style={buttonStyle}
            className="px-4 py-2 rounded-2xl text-center shrink-0 self-start sm:self-auto shadow-md"
          >
            <span className="text-[11px] opacity-85 block font-semibold">Toplam Keşif</span>
            <span className="text-sm font-black">
              {totalDiscovered} Eser & Rota
            </span>
          </div>
        </div>

        {/* Core Attributes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* En Sevdiğin Tür - VIOLET */}
          <div className="p-4 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 hover:border-violet-500/40 transition-all">
            <div className="flex items-center gap-2 mb-1.5 dark:text-violet-400 text-violet-500">
              <BookOpen className="w-4 h-4" />
              <span className="text-xs font-medium tracking-wider">En Sevdiğin Tür</span>
            </div>
            <p className="text-base font-bold dark:text-white text-neutral-900">{favoriteGenre}</p>
          </div>

          {/* Favori Dönem - BLUE */}
          <div className="p-4 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 hover:border-blue-500/40 transition-all">
            <div className="flex items-center gap-2 mb-1.5 dark:text-blue-400 text-blue-500">
              <Clock className="w-4 h-4" />
              <span className="text-xs font-medium tracking-wider">Favori Dönem</span>
            </div>
            <p className="text-base font-bold dark:text-white text-neutral-900">{favoriteEra}</p>
          </div>

          {/* Sanatçı Tipi / Akım - ORANGE */}
          <div className="p-4 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 hover:border-orange-500/40 transition-all">
            <div className="flex items-center gap-2 mb-1.5 dark:text-orange-400 text-orange-500">
              <UserCheck className="w-4 h-4" />
              <span className="text-xs font-medium tracking-wider">Sanatçı Tipi / Akım</span>
            </div>
            <p className="text-base font-bold dark:text-white text-neutral-900">{topMovement}</p>
          </div>

          {/* İlgi Alanı - NEUTRAL */}
          <div className="p-4 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 hover:border-neutral-400/40 transition-all">
            <div className="flex items-center gap-2 mb-1.5 text-neutral-500 dark:text-neutral-400">
              <Compass className="w-4 h-4" />
              <span className="text-xs font-medium tracking-wider">İlgi Alanı</span>
            </div>
            <p className="text-base font-bold dark:text-white text-neutral-900">{focusArea}</p>
          </div>
        </div>

        {/* Kişisel Edebi Değerlendirme & AI Yorumu - Sadece profil sahibine gösterilir */}
        {aiComment && isOwnProfile && (
          <div className="p-4 sm:p-5 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-md flex items-start gap-3.5">
            <div
              style={buttonStyle}
              className="p-2.5 rounded-2xl shrink-0 shadow-md mt-0.5"
            >
              <Quote className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider dark:text-neutral-300 text-neutral-700">
                  Edebi Analiz & Değerlendirme
                </span>
              </div>
              <p className="text-sm font-medium dark:text-neutral-200 text-neutral-800 leading-relaxed italic">
                &ldquo;{aiComment}&rdquo;
              </p>
            </div>
          </div>
        )}
      </motion.div>

      {/* STATISTICAL CHARTS & GENRE BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Genre Breakdown Progress */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          style={{
            backgroundColor: userThemeBg,
            borderColor: userThemeBorder,
          }}
          className="lg:col-span-2 p-6 rounded-3xl border-2 backdrop-blur-xl flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div
                style={buttonStyle}
                className="p-2.5 rounded-2xl shrink-0 shadow-md"
              >
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold dark:text-white text-neutral-900 leading-tight">
                  Edebi Tür Dağılımı (% Oranları)
                </h3>
                <p className="text-xs dark:text-neutral-400 text-neutral-500">
                  En çok okuduğunuz ve keşfettiğiniz edebi kategorilerin yüzde oranları.
                </p>
              </div>
            </div>

            <div className="space-y-4 my-3">
              {genreBreakdown.map((item, index) => {
                const color = genreColors[index % genreColors.length];
                return (
                  <div key={item.genre} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold dark:text-neutral-200 text-neutral-700 flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full inline-block shrink-0 shadow-sm"
                          style={{ backgroundColor: color }}
                        />
                        {item.genre}
                      </span>
                      <span
                        style={{
                          backgroundColor: hexToRgba(color, 0.12),
                          color: color,
                        }}
                        className="font-mono font-bold px-2.5 py-0.5 rounded-full text-[11px]"
                      >
                        %{item.percentage}
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden p-0.5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${item.percentage}%` }}
                        transition={{ duration: 0.8, delay: index * 0.1 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <span className="px-3 py-1.5 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 dark:text-neutral-300 text-neutral-700">
              Toplam İncelenen Eser: <strong className="dark:text-white text-neutral-900">{data.stats.viewedBooksCount}</strong>
            </span>
            <span className="px-3 py-1.5 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 dark:text-neutral-300 text-neutral-700">
              İncelenen Sanatçı: <strong className="dark:text-white text-neutral-900">{data.stats.viewedArtistsCount}</strong>
            </span>
          </div>
        </motion.div>

        {/* Recharts Pie Chart */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          style={{
            backgroundColor: userThemeBg,
            borderColor: userThemeBorder,
          }}
          className="p-6 rounded-3xl border-2 backdrop-blur-xl flex flex-col items-center justify-between min-h-[280px]"
        >
          <div className="w-full flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold uppercase tracking-wider dark:text-white text-neutral-900">
              Tür Dağılım Grafiği
            </h4>
          </div>

          <div className="w-full h-52 relative flex items-center justify-center my-auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="transparent"
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${entry.name}`}
                      fill={genreColors[index % genreColors.length]}
                      className="transition-opacity duration-200 hover:opacity-80 focus:outline-none cursor-pointer"
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any) => [`%${val}`, name]}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: 'rgba(255, 255, 255, 0.15)',
                    borderRadius: '14px',
                    color: '#ffffff',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4)',
                    padding: '8px 12px',
                  }}
                  itemStyle={{
                    color: '#ffffff',
                    fontWeight: 700,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
              <span className="text-[10px] dark:text-neutral-400 text-neutral-600 font-bold uppercase tracking-wider">
                Lider Tür
              </span>
              <span
                style={!isWhiteBtn && activeBtnColor ? { color: activeBtnColor } : undefined}
                className="text-xs sm:text-sm font-black mt-0.5 dark:text-white text-black"
              >
                {favoriteGenre}
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* UNEXPLORED SUGGESTIONS SECTION */}
      {unexploredSuggestions.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold dark:text-white text-neutral-900 flex items-center gap-2">
              <Compass className="w-5 h-5 text-blue-500" />
              Henüz Keşfetmediğin İçerik Önerileri
            </h3>
            <span className="text-xs text-neutral-400 font-semibold">Edebi Kimliğinize Özel</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {unexploredSuggestions.map((item) => (
              <Link key={item.id} href={item.url} className="group block">
                <div className="p-5 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 hover:border-blue-500/40 transition-all duration-200 flex items-center justify-between gap-4 h-full cursor-pointer">
                  <div className="space-y-1.5">
                    <span
                      style={{
                        backgroundColor: hexToRgba(activeBtnColor, 0.1),
                        color: activeBtnColor,
                        borderColor: hexToRgba(activeBtnColor, 0.25),
                      }}
                      className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
                    >
                      {item.subtitle || (item.type === 'artist' ? 'Yazar' : 'Eser')}
                    </span>
                    <h4 className="text-base font-bold dark:text-white text-neutral-900 group-hover:text-blue-400 transition-colors line-clamp-1">
                      {item.title}
                    </h4>
                    <p className="text-xs dark:text-neutral-400 text-neutral-500 line-clamp-2 leading-relaxed">
                      💡 {item.reason}
                    </p>
                  </div>
                  <div
                    style={buttonStyle}
                    className="p-2.5 rounded-xl shadow-sm transition-transform group-hover:scale-110 shrink-0"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
