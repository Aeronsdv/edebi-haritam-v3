"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, X, Plus, Eye, Sparkles, ChevronRight, Route as RouteIcon, Home, Landmark, Briefcase, GraduationCap, School } from 'lucide-react';
import { MarkerCategory } from '@prisma/client';
import { cn } from '@/lib/utils';

interface Marker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
  image?: string;
}

interface Route {
  id: string;
  title: string;
  description: string;
  views: number;
  markers: Marker[];
}

interface SidePanelProps {
  categories: string[];
  selectedCategories: string[];
  onCategoryToggle: (category: string) => void;
  searchTerm: string;
  onSearch: (term: string) => void;
  popularRoutes: Route[];
  onRouteSelect: (routeId: string) => void;
  selectedRoute: Route | null;
  isLoading?: boolean;
  onOpenSmartRouteModal?: () => void;
  /** Filtrelenmiş yerler (liste için) */
  markers?: Marker[];
  totalMarkers?: number;
  onMarkerFocus?: (marker: Marker) => void;
  focusedMarkerId?: string | null;
}

export const CATEGORY_META: Record<string, { label: string; icon: typeof Home }> = {
  LIVING_PLACE: { label: 'Yaşadığı yer', icon: Home },
  BURIAL_PLACE: { label: 'Mezarı', icon: Landmark },
  WORKING_PLACE: { label: 'Çalıştığı yer', icon: Briefcase },
  EDUCATION_RECEIVED: { label: 'Okuduğu yer', icon: GraduationCap },
  EDUCATION_GIVEN: { label: 'Ders verdiği yer', icon: School },
};

