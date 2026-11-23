'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Sparkles,
  BookOpen,
  UserPen,
  MapPin,
  Layers,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  X,
  Eye,
  Lightbulb,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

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

const ease = [0.16, 1, 0.3, 1] as const;

const tabs: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'all', label: 'Tümü', icon: Sparkles },
  { id: 'books', label: 'Eserler', icon: BookOpen },
  { id: 'artists', label: 'Sanatçılar', icon: UserPen },
  { id: 'collections', label: 'Koleksiyonlar', icon: Layers },
  { id: 'routes', label: 'Rotalar', icon: MapPin },
];

const typeMeta: Record<RecommendedItem['type'], { label: string; icon: LucideIcon }> = {
  book: { label: 'Eser', icon: BookOpen },
  artist: { label: 'Sanatçı', icon: UserPen },
  collection: { label: 'Koleksiyon', icon: Layers },
  route: { label: 'Rota', icon: MapPin },
};

const INITIAL_COUNT = 6;

export function SizinIcinSection() {
  const [activeTab, setActiveTab] = useState<string>('all');
  const [recommendations, setRecommendations] = useState<RecommendedItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [expanded, setExpanded] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selected, setSelected] = useState<RecommendedItem | null>(null);

  const fetchRecommendations = useCallback(async (type: string) => {
    setLoading(true);
    try {
      const limitParam = type === 'all' ? 12 : 6;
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
  }, []);

  useEffect(() => {
    setExpanded(false);
    fetchRecommendations(activeTab);
  }, [activeTab, refreshKey, fetchRecommendations]);

  const visible = expanded ? recommendations : recommendations.slice(0, INITIAL_COUNT);

  return (
    <section id="sizin-icin" className="mx-auto max-w-[83rem] px-5 lg:px-6">
      {/* Başlık */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.8, ease }}
        className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
      >
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">
            <Sparkles className="size-3.5" />
            {isGuest ? 'Şu an popüler' : 'Sizin için'}
          </p>
          <h2 className="text-balance text-3xl font-semibold tracking-[-0.035em] sm:text-[40px] sm:leading-[1.1]">
            {isGuest ? 'Okurların gözdeleri.' : 'Size özel seçtiklerimiz.'}
          </h2>
          <p className="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-neutral-500 dark:text-neutral-400">
            {isGuest
              ? 'Edebî Haritam’da en çok ilgi gören eserler, sanatçılar ve rotalar.'
              : 'Okuma ve inceleme alışkanlıklarınıza göre yapay zekâ ile hazırlanan kişisel öneriler.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Segment kontrolü */}
          <div className="no-scrollbar -mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0">
            <div className="inline-flex items-center rounded-full bg-black/[0.04] p-1 dark:bg-white/[0.06]">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-300',
                      isActive
                        ? 'text-neutral-900 dark:text-white'
                        : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
                    )}
                    aria-pressed={isActive}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="recs-tab"
                        className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.12),0_0_0_0.5px_rgb(0_0_0/0.04)] dark:bg-white/[0.14] dark:shadow-none"
                        transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                      />
                    )}
                    <Icon className="relative size-3.5" />
                    <span className="relative">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <button
            onClick={() => setRefreshKey((k) => k + 1)}
            className="press flex size-9 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-neutral-500 hover:text-neutral-900 dark:bg-white/[0.06] dark:text-neutral-400 dark:hover:text-white"
            aria-label="Önerileri yenile"
            title="Yenile"
          >
            <RefreshCw className={cn('size-4', loading && 'animate-spin')} />
          </button>
        </div>
      </motion.div>

      {/* Misafir bilgisi */}
      {isGuest && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-black/[0.06] bg-white/60 px-4 py-3 text-[14px] backdrop-blur dark:border-white/[0.08] dark:bg-white/[0.03] sm:flex-row sm:items-center">
          <p className="flex items-center gap-2.5 text-neutral-600 dark:text-neutral-400">
            <Lightbulb className="size-4 shrink-0 text-blue-600 dark:text-blue-400" />
            Giriş yaparsanız öneriler okuma zevkinize göre kişiselleşir.
          </p>
          <button
            onClick={() => signIn('google')}
            className="press inline-flex shrink-0 items-center gap-1 text-[13.5px] font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
          >
            Giriş yap <ChevronRight className="size-4" />
          </button>
        </div>
      )}

      {/* İçerik */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: INITIAL_COUNT }).map((_, n) => (
            <div key={n} className="overflow-hidden rounded-[24px] border border-black/[0.06] dark:border-white/[0.07]">
              <div className="aspect-[16/10] animate-pulse bg-neutral-200/70 dark:bg-white/[0.05]" />
              <div className="space-y-2.5 p-5">
                <div className="h-3 w-20 animate-pulse rounded-full bg-neutral-200 dark:bg-white/[0.06]" />
                <div className="h-5 w-2/3 animate-pulse rounded-lg bg-neutral-200 dark:bg-white/[0.08]" />
                <div className="h-3.5 w-full animate-pulse rounded-lg bg-neutral-200/80 dark:bg-white/[0.05]" />
              </div>
            </div>
          ))}
        </div>
      ) : recommendations.length === 0 ? (
        <div className="surface flex flex-col items-center rounded-[28px] px-6 py-16 text-center shadow-none">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400 dark:bg-white/[0.06]">
            <Sparkles className="size-6" />
          </span>
          <h3 className="mt-4 text-[17px] font-semibold">Henüz öneri yok</h3>
          <p className="mt-1 text-[14px] text-neutral-500">Bu kategoride uygun bir öneri oluşturulamadı. Biraz gezindikten sonra tekrar bakın.</p>
        </div>
      ) : (
        <>
          <motion.div layout className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {visible.map((item, idx) => (
                <RecommendationCard
                  key={item.type + item.id}
                  item={item}
                  index={idx}
                  onExplain={() => setSelected(item)}
                />
              ))}
            </AnimatePresence>
          </motion.div>

          {recommendations.length > INITIAL_COUNT && (
            <div className="mt-8 flex justify-center">
              <button
                onClick={() => setExpanded((e) => !e)}
                className="press inline-flex h-10 items-center gap-1.5 rounded-full bg-black/[0.04] px-5 text-[14px] font-medium text-neutral-800 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-200 dark:hover:bg-white/[0.1]"
              >
                {expanded ? 'Daha az göster' : `${recommendations.length - INITIAL_COUNT} öneri daha`}
                <ChevronDown className={cn('size-4 transition-transform duration-300', expanded && 'rotate-180')} />
              </button>
            </div>
          )}
        </>
      )}

      <ExplanationDialog item={selected} onClose={() => setSelected(null)} />
    </section>
  );
}

