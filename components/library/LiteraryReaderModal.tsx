"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Eye,
  Calendar,
  Sparkles,
  Bot,
  Star,
  Pencil,
  Trash2,
  FileText,
  Clock,
  Plus,
  Loader2,
  BookOpen,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { LibraryFeedbackModal } from "@/components/library/LibraryFeedbackModal";

const MarkdownPreview = dynamic(
  () => import("@uiw/react-markdown-preview").then((mod) => mod.default),
  { ssr: false }
);

export type ReaderCategory = "POETRY" | "STORY" | "NOVEL" | "ESSAY" | "REVIEW";

export interface ReaderUserSummary {
  id: string;
  name: string | null;
  image: string | null;
}

export interface ReaderEntry {
  id: string;
  workId: string;
  authorId?: string;
  title: string;
  description?: string | null;
  content: string;
  season?: number | null;
  episode?: number | null;
  pageNumber?: number | null;
  fileUrl?: string | null;
  fileName?: string | null;
  fileType?: string | null;
  fileSize?: number | null;
  views?: number;
  status?: string;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  author?: ReaderUserSummary;
  isOwn?: boolean;
  canEdit?: boolean;
}

export interface ReaderWork {
  id: string;
  title: string;
  category: ReaderCategory;
  description?: string | null;
  reviewedSubject?: string | null;
  author: ReaderUserSummary;
  entries: ReaderEntry[];
  entryCount?: number;
  isOwn?: boolean;
  canEdit?: boolean;
  isFollowing?: boolean;
  followerCount?: number;
}

interface LiteraryReaderModalProps {
  isOpen: boolean;
  onClose: () => void;
  work: ReaderWork | null;
  initialEntryId?: string | null;
  onToggleFollow?: (work: ReaderWork) => Promise<void> | void;
  isFollowingLoading?: boolean;
  onEditEntry?: (work: ReaderWork, entry: ReaderEntry) => void;
  onDeleteEntry?: (entryId: string) => Promise<void> | void;
  isDeletingEntry?: boolean;
  onDeleteWork?: (work: ReaderWork) => Promise<void> | void;
  isDeletingWork?: boolean;
  onOpenAddEntry?: (work: ReaderWork, afterEntry?: ReaderEntry | null) => void;
}

export const READER_CATEGORY_LABELS: Record<ReaderCategory, string> = {
  POETRY: "Şiir",
  STORY: "Hikaye",
  NOVEL: "Roman",
  ESSAY: "Deneme",
  REVIEW: "İnceleme",
};

