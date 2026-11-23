'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { Compass, Plus, Map as MapIcon } from 'lucide-react';
import { RouteCard } from '@/components/site/RouteCard';
import { PageShell, PageHero, StickyToolbar, LiveSearch, Segmented, EmptyState, ErrorState, pillBtn } from '@/components/site/kit';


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
  user: { id: string; name: string; image?: string };
  markers: RouteMarker[];
}

type SortOption = 'newest' | 'popular' | 'stops' | 'a-z';

const SORTS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Yeni' },
  { value: 'popular', label: 'Popüler' },
  { value: 'stops', label: 'En uzun' },
  { value: 'a-z', label: 'A–Z' },
];

export default function RotalarPage() {
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [search, setSearch] = useState('');

  const fetchRoutes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/routes');
      if (!res.ok) throw new Error();
      setRoutes((await res.json()) || []);
    } catch {
      setError('Rotalar yüklenemedi.');
      setRoutes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  const filtered = useMemo(() => {
    const q = search.toLocaleLowerCase('tr').trim();
    const list = q
      ? routes.filter(
          (r) =>
            r.title.toLocaleLowerCase('tr').includes(q) ||
            r.description?.toLocaleLowerCase('tr').includes(q) ||
            r.user?.name?.toLocaleLowerCase('tr').includes(q) ||
            r.markers?.some((m) => m.title.toLocaleLowerCase('tr').includes(q))
        )
      : [...routes];
    switch (sortBy) {
      case 'a-z':
        return list.sort((a, b) => a.title.localeCompare(b.title, 'tr'));
      case 'popular':
        return list.sort((a, b) => (b.views || 0) - (a.views || 0));
      case 'stops':
        return list.sort((a, b) => b.markers.length - a.markers.length);
      default:
        return list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    }
  }, [routes, search, sortBy]);

  return (
    <PageShell>
      <PageHero
        eyebrow="Harita"
        title="Rotalar"
        meta={!loading ? routes.length.toLocaleString('tr-TR') : undefined}
        description="Yazarların izinde yürüyüş rotaları. Durakları inceleyin, haritada takip edin ya da kendi rotanızı oluşturun."
      >
        <Link href="/harita" className={pillBtn.secondary}>
          <MapIcon className="size-4" /> Harita
        </Link>
        <Link href="/harita/rotalar/olustur" className={pillBtn.primary}>
          <Plus className="size-4" /> Rota oluştur
        </Link>
      </PageHero>

      <StickyToolbar>
        <LiveSearch value={search} onChange={setSearch} delay={150} placeholder="Rota, durak ya da kişi ara" />
        <Segmented layoutId="route-sort" value={sortBy} onChange={setSortBy} options={SORTS} />
      </StickyToolbar>

      {error ? (
        <ErrorState text={error} onRetry={fetchRoutes} />
      ) : loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse overflow-hidden rounded-[24px] border border-black/[0.06] dark:border-white/[0.07]">
              <div className="aspect-[16/10] bg-black/[0.05] dark:bg-white/[0.05]" />
              <div className="space-y-2 p-5">
                <div className="h-4 w-2/3 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
                <div className="h-3 w-1/2 rounded-full bg-black/[0.04] dark:bg-white/[0.05]" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={search ? 'Rota bulunamadı' : 'Henüz rota yok'}
          text={search ? 'Farklı bir kelime deneyin.' : 'Haritada ilk edebi rotayı siz oluşturun.'}
          action={
            <Link href="/harita/rotalar/olustur" className={pillBtn.accent}>
              <Plus className="size-4" /> Rota oluştur
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((route, i) => (
            <RouteCard key={route.id} route={route} index={i} />
          ))}
        </div>
      )}
    </PageShell>
  );
}
