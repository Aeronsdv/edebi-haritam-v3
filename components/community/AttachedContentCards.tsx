"use client";

import React from "react";
import Link from "next/link";
import { User, Book as BookIcon, MapPin, Compass, FolderHeart, BookOpen, X, ImageOff } from "lucide-react";

export const LIBRARY_CATEGORY_LABELS: Record<string, string> = {
  POETRY: "Şiir",
  STORY: "Hikaye",
  NOVEL: "Roman",
  ESSAY: "Deneme",
  REVIEW: "İnceleme",
  poetry: "Şiir",
  story: "Hikaye",
  novel: "Roman",
  essay: "Deneme",
  review: "İnceleme",
  siir: "Şiir",
  hikaye: "Hikaye",
  oyku: "Öykü",
  roman: "Roman",
  deneme: "Deneme",
  inceleme: "İnceleme",
};

export function getTurkishCategoryLabel(category?: string | null): string {
  if (!category) return "Eser";
  const upper = category.toUpperCase().trim();
  if (LIBRARY_CATEGORY_LABELS[upper]) return LIBRARY_CATEGORY_LABELS[upper];
  if (LIBRARY_CATEGORY_LABELS[category]) return LIBRARY_CATEGORY_LABELS[category];
  return category;
}

export interface AttachedContentData {
  attachedWork?: { id: string; title: string; category?: string; description?: string | null } | null;
  attachedEntry?: { id: string; title: string; season?: number | null; episode?: number | null; pageNumber?: number | null } | null;
  attachedArtist?: { id: string; name: string; image?: string | null; content_tr?: string | null } | null;
  attachedBook?: { id: string; name: string; image?: string | null; artist?: { id?: string; name: string } | null } | null;
  attachedRoute?: { id: string; title: string; description?: string | null; markerCount?: number; user?: { id?: string; name: string | null } | null } | null;
  attachedCollection?: { id: string; title: string; description?: string | null; banner?: string | null; itemCount?: number; user?: { id?: string; name: string | null } | null } | null;
}

interface AttachedContentCardsProps extends AttachedContentData {
  compact?: boolean;
  className?: string;
}

