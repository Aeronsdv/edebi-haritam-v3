"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  Library,
  Loader2,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export type LibraryCategory = "POETRY" | "STORY" | "NOVEL" | "ESSAY" | "REVIEW";
export type LibraryStatus = "DRAFT" | "PUBLISHED" | "SCHEDULED";

export interface LibraryUserSummary {
  id: string;
  name: string | null;
  image: string | null;
}

export interface ClubLibraryEntry {
  id: string;
  workId: string;
  authorId: string;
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
  status: LibraryStatus;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  author: LibraryUserSummary;
  isOwn?: boolean;
  canEdit?: boolean;
}

export interface ClubLibraryWork {
  id: string;
  clubId: string;
  authorId: string;
  category: LibraryCategory;
  title: string;
  description?: string | null;
  reviewedSubject?: string | null;
  createdAt: string;
  updatedAt?: string;
  author: LibraryUserSummary;
  entries: ClubLibraryEntry[];
  entryCount: number;
  isOwn?: boolean;
  canEdit?: boolean;
}

interface ClubLibraryPanelProps {
  clubId: string;
  works: ClubLibraryWork[];
  loading: boolean;
  error: string | null;
  currentUserId?: string;
  isManager: boolean;
  onRefresh: () => Promise<void> | void;
}

export const libraryCategoryLabels: Record<LibraryCategory, string> = {
  POETRY: "Şiir",
  STORY: "Hikaye",
  NOVEL: "Roman",
  ESSAY: "Deneme",
  REVIEW: "İnceleme",
};

const categoryHints: Record<LibraryCategory, string> = {
  POETRY: "Şairin defterinde her sayfa tek şiir taşır.",
  STORY: "Sezon ve bölüm düzeniyle parça parça yayınlanır.",
  NOVEL: "Seri romanlar sezon ve bölüm yapısıyla ilerler.",
  ESSAY: "Tekil fikir yazıları için sakin bir okuma alanı.",
  REVIEW: "Eser veya yazar incelemeleri için eleştirel kartlar.",
};

const statusLabels: Record<LibraryStatus, string> = {
  DRAFT: "Taslak",
  PUBLISHED: "Yayında",
  SCHEDULED: "Zamanlandı",
};

const statusClasses: Record<LibraryStatus, string> = {
  DRAFT: "bg-neutral-200 text-neutral-700 dark:bg-white/10 dark:text-neutral-300",
  PUBLISHED: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  SCHEDULED: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
};

const categories = Object.keys(libraryCategoryLabels) as LibraryCategory[];

const emptyForm = {
  category: "POETRY" as LibraryCategory,
  workId: "new",
  workTitle: "",
  reviewedSubject: "",
  title: "",
  description: "",
  content: "",
  season: "1",
  episode: "1",
  status: "PUBLISHED" as LibraryStatus,
  publishedAt: "",
  file: null as File | null,
};

