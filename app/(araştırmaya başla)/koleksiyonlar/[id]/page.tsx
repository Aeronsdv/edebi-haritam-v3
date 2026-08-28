'use client';

import { useState, useEffect, useMemo } from 'react';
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
import { PageBreadcrumb } from "@/components/ui/PageBreadcrumb";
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
  const [isFavorite, setIsFavorite] = useState<boolean>(false);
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
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: "✨ Bağlantı Kopyalandı",
        description: "Koleksiyon bağlantısı panoya kopyalandı, paylaşabilirsiniz.",
      });
    }
  };

  const toggleFavorite = () => {
    setIsFavorite((prev) => {
      const next = !prev;
      toast({
        title: next ? "❤️ Favorilere Eklendi" : "🤍 Favorilerden Çıkarıldı",
        description: next ? `"${collection?.title}" koleksiyonu kaydedildi.` : "Koleksiyon favorilerinizden kaldırıldı.",
      });
      return next;
    });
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
      <div className="pb-24 pt-4 sm:pt-6">
        <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
          {/* Back & Actions Skeleton */}
          <div className="flex items-center justify-between">
            <div className="h-9 w-32 bg-black/10 dark:bg-white/10 rounded-2xl animate-pulse" />
            <div className="h-9 w-24 bg-black/10 dark:bg-white/10 rounded-2xl animate-pulse" />
          </div>

          {/* Banner Skeleton */}
          <div className="w-full h-44 sm:h-64 rounded-3xl bg-black/10 dark:bg-white/10 animate-pulse" />

          {/* Info Card Skeleton */}
          <div className="p-6 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 space-y-4">
            <div className="h-8 w-2/3 bg-black/10 dark:bg-white/10 rounded-xl animate-pulse" />
            <div className="h-4 w-full bg-black/10 dark:bg-white/10 rounded-lg animate-pulse" />
            <div className="flex flex-wrap gap-3 pt-2">
              <div className="h-7 w-28 bg-black/10 dark:bg-white/10 rounded-xl animate-pulse" />
              <div className="h-7 w-32 bg-black/10 dark:bg-white/10 rounded-xl animate-pulse" />
              <div className="h-7 w-24 bg-black/10 dark:bg-white/10 rounded-xl animate-pulse" />
            </div>
          </div>

          {/* Stats Cards Skeleton */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="p-4 sm:p-5 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 animate-pulse h-28"
              />
            ))}
          </div>

          {/* Grid Skeleton */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <div
                key={i}
                className="aspect-[3/4] rounded-3xl bg-black/10 dark:bg-white/10 animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-lg text-center space-y-4">
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 flex items-center justify-center gap-2">
          <CircleAlert size={20} />
          <span className="font-semibold">{error}</span>
        </div>
        <Button asChild variant="outline" className="rounded-xl">
          <Link href="/koleksiyonlar">Koleksiyonlara Dön</Link>
        </Button>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-neutral-500 dark:text-neutral-400">Koleksiyon bulunamadı.</p>
        <Button asChild className="mt-4 rounded-xl">
          <Link href="/koleksiyonlar">Koleksiyonlar</Link>
        </Button>
      </div>
    );
  }

  const isOwner = session?.user?.id === collection.userId;
  const isCollaborator = collection.collaborators?.some((c) => c.id === session?.user?.id);
  const canEdit = isOwner || isCollaborator;
  const totalItems = collection._count.books + collection._count.artists + collection._count.routes;

  return (
    <div className="pb-24 pt-2 sm:pt-4">
      <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
        
        {/* Navigation Breadcrumb Bar */}
        <PageBreadcrumb
          backHref="/koleksiyonlar"
          backTitle="Koleksiyonlara Dön"
          items={[
            { label: "Koleksiyonlar", href: "/koleksiyonlar" },
            { label: collection.title, isCurrent: true },
          ]}
          actions={
            <>
              {/* Share Button */}
              <button
                type="button"
                onClick={handleShare}
                className="p-2 sm:px-3 sm:py-2 rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-neutral-700 dark:text-neutral-300 font-semibold text-xs transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5"
                title="Bağlantıyı Paylaş"
              >
                <Share2 size={15} />
                <span className="hidden sm:inline">Paylaş</span>
              </button>

              {/* Favorite Button */}
              <button
                type="button"
                onClick={toggleFavorite}
                className={`p-2 sm:px-3 sm:py-2 rounded-xl border transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 font-semibold text-xs ${
                  isFavorite
                    ? "border-red-500/30 bg-red-500/10 text-red-500"
                    : "border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 text-neutral-700 dark:text-neutral-300 hover:text-red-500"
                }`}
                title="Favorilere Ekle"
              >
                <Heart size={15} className={isFavorite ? "fill-red-500" : ""} />
                <span className="hidden sm:inline">{isFavorite ? "Kaydedildi" : "Kaydet"}</span>
              </button>

              {/* Edit Button */}
              {canEdit && (
                <Button
                  asChild
                  size="sm"
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md hover:scale-105 active:scale-95 transition-all"
                >
                  <Link href={`/koleksiyonlar/${collection.id}/duzenle`}>
                    <PencilLine size={14} className="mr-1.5" />
                    <span>Düzenle</span>
                  </Link>
                </Button>
              )}
            </>
          }
        />

        {/* Hero Banner Section */}
        {collection.banner ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="relative w-full h-44 sm:h-64 md:h-80 rounded-3xl overflow-hidden border-2 dark:border-white/10 border-black/10 shadow-xl bg-black/5 dark:bg-white/5"
          >
            <Image
              src={collection.banner}
              alt={collection.title}
              fill
              priority
              className="object-cover"
              style={{ objectPosition: `center ${collection.bannerPosition ?? 50}%` }}
            />
            {/* Vignette Gradients */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

            {/* Title inside banner */}
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 text-white">
              <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold text-white leading-tight drop-shadow-md">
                {collection.title}
              </h1>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="relative overflow-hidden rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-6 sm:p-8 backdrop-blur-3xl shadow-sm"
          >
            {/* Dot Grid Pattern Overlay */}
            <div
              className="absolute inset-0 pointer-events-none opacity-35 dark:opacity-20 text-neutral-900 dark:text-white"
              style={{
                backgroundImage: `radial-gradient(currentColor 1.2px, transparent 1.2px)`,
                backgroundSize: '16px 16px',
              }}
            />
            <div className="relative z-10">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-neutral-900 dark:text-white leading-tight">
                {collection.title}
              </h1>
            </div>
          </motion.div>
        )}

        {/* Collection Identity & Meta Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 px-4 p-3 backdrop-blur-2xl shadow-sm space-y-4"
        >
          {collection.description && (
            <p className="text-sm sm:text-base text-neutral-700 dark:text-neutral-300 leading-relaxed">
              {collection.description}
            </p>
          )}

          {/* Metadata Badges - All Icons Monochrome Unified */}
          <div className="flex items-center flex-wrap gap-2.5 pt-2 border-t border-black/5 dark:border-white/5 text-xs text-neutral-600 dark:text-neutral-400">
            {/* Creator Badge */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 font-medium text-neutral-700 dark:text-neutral-300">
              <User size={14} className="text-neutral-500 dark:text-neutral-400" />
              <span>{collection.user.name || "Anonim"}</span>
            </div>

            {/* Created Date */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 font-medium text-neutral-700 dark:text-neutral-300">
              <Calendar size={14} className="text-neutral-500 dark:text-neutral-400" />
              <span>{new Date(collection.createdAt).toLocaleDateString('tr-TR')}</span>
            </div>

            {/* Views Count */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 font-medium text-neutral-700 dark:text-neutral-300">
              <Eye size={14} className="text-neutral-500 dark:text-neutral-400" />
              <span>{collection.views} görüntüleme</span>
            </div>

            {/* Total Items */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 text-neutral-700 dark:text-neutral-300 font-bold ml-auto">
              <Sparkles size={14} className="text-neutral-500 dark:text-neutral-400" />
              <span>{totalItems} Toplam İçerik</span>
            </div>
          </div>

          {/* Collaborators Row if any */}
          {collection.collaborators && collection.collaborators.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400 bg-black/5 dark:bg-white/5 p-2.5 rounded-2xl border border-black/5 dark:border-white/5">
              <Users size={14} className="text-neutral-500 dark:text-neutral-400 shrink-0" />
              <span className="font-semibold text-neutral-800 dark:text-neutral-200">İşbirlikçiler:</span>
              <span className="truncate">
                {collection.collaborators.map((c) => c.name || c.email).join(', ')}
              </span>
            </div>
          )}
        </motion.div>

        {/* Stats Cards - Standard Site Background, ONLY Icons Colored (Violet, Blue, Orange) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1 }}
          className="grid grid-cols-3 gap-2.5 sm:gap-4"
        >
          {/* 1. Eserler Stat Card (Violet Icon) */}
          <button
            type="button"
            onClick={() => setActiveTab('books')}
            className={`p-3.5 sm:p-5 rounded-3xl border-2 dark:bg-white/5 bg-black/5 transition-all duration-300 flex flex-col items-center sm:items-start justify-between cursor-pointer group hover:scale-[1.02] active:scale-[0.98] ${
              activeTab === 'books'
                ? "border-violet-500/50 dark:border-violet-500/50 shadow-md"
                : "border-black/5 dark:border-white/5 hover:border-black/10 dark:hover:border-white/10"
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-[11px] sm:text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                Eserler
              </span>
              <div className="p-2 sm:p-2.5 rounded-2xl bg-violet-500/15 text-violet-600 dark:text-violet-400 border border-violet-500/20 group-hover:scale-110 transition-transform shrink-0">
                <BookOpen size={18} />
              </div>
            </div>
            <div className="flex items-baseline gap-1 mt-2">
              <p className="text-2xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white">
                {collection._count.books}
              </p>
              <span className="text-[10px] sm:text-xs font-medium text-neutral-400">adet</span>
            </div>
          </button>

          {/* 2. Sanatçılar Stat Card (Blue Icon) */}
          <button
            type="button"
            onClick={() => setActiveTab('artists')}
            className={`p-3.5 sm:p-5 rounded-3xl border-2 dark:bg-white/5 bg-black/5 transition-all duration-300 flex flex-col items-center sm:items-start justify-between cursor-pointer group hover:scale-[1.02] active:scale-[0.98] ${
              activeTab === 'artists'
                ? "border-blue-500/50 dark:border-blue-500/50 shadow-md"
                : "border-black/5 dark:border-white/5 hover:border-black/10 dark:hover:border-white/10"
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-[11px] sm:text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                Sanatçılar
              </span>
              <div className="p-2 sm:p-2.5 rounded-2xl bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20 group-hover:scale-110 transition-transform shrink-0">
                <Users size={18} />
              </div>
            </div>
            <div className="flex items-baseline gap-1 mt-2">
              <p className="text-2xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white">
                {collection._count.artists}
              </p>
              <span className="text-[10px] sm:text-xs font-medium text-neutral-400">kişi</span>
            </div>
          </button>

          {/* 3. Rotalar Stat Card (Orange Icon) */}
          <button
            type="button"
            onClick={() => setActiveTab('routes')}
            className={`p-3.5 sm:p-5 rounded-3xl border-2 dark:bg-white/5 bg-black/5 transition-all duration-300 flex flex-col items-center sm:items-start justify-between cursor-pointer group hover:scale-[1.02] active:scale-[0.98] ${
              activeTab === 'routes'
                ? "border-orange-500/50 dark:border-orange-500/50 shadow-md"
                : "border-black/5 dark:border-white/5 hover:border-black/10 dark:hover:border-white/10"
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-[11px] sm:text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                Rotalar
              </span>
              <div className="p-2 sm:p-2.5 rounded-2xl bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/20 group-hover:scale-110 transition-transform shrink-0">
                <MapPin size={18} />
              </div>
            </div>
            <div className="flex items-baseline gap-1 mt-2">
              <p className="text-2xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white">
                {collection._count.routes}
              </p>
              <span className="text-[10px] sm:text-xs font-medium text-neutral-400">rota</span>
            </div>
          </button>
        </motion.div>

        {/* Content Section with Smooth Animated Tabs & Search Toolbar */}
        <div className="space-y-4 pt-2">
          {/* Tabs & Search Toolbar Header */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Smooth Animated Sliding Tabs - Clean Neutral Style with Only Colored Icons */}
            <div className="flex items-center p-1.5 rounded-2xl sm:rounded-3xl bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 gap-1.5 w-full sm:w-auto overflow-x-auto no-scrollbar">
              {tabConfig.map((tab) => {
                const isActive = activeTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex-1 sm:flex-initial px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-semibold transition-colors duration-200 flex items-center justify-center gap-2 select-none shrink-0 ${
                      isActive
                        ? "text-neutral-900 dark:text-white font-bold"
                        : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeCollectionTabIndicator"
                        className="absolute inset-0 rounded-xl sm:rounded-2xl bg-black/5 dark:bg-white/5"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      <Icon size={16} className={tab.iconColor} />
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] sm:text-xs font-bold transition-colors ${
                          isActive
                            ? "bg-black/5 dark:bg-white/10 text-neutral-800 dark:text-neutral-200"
                            : "bg-black/5 dark:bg-white/5 text-neutral-400"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* In-Collection Search Input */}
            <div className="relative flex-1 sm:max-w-xs">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Bu koleksiyonda ara..."
                className="w-full pl-9 pr-8 h-11 rounded-2xl border-2 border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 text-xs sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-blue-500 transition-all shadow-inner"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white transition-colors"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Animated Tab Content with Smooth Transitions */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* 1. BOOKS TAB */}
              {activeTab === 'books' && (
                <div>
                  {filteredBooks.length === 0 ? (
                    <div className="text-center py-14 px-4 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-violet-500/15 text-violet-500 flex items-center justify-center mx-auto border border-violet-500/20">
                        <BookOpen size={24} />
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                        {searchQuery ? `"${searchQuery}" ile eşleşen eser bulunamadı` : "Bu koleksiyonda henüz eser yok"}
                      </h3>
                      <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
                        {searchQuery
                          ? "Arama terimini değiştirerek veya temizleyerek tekrar deneyebilirsiniz."
                          : canEdit
                          ? "Koleksiyonunuzu zenginleştirmek için yeni eserler ekleyebilirsiniz."
                          : "Bu koleksiyona henüz eser eklenmemiş."}
                      </p>
                      {canEdit && !searchQuery && (
                        <Button asChild size="sm" className="rounded-xl mt-2 bg-blue-600 hover:bg-blue-700 text-white">
                          <Link href={`/koleksiyonlar/${collection.id}/duzenle`}>Eser Ekle</Link>
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                      {filteredBooks.map((book, idx) => (
                        <motion.div
                          key={book.id}
                          initial={{ opacity: 0, y: 14, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.3) }}
                          whileHover={{ y: -4, scale: 1.02 }}
                          className="h-full"
                        >
                          <Link href={`/eser/${book.id}`} className="group block h-full">
                            <div className="rounded-2xl sm:rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-2 sm:p-2.5 h-full flex flex-col transition-all duration-300 group-hover:border-black/15 dark:group-hover:border-white/15">
                              {/* Cover Image */}
                              <div className="relative aspect-[3/4] w-full rounded-xl sm:rounded-2xl overflow-hidden bg-black/10 dark:bg-white/5">
                                {book.image ? (
                                  <Image
                                    src={book.image}
                                    alt={book.name}
                                    fill
                                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="h-full w-full flex items-center justify-center text-2xl sm:text-3xl bg-black/5 dark:bg-white/5">
                                    📖
                                  </div>
                                )}

                                {/* Floating Type Pill */}
                                {book.book_type && (
                                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-lg bg-black/70 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider">
                                    {book.book_type}
                                  </span>
                                )}

                                {/* Views Pill */}
                                {book.views > 0 && (
                                  <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-[9px] font-bold text-neutral-300 flex items-center gap-1">
                                    <Eye size={10} />
                                    <span>{book.views}</span>
                                  </span>
                                )}
                              </div>

                              {/* Title & Artist */}
                              <div className="pt-2.5 pb-1 px-1 flex-1 flex flex-col justify-between">
                                <div>
                                  <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate group-hover:text-blue-500 transition-colors">
                                    {book.name}
                                  </h3>
                                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                                    {book.artist?.name || "Bilinmeyen Yazar"}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 2. ARTISTS TAB */}
              {activeTab === 'artists' && (
                <div>
                  {filteredArtists.length === 0 ? (
                    <div className="text-center py-14 px-4 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-500 flex items-center justify-center mx-auto border border-blue-500/20">
                        <Users size={24} />
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                        {searchQuery ? `"${searchQuery}" ile eşleşen sanatçı bulunamadı` : "Bu koleksiyonda henüz sanatçı yok"}
                      </h3>
                      <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
                        {searchQuery
                          ? "Arama terimini değiştirerek veya temizleyerek tekrar deneyebilirsiniz."
                          : canEdit
                          ? "Koleksiyona sanatçılar ve yazarlar eklemek için düzenleyin."
                          : "Bu koleksiyona henüz sanatçı eklenmemiş."}
                      </p>
                      {canEdit && !searchQuery && (
                        <Button asChild size="sm" className="rounded-xl mt-2 bg-blue-600 hover:bg-blue-700 text-white">
                          <Link href={`/koleksiyonlar/${collection.id}/duzenle`}>Sanatçı Ekle</Link>
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                      {filteredArtists.map((artist, idx) => (
                        <motion.div
                          key={artist.id}
                          initial={{ opacity: 0, y: 14, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.3) }}
                          whileHover={{ y: -4, scale: 1.02 }}
                          className="h-full"
                        >
                          <Link href={`/sanatci/${artist.id}`} className="group block h-full">
                            <div className="rounded-2xl sm:rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 sm:p-4 h-full flex flex-col items-center text-center transition-all duration-300 group-hover:border-black/15 dark:group-hover:border-white/15">
                              {/* Portrait */}
                              <div className="relative h-20 w-20 sm:h-28 sm:w-28 rounded-full overflow-hidden border-2 border-black/10 dark:border-white/10 bg-black/10 dark:bg-white/5 shadow-inner">
                                {artist.image ? (
                                  <Image
                                    src={artist.image}
                                    alt={artist.name}
                                    fill
                                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="h-full w-full flex items-center justify-center text-2xl bg-black/5 dark:bg-white/5 text-neutral-400 font-bold">
                                    ✍️
                                  </div>
                                )}
                              </div>

                              {/* Name & Stats */}
                              <div className="mt-3 w-full">
                                <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate group-hover:text-blue-500 transition-colors">
                                  {artist.name}
                                </h3>

                                <div className="flex items-center justify-center gap-2 mt-1.5 text-[10px] sm:text-[11px] text-neutral-500 dark:text-neutral-400">
                                  {artist._count?.books !== undefined && (
                                    <span className="flex items-center gap-1 font-medium bg-black/5 dark:bg-white/5 px-2 py-0.5 rounded-md">
                                      <Book size={11} className="text-violet-500" />
                                      {artist._count.books} Eser
                                    </span>
                                  )}
                                  <span className="flex items-center gap-1 font-medium bg-black/5 dark:bg-white/5 px-2 py-0.5 rounded-md">
                                    <Eye size={11} />
                                    {artist.views || 0}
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
              )}

              {/* 3. ROUTES TAB */}
              {activeTab === 'routes' && (
                <div>
                  {filteredRoutes.length === 0 ? (
                    <div className="text-center py-14 px-4 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-orange-500/15 text-orange-500 flex items-center justify-center mx-auto border border-orange-500/20">
                        <MapPin size={24} />
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                        {searchQuery ? `"${searchQuery}" ile eşleşen rota bulunamadı` : "Bu koleksiyonda henüz rota yok"}
                      </h3>
                      <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
                        {searchQuery
                          ? "Arama terimini değiştirerek veya temizleyerek tekrar deneyebilirsiniz."
                          : canEdit
                          ? "Edebiyat haritasından bu koleksiyona özel rotalar bağlayabilirsiniz."
                          : "Bu koleksiyona henüz rota eklenmemiş."}
                      </p>
                      {canEdit && !searchQuery && (
                        <Button asChild size="sm" className="rounded-xl mt-2 bg-blue-600 hover:bg-blue-700 text-white">
                          <Link href={`/koleksiyonlar/${collection.id}/duzenle`}>Rota Ekle</Link>
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                      {filteredRoutes.map((route, idx) => (
                        <motion.div
                          key={route.id}
                          initial={{ opacity: 0, y: 14, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.3) }}
                          whileHover={{ y: -4, scale: 1.02 }}
                          className="h-full"
                        >
                          <Link href={`/harita/rotalar/${route.id}`} className="group block h-full">
                            <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-4 sm:p-5 h-full flex flex-col justify-between transition-all duration-300 group-hover:border-black/15 dark:group-hover:border-white/15 backdrop-blur-2xl">
                              <div>
                                {/* Route Header */}
                                <div className="flex items-start justify-between gap-2">
                                  <h3 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white line-clamp-2 group-hover:text-blue-500 transition-colors">
                                    {route.title}
                                  </h3>
                                  <div className="flex items-center gap-1 text-[11px] font-bold text-orange-600 dark:text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-1 rounded-xl shrink-0">
                                    <MapPin size={12} />
                                    <span>{route._count.markers} Durak</span>
                                  </div>
                                </div>

                                {route.description && (
                                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 line-clamp-2 mt-2 leading-relaxed">
                                    {route.description}
                                  </p>
                                )}

                                {/* Interactive preview pill */}
                                <div className="mt-3 p-2.5 rounded-2xl bg-black/5 dark:bg-white/5 flex items-center justify-between text-xs text-neutral-500">
                                  <span className="flex items-center gap-1.5 font-medium">
                                    <Navigation size={13} className="text-orange-500" />
                                    <span>Edebi Rota</span>
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Eye size={12} />
                                    <span>{route.views}</span>
                                  </span>
                                </div>
                              </div>

                              {/* Footer */}
                              <div className="pt-3 mt-4 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
                                <div className="flex items-center gap-1.5 truncate">
                                  <User size={13} />
                                  <span className="truncate">{route.user.name || "Anonim"}</span>
                                </div>
                                <span className="flex items-center gap-1 font-bold text-blue-600 dark:text-blue-400 group-hover:translate-x-1 transition-transform">
                                  <span>İncele</span>
                                  <ArrowRight size={12} />
                                </span>
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
