'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  MapPin,
  Eye,
  Search,
  ArrowUpDown,
  ChevronDown,
  Compass,
  Plus,
  ArrowRight,
  User,
  Calendar,
  Route as RouteIcon,
  Navigation,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { motion } from 'framer-motion';
import { PageBreadcrumb } from '@/components/ui/PageBreadcrumb';

const MiniRouteMap = dynamic(() => import('@/components/maps/MiniRouteMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-neutral-200 dark:bg-neutral-800/60 animate-pulse">
      <div className="h-9 w-9 rounded-2xl bg-black/10 dark:bg-white/10 flex items-center justify-center text-neutral-400">
        <RouteIcon size={18} />
      </div>
    </div>
  ),
});

interface RouteUser {
  id: string;
  name: string;
  image?: string;
}

interface RouteMarker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: string;
  image?: string;
}

interface RouteItem {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  views: number;
  user: RouteUser;
  markers: RouteMarker[];
}

type SortOption = 'popular' | 'a-z' | 'z-a' | 'newest';

const sortLabels: Record<SortOption, string> = {
  newest: 'En Yeni',
  popular: 'En Çok Görüntülenen',
  'a-z': "A'dan Z'ye",
  'z-a': "Z'den A'ya",
};

const categoryNames: Record<string, string> = {
  LIVING_PLACE: 'Yaşadığı Yer',
  BURIAL_PLACE: 'Defnedildiği Yer',
  WORKING_PLACE: 'Çalıştığı Yer',
  EDUCATION_RECEIVED: 'Eğitim Aldığı Yer',
  EDUCATION_GIVEN: 'Eğitim Verdiği Yer',
};