/* ------------------------------------------------------------------ */

function RecommendationCard({ item, index, onExplain }: { item: RecommendedItem; index: number; onExplain: () => void }) {
  const meta = typeMeta[item.type] ?? typeMeta.book;
  const TypeIcon = meta.icon;
  const isBook = item.type === 'book';

  const subtitle =
    item.metadata.artistName ??
    (item.metadata.markerCount !== undefined ? `${item.metadata.markerCount} duraklı rota` : undefined) ??
    (item.metadata.authorName ? `Hazırlayan: ${item.metadata.authorName}` : undefined);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.6, delay: Math.min(index, 8) * 0.05, ease }}
      className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-black/[0.06] bg-white transition-[box-shadow,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-[var(--shadow-lifted)] dark:border-white/[0.07] dark:bg-white/[0.035]"
    >
      <Link href={item.url} className="absolute inset-0 z-10" aria-label={item.title} />

      {/* Görsel alanı */}
      <div className="relative aspect-[16/10] overflow-hidden bg-neutral-100 dark:bg-white/[0.04]">
        {item.image ? (
          isBook ? (
            <>
              {/* Apple Books tarzı: bulanık zemin + ortada kapak */}
              <Image src={item.image} alt="" fill sizes="33vw" aria-hidden className="scale-125 object-cover opacity-60 blur-2xl saturate-150" />
              <div className="absolute inset-0 bg-white/30 dark:bg-black/30" />
              <div className="absolute inset-y-[12%] left-1/2 aspect-[2/3] -translate-x-1/2 overflow-hidden rounded-[6px] shadow-[0_18px_40px_-12px_rgb(0_0_0/0.55)] ring-1 ring-black/10 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:scale-[1.03]">
                <Image src={item.image} alt={item.title} fill sizes="200px" className="object-cover" />
                <div className="absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/25 to-transparent" />
              </div>
            </>
          ) : (
            <Image
              src={item.image}
              alt={item.title}
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
            />
          )
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-neutral-100 to-neutral-200/70 dark:from-white/[0.06] dark:to-white/[0.01]">
            <div aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full bg-blue-500/15 blur-3xl transition-transform duration-700 group-hover:scale-125" />
            <span className="relative flex size-14 items-center justify-center rounded-[16px] bg-white/80 text-blue-600 shadow-sm ring-1 ring-black/5 dark:bg-white/[0.08] dark:text-blue-300 dark:ring-white/10">
              <TypeIcon className="size-7" strokeWidth={1.6} />
            </span>
          </div>
        )}

        {/* Tür rozeti */}
        <span className="glass absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium text-neutral-800 shadow-sm dark:text-neutral-100">
          <TypeIcon className="size-3.5" />
          {meta.label}
        </span>
      </div>

      {/* Metin */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-1 text-[17px] font-semibold tracking-[-0.02em] text-neutral-900 dark:text-white">{item.title}</h3>
        {subtitle && <p className="mt-0.5 line-clamp-1 text-[13px] text-neutral-500">{subtitle}</p>}
        <p className="mt-2.5 line-clamp-2 text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">{item.description}</p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          {item.aiExplanation || item.badgeReason ? (
            <button
              onClick={onExplain}
              className="press relative z-20 inline-flex max-w-[75%] items-center gap-1.5 rounded-full bg-blue-600/[0.07] px-2.5 py-1 text-[12px] font-medium text-blue-700 hover:bg-blue-600/[0.12] dark:bg-blue-400/[0.1] dark:text-blue-300 dark:hover:bg-blue-400/[0.16]"
              title="Neden önerildi?"
            >
              <Sparkles className="size-3 shrink-0" />
              <span className="truncate">{item.badgeReason || 'Neden önerildi?'}</span>
            </button>
          ) : (
            <span />
          )}
          {typeof item.metadata.views === 'number' ? (
            <span className="flex items-center gap-1 text-[12px] text-neutral-400">
              <Eye className="size-3.5" /> {item.metadata.views.toLocaleString('tr-TR')}
            </span>
          ) : (
            <ChevronRight className="size-4 text-neutral-300 transition-transform group-hover:translate-x-0.5 dark:text-neutral-600" />
          )}
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */

function ExplanationDialog({ item, onClose }: { item: RecommendedItem | null; onClose: () => void }) {
  const meta = item ? typeMeta[item.type] ?? typeMeta.book : null;
  const TypeIcon = meta?.icon ?? Sparkles;
  return (
    <Dialog.Root open={!!item} onOpenChange={(o) => !o && onClose()}>
      <AnimatePresence>
        {item && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-[100] bg-black/30 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fixed left-1/2 top-1/2 z-[101] w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-[28px] border border-black/[0.08] bg-white/90 p-6 shadow-[0_40px_100px_-20px_rgb(0_0_0/0.35)] backdrop-blur-2xl dark:border-white/10 dark:bg-neutral-900/90"
                initial={{ opacity: 0, scale: 0.95, x: '-50%', y: '-46%' }}
                animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%' }}
                exit={{ opacity: 0, scale: 0.97, x: '-50%', y: '-48%' }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              >
                <div className="flex items-start gap-3.5">
                  <span className="app-icon size-12 shrink-0 bg-gradient-to-b from-blue-500 to-blue-700">
                    <TypeIcon className="size-6" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-medium text-neutral-500">{meta?.label} · Neden önerildi?</p>
                    <Dialog.Title className="truncate text-[19px] font-semibold tracking-[-0.02em]">{item.title}</Dialog.Title>
                  </div>
                  <Dialog.Close className="press -mr-1 -mt-1 flex size-8 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 hover:text-neutral-900 dark:bg-white/[0.08] dark:hover:text-white" aria-label="Kapat">
                    <X className="size-4" />
                  </Dialog.Close>
                </div>

                {item.badgeReason && (
                  <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-blue-600/[0.08] px-3 py-1 text-[12.5px] font-medium text-blue-700 dark:bg-blue-400/[0.12] dark:text-blue-300">
                    <Sparkles className="size-3.5" /> {item.badgeReason}
                  </span>
                )}

                {item.aiExplanation && (
                  <blockquote className="mt-4 rounded-2xl bg-black/[0.03] p-4 font-serif text-[15px] italic leading-relaxed text-neutral-700 dark:bg-white/[0.04] dark:text-neutral-300">
                    “{item.aiExplanation}”
                  </blockquote>
                )}

                <Link
                  href={item.url}
                  onClick={onClose}
                  className="press mt-6 flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-neutral-900 text-[14.5px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                >
                  İçeriğe git <ChevronRight className="size-4" />
                </Link>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