function formatDate(value?: string | null, withTime = false) {
  if (!value) return "Bilinmiyor";
  return new Date(value).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

function toDatetimeLocalInput(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

function getInitials(name?: string | null) {
  if (!name) return "EH";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function Avatar({ user, className = "h-9 w-9 rounded-xl" }: { user: LibraryUserSummary; className?: string }) {
  return (
    <div className={`${className} flex shrink-0 items-center justify-center overflow-hidden bg-neutral-900 text-xs font-bold text-white dark:bg-white dark:text-neutral-900`}>
      {user.image ? <img src={user.image} alt={user.name || "Kullanıcı"} className="h-full w-full object-cover" /> : <span>{getInitials(user.name)}</span>}
    </div>
  );
}

function getEntrySortValue(entry: ClubLibraryEntry) {
  return (entry.season || 0) * 1000 + (entry.episode || entry.pageNumber || 0);
}

function getVisiblePreview(entry?: ClubLibraryEntry | null) {
  if (!entry) return "";
  return entry.content.replace(/\s+/g, " ").slice(0, 180);
}

function formatFileSize(size?: number | null) {
  if (!size) return "";
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function CategoryIcon({ category, size = 18 }: { category: LibraryCategory; size?: number }) {
  if (category === "POETRY") return <NotebookPen size={size} />;
  if (category === "STORY" || category === "NOVEL") return <Layers size={size} />;
  if (category === "REVIEW") return <Search size={size} />;
  return <FileText size={size} />;
}

export function ClubLibrarySidebar({ works, loading, onOpenWork }: { works: ClubLibraryWork[]; loading: boolean; onOpenWork?: (work: ClubLibraryWork) => void }) {
  const entries = works.flatMap((work) => work.entries.map((entry) => ({ work, entry })));
  const latest = [...entries].sort((a, b) => new Date(b.entry.publishedAt || b.entry.createdAt).getTime() - new Date(a.entry.publishedAt || a.entry.createdAt).getTime()).slice(0, 3);

  return (
    <>
      <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
          <Library size={18} className="text-blue-500" />
          Kütüphane Özeti
        </h2>
        <div className="grid gap-2 text-sm">
          <div className="flex items-center justify-between rounded-xl bg-black/5 p-3 dark:bg-white/5">
            <span className="text-neutral-500">Eser</span>
            <span className="font-bold">{loading ? "..." : works.length}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-black/5 p-3 dark:bg-white/5">
            <span className="text-neutral-500">İçerik</span>
            <span className="font-bold">{loading ? "..." : entries.length}</span>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
          <Sparkles size={18} className="text-blue-500" />
          Son Yayınlar
        </h2>
        {latest.length > 0 ? (
          <div className="flex flex-col gap-2">
            {latest.map(({ work, entry }) => {
              const content = (
                <>
                  <span className={`mb-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${statusClasses[entry.status]}`}>{statusLabels[entry.status]}</span>
                  <p className="line-clamp-2 text-sm font-bold">{entry.title}</p>
                  <p className="mt-1 text-xs text-neutral-500">{libraryCategoryLabels[work.category]} · {work.author.name || "İsimsiz"}</p>
                </>
              );

              return onOpenWork ? (
                <button key={entry.id} type="button" onClick={() => onOpenWork(work)} className="rounded-2xl bg-black/5 p-3 text-left transition-colors hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10">
                  {content}
                </button>
              ) : (
                <div key={entry.id} className="rounded-2xl bg-black/5 p-3 text-left dark:bg-white/5">
                  {content}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-black/10 p-4 text-sm dark:border-white/10">
            <p className="font-bold">Henüz yayın yok</p>
            <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Üyeler içerik ekledikçe burada görünür.</p>
          </div>
        )}
      </div>

      <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
          <BookOpen size={18} className="text-blue-500" />
          Kategoriler
        </h2>
        <div className="flex flex-col gap-2">
          {categories.map((category) => (
            <div key={category} className="flex items-center justify-between rounded-xl bg-black/5 p-3 text-sm dark:bg-white/5">
              <span>{libraryCategoryLabels[category]}</span>
              <span className="font-bold">{works.filter((work) => work.category === category).length}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function ClubLibraryPanel({ clubId, works, loading, error, currentUserId, isManager, onRefresh }: ClubLibraryPanelProps) {
  const [categoryFilter, setCategoryFilter] = React.useState<LibraryCategory | "all">("all");
  const [query, setQuery] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [form, setForm] = React.useState(emptyForm);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [selectedWork, setSelectedWork] = React.useState<ClubLibraryWork | null>(null);
  const [selectedEntry, setSelectedEntry] = React.useState<ClubLibraryEntry | null>(null);
  const [editingEntry, setEditingEntry] = React.useState<{ work: ClubLibraryWork; entry: ClubLibraryEntry } | null>(null);
  const [deletingEntryId, setDeletingEntryId] = React.useState<string | null>(null);

  const ownWorksForCategory = React.useMemo(
    () => works.filter((work) => work.authorId === currentUserId && work.category === form.category),
    [currentUserId, form.category, works]
  );

  const filteredWorks = React.useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return works.filter((work) => {
      if (categoryFilter !== "all" && work.category !== categoryFilter) return false;
      if (!normalized) return true;
      const inWork = `${work.title} ${work.description || ""} ${work.reviewedSubject || ""} ${work.author.name || ""}`.toLowerCase().includes(normalized);
      const inEntry = work.entries.some((entry) => `${entry.title} ${entry.description || ""} ${entry.content}`.toLowerCase().includes(normalized));
      return inWork || inEntry;
    });
  }, [categoryFilter, query, works]);

  const openCreateModal = () => {
    setEditingEntry(null);
    setForm(emptyForm);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (work: ClubLibraryWork, entry: ClubLibraryEntry) => {
    setEditingEntry({ work, entry });
    setForm({
      category: work.category,
      workId: work.id,
      workTitle: work.title,
      reviewedSubject: work.reviewedSubject || "",
      title: entry.title,
      description: entry.description || "",
      content: entry.content,
      season: entry.season ? String(entry.season) : "1",
      episode: entry.episode ? String(entry.episode) : "1",
      status: entry.status,
      publishedAt: toDatetimeLocalInput(entry.publishedAt),
      file: null,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const submitEntry = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setFormError(null);

    try {
      let workId = form.workId;

      if (!editingEntry && (workId === "new" || form.category === "POETRY" || form.category === "ESSAY" || form.category === "REVIEW")) {
        const workRes = await fetch(`/api/clubs/${encodeURIComponent(clubId)}/library/works`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category: form.category,
            title: form.category === "POETRY" ? "" : form.workTitle || form.title,
            description: form.description,
            reviewedSubject: form.reviewedSubject,
          }),
        });
        const workPayload = await workRes.json();
        if (!workRes.ok) throw new Error(workPayload.error || "Eser oluşturulamadı.");
        workId = workPayload.work.id;
      }

      const payload = new FormData();
      payload.set("title", form.title);
      payload.set("description", form.description);
      payload.set("content", form.content);
      payload.set("season", form.season);
      payload.set("episode", form.episode);
      payload.set("status", form.status);
      payload.set("publishedAt", form.publishedAt);
      if (form.file) payload.set("file", form.file);

      const res = await fetch(
        editingEntry
          ? `/api/clubs/${encodeURIComponent(clubId)}/library/entries/${encodeURIComponent(editingEntry.entry.id)}`
          : `/api/clubs/${encodeURIComponent(clubId)}/library/works/${encodeURIComponent(workId)}/entries`,
        {
          method: editingEntry ? "PUT" : "POST",
          body: payload,
        }
      );
      const entryPayload = await res.json();
      if (!res.ok) throw new Error(entryPayload.error || "İçerik kaydedilemedi.");

      await onRefresh();
      setModalOpen(false);
      setEditingEntry(null);
      setForm(emptyForm);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "İçerik kaydedilemedi.");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteEntry = async (entryId: string) => {
    if (deletingEntryId) return;

    setDeletingEntryId(entryId);
    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(clubId)}/library/entries/${encodeURIComponent(entryId)}`, {
        method: "DELETE",
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "İçerik silinemedi.");
      await onRefresh();
      setSelectedEntry(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "İçerik silinemedi.");
    } finally {
      setDeletingEntryId(null);
    }
  };

  const renderWorkCard = (work: ClubLibraryWork) => {
    const sortedEntries = [...work.entries].sort((a, b) => getEntrySortValue(a) - getEntrySortValue(b));
    const firstEntry = sortedEntries[0];
    const publishedCount = sortedEntries.filter((entry) => entry.status === "PUBLISHED").length;

    return (
      <article key={work.id} className="flex min-h-[18rem] flex-col rounded-3xl border border-black/5 bg-white/70 p-5 shadow-sm dark:border-white/5 dark:bg-black/20">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              <CategoryIcon category={work.category} size={21} />
            </div>
            <div className="min-w-0">
              <span className="mb-1 inline-flex rounded-full bg-black/5 px-2.5 py-1 text-[11px] font-bold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                {libraryCategoryLabels[work.category]}
              </span>
              <h3 className="line-clamp-2 break-words text-lg font-black leading-snug">{work.title}</h3>
            </div>
          </div>
          <span className="shrink-0 rounded-xl bg-black/5 px-2.5 py-1 text-xs font-bold dark:bg-white/10">{work.entryCount}</span>
        </div>

        <p className="line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          {work.category === "POETRY"
            ? getVisiblePreview(firstEntry) || "Bu defter henüz ilk şiirini bekliyor."
            : work.description || firstEntry?.description || getVisiblePreview(firstEntry) || categoryHints[work.category]}
        </p>

        {work.category === "REVIEW" && work.reviewedSubject && (
          <div className="mt-3 rounded-2xl bg-black/5 p-3 text-sm dark:bg-white/5">
            <p className="text-xs font-bold text-neutral-500">İncelenen</p>
            <p className="mt-1 font-semibold">{work.reviewedSubject}</p>
          </div>
        )}

        <div className="mt-auto pt-5">
          <div className="mb-4 flex items-center justify-between gap-3 text-xs text-neutral-500">
            <div className="flex min-w-0 items-center gap-2">
              <Avatar user={work.author} />
              <span className="truncate">{work.author.name || "İsimsiz yazar"}</span>
            </div>
            <span>{publishedCount} yayın</span>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedWork(work);
              setSelectedEntry(sortedEntries[0] || null);
            }}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700"
          >
            <BookOpen size={16} />
            Aç
          </button>
        </div>
      </article>
    );
  };

  const renderDetail = () => {
    if (!selectedWork) return null;
    const entries = [...selectedWork.entries].sort((a, b) => getEntrySortValue(a) - getEntrySortValue(b));
    const currentIndex = Math.max(0, entries.findIndex((entry) => entry.id === selectedEntry?.id));
    const currentEntry = selectedEntry || entries[0] || null;
    const seasons = Array.from(new Set(entries.map((entry) => entry.season).filter(Boolean))) as number[];

    return (
      <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelectedWork(null)}>
        <motion.div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-black/10 bg-white dark:border-white/10 dark:bg-neutral-950" initial={{ opacity: 0, scale: 0.96, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98, y: 16 }} onClick={(event) => event.stopPropagation()}>
          <button type="button" onClick={() => setSelectedWork(null)} aria-label="Modalı kapat" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15">
            <X size={18} />
          </button>

          <div className="p-5 sm:p-6">
            <div className="mb-5 flex items-start gap-4 pr-10">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                <CategoryIcon category={selectedWork.category} size={23} />
              </div>
              <div className="min-w-0">
                <span className="mb-2 inline-flex rounded-full bg-black/5 px-3 py-1 text-xs font-bold dark:bg-white/10">{libraryCategoryLabels[selectedWork.category]}</span>
                <h2 className="break-words text-2xl font-black leading-tight">{selectedWork.title}</h2>
                <p className="mt-1 text-sm text-neutral-500">{selectedWork.author.name || "İsimsiz yazar"}</p>
              </div>
            </div>

            {selectedWork.category === "POETRY" ? (
              <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                <div className="mx-auto min-h-[28rem] max-w-2xl rounded-2xl bg-white p-6 text-neutral-950 shadow-inner dark:bg-neutral-100">
                  {currentEntry ? (
                    <>
                      <p className="mb-3 text-center text-xs font-bold text-neutral-500">Sayfa {currentEntry.pageNumber || currentIndex + 1}</p>
                      <h3 className="mb-6 text-center text-2xl font-black">{currentEntry.title}</h3>
                      <p className="whitespace-pre-wrap text-center text-base leading-8">{currentEntry.content}</p>
                    </>
                  ) : (
                    <div className="flex min-h-[22rem] items-center justify-center text-center text-neutral-500">Bu defter henüz boş.</div>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <button type="button" disabled={currentIndex <= 0} onClick={() => setSelectedEntry(entries[currentIndex - 1])} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/70 px-4 text-sm font-bold disabled:opacity-40 dark:bg-black/20">
                    <ChevronLeft size={16} />
                    Önceki
                  </button>
                  <span className="text-sm font-bold">{entries.length ? `${currentIndex + 1}/${entries.length}` : "0/0"}</span>
                  <button type="button" disabled={currentIndex >= entries.length - 1} onClick={() => setSelectedEntry(entries[currentIndex + 1])} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/70 px-4 text-sm font-bold disabled:opacity-40 dark:bg-black/20">
                    Sonraki
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            ) : selectedWork.category === "STORY" || selectedWork.category === "NOVEL" ? (
              <div className="grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
                <div className="rounded-3xl bg-black/5 p-3 dark:bg-white/5">
                  {seasons.map((season) => (
                    <div key={season} className="mb-3">
                      <p className="mb-2 px-2 text-xs font-black text-neutral-500">{season}. Sezon</p>
                      <div className="grid gap-2">
                        {entries.filter((entry) => entry.season === season).map((entry) => (
                          <button key={entry.id} type="button" onClick={() => setSelectedEntry(entry)} className={`rounded-xl p-3 text-left text-sm transition-colors ${currentEntry?.id === entry.id ? "bg-blue-600 text-white" : "bg-white/70 hover:bg-white dark:bg-black/20 dark:hover:bg-black/30"}`}>
                            <p className="font-bold">{entry.episode}. Bölüm</p>
                            <p className="mt-1 line-clamp-1 text-xs opacity-80">{entry.title}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <EntryReader entry={currentEntry} onEdit={selectedWork.canEdit || currentEntry?.canEdit ? () => currentEntry && openEditModal(selectedWork, currentEntry) : undefined} onDelete={selectedWork.canEdit || currentEntry?.canEdit ? () => currentEntry && deleteEntry(currentEntry.id) : undefined} deleting={deletingEntryId === currentEntry?.id} />
              </div>
            ) : (
              <EntryReader entry={currentEntry} onEdit={currentEntry?.canEdit ? () => currentEntry && openEditModal(selectedWork, currentEntry) : undefined} onDelete={currentEntry?.canEdit ? () => currentEntry && deleteEntry(currentEntry.id) : undefined} deleting={deletingEntryId === currentEntry?.id} />
            )}

            {selectedWork.category === "POETRY" && currentEntry?.canEdit && (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => openEditModal(selectedWork, currentEntry)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-100 px-4 text-sm font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                  <Pencil size={16} />
                  Düzenle
                </button>
                <button type="button" onClick={() => deleteEntry(currentEntry.id)} disabled={deletingEntryId === currentEntry.id} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-100 px-4 text-sm font-bold text-red-700 disabled:opacity-60 dark:bg-red-500/15 dark:text-red-300">
                  {deletingEntryId === currentEntry.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  Sil
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    );
  };

  return (
    <section className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6">
      <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Library size={21} className="text-blue-500" />
            Kulüp Kütüphanesi
          </h2>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Üyelerin şiir defterleri, sezonlu hikayeleri, romanları ve yazıları.</p>
        </div>
        <button type="button" onClick={openCreateModal} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700">
          <Plus size={17} />
          İçerik Ekle
        </button>
      </div>

      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative min-w-0 flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Kütüphanede ara..." className="h-11 w-full rounded-xl border-2 border-black/5 bg-white/70 pl-10 pr-4 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20" />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" onClick={() => setCategoryFilter("all")} className={`h-10 shrink-0 rounded-xl px-3 text-xs font-bold ${categoryFilter === "all" ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-white/70 text-neutral-600 dark:bg-black/20 dark:text-neutral-300"}`}>Tümü</button>
          {categories.map((category) => (
            <button key={category} type="button" onClick={() => setCategoryFilter(category)} className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold ${categoryFilter === category ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-white/70 text-neutral-600 dark:bg-black/20 dark:text-neutral-300"}`}>
              <CategoryIcon category={category} size={14} />
              {libraryCategoryLabels[category]}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => <div key={item} className="h-72 animate-pulse rounded-3xl bg-black/5 dark:bg-white/5" />)}
        </div>
      ) : filteredWorks.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filteredWorks.map(renderWorkCard)}</div>
      ) : (
        <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-black/10 text-center dark:border-white/10">
          <Library size={38} className="text-neutral-400" />
          <p className="mt-3 font-bold">Kütüphane henüz boş</p>
          <p className="mt-1 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">İlk şiiri, hikayeyi veya denemeyi ekleyerek kulüp rafını başlatabilirsin.</p>
        </div>
      )}

      <AnimatePresence>{selectedWork && renderDetail()}</AnimatePresence>

      <AnimatePresence>
        {modalOpen && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !submitting && setModalOpen(false)}>
            <motion.form onSubmit={submitEntry} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-black/10 bg-white dark:border-white/10 dark:bg-neutral-950" initial={{ opacity: 0, scale: 0.96, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98, y: 16 }} onClick={(event) => event.stopPropagation()}>
              <div className="p-5 sm:p-6">
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-black">{editingEntry ? "İçeriği Düzenle" : "Kütüphaneye İçerik Ekle"}</h2>
                    <p className="mt-1 text-sm text-neutral-500">Kategoriye göre form ve önizleme davranışı değişir.</p>
                  </div>
                  <button type="button" onClick={() => setModalOpen(false)} disabled={submitting} className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 hover:bg-black/10 disabled:opacity-50 dark:bg-white/10">
                    <X size={18} />
                  </button>
                </div>

                {formError && (
                  <div className="mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                    <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    <span className="mb-2 block text-sm font-bold">Kategori</span>
                    <select disabled={!!editingEntry} value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as LibraryCategory, workId: "new" }))} className="h-11 w-full rounded-xl border-2 border-black/5 bg-black/5 px-3 text-sm outline-none focus:border-blue-500/50 disabled:opacity-60 dark:border-white/10 dark:bg-black/20">
                      {categories.map((category) => <option key={category} value={category}>{libraryCategoryLabels[category]}</option>)}
                    </select>
                  </label>

                  {(form.category === "STORY" || form.category === "NOVEL") && !editingEntry && ownWorksForCategory.length > 0 && (
                    <label>
                      <span className="mb-2 block text-sm font-bold">Seri</span>
                      <select value={form.workId} onChange={(event) => setForm((current) => ({ ...current, workId: event.target.value }))} className="h-11 w-full rounded-xl border-2 border-black/5 bg-black/5 px-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20">
                        <option value="new">Yeni seri oluştur</option>
                        {ownWorksForCategory.map((work) => <option key={work.id} value={work.id}>{work.title}</option>)}
                      </select>
                    </label>
                  )}

                  {!editingEntry && form.category !== "POETRY" && form.workId === "new" && (
                    <label className={form.category === "STORY" || form.category === "NOVEL" ? "" : "sm:col-span-2"}>
                      <span className="mb-2 block text-sm font-bold">{form.category === "REVIEW" ? "İnceleme başlığı" : form.category === "ESSAY" ? "Deneme başlığı" : "Seri adı"}</span>
                      <input value={form.workTitle} onChange={(event) => setForm((current) => ({ ...current, workTitle: event.target.value }))} className="h-11 w-full rounded-xl border-2 border-black/5 bg-black/5 px-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20" />
                    </label>
                  )}

                  {form.category === "REVIEW" && !editingEntry && (
                    <label className="sm:col-span-2">
                      <span className="mb-2 block text-sm font-bold">İncelenen eser / yazar</span>
                      <input value={form.reviewedSubject} onChange={(event) => setForm((current) => ({ ...current, reviewedSubject: event.target.value }))} className="h-11 w-full rounded-xl border-2 border-black/5 bg-black/5 px-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20" />
                    </label>
                  )}

                  {(form.category === "STORY" || form.category === "NOVEL") && (
                    <>
                      <label>
                        <span className="mb-2 block text-sm font-bold">Sezon</span>
                        <input type="number" min={1} max={999} value={form.season} onChange={(event) => setForm((current) => ({ ...current, season: event.target.value }))} className="h-11 w-full rounded-xl border-2 border-black/5 bg-black/5 px-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20" />
                      </label>
                      <label>
                        <span className="mb-2 block text-sm font-bold">Bölüm</span>
                        <input type="number" min={1} max={999} value={form.episode} onChange={(event) => setForm((current) => ({ ...current, episode: event.target.value }))} className="h-11 w-full rounded-xl border-2 border-black/5 bg-black/5 px-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20" />
                      </label>
                    </>
                  )}

                  <label className="sm:col-span-2">
                    <span className="mb-2 block text-sm font-bold">{form.category === "POETRY" ? "Şiir başlığı" : form.category === "STORY" || form.category === "NOVEL" ? "Bölüm başlığı" : "Yazı başlığı"}</span>
                    <input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="h-11 w-full rounded-xl border-2 border-black/5 bg-black/5 px-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20" />
                  </label>

                  <label className="sm:col-span-2">
                    <span className="mb-2 block text-sm font-bold">Kısa açıklama</span>
                    <input value={form.description} maxLength={280} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="h-11 w-full rounded-xl border-2 border-black/5 bg-black/5 px-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20" />
                  </label>

                  <label className="sm:col-span-2">
                    <span className="mb-2 block text-sm font-bold">İçerik</span>
                    <textarea value={form.content} onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))} rows={10} className="w-full resize-none rounded-xl border-2 border-black/5 bg-black/5 px-3 py-3 text-sm leading-6 outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20" />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">Yayın durumu</span>
                    <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as LibraryStatus }))} className="h-11 w-full rounded-xl border-2 border-black/5 bg-black/5 px-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20">
                      <option value="PUBLISHED">Hemen yayınla</option>
                      <option value="DRAFT">Taslak</option>
                      <option value="SCHEDULED">İleri tarihli</option>
                    </select>
                  </label>

                  {form.status === "SCHEDULED" && (
                    <label>
                      <span className="mb-2 block text-sm font-bold">Yayın tarihi</span>
                      <input type="datetime-local" value={form.publishedAt} onChange={(event) => setForm((current) => ({ ...current, publishedAt: event.target.value }))} className="h-11 w-full rounded-xl border-2 border-black/5 bg-black/5 px-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20" />
                    </label>
                  )}

                  <label className={form.status === "SCHEDULED" ? "sm:col-span-2" : ""}>
                    <span className="mb-2 block text-sm font-bold">Dosya eki</span>
                    <span className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-black/10 bg-black/5 px-3 text-sm text-neutral-500 dark:border-white/10 dark:bg-black/20">
                      <Upload size={16} />
                      <span className="truncate">{form.file?.name || "PDF, DOC, TXT veya görsel"}</span>
                    </span>
                    <input type="file" className="sr-only" accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.webp" onChange={(event) => setForm((current) => ({ ...current, file: event.target.files?.[0] || null }))} />
                  </label>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button type="button" onClick={() => setModalOpen(false)} disabled={submitting} className="inline-flex h-11 items-center justify-center rounded-xl bg-black/5 px-5 text-sm font-bold text-neutral-700 hover:bg-black/10 disabled:opacity-60 dark:bg-white/10 dark:text-neutral-200">
                    Vazgeç
                  </button>
                  <button type="submit" disabled={submitting} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">
                    {submitting && <Loader2 size={17} className="animate-spin" />}
                    {editingEntry ? "Güncelle" : "Kaydet"}
                  </button>
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function EntryReader({ entry, onEdit, onDelete, deleting }: { entry: ClubLibraryEntry | null; onEdit?: () => void; onDelete?: () => void; deleting?: boolean }) {
  if (!entry) {
    return (
      <div className="flex min-h-[24rem] items-center justify-center rounded-3xl border-2 border-dashed border-black/10 text-center dark:border-white/10">
        <p className="text-sm text-neutral-500">Henüz içerik yok.</p>
      </div>
    );
  }

  return (
    <article className="rounded-3xl bg-black/5 p-5 dark:bg-white/5">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClasses[entry.status]}`}>{statusLabels[entry.status]}</span>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500">
          <Calendar size={13} />
          {formatDate(entry.publishedAt || entry.createdAt, true)}
        </span>
      </div>
      <h3 className="break-words text-2xl font-black leading-tight">{entry.title}</h3>
      {entry.description && <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{entry.description}</p>}
      <div className="mt-4 flex min-w-0 items-center gap-2 text-xs text-neutral-500">
        <Avatar user={entry.author} />
        <span className="truncate">{entry.author.name || "İsimsiz yazar"}</span>
      </div>
      <p className="mt-6 whitespace-pre-wrap text-sm leading-7 text-neutral-800 dark:text-neutral-200">{entry.content}</p>
      {entry.fileUrl && (
        <Link href={entry.fileUrl} target="_blank" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-100 px-4 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-200 dark:bg-blue-500/15 dark:text-blue-300">
          <FileText size={16} />
          {entry.fileName || "Dosyayı aç"}
          {entry.fileSize ? <span className="text-xs opacity-70">({formatFileSize(entry.fileSize)})</span> : null}
        </Link>
      )}
      {(onEdit || onDelete) && (
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
          {onEdit && (
            <button type="button" onClick={onEdit} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-100 px-4 text-sm font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              <Pencil size={16} />
              Düzenle
            </button>
          )}
          {onDelete && (
            <button type="button" onClick={onDelete} disabled={deleting} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-100 px-4 text-sm font-bold text-red-700 disabled:opacity-60 dark:bg-red-500/15 dark:text-red-300">
              {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              Sil
            </button>
          )}
        </div>
      )}
    </article>
  );
}