export default function RotalarPage() {
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [isSortOpen, setIsSortOpen] = useState(false);

  const fetchRoutes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/routes');
      if (!response.ok) {
        throw new Error('Rotalar yüklenirken bir hata oluştu');
      }
      const data = await response.json();
      setRoutes(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      setRoutes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  // Sort and Search filtering
  const filteredRoutes = useMemo(() => {
    let result = [...routes];

    if (activeSearch.trim()) {
      const q = activeSearch.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.description?.toLowerCase().includes(q) ||
          r.user?.name?.toLowerCase().includes(q) ||
          r.markers?.some((m) => m.title.toLowerCase().includes(q))
      );
    }

    switch (sortBy) {
      case 'a-z':
        result.sort((a, b) => a.title.localeCompare(b.title, 'tr'));
        break;
      case 'z-a':
        result.sort((a, b) => b.title.localeCompare(a.title, 'tr'));
        break;
      case 'popular':
        result.sort((a, b) => (b.views || 0) - (a.views || 0));
        break;
      case 'newest':
      default:
        result.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        break;
    }

    return result;
  }, [routes, activeSearch, sortBy]);

  const handleSortChange = (newSort: SortOption) => {
    setSortBy(newSort);
    setIsSortOpen(false);
  };

  const handleSearch = () => {
    setActiveSearch(searchTerm);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const clearSearch = () => {
    setSearchTerm('');
    setActiveSearch('');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Skeleton loader matching Sanatçılar & Eserler
  const RouteSkeleton = () => (
    <div className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 overflow-hidden animate-pulse flex flex-col">
      <div className="h-48 w-full bg-black/10 dark:bg-white/10" />
      <div className="p-5 flex flex-col flex-1 space-y-3">
        <div className="h-5 bg-black/15 dark:bg-white/15 rounded-md w-3/4" />
        <div className="space-y-1.5 flex-1">
          <div className="h-3.5 bg-black/10 dark:bg-white/10 rounded-md w-full" />
          <div className="h-3.5 bg-black/10 dark:bg-white/10 rounded-md w-4/5" />
        </div>
        <div className="flex justify-between items-center pt-3 border-t border-black/5 dark:border-white/5">
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-14" />
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-12" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen pb-24 pt-4">
      <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
        {/* Navigation Breadcrumb Bar */}
        <PageBreadcrumb
          backHref="/"
          backTitle="Ana Sayfaya Dön"
          className="w-full"
          items={[
            { label: 'Araştırmaya Başla', href: '/' },
            { label: 'Harita', href: '/harita' },
            { label: 'Rotalar', isCurrent: true },
          ]}
        />

        {/* HERO HEADER CARD */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="p-6 sm:p-7 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 relative overflow-hidden"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
            <div className="space-y-1.5 max-w-2xl">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
                Edebi Rotalar ve Geziler
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Yazarların ve şairlerin izinde tematik edebiyat rotalarını keşfedin, durakları inceleyin veya harita üzerinde kendi gezi rotanızı oluşturun.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/harita/rotalar/olustur"
                className="flex items-center gap-1.5 rounded-2xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-blue-500/20 hover:bg-blue-700 active:scale-95 transition-all"
              >
                <Plus size={14} />
                <span>Yeni Rota Oluştur</span>
              </Link>

              <div className="flex items-center gap-1.5 rounded-2xl bg-white/60 dark:bg-black/30 px-3.5 py-2 text-xs font-bold text-neutral-700 dark:text-neutral-300 border-2 border-black/5 dark:border-white/5 shrink-0">
                <MapPin size={13} className="text-blue-500" />
                <span>{filteredRoutes.length} Rota</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* SEARCH & SORT TOOLBAR */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="flex flex-col md:flex-row gap-4"
        >
          <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-4 rounded-3xl flex-1">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex dark:bg-white/5 bg-black/5 p-2 items-center rounded-xl w-full px-3 py-2 pl-10 relative">
                <Search className="w-4 h-4 absolute left-3 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Rotalarda, duraklarda veya yazarlarda ara..."
                  className="w-full focus:outline-none transition-all rounded-xl dark:text-white text-neutral-900 bg-transparent text-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={handleKeyPress}
                  disabled={loading}
                />
              </div>
              <button
                onClick={handleSearch}
                disabled={loading}
                className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 font-medium rounded-xl flex items-center justify-center gap-2 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
              >
                Gönder
              </button>
              {activeSearch && (
                <button
                  onClick={clearSearch}
                  disabled={loading}
                  className="px-4 py-2 text-sm dark:bg-white/5 bg-black/5 font-medium dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                >
                  Temizle
                </button>
              )}

              <Popover open={isSortOpen} onOpenChange={setIsSortOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="default"
                    className="gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl w-full md:w-auto shrink-0"
                  >
                    <ArrowUpDown className="w-4 h-4" />
                    {sortLabels[sortBy]}
                    <ChevronDown className="w-4 h-4 ml-auto" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-56 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-2 backdrop-blur-xl"
                  align="end"
                >
                  <div className="space-y-1">
                    {Object.entries(sortLabels).map(([value, label]) => (
                      <button
                        key={value}
                        onClick={() => handleSortChange(value as SortOption)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                          sortBy === value
                            ? 'bg-blue-600 text-white font-bold'
                            : 'dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/5 hover:bg-black/5'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </motion.div>

        {/* ROUTES GRID */}
        <div>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, index) => (
                <RouteSkeleton key={index} />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-3xl border-2 border-red-500/20 bg-red-500/10 p-6 text-center text-red-600 dark:text-red-400 font-bold text-sm">
              {error}
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div className="rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 p-12 text-center space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 mb-2">
                <Compass size={24} />
              </div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                {activeSearch
                  ? `"${activeSearch}" için sonuç bulunamadı`
                  : 'Henüz edebi rota kaydı bulunmuyor'}
              </h3>
              <p className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed">
                {activeSearch
                  ? 'Farklı bir isim aramayı deneyebilir veya filtreyi temizleyebilirsiniz.'
                  : 'Harita üzerinden ilk edebi rotayı hemen siz oluşturabilirsiniz.'}
              </p>
              <div className="pt-2">
                <Button
                  asChild
                  size="sm"
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
                >
                  <Link href="/harita/rotalar/olustur">İlk Rotayı Oluştur</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {filteredRoutes.map((route, index) => (
                <motion.div
                  key={route.id}
                  initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.35,
                      delay: Math.min(index * 0.04, 0.4),
                    }}
                    whileHover={{ y: -4, scale: 1.015 }}
                    className="h-full"
                  >
                    <Link
                      href={`/harita/rotalar/${route.id}`}
                      className="group block h-full"
                    >
                      <div className="h-full rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 overflow-hidden transition-all duration-300 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md flex flex-col">
                        {/* Top Header / Non-Interactive Mini Route Map Preview (h-48) */}
                        <div className="relative h-48 w-full shrink-0 overflow-hidden bg-neutral-200 dark:bg-neutral-800 pointer-events-none">
                          <MiniRouteMap markers={route.markers} />

                          {/* Subtle Bottom Gradient for text readability */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

                          {/* Floating Top Left Badge: Stops Count */}
                          <div className="absolute top-3 left-3 z-10 pointer-events-none">
                            <span className="flex items-center gap-1 rounded-xl bg-black/60 dark:bg-black/75 backdrop-blur-md px-2.5 py-1 text-[11px] font-bold text-white shadow-sm border border-white/10">
                              <MapPin size={11} className="text-blue-400" />
                              <span>{route.markers.length} Durak</span>
                            </span>
                          </div>

                          {/* Floating Top Right Badge: View count */}
                          <div className="absolute top-3 right-3 z-10 pointer-events-none">
                            <span className="flex items-center gap-1 rounded-xl bg-black/60 dark:bg-black/75 backdrop-blur-md px-2 py-1 text-[10px] font-bold text-white shadow-sm border border-white/10">
                              <Eye size={11} className="text-neutral-300" />
                              <span>{route.views || 0}</span>
                            </span>
                          </div>
                        </div>

                        {/* Content Body */}
                        <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-3">
                          <div>
                            <h2 className="text-sm sm:text-base font-bold text-neutral-900 dark:text-white line-clamp-1">
                              {route.title}
                            </h2>
                            {route.description ? (
                              <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                                {route.description}
                              </p>
                            ) : (
                              <p className="mt-1.5 text-xs italic text-neutral-400 line-clamp-2 leading-relaxed">
                                {route.markers.length > 0
                                  ? `${route.markers.slice(0, 2).map((m) => m.title).join(' • ')} duraklarını içerir.`
                                  : 'Bu rota için açıklama eklenmemiş.'}
                              </p>
                            )}

                            {/* Stops Mini Tags */}
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {route.markers.slice(0, 2).map((m, idx) => (
                                <span
                                  key={m.id}
                                  className="inline-flex items-center gap-1 rounded-lg bg-black/5 dark:bg-white/5 px-2 py-0.5 text-[10px] font-medium text-neutral-600 dark:text-neutral-400 truncate max-w-[130px]"
                                >
                                  <span className="text-blue-500 font-bold text-[9px]">
                                    #{idx + 1}
                                  </span>
                                  <span className="truncate">{m.title}</span>
                                </span>
                              ))}
                              {route.markers.length > 2 && (
                                <span className="inline-flex items-center rounded-lg bg-black/5 dark:bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-400">
                                  +{route.markers.length - 2}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Footer Stats & Link */}
                          <div className="flex items-center justify-between pt-3 border-t border-black/5 dark:border-white/5 text-[11px]">
                            <div className="flex items-center gap-2 min-w-0">
                              <User
                                size={13}
                                className="text-neutral-400 shrink-0"
                              />
                              <span className="truncate font-medium text-neutral-700 dark:text-neutral-200">
                                {route.user?.name || 'Anonim'}
                              </span>
                            </div>

                            <span className="flex items-center gap-0.5 text-blue-600 dark:text-blue-400 font-bold group-hover:translate-x-0.5 transition-transform shrink-0">
                              İncele{' '}
                              <ArrowRight
                                size={12}
                                className="text-blue-500 dark:text-blue-400"
                              />
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