function sortEntries(entries: ReaderEntry[] = []): ReaderEntry[] {
  return [...entries].sort((a, b) => {
    const seasonDiff = (a.season || 1) - (b.season || 1);
    if (seasonDiff !== 0) return seasonDiff;
    const epA = a.pageNumber ?? a.episode ?? 0;
    const epB = b.pageNumber ?? b.episode ?? 0;
    if (epA !== epB) return epA - epB;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

function formatDate(value?: string | null) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatFileSize(bytes?: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function calculateReadingMinutes(content: string) {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

function formatPoetryMarkdown(content: string) {
  if (!content) return "";
  const normalized = content.replace(/\r\n/g, "\n").trim();
  const stanzas = normalized.split(/\n\s*\n+/);

  return stanzas
    .map((stanza) =>
      stanza
        .split("\n")
        .map((line) => line.trimEnd())
        .join("  \n")
    )
    .join("\n\n");
}

export function LiteraryReaderModal({
  isOpen,
  onClose,
  work,
  initialEntryId,
  onToggleFollow,
  isFollowingLoading,
  onEditEntry,
  onDeleteEntry,
  isDeletingEntry,
  onDeleteWork,
  isDeletingWork,
  onOpenAddEntry,
}: LiteraryReaderModalProps) {
  const [selectedEntryId, setSelectedEntryId] = React.useState<string | null>(null);
  const [feedbackTarget, setFeedbackTarget] = React.useState<{
    title: string;
    content: string;
    categoryLabel: string;
  } | null>(null);

  // Sync initial entry
  React.useEffect(() => {
    if (initialEntryId) {
      setSelectedEntryId(initialEntryId);
    } else if (work && work.entries.length > 0) {
      const sorted = sortEntries(work.entries);
      setSelectedEntryId(sorted[0].id);
    } else {
      setSelectedEntryId(null);
    }
  }, [initialEntryId, work]);

  // Keyboard navigation
  React.useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !work) return null;

  const entries = sortEntries(work.entries);
  const currentEntry = entries.find((e) => e.id === selectedEntryId) || entries[0] || null;
  const currentIndex = entries.findIndex((e) => e.id === currentEntry?.id);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < entries.length - 1;

  const readingMinutes = currentEntry ? calculateReadingMinutes(currentEntry.content) : 1;
  const wordCount = currentEntry ? currentEntry.content.trim().split(/\s+/).filter(Boolean).length : 0;
  const isPoetry = work.category === "POETRY";
  const isEntryOwner = Boolean(currentEntry?.isOwn ?? work.isOwn);

  const getEntryLabel = (entry: ReaderEntry, index: number) => {
    if (isPoetry) {
      return `${entry.pageNumber || index + 1}. Sayfa`;
    }
    if (entry.season && entry.season > 1) {
      return `S${entry.season} B${entry.episode || index + 1}`;
    }
    return `${entry.episode || index + 1}. Bölüm`;
  };

  return (
    <>
      <AnimatePresence>
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/70 p-2 sm:p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="flex flex-col w-full max-w-4xl h-[92vh] sm:h-[88vh] rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-neutral-900 shadow-2xl overflow-hidden"
            initial={{ opacity: 0, scale: 0.97, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 16 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 1. Header Bar: Compact & Clean */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-black/5 dark:border-white/5 bg-neutral-50/80 dark:bg-neutral-900/80 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="shrink-0 rounded-lg bg-blue-100 dark:bg-blue-500/15 px-2.5 py-1 text-xs font-bold text-blue-700 dark:text-blue-300">
                  {READER_CATEGORY_LABELS[work.category]}
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-neutral-900 dark:text-white truncate">
                    {work.title}
                  </h2>
                  <p className="text-xs text-neutral-500 truncate">
                    {work.author.name || "İsimsiz yazar"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Follow Button */}
                {onToggleFollow && (
                  <button
                    type="button"
                    onClick={() => onToggleFollow(work)}
                    disabled={isFollowingLoading}
                    className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-bold transition-all ${
                      work.isFollowing
                        ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300"
                        : "bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-neutral-700 dark:text-neutral-300"
                    }`}
                    title={work.isFollowing ? "Takibi Bırak" : "Takip Et"}
                  >
                    {isFollowingLoading ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Star size={14} className={work.isFollowing ? "fill-current text-yellow-500" : ""} />
                    )}
                    <span className="hidden sm:inline">{work.isFollowing ? "Takipte" : "Takip Et"}</span>
                  </button>
                )}

                {/* AI Feedback Button (Only visible to the content owner) */}
                {currentEntry && isEntryOwner && (
                  <button
                    type="button"
                    onClick={() =>
                      setFeedbackTarget({
                        title: currentEntry.title,
                        content: currentEntry.content,
                        categoryLabel: READER_CATEGORY_LABELS[work.category],
                      })
                    }
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold shadow-xs hover:from-blue-700 hover:to-indigo-700 transition-all active:scale-95"
                    title="Yapay Zeka Değerlendirmesi Al"
                  >
                    <Bot size={15} />
                    <span className="hidden sm:inline">AI Değerlendirme</span>
                    <Sparkles size={12} className="text-yellow-300" />
                  </button>
                )}

                {/* Edit Entry */}
                {currentEntry?.canEdit && onEditEntry && (
                  <button
                    type="button"
                    onClick={() => onEditEntry(work, currentEntry)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-neutral-700 dark:text-neutral-300 transition-colors"
                    title="İçeriği Düzenle"
                  >
                    <Pencil size={15} />
                  </button>
                )}

                {/* Delete Entry */}
                {currentEntry?.canEdit && onDeleteEntry && (
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(currentEntry.id)}
                    disabled={isDeletingEntry}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-100 dark:bg-red-500/15 hover:bg-red-200 dark:hover:bg-red-500/25 text-red-600 dark:text-red-400 transition-colors disabled:opacity-50"
                    title="İçeriği Sil"
                  >
                    {isDeletingEntry ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                  </button>
                )}

                {/* Close Button */}
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-neutral-500 transition-colors ml-1"
                  aria-label="Kapat"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* 2. Chapter / Page Selector Pills (If multiple entries) */}
            {entries.length > 1 && (
              <div className="flex items-center gap-1.5 px-4 sm:px-6 py-2.5 border-b border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02] overflow-x-auto scrollbar-none shrink-0">
                {entries.map((entry, idx) => {
                  const isSelected = entry.id === currentEntry?.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setSelectedEntryId(entry.id)}
                      className={`shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-all ${
                        isSelected
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-black/5 dark:bg-white/5 text-neutral-600 dark:text-neutral-400 hover:bg-black/10 dark:hover:bg-white/10"
                      }`}
                    >
                      <span>{getEntryLabel(entry, idx)}</span>
                      {entry.title && entry.title !== work.title && (
                        <span className="max-w-[120px] truncate opacity-75">· {entry.title}</span>
                      )}
                    </button>
                  );
                })}

                {/* Add new entry button */}
                {work.canEdit && onOpenAddEntry && (
                  <button
                    type="button"
                    onClick={() => onOpenAddEntry(work, currentEntry)}
                    className="shrink-0 inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-dashed border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 text-xs font-semibold transition-colors ml-1"
                  >
                    <Plus size={13} />
                    <span>Yeni {isPoetry ? "Sayfa" : "Bölüm"}</span>
                  </button>
                )}
              </div>
            )}

            {/* 3. Main Reading Area */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-8 md:px-12 py-6 sm:py-8 bg-white dark:bg-neutral-900">
              {currentEntry ? (
                <div className="max-w-2xl mx-auto">
                  {/* Entry Header */}
                  <div className="mb-6 pb-4 border-b border-black/5 dark:border-white/5 text-center">
                    <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-500 mb-2">
                      <span>{getEntryLabel(currentEntry, currentIndex)}</span>
                      <span>·</span>
                      <span>{formatDate(currentEntry.publishedAt || currentEntry.createdAt)}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} />
                        {readingMinutes} dk okuma ({wordCount} kelime)
                      </span>
                      {currentEntry.views !== undefined && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Eye size={12} />
                            {currentEntry.views}
                          </span>
                        </>
                      )}
                    </div>

                    <h1 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white leading-tight">
                      {currentEntry.title}
                    </h1>

                    {currentEntry.description && (
                      <p className="mt-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 italic">
                        {currentEntry.description}
                      </p>
                    )}
                  </div>

                  {/* Content Renderer */}
                  <div
                    data-color-mode="auto"
                    className={`reader-markdown text-neutral-800 dark:text-neutral-200 ${
                      isPoetry
                        ? "reader-poetry max-w-lg mx-auto py-3 font-serif"
                        : "reader-prose text-sm sm:text-base leading-relaxed"
                    }`}
                  >
                    <MarkdownPreview
                      source={isPoetry ? formatPoetryMarkdown(currentEntry.content) : currentEntry.content}
                      style={{
                        background: "transparent",
                        color: "inherit",
                        padding: 0,
                        fontSize: "inherit",
                        lineHeight: "inherit",
                      }}
                    />
                  </div>

                  {/* File Attachment */}
                  {currentEntry.fileUrl && (
                    <div className="mt-8 pt-4 border-t border-black/5 dark:border-white/5">
                      <Link
                        href={currentEntry.fileUrl}
                        target="_blank"
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-50 dark:bg-blue-500/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors"
                      >
                        <FileText size={16} />
                        <span>{currentEntry.fileName || "Ekli Dosyayı İndir"}</span>
                        {currentEntry.fileSize ? (
                          <span className="opacity-70 text-xs">({formatFileSize(currentEntry.fileSize)})</span>
                        ) : null}
                      </Link>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center text-neutral-500 py-16">
                  <BookOpen size={36} className="text-neutral-400 mb-2" />
                  <p className="font-semibold text-sm">Bu eserde henüz içerik bulunmuyor.</p>
                </div>
              )}
            </div>

            {/* 4. Footer Bar: Clean Pagination */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-t border-black/5 dark:border-white/5 bg-neutral-50/80 dark:bg-neutral-900/80 shrink-0">
              <button
                type="button"
                onClick={() => hasPrev && setSelectedEntryId(entries[currentIndex - 1].id)}
                disabled={!hasPrev}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 px-3.5 text-xs sm:text-sm font-semibold text-neutral-700 dark:text-neutral-300 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft size={16} />
                <span>Önceki</span>
              </button>

              <span className="text-xs font-semibold text-neutral-500">
                {entries.length > 0 ? `${currentIndex + 1} / ${entries.length}` : "0 / 0"}
              </span>

              <button
                type="button"
                onClick={() => hasNext && setSelectedEntryId(entries[currentIndex + 1].id)}
                disabled={!hasNext}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 px-3.5 text-xs sm:text-sm font-semibold text-neutral-700 dark:text-neutral-300 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <span>Sonraki</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>

      {/* AI Feedback Modal */}
      {feedbackTarget && (
        <LibraryFeedbackModal
          isOpen={!!feedbackTarget}
          onClose={() => setFeedbackTarget(null)}
          title={feedbackTarget.title}
          content={feedbackTarget.content}
          categoryLabel={feedbackTarget.categoryLabel}
        />
      )}
    </>
  );
}
