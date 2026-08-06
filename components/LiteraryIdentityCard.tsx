'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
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

const GENRE_COLORS = [
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#6366f1', // Indigo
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
        <div className="h-64 rounded-3xl dark:bg-white/5 bg-black/5 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-48 rounded-3xl dark:bg-white/5 bg-black/5 animate-pulse" />
          <div className="h-48 rounded-3xl dark:bg-white/5 bg-black/5 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 rounded-3xl text-center dark:bg-neutral-900/60 bg-white border border-dashed dark:border-white/10 border-neutral-300">
        <Feather className="w-12 h-12 mx-auto text-neutral-400 mb-3" />
        <h4 className="text-lg font-semibold dark:text-white text-neutral-800">
          Edebi Kimlik Analizi Yüklenemedi
        </h4>
        <p className="text-sm text-neutral-500 max-w-md mx-auto mt-1 mb-4">
          {error || 'Kullanıcıya ait veriler analiz edilirken bir sorun oluştu.'}
        </p>
        <button
          type="button"
          onClick={() => fetchIdentity(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-medium text-sm transition-all"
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

  // Genre text summary formatted: "Şiir (%45) > Roman (%30) > Deneme (%25)"
  const genreSummaryText = genreBreakdown
    .map((g) => `${g.genre} (%${g.percentage})`)
    .join(' > ');

  // Chart data formatting
  const chartData = genreBreakdown.map((g) => ({
    name: g.genre,
    value: g.percentage,
  }));

  return (
    <div className="space-y-8">
      {/* MAIN HERO CARD: EDEBİ KİMLİK */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-3xl dark:bg-neutral-900/90 bg-white border dark:border-white/10 border-neutral-200/90 shadow-xl backdrop-blur-xl p-6 sm:p-8"
      >
        {/* Background ambient light effects */}
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl -z-10" />
        <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl -z-10" />

        {/* Card Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b dark:border-white/10 border-black/10">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-rose-500 text-white shadow-lg shadow-purple-500/25">
              <Sparkles className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-black dark:text-white text-neutral-900 tracking-tight">
                  🎭 {titlePrefix}
                </h2>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/20 rounded-full">
                  <Image src={aiGif} alt="AI" width={14} height={14} unoptimized className="inline-block" />
                  AI Profil Analizi
                </span>
              </div>
              <p className="text-sm dark:text-neutral-400 text-neutral-600 mt-1">
                Görüntüleme geçmişi, eser tercihleri ve etkileşimlerden yapay zekâ ile derlendi.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchIdentity(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 border dark:border-white/10 border-black/10 text-xs font-medium dark:text-neutral-300 text-neutral-700 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-purple-400' : ''}`} />
            <span>{refreshing ? 'Analiz Ediliyor...' : 'Analizi Yenile'}</span>
          </button>
        </div>

        {/* Persona Title Banner */}
        <div className="my-6 p-5 rounded-2xl bg-gradient-to-r from-purple-900/30 via-indigo-900/20 to-blue-900/30 border border-purple-500/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Award className="w-8 h-8 text-amber-400 shrink-0" />
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-purple-300">
                🏆 Edebi Tip Unvanınız
              </span>
              <h3 className="text-xl sm:text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-purple-200 to-indigo-300">
                &quot;{literaryType}&quot;
              </h3>
            </div>
          </div>
          <div className="px-4 py-2 rounded-xl dark:bg-black/40 bg-white/60 border border-white/10 text-center">
            <span className="text-[11px] text-neutral-400 block font-medium">Toplam Keşfedilen İçerik</span>
            <span className="text-lg font-black dark:text-white text-neutral-900">{totalDiscovered} Eser & Rota</span>
          </div>
        </div>

        {/* Core Attributes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* 📖 En Sevdiğin Tür */}
          <div className="p-4 rounded-2xl dark:bg-white/5 bg-neutral-50 border dark:border-white/5 border-neutral-200/80 hover:border-purple-500/30 transition-all">
            <div className="flex items-center gap-2 mb-1.5 text-purple-400">
              <BookOpen className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">En Sevdiğin Tür</span>
            </div>
            <p className="text-lg font-extrabold dark:text-white text-neutral-900">{favoriteGenre}</p>
            <p className="text-xs text-purple-300/80 mt-1 line-clamp-1 font-mono">{genreSummaryText}</p>
          </div>

          {/* 🕰️ Favori Dönem */}
          <div className="p-4 rounded-2xl dark:bg-white/5 bg-neutral-50 border dark:border-white/5 border-neutral-200/80 hover:border-blue-500/30 transition-all">
            <div className="flex items-center gap-2 mb-1.5 text-blue-400">
              <Clock className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Favori Dönem</span>
            </div>
            <p className="text-lg font-extrabold dark:text-white text-neutral-900">{favoriteEra}</p>
            <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">Edebi Tarihsel İlgi</p>
          </div>

          {/* ✍️ Sanatçı Tipi / Akım */}
          <div className="p-4 rounded-2xl dark:bg-white/5 bg-neutral-50 border dark:border-white/5 border-neutral-200/80 hover:border-pink-500/30 transition-all">
            <div className="flex items-center gap-2 mb-1.5 text-pink-400">
              <UserCheck className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Sanatçı Tipi / Akım</span>
            </div>
            <p className="text-lg font-extrabold dark:text-white text-neutral-900">{topMovement}</p>
            <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">Sık Okunan Akım</p>
          </div>

          {/* 🌍 İlgi Alanı */}
          <div className="p-4 rounded-2xl dark:bg-white/5 bg-neutral-50 border dark:border-white/5 border-neutral-200/80 hover:border-emerald-500/30 transition-all">
            <div className="flex items-center gap-2 mb-1.5 text-emerald-400">
              <Compass className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">İlgi Alanı</span>
            </div>
            <p className="text-lg font-extrabold dark:text-white text-neutral-900">{focusArea}</p>
            <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">Tematik Coğrafya</p>
          </div>
        </div>

        {/* AI Comment & Speech Bubble */}
        <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-neutral-950/40 border border-purple-500/25 relative overflow-hidden">
          <Quote className="absolute right-4 bottom-3 w-20 h-20 text-purple-500/10 pointer-events-none" />
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-purple-600/20 text-purple-400 shrink-0 mt-0.5 border border-purple-500/30">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 mb-1">
                🤖 Yapay Zekâ Yorumu & Tavsiyesi
              </h4>
              <p className="text-sm sm:text-base font-serif italic dark:text-purple-100 text-neutral-800 leading-relaxed">
                &ldquo;{aiComment}&rdquo;
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* STATISTICAL CHARTS & GENRE BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Genre Breakdown Visual List & Progress */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="lg:col-span-2 p-6 rounded-3xl dark:bg-neutral-900/80 bg-white border dark:border-white/10 border-neutral-200 shadow-md flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-purple-400" />
              <h3 className="text-lg font-bold dark:text-white text-neutral-900">
                Edebi Tür Dağılımı (% Oranları)
              </h3>
            </div>

            <div className="space-y-4 my-2">
              {genreBreakdown.map((item, index) => {
                const color = GENRE_COLORS[index % GENRE_COLORS.length];
                return (
                  <div key={item.genre} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold dark:text-neutral-200 text-neutral-700 flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full inline-block"
                          style={{ backgroundColor: color }}
                        />
                        {item.genre}
                      </span>
                      <span className="font-mono font-bold dark:text-white text-neutral-900">
                        %{item.percentage}
                      </span>
                    </div>
                    {/* Animated bar */}
                    <div className="w-full h-3 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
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

          <div className="mt-4 pt-4 border-t dark:border-white/10 border-black/10 flex items-center justify-between text-xs dark:text-neutral-400 text-neutral-500">
            <span>📖 Toplam İncelenen Eser: {data.stats.viewedBooksCount}</span>
            <span>✍️ İncelenen Sanatçı: {data.stats.viewedArtistsCount}</span>
          </div>
        </motion.div>

        {/* Recharts Pie Chart Visual */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="p-6 rounded-3xl dark:bg-neutral-900/80 bg-white border dark:border-white/10 border-neutral-200 shadow-md flex flex-col items-center justify-center min-h-[280px]"
        >
          <h4 className="text-sm font-bold dark:text-neutral-300 text-neutral-700 mb-2 self-start">
            Tür Dağılım Grafiği
          </h4>
          <div className="w-full h-48 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${entry.name}`}
                      fill={GENRE_COLORS[index % GENRE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => [`%${val}`, 'Oran']}
                  contentStyle={{
                    backgroundColor: '#171717',
                    borderColor: '#404040',
                    borderRadius: '12px',
                    color: '#ffffff',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs text-neutral-400">En Yüksek</span>
              <span className="text-sm font-bold text-purple-400">{favoriteGenre}</span>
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
              <Compass className="w-5 h-5 text-indigo-400" />
              Henüz Keşfetmediğin İçerik Önerileri
            </h3>
            <span className="text-xs text-neutral-400 font-medium">Edebi Kimliğinize Özel</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {unexploredSuggestions.map((item) => (
              <Link key={item.id} href={item.url} className="group">
                <div className="p-5 rounded-2xl dark:bg-neutral-900/70 bg-white border dark:border-white/10 border-neutral-200 hover:border-purple-500/40 shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-4 h-full">
                  <div className="space-y-1">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
                      {item.subtitle || (item.type === 'artist' ? 'Yazar' : 'Eser')}
                    </span>
                    <h4 className="text-base font-bold dark:text-white text-neutral-900 group-hover:text-purple-400 transition-colors">
                      {item.title}
                    </h4>
                    <p className="text-xs dark:text-neutral-400 text-neutral-600 line-clamp-2">
                      💡 {item.reason}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-purple-600/10 group-hover:bg-purple-600 group-hover:text-white text-purple-400 transition-all shrink-0">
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