export default function SidePanel({
  categories,
  selectedCategories,
  onCategoryToggle,
  searchTerm,
  onSearch,
  popularRoutes,
  onRouteSelect,
  selectedRoute,
  isLoading = false,
  onOpenSmartRouteModal,
  markers = [],
  totalMarkers = 0,
  onMarkerFocus,
  focusedMarkerId,
}: SidePanelProps) {
  const [tab, setTab] = useState<'places' | 'routes'>('places');
  const [text, setText] = useState(searchTerm);

  // Yazarken kısa gecikmeyle ara
  useEffect(() => {
    const t = setTimeout(() => onSearch(text.trim()), 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  useEffect(() => {
    if (selectedRoute) setTab('routes');
  }, [selectedRoute]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Üst: sekmeler ve arama */}
      <div className="space-y-3 p-3">
        <div className="flex rounded-[14px] bg-black/[0.05] p-1 dark:bg-white/[0.07]">
          {[
            { v: 'places' as const, l: 'Yerler', n: markers.length },
            { v: 'routes' as const, l: 'Rotalar', n: popularRoutes.length },
          ].map((o) => (
            <button
              key={o.v}
              onClick={() => setTab(o.v)}
              className={cn('relative flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] text-[13.5px] font-medium transition-colors', tab === o.v ? 'text-neutral-900 dark:text-white' : 'text-neutral-600 dark:text-neutral-400')}
            >
              {tab === o.v && <motion.span layoutId="map-tab" transition={{ type: 'spring', stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-[10px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-white/[0.14]" />}
              <span className="relative">{o.l}</span>
              <span className="relative tabular-nums text-neutral-500 dark:text-neutral-400">{o.n}</span>
            </button>
          ))}
        </div>

        {tab === 'places' && (
          <>
            <label className="flex h-11 items-center rounded-[14px] bg-black/[0.05] px-3.5 dark:bg-white/[0.07]">
              <Search className="size-[17px] shrink-0 text-neutral-400" />
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Yer ya da kişi ara"
                disabled={isLoading}
                className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[15px] outline-none placeholder:text-neutral-500 dark:placeholder:text-neutral-400"
              />
              {text && (
                <button onClick={() => setText('')} className="flex size-6 items-center justify-center rounded-full bg-black/[0.08] text-neutral-500 dark:bg-white/[0.12]" aria-label="Temizle">
                  <X className="size-3.5" />
                </button>
              )}
            </label>
            <div className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3">
              {categories.map((c) => {
                const meta = CATEGORY_META[c];
                const on = selectedCategories.includes(c);
                const Icon = meta?.icon ?? MapPin;
                return (
                  <button
                    key={c}
                    onClick={() => onCategoryToggle(c)}
                    disabled={isLoading}
                    className={cn(
                      'press flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium transition-colors',
                      on ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900' : 'bg-black/[0.05] text-neutral-600 hover:bg-black/[0.08] dark:bg-white/[0.07] dark:text-neutral-300'
                    )}
                  >
                    <Icon className="size-3.5" /> {meta?.label ?? c}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Liste */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3">
        <AnimatePresence mode="wait" initial={false}>
          {tab === 'places' ? (
            <motion.div key="places" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.2 }}>
              {isLoading ? (
                <div className="space-y-2 pt-1">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-14 animate-pulse rounded-2xl bg-black/[0.04] dark:bg-white/[0.05]" />
                  ))}
                </div>
              ) : markers.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <MapPin className="mx-auto size-7 text-neutral-400" strokeWidth={1.5} />
                  <p className="mt-2 text-[14px] font-medium">Sonuç yok</p>
                  <p className="text-[13px] text-neutral-500">Aramayı ya da kategorileri değiştirin.</p>
                </div>
              ) : (
                <>
                  {markers.length !== totalMarkers && <p className="px-1 pb-2 text-[12.5px] text-neutral-500">{totalMarkers} yerden {markers.length} tanesi</p>}
                  <ul className="space-y-0.5">
                    {markers.slice(0, 200).map((m) => {
                      const meta = CATEGORY_META[m.category];
                      const Icon = meta?.icon ?? MapPin;
                      const active = focusedMarkerId === m.id;
                      return (
                        <li key={m.id}>
                          <button
                            onClick={() => onMarkerFocus?.(m)}
                            className={cn('flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors', active ? 'bg-blue-600/10 dark:bg-blue-400/15' : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.05]')}
                          >
                            {m.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={m.image} alt="" loading="lazy" className="size-11 shrink-0 rounded-xl object-cover" />
                            ) : (
                              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-neutral-500 dark:bg-white/[0.07]">
                                <Icon className="size-[18px]" />
                              </span>
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[14px] font-medium">{m.title}</span>
                              <span className="block truncate text-[12.5px] text-neutral-600 dark:text-neutral-400">{meta?.label ?? m.category}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div key="routes" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.2 }} className="space-y-3">
              {selectedRoute && (
                <div className="rounded-2xl bg-blue-600/[0.07] p-3.5 dark:bg-blue-400/10">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-blue-600 dark:text-blue-400">Haritada</p>
                      <p className="text-[15px] font-semibold leading-snug">{selectedRoute.title}</p>
                    </div>
                    <button onClick={() => onRouteSelect('')} className="flex size-7 shrink-0 items-center justify-center rounded-full bg-black/[0.06] text-neutral-500 dark:bg-white/[0.1]" aria-label="Rotayı kapat">
                      <X className="size-3.5" />
                    </button>
                  </div>
                  {selectedRoute.description && <p className="mt-1 line-clamp-2 text-[13px] text-neutral-600 dark:text-neutral-400">{selectedRoute.description}</p>}
                  <ol className="mt-3 space-y-1.5">
                    {selectedRoute.markers.map((m, i) => (
                      <li key={m.id}>
                        <button onClick={() => onMarkerFocus?.(m)} className="flex w-full items-center gap-2.5 text-left text-[13px] hover:text-blue-600 dark:hover:text-blue-400">
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-semibold text-white">{i + 1}</span>
                          <span className="truncate">{m.title}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                  {selectedRoute.id !== 'ai-smart-route-preview' && (
                    <Link href={`/harita/rotalar/${selectedRoute.id}`} className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400">
                      Rota sayfası <ChevronRight className="size-3.5" />
                    </Link>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {onOpenSmartRouteModal && (
                  <button onClick={onOpenSmartRouteModal} disabled={isLoading} className="press flex h-10 items-center justify-center gap-1.5 rounded-full bg-neutral-900 text-[13.5px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900">
                    <Sparkles className="size-4" /> AI planla
                  </button>
                )}
                <Link href="/harita/rotalar/olustur" className="press flex h-10 items-center justify-center gap-1.5 rounded-full bg-black/[0.05] text-[13.5px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08]">
                  <Plus className="size-4" /> Oluştur
                </Link>
              </div>

              {isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-16 animate-pulse rounded-2xl bg-black/[0.04] dark:bg-white/[0.05]" />
                  ))}
                </div>
              ) : popularRoutes.length ? (
                <ul className="space-y-0.5">
                  {popularRoutes.map((r) => {
                    const active = selectedRoute?.id === r.id;
                    return (
                      <li key={r.id}>
                        <button
                          onClick={() => onRouteSelect(active ? '' : r.id)}
                          className={cn('flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors', active ? 'bg-blue-600/10 dark:bg-blue-400/15' : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.05]')}
                        >
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-neutral-500 dark:bg-white/[0.07]">
                            <RouteIcon className="size-[18px]" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px] font-medium">{r.title}</span>
                            <span className="flex items-center gap-3 text-[12.5px] text-neutral-600 dark:text-neutral-400">
                              <span>{r.markers?.length || 0} durak</span>
                              <span className="flex items-center gap-1"><Eye className="size-3" /> {r.views}</span>
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="py-10 text-center text-[13.5px] text-neutral-500">Henüz rota yok.</p>
              )}

              <Link href="/harita/rotalar" className="flex items-center justify-center gap-1 py-2 text-[13.5px] font-medium text-blue-600 hover:underline dark:text-blue-400">
                Tüm rotalar <ChevronRight className="size-4" />
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
