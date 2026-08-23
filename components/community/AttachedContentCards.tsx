"use client";

import React from "react";
import Link from "next/link";
import { User, Book as BookIcon, MapPin, Compass, FolderHeart, BookOpen, X } from "lucide-react";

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
          className={`rounded-2xl border border-violet-500/20 bg-violet-500/5 ${
            compact ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4"
          } flex flex-col gap-1.5 hover:scale-[1.005] active:scale-[0.995] transition-all`}
        >
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            <BookOpen size={12} />
            <span>Kütüphane {attachedEntry ? "Bölüm Önerisi" : "Eser Önerisi"}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="overflow-hidden">
              <h4 className={`${compact ? "text-xs font-bold" : "text-sm sm:text-base font-bold"} text-neutral-900 dark:text-white truncate`}>
                {attachedEntry ? attachedEntry.title : attachedWork?.title}
              </h4>
              {attachedEntry ? (
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-semibold bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20">
                    Bölüm {attachedEntry.episode || 1} (Sezon {attachedEntry.season || 1})
                  </span>
                </div>
              ) : (
                attachedWork?.category && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-semibold bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20">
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
              className="shrink-0 text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-xl bg-violet-600 hover:bg-violet-700 text-white transition-all shadow-sm flex items-center gap-1"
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
              <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                <User size={11} />
                <span>Yazar Önerisi</span>
              </div>
              <h4 className={`${compact ? "text-xs font-bold" : "text-sm sm:text-base font-bold"} text-neutral-900 dark:text-white truncate`}>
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
            className="shrink-0 text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-sm flex items-center gap-1"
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
          className={`rounded-2xl border border-orange-500/20 bg-orange-500/5 ${
            compact ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4"
          } flex items-center justify-between gap-3 hover:scale-[1.005] active:scale-[0.995] transition-all`}
        >
          <div className="flex items-center gap-3 overflow-hidden min-w-0">
            <div
              className={`${
                compact ? "w-8 h-11" : "w-10 h-14"
              } rounded-lg overflow-hidden bg-orange-500/10 border border-orange-500/20 shrink-0 flex items-center justify-center shadow-sm`}
            >
              {attachedBook.image ? (
                <img src={attachedBook.image} alt={attachedBook.name} className="w-full h-full object-cover" />
              ) : (
                <BookIcon size={compact ? 16 : 18} className="text-orange-500" />
              )}
            </div>
            <div className="overflow-hidden min-w-0">
              <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                <BookIcon size={11} />
                <span>Kitap Önerisi</span>
              </div>
              <h4 className={`${compact ? "text-xs font-bold" : "text-sm sm:text-base font-bold"} text-neutral-900 dark:text-white truncate`}>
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
            className="shrink-0 text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-xl bg-orange-600 hover:bg-orange-700 text-white transition-all shadow-sm flex items-center gap-1"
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
              <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <MapPin size={11} />
                <span>Edebi Rota</span>
              </div>
              <h4 className={`${compact ? "text-xs font-bold" : "text-sm sm:text-base font-bold"} text-neutral-900 dark:text-white truncate`}>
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
            className="shrink-0 text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm flex items-center gap-1"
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
              <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                <FolderHeart size={11} />
                <span>Koleksiyon</span>
              </div>
              <h4 className={`${compact ? "text-xs font-bold" : "text-sm sm:text-base font-bold"} text-neutral-900 dark:text-white truncate`}>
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
            className="shrink-0 text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-900 text-white dark:bg-neutral-200 dark:hover:bg-white dark:text-neutral-900 transition-all shadow-sm flex items-center gap-1"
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
        <div className="flex items-center gap-1.5 bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20 rounded-xl px-2.5 py-1 text-xs font-semibold max-w-full">
          <BookOpen size={13} className="shrink-0 text-violet-600 dark:text-violet-400" />
          <span className="truncate max-w-[200px] sm:max-w-xs">
            Ekli: {attachedEntry ? `"${attachedEntry.title}" (Bölüm)` : `"${attachedWork?.title}" (${getTurkishCategoryLabel(attachedWork?.category)})`}
          </span>
          {onRemoveWork && (
            <button
              type="button"
              onClick={onRemoveWork}
              className="hover:bg-violet-500/20 rounded-full p-0.5 transition-colors ml-1 text-violet-600 dark:text-violet-400"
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
        <div className="flex items-center gap-1.5 bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 rounded-xl px-2.5 py-1 text-xs font-semibold max-w-full">
          <BookIcon size={13} className="shrink-0" />
          <span className="truncate max-w-[200px] sm:max-w-xs">
            Ekli Kitap: "{attachedBook.name}" {attachedBook.artist?.name ? `(${attachedBook.artist.name})` : ""}
          </span>
          {onRemoveBook && (
            <button
              type="button"
              onClick={onRemoveBook}
              className="hover:bg-orange-500/20 rounded-full p-0.5 transition-colors ml-1"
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