export function AttachedContentCards({
  attachedWork,
  attachedEntry,
  attachedArtist,
  attachedBook,
  attachedRoute,
  attachedCollection,
  compact = false,
  className = "",
}: AttachedContentCardsProps) {
  const hasAnyAttached =
    !!attachedWork ||
    !!attachedEntry ||
    !!attachedArtist ||
    !!attachedBook ||
    !!attachedRoute ||
    !!attachedCollection;

  if (!hasAnyAttached) return null;

  return (
    <div className={`flex flex-col gap-2 w-full max-w-xl my-1.5 ${className}`}>
      {/* 1. Kütüphane Eseri / Bölüm Kartı -> VIOLET */}
      {(attachedWork || attachedEntry) && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`rounded-2xl border border-blue-500/20 bg-blue-500/5 ${
            compact ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4"
          } flex flex-col gap-1.5 hover:scale-[1.005] active:scale-[0.995] transition-all`}
        >
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-blue-600 dark:text-blue-400">
            <BookOpen size={12} />
            <span>Kütüphane {attachedEntry ? "Bölüm Önerisi" : "Eser Önerisi"}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="overflow-hidden">
              <h4 className={`${compact ? "text-xs font-semibold" : "text-sm sm:text-base font-semibold"} text-neutral-900 dark:text-white truncate`}>
                {attachedEntry ? attachedEntry.title : attachedWork?.title}
              </h4>
              {attachedEntry ? (
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                    Bölüm {attachedEntry.episode || 1} (Sezon {attachedEntry.season || 1})
                  </span>
                </div>
              ) : (
                attachedWork?.category && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                      Kategori: {getTurkishCategoryLabel(attachedWork.category)}
                    </span>
                  </div>
                )
              )}
              {attachedWork?.description && !attachedEntry && (
                <p className="text-[10px] sm:text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 mt-1">
                  {attachedWork.description}
                </p>
              )}
            </div>

            <Link
              href={
                attachedEntry
                  ? `/topluluk/kutuphane?workId=${attachedWork?.id || ""}&entryId=${attachedEntry.id}`
                  : attachedWork
                  ? `/topluluk/kutuphane?workId=${attachedWork.id}`
                  : "/topluluk/kutuphane"
              }
              onClick={(e) => e.stopPropagation()}
              className="shrink-0 text-[10px] sm:text-xs font-semibold px-2.5 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-sm flex items-center gap-1"
            >
              <span>Kütüphanede Oku</span>
              <span>→</span>
            </Link>
          </div>
        </div>
      )}

      {/* 2. Ekli Yazar Kartı -> BLUE */}
      {attachedArtist && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`rounded-2xl border border-blue-500/20 bg-blue-500/5 ${
            compact ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4"
          } flex items-center justify-between gap-3 hover:scale-[1.005] active:scale-[0.995] transition-all`}
        >
          <div className="flex items-center gap-3 overflow-hidden min-w-0">
            <div
              className={`${
                compact ? "w-9 h-9" : "w-11 h-11 sm:w-12 sm:h-12"
              } rounded-full overflow-hidden bg-blue-500/10 border border-blue-500/20 shrink-0 flex items-center justify-center`}
            >
              {attachedArtist.image ? (
                <img src={attachedArtist.image} alt={attachedArtist.name} className="w-full h-full object-cover" />
              ) : (
                <User size={compact ? 16 : 20} className="text-blue-500" />
              )}
            </div>
            <div className="overflow-hidden min-w-0">
              <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.06em] text-blue-600 dark:text-blue-400">
                <User size={11} />
                <span>Yazar Önerisi</span>
              </div>
              <h4 className={`${compact ? "text-xs font-semibold" : "text-sm sm:text-base font-semibold"} text-neutral-900 dark:text-white truncate`}>
                {attachedArtist.name}
              </h4>
              {attachedArtist.content_tr && (
                <p className="text-[10px] sm:text-xs text-neutral-600 dark:text-neutral-300 line-clamp-1 mt-0.5">
                  {attachedArtist.content_tr}
                </p>
              )}
            </div>
          </div>
          <Link
            href={`/sanatci/${attachedArtist.id}`}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 text-[10px] sm:text-xs font-semibold px-2.5 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-sm flex items-center gap-1"
          >
            <span>İncele</span>
            <span>→</span>
          </Link>
        </div>
      )}

      {/* 3. Ekli Kitap Kartı -> ORANGE */}
      {attachedBook && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`rounded-2xl border border-black/[0.08] bg-black/[0.04] ${
            compact ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4"
          } flex items-center justify-between gap-3 hover:scale-[1.005] active:scale-[0.995] transition-all`}
        >
          <div className="flex items-center gap-3 overflow-hidden min-w-0">
            <div
              className={`${
                compact ? "w-8 h-11" : "w-10 h-14"
              } rounded-lg overflow-hidden bg-black/[0.04] border border-black/[0.08] shrink-0 flex items-center justify-center shadow-sm`}
            >
              {attachedBook.image ? (
                <img src={attachedBook.image} alt={attachedBook.name} className="w-full h-full object-cover" />
              ) : (
                <BookIcon size={compact ? 16 : 18} className="text-neutral-500" />
              )}
            </div>
            <div className="overflow-hidden min-w-0">
              <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-500 dark:text-neutral-500">
                <BookIcon size={11} />
                <span>Kitap Önerisi</span>
              </div>
              <h4 className={`${compact ? "text-xs font-semibold" : "text-sm sm:text-base font-semibold"} text-neutral-900 dark:text-white truncate`}>
                {attachedBook.name}
              </h4>
              <p className="text-[10px] sm:text-xs text-neutral-600 dark:text-neutral-300 truncate mt-0.5">
                {attachedBook.artist?.name ? `Yazar: ${attachedBook.artist.name}` : "Edebi Eser"}
              </p>
            </div>
          </div>
          <Link
            href={`/eser/${attachedBook.id}`}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 text-[10px] sm:text-xs font-semibold px-2.5 py-1 rounded-xl bg-neutral-900 hover:bg-neutral-900 text-white transition-all shadow-sm flex items-center gap-1"
          >
            <span>İncele</span>
            <span>→</span>
          </Link>
        </div>
      )}

      {/* 4. Ekli Rota Kartı -> GREEN */}
      {attachedRoute && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`rounded-2xl border border-emerald-500/20 bg-emerald-500/5 ${
            compact ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4"
          } flex items-center justify-between gap-3 hover:scale-[1.005] active:scale-[0.995] transition-all`}
        >
          <div className="flex items-center gap-3 overflow-hidden min-w-0">
            <div
              className={`${
                compact ? "w-9 h-9" : "w-11 h-11 sm:w-12 sm:h-12"
              } rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0 flex items-center justify-center`}
            >
              <Compass size={compact ? 18 : 22} />
            </div>
            <div className="overflow-hidden min-w-0">
              <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.06em] text-emerald-600 dark:text-emerald-400">
                <MapPin size={11} />
                <span>Edebi Rota</span>
              </div>
              <h4 className={`${compact ? "text-xs font-semibold" : "text-sm sm:text-base font-semibold"} text-neutral-900 dark:text-white truncate`}>
                {attachedRoute.title}
              </h4>
              <p className="text-[10px] sm:text-xs text-neutral-600 dark:text-neutral-300 truncate mt-0.5">
                {attachedRoute.markerCount ? `${attachedRoute.markerCount} Durak` : "Rota"}
                {attachedRoute.user?.name && ` • ${attachedRoute.user.name}`}
              </p>
            </div>
          </div>
          <Link
            href={`/harita/rotalar/${attachedRoute.id}`}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 text-[10px] sm:text-xs font-semibold px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm flex items-center gap-1"
          >
            <span>Rotayı Gör</span>
            <span>→</span>
          </Link>
        </div>
      )}

      {/* 5. Ekli Koleksiyon Kartı -> NEUTRAL */}
      {attachedCollection && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`rounded-2xl border border-neutral-500/20 dark:border-neutral-700 bg-neutral-500/5 dark:bg-neutral-800/40 ${
            compact ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4"
          } flex items-center justify-between gap-3 hover:scale-[1.005] active:scale-[0.995] transition-all`}
        >
          <div className="flex items-center gap-3 overflow-hidden min-w-0">
            <div
              className={`${
                compact ? "w-9 h-9" : "w-11 h-11 sm:w-12 sm:h-12"
              } rounded-2xl bg-neutral-500/10 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-500/20 dark:border-neutral-700 shrink-0 overflow-hidden flex items-center justify-center`}
            >
              {attachedCollection.banner ? (
                <img src={attachedCollection.banner} alt={attachedCollection.title} className="w-full h-full object-cover" />
              ) : (
                <FolderHeart size={compact ? 18 : 22} />
              )}
            </div>
            <div className="overflow-hidden min-w-0">
              <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-700 dark:text-neutral-300">
                <FolderHeart size={11} />
                <span>Koleksiyon</span>
              </div>
              <h4 className={`${compact ? "text-xs font-semibold" : "text-sm sm:text-base font-semibold"} text-neutral-900 dark:text-white truncate`}>
                {attachedCollection.title}
              </h4>
              <p className="text-[10px] sm:text-xs text-neutral-600 dark:text-neutral-300 truncate mt-0.5">
                {attachedCollection.itemCount ? `${attachedCollection.itemCount} İçerik` : "Koleksiyon"}
                {attachedCollection.user?.name && ` • ${attachedCollection.user.name}`}
              </p>
            </div>
          </div>
          <Link
            href={`/koleksiyonlar/${attachedCollection.id}`}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 text-[10px] sm:text-xs font-semibold px-2.5 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-900 text-white dark:bg-neutral-200 dark:hover:bg-white dark:text-neutral-900 transition-all shadow-sm flex items-center gap-1"
          >
            <span>Koleksiyonu Gör</span>
            <span>→</span>
          </Link>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// YAZMA KUTULARI İÇİN SEÇİLİ İÇERİK ÖNİZLEME ROZETLERİ (COMPOSER BADGES)
