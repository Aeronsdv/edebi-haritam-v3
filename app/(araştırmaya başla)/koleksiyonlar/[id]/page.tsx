'use client';

import { useState, useEffect, useMemo } from 'react';
import { objectY } from "@/lib/tw";
import { useSession } from 'next-auth/react';
import { useParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  BookOpen,
  Users,
  MapPin,
  Eye,
  Calendar,
  User,
  CircleAlert,
  PencilLine,
  Book,
  Heart,
  Share2,
  Search,
  X,
  Sparkles,
  ArrowRight,
  Navigation,
} from "lucide-react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { BookCover } from "@/components/site/BookCover";
import { useToast } from "@/components/ui/use-toast";
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';

interface Collection {
  id: string;
  title: string;
  description: string | null;
  banner: string | null;
  bannerPosition: string | null;
  userId: string;
  createdAt: string;
  views: number;
  user: {
    id: string;
    name: string | null;
  };
  collaborators?: Array<{
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  }>;
  routes: Array<{
    id: string;
    title: string;
    description: string | null;
    views: number;
    createdAt: string;
    user: {
      name: string | null;
    };
    _count: {
      markers: number;
    };
  }>;
  artists: Array<{
    id: string;
    name: string;
    image: string | null;
    views: number;
    _count: {
      books: number;
    };
  }>;
  books: Array<{
    id: string;
    name: string;
    image: string | null;
    views: number;
    book_type: string | null;
    artist: {
      name: string;
    };
  }>;
  _count: {
    routes: number;
    artists: number;
    books: number;
  };
}

type TabType = 'books' | 'artists' | 'routes';

export default function CollectionDetailPage() {
  const [collection, setCollection] = useState<Collection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('books');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const { data: session } = useSession();
  const routeParams = useParams();
  const collectionId = routeParams.id as string;
  const { toast } = useToast();
  const { incrementCollectionView } = useViewIncrement();

  useEffect(() => {
    const fetchCollection = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/collections/${collectionId}`);

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('Koleksiyon bulunamadı');
          }
          throw new Error('Koleksiyon bilgileri yüklenirken bir hata oluştu');
        }

        const data: Collection = await response.json();
        setCollection(data);

        // Default tab selection based on content availability
        if (data._count.books > 0) {
          setActiveTab('books');
        } else if (data._count.artists > 0) {
          setActiveTab('artists');
        } else if (data._count.routes > 0) {
          setActiveTab('routes');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    if (collectionId) {
      fetchCollection();
    }
  }, [collectionId]);

  // Record view on mount
  useEffect(() => {
    const recordView = async () => {
      if (collectionId) {
        await incrementCollectionView(collectionId);
      }
    };

    recordView();
  }, [collectionId, incrementCollectionView]);

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: collection?.title, url }).catch(() => {});
      return;
    }
    navigator.clipboard.writeText(url);
    toast({ title: "Bağlantı kopyalandı" });
  };

  // Filtered items based on search query
  const filteredBooks = useMemo(() => {
    if (!collection?.books) return [];
    if (!searchQuery.trim()) return collection.books;
    const q = searchQuery.toLowerCase();
    return collection.books.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.artist?.name?.toLowerCase().includes(q) ||
        b.book_type?.toLowerCase().includes(q)
    );
  }, [collection?.books, searchQuery]);

  const filteredArtists = useMemo(() => {
    if (!collection?.artists) return [];
    if (!searchQuery.trim()) return collection.artists;
    const q = searchQuery.toLowerCase();
    return collection.artists.filter((a) => a.name.toLowerCase().includes(q));
  }, [collection?.artists, searchQuery]);

  const filteredRoutes = useMemo(() => {
    if (!collection?.routes) return [];
    if (!searchQuery.trim()) return collection.routes;
    const q = searchQuery.toLowerCase();
    return collection.routes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.description && r.description.toLowerCase().includes(q)) ||
        (r.user?.name && r.user.name.toLowerCase().includes(q))
    );
  }, [collection?.routes, searchQuery]);

  // Tab definitions with only icon colored
  const tabConfig = useMemo(() => [
    {
      id: 'books' as const,
      label: 'Eserler',
      count: filteredBooks.length,
      icon: BookOpen,
      iconColor: 'text-blue-500',
    },
    {
      id: 'artists' as const,
      label: 'Sanatçılar',
      count: filteredArtists.length,
      icon: Users,
      iconColor: 'text-blue-500',
    },
    {
      id: 'routes' as const,
      label: 'Rotalar',
      count: filteredRoutes.length,
      icon: MapPin,
      iconColor: 'text-blue-500',
    },
  ], [filteredBooks.length, filteredArtists.length, filteredRoutes.length]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[83rem] animate-pulse px-5 pb-24 pt-8 lg:px-6">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-end">
          <div className="aspect-square w-56 rounded-[24px] bg-black/[0.06] dark:bg-white/[0.06]" />
          <div className="flex-1 space-y-4">
            <div className="h-3 w-24 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
            <div className="h-12 w-2/3 rounded-2xl bg-black/[0.07] dark:bg-white/[0.08]" />
            <div className="h-4 w-1/2 rounded-full bg-black/[0.05] dark:bg-white/[0.06]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !collection) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-32 text-center">
        <span className="flex size-14 items-center justify-center rounded-[18px] bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
          <CircleAlert className="size-7" strokeWidth={1.5} />
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Koleksiyon bulunamadı</h1>
        <p className="mt-1 text-[15px] text-neutral-500">{error || 'Kaldırılmış ya da gizli olabilir.'}</p>
        <Link href="/koleksiyonlar/kesfet" className="press mt-6 inline-flex h-10 items-center rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white dark:bg-white dark:text-neutral-900">
          Koleksiyonları keşfet
        </Link>
      </div>
    );
  }

  const isOwner = session?.user?.id === collection.userId;
  const isCollaborator = collection.collaborators?.some((c) => c.id === session?.user?.id);
  const canEdit = isOwner || isCollaborator;
  const totalItems = collection._count.books + collection._count.artists + collection._count.routes;
  const people = [{ id: collection.user.id, name: collection.user.name, image: null as string | null }, ...(collection.collaborators ?? [])];
  const shown = tabConfig.filter((t) => (t.id === 'books' ? collection._count.books : t.id === 'artists' ? collection._count.artists : collection._count.routes) > 0);

  return (
    <div className="pb-24">
      {/* ───────── Başlık ───────── */}
      <section className="mx-auto max-w-[83rem] px-3 pt-2 lg:px-6">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-neutral-100 dark:bg-white/[0.04]">
          {collection.banner && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={collection.banner} alt="" className="absolute inset-0 -z-10 size-full scale-125 object-cover opacity-50 blur-3xl saturate-150 dark:opacity-35" />
              <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/30 to-white/85 dark:from-black/20 dark:to-black/70" />
            </>
          )}
          <div className="flex flex-col items-center gap-7 px-6 pb-8 pt-10 text-center sm:flex-row sm:items-end sm:gap-10 sm:px-10 sm:pb-10 sm:text-left lg:px-14 lg:pt-14">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="relative aspect-square w-48 shrink-0 overflow-hidden rounded-[24px] bg-gradient-to-br from-neutral-200 to-neutral-300 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.35)] dark:from-white/[0.08] dark:to-white/[0.03] sm:w-56 lg:w-64"
            >
              {collection.banner ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={collection.banner} alt={collection.title} className={`size-full object-cover ${objectY(collection.bannerPosition)}`} />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center font-serif text-[140px] leading-none text-neutral-900/20 dark:text-white/20">
                  {collection.title.trim().charAt(0).toLocaleUpperCase('tr')}
                </span>
              )}
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }} className="min-w-0 flex-1">
              <Link href="/koleksiyonlar/kesfet" className="text-[13px] font-semibold uppercase tracking-[0.08em] text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
                Koleksiyon
              </Link>
              <h1 className="mt-1 text-balance text-4xl font-semibold tracking-[-0.04em] sm:text-5xl lg:text-[60px] lg:leading-[1.03]">{collection.title}</h1>
              {collection.description && <p className="mx-auto mt-3 max-w-2xl text-pretty text-[16px] leading-relaxed text-neutral-600 dark:text-neutral-400 sm:mx-0">{collection.description}</p>}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13.5px] text-neutral-600 dark:text-neutral-400 sm:justify-start">
                <span className="flex items-center gap-2">
                  <span className="flex -space-x-2">
                    {people.slice(0, 4).map((p) => (
                      <span key={p.id} className="flex size-7 items-center justify-center overflow-hidden rounded-full bg-neutral-300 text-[11px] font-semibold ring-2 ring-neutral-100 dark:bg-neutral-700 dark:ring-neutral-900" title={p.name ?? ''}>
                        {p.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.image} alt="" className="size-full object-cover" />
                        ) : (
                          (p.name || '?').charAt(0)
                        )}
                      </span>
                    ))}
                  </span>
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">
                    {collection.user.name || 'Anonim'}
                    {people.length > 1 && <span className="font-normal text-neutral-500"> ve {people.length - 1} kişi</span>}
                  </span>
                </span>
                <span>{totalItems} öğe</span>
                <span className="flex items-center gap-1.5"><Eye className="size-4" /> {collection.views.toLocaleString('tr-TR')}</span>
                <span className="flex items-center gap-1.5"><Calendar className="size-4" /> {new Date(collection.createdAt).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</span>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <button onClick={handleShare} className="press inline-flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200">
                  <Share2 className="size-4" /> Paylaş
                </button>
                {canEdit && (
                  <Link href={`/koleksiyonlar/${collection.id}/duzenle`} className="press inline-flex h-10 items-center gap-2 rounded-full bg-black/[0.06] px-4 text-[14px] font-medium hover:bg-black/[0.09] dark:bg-white/[0.1]">
                    <PencilLine className="size-4" /> Düzenle
                  </Link>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <div className="mx-auto mt-8 max-w-[83rem] px-5 lg:px-6">
        {totalItems === 0 ? (
          <div className="flex flex-col items-center rounded-[28px] border border-dashed border-black/[0.08] px-6 py-20 text-center dark:border-white/[0.08]">
            <Sparkles className="size-7 text-neutral-400" strokeWidth={1.5} />
            <p className="mt-3 text-[17px] font-semibold">Bu koleksiyon henüz boş</p>
            {canEdit && (
              <Link href={`/koleksiyonlar/${collection.id}/duzenle`} className="press mt-5 inline-flex h-10 items-center rounded-full bg-blue-600 px-5 text-[14px] font-medium text-white hover:bg-blue-500">
                İçerik ekle
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Sekmeler ve arama */}
            <div className="sticky top-[4.75rem] z-30 mb-8 lg:top-[5rem]">
              <div className="flex flex-col gap-2 rounded-[22px] border border-black/[0.06] bg-white/75 p-2 shadow-[0_8px_30px_rgba(0,0,0,0.04)] backdrop-blur-xl backdrop-saturate-[1.8] dark:border-white/[0.07] dark:bg-neutral-900/70 sm:flex-row sm:items-center">
                <div className="no-scrollbar inline-flex max-w-full shrink-0 overflow-x-auto rounded-[14px] bg-black/[0.04] p-1 dark:bg-white/[0.06]">
                  {shown.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-3.5 text-[13.5px] font-medium transition-colors ${active ? 'text-neutral-900 dark:text-white' : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'}`}
                      >
                        {active && <motion.span layoutId="coll-tab" transition={{ type: 'spring', stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-[10px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-white/[0.14]" />}
                        <span className="relative flex items-center gap-1.5">
                          {tab.label} <span className="tabular-nums text-neutral-400">{tab.count}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <label className="relative flex h-11 min-w-0 shrink-0 items-center rounded-[16px] bg-black/[0.04] px-3.5 dark:bg-white/[0.06] sm:flex-1">
                  <Search className="size-[17px] text-neutral-400" />
                  <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Koleksiyonda ara" className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[15px] outline-none placeholder:text-neutral-400" />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className="flex size-6 items-center justify-center rounded-full bg-black/[0.08] text-neutral-500 dark:bg-white/[0.12]" aria-label="Temizle">
                      <X className="size-3.5" />
                    </button>
                  )}
                </label>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}>
                {activeTab === 'books' &&
                  (filteredBooks.length ? (
                    <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                      {filteredBooks.map((b) => (
                        <Link key={b.id} href={`/eser/${b.id}`} className="group block">
                          <BookCover src={b.image} title={b.name} sizes="200px" className="shadow-[0_12px_30px_-12px_rgba(0,0,0,0.35)] transition-transform duration-500 group-hover:-translate-y-1.5" />
                          <p className="mt-3 line-clamp-2 text-[14.5px] font-semibold leading-snug">{b.name}</p>
                          <p className="truncate text-[13px] text-neutral-500">{b.artist?.name}</p>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <NoMatch />
                  ))}

                {activeTab === 'artists' &&
                  (filteredArtists.length ? (
                    <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                      {filteredArtists.map((a) => (
                        <Link key={a.id} href={`/sanatci/${a.id}`} className="group block text-center">
                          <div className="relative mx-auto aspect-square w-full max-w-[160px] overflow-hidden rounded-full bg-neutral-200 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.35)] dark:bg-white/[0.06]">
                            {a.image ? (
                              <Image src={a.image} alt={a.name} fill sizes="160px" className="object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
                            ) : (
                              <User className="absolute inset-0 m-auto size-10 text-neutral-400" strokeWidth={1.3} />
                            )}
                          </div>
                          <p className="mt-3 truncate text-[15px] font-semibold">{a.name}</p>
                          <p className="text-[13px] text-neutral-500">{a._count.books} eser</p>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <NoMatch />
                  ))}

                {activeTab === 'routes' &&
                  (filteredRoutes.length ? (
                    <div className="overflow-hidden rounded-[24px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
                      {filteredRoutes.map((r) => (
                        <Link key={r.id} href={`/harita/rotalar/${r.id}`} className="group flex items-center gap-4 border-b border-black/[0.05] px-5 py-4 transition-colors last:border-0 hover:bg-black/[0.02] dark:border-white/[0.06] dark:hover:bg-white/[0.03]">
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-black/[0.04] dark:bg-white/[0.06]">
                            <Navigation className="size-5 text-neutral-500" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[15.5px] font-semibold">{r.title}</p>
                            <p className="truncate text-[13px] text-neutral-500">
                              {r._count.markers} durak · {r.user?.name || 'Anonim'}
                              {r.description && <> · {r.description}</>}
                            </p>
                          </div>
                          <ArrowRight className="size-4 shrink-0 text-neutral-300 transition-transform group-hover:translate-x-0.5 dark:text-neutral-600" />
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <NoMatch />
                  ))}
              </motion.div>
            </AnimatePresence>
          </>
        )}
      </div>
    </div>
  );
}

function NoMatch() {
  return <p className="rounded-[24px] border border-dashed border-black/[0.08] px-6 py-14 text-center text-[15px] text-neutral-500 dark:border-white/[0.08]">Aramanızla eşleşen öğe yok.</p>;
}