// =========================================================================
interface AttachedComposerBadgesProps {
  attachedWork?: any | null;
  attachedEntry?: any | null;
  attachedArtist?: any | null;
  attachedBook?: any | null;
  attachedRoute?: any | null;
  attachedCollection?: any | null;
  onRemoveWork?: () => void;
  onRemoveArtist?: () => void;
  onRemoveBook?: () => void;
  onRemoveRoute?: () => void;
  onRemoveCollection?: () => void;
  className?: string;
}

export function AttachedComposerBadges({
  attachedWork,
  attachedEntry,
  attachedArtist,
  attachedBook,
  attachedRoute,
  attachedCollection,
  onRemoveWork,
  onRemoveArtist,
  onRemoveBook,
  onRemoveRoute,
  onRemoveCollection,
  className = "",
}: AttachedComposerBadgesProps) {
  const hasAny =
    !!attachedWork ||
    !!attachedEntry ||
    !!attachedArtist ||
    !!attachedBook ||
    !!attachedRoute ||
    !!attachedCollection;

  if (!hasAny) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 my-1.5 ${className}`}>
      {/* 1. Kütüphane eseri rozeti -> VIOLET */}
      {(attachedWork || attachedEntry) && (
        <div className="flex items-center gap-1.5 bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 rounded-xl px-2.5 py-1 text-xs font-semibold max-w-full">
          <BookOpen size={13} className="shrink-0 text-blue-600 dark:text-blue-400" />
          <span className="truncate max-w-[200px] sm:max-w-xs">
            Ekli: {attachedEntry ? `"${attachedEntry.title}" (Bölüm)` : `"${attachedWork?.title}" (${getTurkishCategoryLabel(attachedWork?.category)})`}
          </span>
          {onRemoveWork && (
            <button
              type="button"
              onClick={onRemoveWork}
              className="hover:bg-blue-500/20 rounded-full p-0.5 transition-colors ml-1 text-blue-600 dark:text-blue-400"
              title="Kaldır"
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}

      {/* 2. Yazar rozeti -> BLUE */}
      {attachedArtist && (
        <div className="flex items-center gap-1.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-xl px-2.5 py-1 text-xs font-semibold max-w-full">
          <User size={13} className="shrink-0" />
          <span className="truncate max-w-[200px] sm:max-w-xs">
            Ekli Yazar: "{attachedArtist.name}"
          </span>
          {onRemoveArtist && (
            <button
              type="button"
              onClick={onRemoveArtist}
              className="hover:bg-blue-500/20 rounded-full p-0.5 transition-colors ml-1"
              title="Kaldır"
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}

      {/* 3. Kitap rozeti -> ORANGE */}
      {attachedBook && (
        <div className="flex items-center gap-1.5 bg-black/[0.04] text-neutral-500 dark:text-neutral-500 border border-black/[0.08] rounded-xl px-2.5 py-1 text-xs font-semibold max-w-full">
          <BookIcon size={13} className="shrink-0" />
          <span className="truncate max-w-[200px] sm:max-w-xs">
            Ekli Kitap: "{attachedBook.name}" {attachedBook.artist?.name ? `(${attachedBook.artist.name})` : ""}
          </span>
          {onRemoveBook && (
            <button
              type="button"
              onClick={onRemoveBook}
              className="hover:bg-black/[0.04] rounded-full p-0.5 transition-colors ml-1"
              title="Kaldır"
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}

      {/* 4. Rota rozeti -> GREEN */}
      {attachedRoute && (
        <div className="flex items-center gap-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-xl px-2.5 py-1 text-xs font-semibold max-w-full">
          <Compass size={13} className="shrink-0" />
          <span className="truncate max-w-[200px] sm:max-w-xs">
            Ekli Rota: "{attachedRoute.title}" {attachedRoute.markerCount ? `(${attachedRoute.markerCount} Durak)` : ""}
          </span>
          {onRemoveRoute && (
            <button
              type="button"
              onClick={onRemoveRoute}
              className="hover:bg-emerald-500/20 rounded-full p-0.5 transition-colors ml-1"
              title="Kaldır"
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}

      {/* 5. Koleksiyon rozeti -> NEUTRAL */}
      {attachedCollection && (
        <div className="flex items-center gap-1.5 bg-neutral-500/10 text-neutral-700 dark:text-neutral-300 border border-neutral-500/20 dark:border-neutral-700 rounded-xl px-2.5 py-1 text-xs font-semibold max-w-full">
          <FolderHeart size={13} className="shrink-0" />
          <span className="truncate max-w-[200px] sm:max-w-xs">
            Ekli Koleksiyon: "{attachedCollection.title}" {attachedCollection.itemCount ? `(${attachedCollection.itemCount} İçerik)` : ""}
          </span>
          {onRemoveCollection && (
            <button
              type="button"
              onClick={onRemoveCollection}
              className="hover:bg-neutral-500/20 rounded-full p-0.5 transition-colors ml-1"
              title="Kaldır"
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// GÖNDERİ / YORUM YAZMA KUTUSU İÇİN ÇOKLU GÖRSEL ÖNİZLEMESİ (COMPOSER IMAGES PREVIEW)
// =========================================================================
interface ComposerImagesPreviewProps {
  images: string[];
  onRemoveImage: (index: number) => void;
  maxImages?: number;
  className?: string;
}

export function ComposerImagesPreview({
  images,
  onRemoveImage,
  maxImages = 4,
  className = "",
}: ComposerImagesPreviewProps) {
  if (!images || images.length === 0) return null;

  return (
    <div className={`mt-2 mb-3 ${className}`}>
      <div className="flex items-center justify-between mb-1.5 px-0.5">
        <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
          Eklenen Görseller ({images.length}/{maxImages})
        </span>
      </div>

      <div
        className={`grid gap-2 ${
          images.length === 1
            ? "grid-cols-1 max-w-md"
            : images.length === 2
            ? "grid-cols-2"
            : images.length === 3
            ? "grid-cols-3"
            : "grid-cols-2 sm:grid-cols-4"
        }`}
      >
        {images.map((imgUrl, idx) => (
          <div
            key={idx}
            className="relative group rounded-2xl overflow-hidden aspect-[4/3] bg-neutral-100 dark:bg-neutral-900 border border-black/5 dark:border-white/10 shadow-sm"
          >
            <img
              src={imgUrl}
              alt={`Eklenen Görsel ${idx + 1}`}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            {/* Karartma overlay & Silme butonu */}
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none" />
            <button
              type="button"
              onClick={() => onRemoveImage(idx)}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 hover:bg-red-600 text-white shadow-lg backdrop-blur-md transition-all hover:scale-[1.02] active:scale-95"
              title="Görseli Kaldır"
            >
              <X size={14} />
            </button>
            <div className="absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-[10px] font-semibold text-white">
              {idx + 1}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// AKIŞ VE YORUMLAR İÇİN TWITTER / X TARZI ÇOKLU GÖRSEL IZGARASI (POST IMAGES GRID)
// =========================================================================
interface PostImagesGridProps {
  images?: string[] | null;
  singleImage?: string | null;
  onImageClick?: (imageUrl: string, index: number) => void;
  className?: string;
}

/** Gönderi görseli: yüklenemezse sade bir yer tutucu gösterir. */
function SafePostImg({ src, alt, className }: { src: string; alt?: string; className?: string }) {
  const [broken, setBroken] = React.useState(false);
  if (broken) {
    return (
      <span className="flex size-full min-h-[140px] items-center justify-center bg-black/[0.04] text-neutral-400 dark:bg-white/[0.05]">
        <ImageOff className="size-6" strokeWidth={1.5} />
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt ?? ""} className={className} loading="lazy" onError={() => setBroken(true)} />;
}

export function PostImagesGrid({
  images,
  singleImage,
  onImageClick,
  className = "",
}: PostImagesGridProps) {
  // Normalize images list
  let finalImages: string[] = [];
  if (Array.isArray(images) && images.length > 0) {
    finalImages = images.filter(Boolean);
  } else if (singleImage) {
    if (singleImage.startsWith("[") && singleImage.endsWith("]")) {
      try {
        const parsed = JSON.parse(singleImage);
        if (Array.isArray(parsed)) finalImages = parsed.filter(Boolean);
      } catch {
        finalImages = [singleImage];
      }
    } else {
      finalImages = [singleImage];
    }
  }

  if (finalImages.length === 0) return null;

  const count = finalImages.length;

  // 1 Görsel: Tekil kompakt kart
  if (count === 1) {
    return (
      <div 
        onClick={(e) => e.stopPropagation()} 
        className={`mt-2 rounded-2xl overflow-hidden border border-black/5 dark:border-white/10 bg-neutral-100 dark:bg-neutral-900 max-w-md sm:max-w-lg ${className}`}
      >
        <div
          onClick={(e) => {
            e.stopPropagation();
            onImageClick?.(finalImages[0], 0);
          }}
          className="relative max-h-[260px] sm:max-h-[300px] cursor-zoom-in group flex items-center justify-center overflow-hidden bg-black/5 dark:bg-white/5"
        >
          <SafePostImg
            src={finalImages[0]}
            alt="Gönderi görseli"
            className="w-full h-full max-h-[260px] sm:max-h-[300px] object-cover transition-transform duration-300 group-hover:scale-[1.01]"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-200" />
        </div>
      </div>
    );
  }

  // 2 Görsel: Yan yana 2 eşit kompakt sütun
  if (count === 2) {
    return (
      <div 
        onClick={(e) => e.stopPropagation()} 
        className={`mt-2 grid grid-cols-2 gap-1.5 rounded-2xl overflow-hidden border border-black/5 dark:border-white/10 max-h-[190px] sm:max-h-[220px] max-w-lg aspect-[16/9] sm:aspect-[2/1] bg-neutral-100 dark:bg-neutral-900 ${className}`}
      >
        {finalImages.slice(0, 2).map((img, idx) => (
          <div
            key={idx}
            onClick={(e) => {
              e.stopPropagation();
              onImageClick?.(img, idx);
            }}
            className="relative h-full w-full overflow-hidden cursor-zoom-in group"
          >
            <SafePostImg
              src={img}
              alt={`Görsel ${idx + 1}`}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-200" />
          </div>
        ))}
      </div>
    );
  }

  // 3 Görsel: Sol 1 büyük + Sağ 2 küçük
  if (count === 3) {
    return (
      <div 
        onClick={(e) => e.stopPropagation()} 
        className={`mt-2 grid grid-cols-2 gap-1.5 rounded-2xl overflow-hidden border border-black/5 dark:border-white/10 max-h-[200px] sm:max-h-[230px] max-w-lg aspect-[16/9] sm:aspect-[2/1] bg-neutral-100 dark:bg-neutral-900 ${className}`}
      >
        {/* Sol Büyük Görsel */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onImageClick?.(finalImages[0], 0);
          }}
          className="relative h-full w-full overflow-hidden cursor-zoom-in group"
        >
          <SafePostImg
            src={finalImages[0]}
            alt="Görsel 1"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-200" />
        </div>

        {/* Sağ 2 Küçük Görsel */}
        <div className="grid grid-rows-2 gap-1.5 h-full">
          {finalImages.slice(1, 3).map((img, idx) => (
            <div
              key={idx + 1}
              onClick={(e) => {
                e.stopPropagation();
                onImageClick?.(img, idx + 1);
              }}
              className="relative h-full w-full overflow-hidden cursor-zoom-in group"
            >
              <SafePostImg
                src={img}
                alt={`Görsel ${idx + 2}`}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-200" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 4 veya daha fazla Görsel: 2x2 Kompakt Izgara
  return (
    <div 
      onClick={(e) => e.stopPropagation()} 
      className={`mt-2 grid grid-cols-2 grid-rows-2 gap-1.5 rounded-2xl overflow-hidden border border-black/5 dark:border-white/10 h-[220px] sm:h-[260px] max-w-lg aspect-[16/10] sm:aspect-[16/9] bg-neutral-100 dark:bg-neutral-900 ${className}`}
    >
      {finalImages.slice(0, 4).map((img, idx) => (
        <div
          key={idx}
          onClick={(e) => {
            e.stopPropagation();
            onImageClick?.(img, idx);
          }}
          className="relative h-full w-full overflow-hidden cursor-zoom-in group bg-black/5 dark:bg-white/5"
        >
          <SafePostImg
            src={img}
            alt={`Görsel ${idx + 1}`}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-200" />
          {idx === 3 && count > 4 && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center">
              <span className="text-white font-semibold text-xl">+{count - 4}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
