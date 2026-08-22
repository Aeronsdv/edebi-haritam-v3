"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Filter,
  Layers,
  Library,
  Loader2,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  SlidersHorizontal,
  Trash2,
  Upload,
  User,
  X,
  Bot,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import { useAchievementToast } from "@/lib/hooks/useAchievementToast";
import { LibraryFeedbackModal } from "@/components/library/LibraryFeedbackModal";
import { useSearchParams } from "next/navigation";

const MDEditor = dynamic(
  () => import("@uiw/react-md-editor").then((mod) => mod.default),
  { ssr: false }
);

const MarkdownPreview = dynamic(
  () => import("@uiw/react-markdown-preview").then((mod) => mod.default),
  { ssr: false }
);

export type LibraryCategory = "POETRY" | "STORY" | "NOVEL" | "ESSAY" | "REVIEW";
export type LibraryStatus = "DRAFT" | "PUBLISHED" | "SCHEDULED";
type LibraryStatusFilter = LibraryStatus | "all" | "NEW";
type LibraryOwnershipFilter = "all" | "following" | "own" | "others";
type LibrarySortFilter = "updated-desc" | "newest-entry" | "title-asc" | "popular" | "followers";

export interface LibraryUserSummary {
  id: string;
  name: string | null;
  image: string | null;
}

export interface CommunityLibraryEntry {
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
  views?: number;
  status: LibraryStatus;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  author: LibraryUserSummary;
  isOwn?: boolean;
  canEdit?: boolean;
}

export interface CommunityLibraryWork {
  id: string;
  authorId: string;
  category: LibraryCategory;
  title: string;
  description?: string | null;
  reviewedSubject?: string | null;
  createdAt: string;
  updatedAt?: string;
  author: LibraryUserSummary;
  entries: CommunityLibraryEntry[];
  entryCount: number;
  isOwn?: boolean;
  canEdit?: boolean;
  isFollowing?: boolean;
  followerCount?: number;
}

interface CommunityLibraryPanelProps {
  works: CommunityLibraryWork[];
  loading: boolean;
  error: string | null;
  currentUserId?: string;
  isAdmin: boolean;
  onRefresh: () => Promise<void> | void;
}

type DeleteConfirmation =
  | {
      type: "work";
      work: CommunityLibraryWork;
      step: 1 | 2;
    }
  | {
      type: "entry";
      entryId: string;
      work: CommunityLibraryWork | null;
      entryLabel: string;
      isLastEntryInWork: boolean;
      step: 1 | 2;
    };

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

const statusFilterLabels: Record<LibraryStatusFilter, string> = {
  all: "Tüm durumlar",
  PUBLISHED: "Yayında",
  SCHEDULED: "Zamanlandı",
  DRAFT: "Taslak",
  NEW: "Yeni içerik",
};

const ownershipFilterLabels: Record<LibraryOwnershipFilter, string> = {
  all: "Tüm eserler",
  following: "Takip ettiklerim",
  own: "Benim içeriklerim",
  others: "Diğer üyeler",
};

const sortFilterLabels: Record<LibrarySortFilter, string> = {
  "updated-desc": "Son güncellenen",
  "newest-entry": "Son yayınlanan",
  "title-asc": "Başlık A-Z",
  popular: "En çok okunan",
  followers: "En çok takip edilen",
};

const publishedScheduledClass = "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300";
const newBadgeClass = "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300";
const newEntryWindowMs = 24 * 60 * 60 * 1000;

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

function getEntrySortValue(entry: CommunityLibraryEntry) {
  return (entry.season || 0) * 1000 + (entry.episode || entry.pageNumber || 0);
}

function sortEntries(entries: CommunityLibraryEntry[]) {
  return [...entries].sort((a, b) => getEntrySortValue(a) - getEntrySortValue(b));
}

function getEntryPublishDate(entry: CommunityLibraryEntry) {
  const value = entry.publishedAt || entry.createdAt;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Scheduled published check
function isScheduledPublished(entry: CommunityLibraryEntry) {
  const publishDate = getEntryPublishDate(entry);
  return entry.status === "SCHEDULED" && !!publishDate && publishDate.getTime() <= Date.now();
}

function isEntryPublishedForDisplay(entry: CommunityLibraryEntry) {
  return entry.status === "PUBLISHED" || isScheduledPublished(entry);
}

function isEntryNew(entry: CommunityLibraryEntry) {
  if (!isEntryPublishedForDisplay(entry)) return false;
  const publishDate = getEntryPublishDate(entry);
  if (!publishDate) return false;
  const age = Date.now() - publishDate.getTime();
  return age >= 0 && age <= newEntryWindowMs;
}

function getEntryStatusLabel(entry: CommunityLibraryEntry) {
  if (isScheduledPublished(entry)) return "Yayınlandı";
  return statusLabels[entry.status];
}

function getEntryStatusClass(entry: CommunityLibraryEntry) {
  if (isScheduledPublished(entry)) return publishedScheduledClass;
  return statusClasses[entry.status];
}

function getNextEpisodeForWork(work?: CommunityLibraryWork | null) {
  const entries = sortEntries(work?.entries || []);
  const lastEntry = entries[entries.length - 1];

  return {
    season: String(lastEntry?.season || 1),
    episode: String((lastEntry?.episode || 0) + 1),
  };
}

function getVisiblePreview(entry?: CommunityLibraryEntry | null) {
  if (!entry) return "";
  return entry.content.replace(/\s+/g, " ").slice(0, 180);
}

function getPoetryMarkdownSource(value: string) {
  return value.replace(/\n/g, "  \n");
}

function getLatestEntryTime(work: CommunityLibraryWork) {
  return Math.max(0, ...work.entries.map((entry) => new Date(entry.publishedAt || entry.createdAt).getTime()).filter(Number.isFinite));
}

function getWorkViewCount(work: CommunityLibraryWork) {
  return work.entries.reduce((total, entry) => total + (entry.views || 0), 0);
}

function formatPointValue(value?: number | null) {
  if (!value) return "0";
  return value.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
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

function getWorkDeleteLabel(category: LibraryCategory) {
  if (category === "POETRY") return "Şiir defterini sil";
  if (category === "STORY") return "Hikayeyi sil";
  if (category === "NOVEL") return "Romanı sil";
  if (category === "ESSAY") return "Denemeyi sil";
  return "İncelemeyi sil";
}

function NewBadge({ label = "Yeni" }: { label?: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-black ${newBadgeClass}`}>{label}</span>;
}

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
      {label}
      <button type="button" onClick={onClear} aria-label={`${label} filtresini temizle`} className="rounded-full p-0.5 hover:bg-blue-200 dark:hover:bg-blue-500/20">
        <X size={12} />
      </button>
    </span>
  );
}

function canFollowWork(work: CommunityLibraryWork) {
  return true;
}

export function CommunityLibrarySidebar({ works, loading, onOpenWork }: { works: CommunityLibraryWork[]; loading: boolean; onOpenWork?: (work: CommunityLibraryWork) => void }) {
  const entries = works.flatMap((work) => work.entries.filter(isEntryPublishedForDisplay).map((entry) => ({ work, entry })));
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
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${getEntryStatusClass(entry)}`}>{getEntryStatusLabel(entry)}</span>
                    {isEntryNew(entry) && <NewBadge />}
                  </div>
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

export function CommunityLibraryPanel({ works, loading, error, currentUserId, isAdmin, onRefresh }: CommunityLibraryPanelProps) {
  const { toast } = useToast();
  const { showAchievementToast } = useAchievementToast();
  const [categoryFilter, setCategoryFilter] = React.useState<LibraryCategory | "all">("all");
  const [statusFilter, setStatusFilter] = React.useState<LibraryStatusFilter>("all");
  const [ownershipFilter, setOwnershipFilter] = React.useState<LibraryOwnershipFilter>("all");
  const [sortFilter, setSortFilter] = React.useState<LibrarySortFilter>("updated-desc");
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [activeSearch, setActiveSearch] = React.useState("");

  const handleSearch = () => {
    setActiveSearch(searchTerm);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const clearSearch = () => {
    setSearchTerm("");
    setActiveSearch("");
  };
  const [modalOpen, setModalOpen] = React.useState(false);
  const [form, setForm] = React.useState(emptyForm);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [selectedWork, setSelectedWork] = React.useState<CommunityLibraryWork | null>(null);
  const [selectedEntry, setSelectedEntry] = React.useState<CommunityLibraryEntry | null>(null);
  const [editingEntry, setEditingEntry] = React.useState<{ work: CommunityLibraryWork; entry: CommunityLibraryEntry } | null>(null);
  const [deletingEntryId, setDeletingEntryId] = React.useState<string | null>(null);
  const [deletingWorkId, setDeletingWorkId] = React.useState<string | null>(null);
  const [followingWorkId, setFollowingWorkId] = React.useState<string | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = React.useState<DeleteConfirmation | null>(null);
  const [feedbackTarget, setFeedbackTarget] = React.useState<{ title: string; content: string; categoryLabel: string } | null>(null);
  const viewedEntryIdsRef = React.useRef<Set<string>>(new Set());

  const searchParams = useSearchParams();
  const workIdParam = searchParams.get("workId");
  const entryIdParam = searchParams.get("entryId");
  const [initializedFromUrl, setInitializedFromUrl] = React.useState(false);

  React.useEffect(() => {
    if (works.length > 0 && !loading && !initializedFromUrl) {
      if (workIdParam) {
        const foundWork = works.find(w => w.id === workIdParam);
        if (foundWork) {
          setSelectedWork(foundWork);
          if (entryIdParam) {
            const foundEntry = foundWork.entries.find(e => e.id === entryIdParam);
            if (foundEntry) {
              setSelectedEntry(foundEntry);
            }
          }
        }
      }
      setInitializedFromUrl(true);
    }
  }, [works, loading, workIdParam, entryIdParam, initializedFromUrl]);

  const isManager = isAdmin;

  const ownWorksForCategory = React.useMemo(
    () => works.filter((work) => work.authorId === currentUserId && work.category === form.category),
    [currentUserId, form.category, works]
  );

  const selectedFormWork = React.useMemo(() => {
    if (form.workId === "new") return null;
    return works.find((work) => work.id === form.workId) || null;
  }, [form.workId, works]);

  const selectedPoetryWork = React.useMemo(() => {
    if (form.category !== "POETRY") return null;
    return selectedFormWork || ownWorksForCategory[0] || null;
  }, [form.category, ownWorksForCategory, selectedFormWork]);

  const filteredWorks = React.useMemo(() => {
    const normalized = activeSearch.trim().toLowerCase();

    return works
      .filter((work) => {
        if (categoryFilter !== "all" && work.category !== categoryFilter) return false;
        if (ownershipFilter === "following" && !work.isFollowing) return false;
        if (ownershipFilter === "own" && !work.isOwn) return false;
        if (ownershipFilter === "others" && work.isOwn) return false;
        if (statusFilter === "NEW" && !work.entries.some(isEntryNew)) return false;
        if (statusFilter !== "all" && statusFilter !== "NEW" && !work.entries.some((entry) => entry.status === statusFilter || (statusFilter === "PUBLISHED" && isScheduledPublished(entry)))) return false;
        if (!normalized) return true;
        const inWork = `${work.title} ${work.description || ""} ${work.reviewedSubject || ""} ${work.author.name || ""}`.toLowerCase().includes(normalized);
        const inEntry = work.entries.some((entry) => `${entry.title} ${entry.description || ""} ${entry.content}`.toLowerCase().includes(normalized));
        return inWork || inEntry;
      })
      .sort((a, b) => {
        if (!!b.isFollowing !== !!a.isFollowing) return Number(!!b.isFollowing) - Number(!!a.isFollowing);
        if (sortFilter === "newest-entry") return getLatestEntryTime(b) - getLatestEntryTime(a);
        if (sortFilter === "title-asc") return a.title.localeCompare(b.title, "tr");
        if (sortFilter === "popular") return getWorkViewCount(b) - getWorkViewCount(a);
        if (sortFilter === "followers") return (b.followerCount || 0) - (a.followerCount || 0);
        return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
      });
  }, [categoryFilter, ownershipFilter, activeSearch, sortFilter, statusFilter, works]);

  const activeFilterCount = [
    categoryFilter !== "all",
    statusFilter !== "all",
    ownershipFilter !== "all",
    sortFilter !== "updated-desc",
  ].filter(Boolean).length;

  const resetLibraryFilters = () => {
    setCategoryFilter("all");
    setStatusFilter("all");
    setOwnershipFilter("all");
    setSortFilter("updated-desc");
    setSearchTerm("");
    setActiveSearch("");
    toast({ title: "Filtreler temizlendi", description: "Kütüphane listesi varsayılan görünüme döndü." });
  };

  React.useEffect(() => {
    if (!selectedWork) return;

    const updatedWork = works.find((work) => work.id === selectedWork.id);
    if (!updatedWork) {
      setSelectedWork(null);
      setSelectedEntry(null);
      return;
    }

    setSelectedWork(updatedWork);
    setSelectedEntry((current) => {
      if (!current) return sortEntries(updatedWork.entries)[0] || null;
      return updatedWork.entries.find((entry) => entry.id === current.id) || sortEntries(updatedWork.entries)[0] || null;
    });
  }, [selectedWork, works]);

  React.useEffect(() => {
    if (!selectedWork || !selectedEntry || viewedEntryIdsRef.current.has(selectedEntry.id)) return;

    viewedEntryIdsRef.current.add(selectedEntry.id);

    fetch("/api/increment-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "communityLibraryEntry", id: selectedEntry.id }),
    })
      .then((res) => {
        if (!res.ok) {
          viewedEntryIdsRef.current.delete(selectedEntry.id);
          return null;
        }
        return res.json().then((payload) => {
          if (payload?.unlockedAchievements && Array.isArray(payload.unlockedAchievements)) {
            payload.unlockedAchievements.forEach((ach: any) => showAchievementToast(ach));
          }
          if (payload?.pointsAwarded > 0) {
            toast({
              title: "Okuma puanı işlendi",
              description: `Yazara +${formatPointValue(payload.pointsAwarded)} puan eklendi.`,
            });
          }
          return onRefresh();
        });
      })
      .catch(() => {
        viewedEntryIdsRef.current.delete(selectedEntry.id);
      });
  }, [selectedWork, selectedEntry, onRefresh, toast, showAchievementToast]);

  const openCreateModal = () => {
    setEditingEntry(null);
    setForm(emptyForm);
    setFormError(null);
    setModalOpen(true);
  };

  const openAddEntryToWork = (work: CommunityLibraryWork, baseEntry?: CommunityLibraryEntry | null) => {
    const nextEpisode = getNextEpisodeForWork(work);

    setEditingEntry(null);
    setForm({
      ...emptyForm,
      category: work.category,
      workId: work.id,
      workTitle: work.title,
      reviewedSubject: work.reviewedSubject || "",
      season: String(baseEntry?.season || nextEpisode.season),
      episode: nextEpisode.episode,
      status: "PUBLISHED",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openAddPoetryPage = (work: CommunityLibraryWork) => {
    setEditingEntry(null);
    setForm({
      ...emptyForm,
      category: "POETRY",
      workId: work.id,
      workTitle: work.title,
      status: "PUBLISHED",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (work: CommunityLibraryWork, entry: CommunityLibraryEntry) => {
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
        const workRes = await fetch(`/api/community/library/works`, {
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
          ? `/api/community/library/entries/${encodeURIComponent(editingEntry.entry.id)}`
          : `/api/community/library/works/${encodeURIComponent(workId)}/entries`,
        {
          method: editingEntry ? "PUT" : "POST",
          body: payload,
        }
      );
      const entryPayload = await res.json();
      if (!res.ok) throw new Error(entryPayload.error || "İçerik kaydedilemedi.");

      await onRefresh();
      if (entryPayload.entry && selectedWork?.id === workId) {
        setSelectedEntry(entryPayload.entry);
      }
      toast({
        title: editingEntry ? "İçerik güncellendi" : "İçerik yayınlandı",
        description: editingEntry
          ? "Kütüphane içeriği başarıyla kaydedildi."
          : `+${formatPointValue(entryPayload.pointsAwarded)} puan kazandın.`,
      });
      setModalOpen(false);
      setEditingEntry(null);
      setForm(emptyForm);
    } catch (err) {
      const message = err instanceof Error ? err.message : "İçerik kaydedilemedi.";
      setFormError(message);
      toast({ title: "İçerik kaydedilemedi", description: message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const deleteEntry = async (entryId: string) => {
    if (deletingEntryId) return;

    const workForEntry = works.find((work) => work.entries.some((entry) => entry.id === entryId));
    const isLastEntryInWork = !!workForEntry && workForEntry.entries.length <= 1;
    const entryLabel = workForEntry?.category === "POETRY" ? "sayfa" : workForEntry?.category === "STORY" || workForEntry?.category === "NOVEL" ? "bölüm" : "içerik";

    setDeleteConfirmation({
      type: "entry",
      entryId,
      work: workForEntry || null,
      entryLabel,
      isLastEntryInWork,
      step: 1,
    });
  };

  const performDeleteEntry = async (entryId: string) => {
    setDeletingEntryId(entryId);
    try {
      const res = await fetch(`/api/community/library/entries/${encodeURIComponent(entryId)}`, {
        method: "DELETE",
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "İçerik silinemedi.");
      await onRefresh();
      if (payload.workDeleted) {
        setSelectedWork(null);
      }
      setSelectedEntry(null);
      toast({
        title: payload.workDeleted ? "Eser silindi" : "İçerik silindi",
        description: payload.workDeleted
          ? `${formatPointValue(payload.pointsDeducted)} puan kullanıcıdan düşüldü.`
          : "Seçili içerik kütüphaneden kaldırıldı.",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "İçerik silinemedi.";
      setFormError(message);
      toast({ title: "Silme başarısız", description: message, variant: "destructive" });
    } finally {
      setDeletingEntryId(null);
      setDeleteConfirmation(null);
    }
  };

  const deleteWork = async (work: CommunityLibraryWork) => {
    if (deletingWorkId) return;

    setDeleteConfirmation({ type: "work", work, step: 1 });
  };

  const performDeleteWork = async (work: CommunityLibraryWork) => {
    setDeletingWorkId(work.id);
    try {
      const res = await fetch(`/api/community/library/works/${encodeURIComponent(work.id)}`, {
        method: "DELETE",
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Eser silinemedi.");

      await onRefresh();
      if (selectedWork?.id === work.id) {
        setSelectedWork(null);
        setSelectedEntry(null);
      }
      toast({
        title: "Seri silindi",
        description: `${formatPointValue(payload.pointsDeducted)} puan kullanıcıdan düşüldü.`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Eser silinemedi.";
      setFormError(message);
      toast({ title: "Seri silinemedi", description: message, variant: "destructive" });
    } finally {
      setDeletingWorkId(null);
      setDeleteConfirmation(null);
    }
  };

  const confirmDeleteAction = () => {
    if (!deleteConfirmation) return;

    if (deleteConfirmation.step === 1 && (deleteConfirmation.type === "work" || deleteConfirmation.isLastEntryInWork)) {
      setDeleteConfirmation({ ...deleteConfirmation, step: 2 });
      return;
    }

    if (deleteConfirmation.type === "work") {
      void performDeleteWork(deleteConfirmation.work);
      return;
    }

    void performDeleteEntry(deleteConfirmation.entryId);
  };

  const renderDeleteConfirmation = () => {
    if (!deleteConfirmation) return null;

    const isDeleting =
      deleteConfirmation.type === "work"
        ? deletingWorkId === deleteConfirmation.work.id
        : deletingEntryId === deleteConfirmation.entryId;
    const isFinalStep = deleteConfirmation.step === 2 || (deleteConfirmation.type === "entry" && !deleteConfirmation.isLastEntryInWork);
    const title =
      deleteConfirmation.step === 2
        ? "Son onay"
        : deleteConfirmation.type === "work"
          ? "Seriyi sil"
          : deleteConfirmation.isLastEntryInWork
            ? "Son içeriği sil"
            : "İçeriği sil";
    const description =
      deleteConfirmation.type === "work"
        ? deleteConfirmation.step === 1
          ? `"${deleteConfirmation.work.title}" tamamen silinecek. İçindeki tüm sayfa ve bölümler kaldırılır. Seri/eser sahibinden 10 puan düşecek.`
          : "Bu işlem geri alınamaz ve 10 puan kaybı uygulanır."
        : deleteConfirmation.isLastEntryInWork
          ? deleteConfirmation.step === 1
            ? `Bu son ${deleteConfirmation.entryLabel} silinirse "${deleteConfirmation.work?.title || "eser"}" tamamen silinir. Seri/eser sahibinden 10 puan düşecek.`
            : "Bu işlem geri alınamaz ve 10 puan kaybı uygulanır."
          : `Bu ${deleteConfirmation.entryLabel} silinecek.`;

    return (
      <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !isDeleting && setDeleteConfirmation(null)}>
        <motion.div className="w-full max-w-md rounded-3xl border border-black/10 bg-white p-5 shadow-2xl ring-1 ring-black/5 dark:border-white/10 dark:bg-neutral-950 dark:ring-white/10" initial={{ opacity: 0, scale: 0.96, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98, y: 12 }} onClick={(event) => event.stopPropagation()}>
          <div className="mb-4 flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-700 ring-8 ring-red-50 dark:ring-red-500/5 dark:bg-red-500/15 dark:text-red-300">
              <AlertTriangle size={21} />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-black">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{description}</p>
            </div>
          </div>

          {(deleteConfirmation.type === "work" || deleteConfirmation.isLastEntryInWork) && (
            <div className="mb-4 rounded-2xl bg-red-50 p-3 text-sm text-red-800 dark:bg-red-500/10 dark:text-red-200">
              <p className="font-bold">Puan uyarısı</p>
              <p className="mt-1 text-xs leading-5">Bu silme işlemi kullanıcı puanından 10 puan düşürür.</p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" disabled={isDeleting} onClick={() => setDeleteConfirmation(null)} className="inline-flex h-10 items-center justify-center rounded-xl bg-black/5 px-4 text-sm font-bold text-neutral-700 hover:bg-black/10 disabled:opacity-50 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15">
              Vazgeç
            </button>
            <button type="button" disabled={isDeleting} onClick={confirmDeleteAction} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-wait disabled:opacity-60">
              {isDeleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              {isFinalStep ? "Sil" : "Devam Et"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  };

  const toggleFollowWork = async (work: CommunityLibraryWork) => {
    if (followingWorkId || !canFollowWork(work)) return;

    setFollowingWorkId(work.id);
    try {
      const res = await fetch(`/api/community/library/works/${encodeURIComponent(work.id)}/follow`, {
        method: work.isFollowing ? "DELETE" : "POST",
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Takip durumu güncellenemedi.");

      await onRefresh();
      toast({
        title: work.isFollowing ? "Takip bırakıldı" : "Seri takipte",
        description: work.isFollowing ? `"${work.title}" takip listesinden çıkarıldı.` : `"${work.title}" artık listende öne çıkacak.`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Takip durumu güncellenemedi.";
      setFormError(message);
      toast({ title: "Takip güncellenemedi", description: message, variant: "destructive" });
    } finally {
      setFollowingWorkId(null);
    }
  };

  const renderWorkCard = (work: CommunityLibraryWork) => {
    const sortedEntries = sortEntries(work.entries);
    const firstEntry = sortedEntries[0];
    const newEntries = sortedEntries.filter(isEntryNew);
    const latestNewEntry = newEntries[newEntries.length - 1];
    const hasNewEpisode = (work.category === "STORY" || work.category === "NOVEL") && !!latestNewEntry;
    const publishedCount = sortedEntries.filter(isEntryPublishedForDisplay).length;

    return (
      <article key={work.id} className={`flex min-h-[18rem] flex-col rounded-3xl border-2 bg-black/5 p-5 shadow-sm dark:bg-white/5 ${
        work.isFollowing
          ? "border-yellow-300/80 ring-2 ring-yellow-500/10 dark:border-yellow-400/30"
          : hasNewEpisode
            ? "border-emerald-300/70 ring-2 ring-emerald-500/10 dark:border-emerald-400/30"
            : "border-black/5 dark:border-white/5"
      }`}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              <CategoryIcon category={work.category} size={21} />
            </div>
            <div className="min-w-0">
              <div className="mb-1 flex flex-wrap gap-1.5">
                <span className="inline-flex rounded-full bg-black/5 px-2.5 py-1 text-[11px] font-bold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                  {libraryCategoryLabels[work.category]}
                </span>
                {work.isFollowing && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2.5 py-1 text-[11px] font-black text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300">
                    <Star size={12} className="fill-current" />
                    Takipte
                  </span>
                )}
                {hasNewEpisode && <NewBadge label="Yeni bölüm" />}
              </div>
              <h3 className="line-clamp-2 break-words text-lg font-black leading-snug">{work.title}</h3>
            </div>
          </div>
          <span className="shrink-0 rounded-xl bg-black/5 px-2.5 py-1 text-xs font-bold dark:bg-white/10">{work.entryCount}</span>
        </div>

        {hasNewEpisode && latestNewEntry && (
          <div className="mb-3 rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
            <p className="font-black">Yeni bölüm geldi</p>
            <p className="mt-1 line-clamp-1 text-xs">
              {latestNewEntry.season}. Sezon {latestNewEntry.episode}. Bölüm · {latestNewEntry.title}
            </p>
          </div>
        )}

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

          <div className="flex flex-col gap-2">
            {work.canEdit ? (
              <>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedWork(work);
                      setSelectedEntry(sortedEntries[0] || null);
                    }}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700"
                  >
                    <BookOpen size={16} />
                    Aç
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteWork(work)}
                    disabled={deletingWorkId === work.id}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-red-100 px-4 text-sm font-bold text-red-700 transition-colors hover:bg-red-200 disabled:cursor-wait disabled:opacity-60 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25"
                  >
                    {deletingWorkId === work.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    Sil
                  </button>
                </div>
                {canFollowWork(work) && (
                  <button
                    type="button"
                    onClick={() => toggleFollowWork(work)}
                    disabled={followingWorkId === work.id}
                    className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors disabled:cursor-wait disabled:opacity-60 ${
                      work.isFollowing
                        ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:hover:bg-yellow-500/25"
                        : "bg-black/5 text-neutral-700 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                    }`}
                  >
                    {followingWorkId === work.id ? <Loader2 size={16} className="animate-spin" /> : <Star size={16} className={work.isFollowing ? "fill-current" : ""} />}
                    {work.isFollowing ? "Takipte" : "Takip Et"}
                  </button>
                )}
              </>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                {canFollowWork(work) && (
                  <button
                    type="button"
                    onClick={() => toggleFollowWork(work)}
                    disabled={followingWorkId === work.id}
                    className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors disabled:cursor-wait disabled:opacity-60 ${
                      work.isFollowing
                        ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:hover:bg-yellow-500/25"
                        : "bg-black/5 text-neutral-700 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                    }`}
                  >
                    {followingWorkId === work.id ? <Loader2 size={16} className="animate-spin" /> : <Star size={16} className={work.isFollowing ? "fill-current" : ""} />}
                    {work.isFollowing ? "Takipte" : "Takip Et"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedWork(work);
                    setSelectedEntry(sortedEntries[0] || null);
                  }}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700"
                >
                  <BookOpen size={16} />
                  Aç
                </button>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  };

  const renderDetail = () => {
    if (!selectedWork) return null;
    const entries = sortEntries(selectedWork.entries);
    const currentIndex = Math.max(0, entries.findIndex((entry) => entry.id === selectedEntry?.id));
    const currentEntry = selectedEntry || entries[0] || null;
    const seasons = Array.from(new Set(entries.map((entry) => entry.season).filter(Boolean))) as number[];
    const currentSeasonEntries = currentEntry?.season ? entries.filter((entry) => entry.season === currentEntry.season) : [];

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
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex flex-wrap gap-2">
                  <span className="inline-flex rounded-full bg-black/5 px-3 py-1 text-xs font-bold dark:bg-white/10">{libraryCategoryLabels[selectedWork.category]}</span>
                  {selectedWork.isFollowing && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-3 py-1 text-xs font-black text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300">
                      <Star size={13} className="fill-current" />
                      Takipte
                    </span>
                  )}
                </div>
                <h2 className="break-words text-2xl font-black leading-tight">{selectedWork.title}</h2>
                <p className="mt-1 text-sm text-neutral-500">
                  {selectedWork.author.name || "İsimsiz yazar"} · {selectedWork.followerCount || 0} takipçi
                </p>
              </div>
              {canFollowWork(selectedWork) && (
                <button
                  type="button"
                  onClick={() => toggleFollowWork(selectedWork)}
                  disabled={followingWorkId === selectedWork.id}
                  className={`hidden h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors disabled:cursor-wait disabled:opacity-60 sm:inline-flex ${
                    selectedWork.isFollowing
                      ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:hover:bg-yellow-500/25"
                      : "bg-black/5 text-neutral-700 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                  }`}
                >
                  {followingWorkId === selectedWork.id ? <Loader2 size={16} className="animate-spin" /> : <Star size={16} className={selectedWork.isFollowing ? "fill-current" : ""} />}
                  {selectedWork.isFollowing ? "Takipte" : "Takip Et"}
                </button>
              )}
              {selectedWork.canEdit && (
                <button
                  type="button"
                  onClick={() => deleteWork(selectedWork)}
                  disabled={deletingWorkId === selectedWork.id}
                  className="hidden h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-red-100 px-4 text-sm font-bold text-red-700 transition-colors hover:bg-red-200 disabled:cursor-wait disabled:opacity-60 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25 sm:inline-flex"
                >
                  {deletingWorkId === selectedWork.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  {getWorkDeleteLabel(selectedWork.category)}
                </button>
              )}
            </div>
            {selectedWork.canEdit && (
              <button
                type="button"
                onClick={() => deleteWork(selectedWork)}
                disabled={deletingWorkId === selectedWork.id}
                className="mb-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-red-100 px-4 text-sm font-bold text-red-700 transition-colors hover:bg-red-200 disabled:cursor-wait disabled:opacity-60 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25 sm:hidden"
              >
                {deletingWorkId === selectedWork.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                {getWorkDeleteLabel(selectedWork.category)}
              </button>
            )}
            {canFollowWork(selectedWork) && (
              <button
                type="button"
                onClick={() => toggleFollowWork(selectedWork)}
                disabled={followingWorkId === selectedWork.id}
                className={`mb-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors disabled:cursor-wait disabled:opacity-60 sm:hidden ${
                  selectedWork.isFollowing
                    ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:hover:bg-yellow-500/25"
                    : "bg-black/5 text-neutral-700 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                }`}
              >
                {followingWorkId === selectedWork.id ? <Loader2 size={16} className="animate-spin" /> : <Star size={16} className={selectedWork.isFollowing ? "fill-current" : ""} />}
                {selectedWork.isFollowing ? "Takipte" : "Takip Et"}
              </button>
            )}

            {selectedWork.category === "POETRY" ? (
              <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
                <div className="rounded-3xl bg-black/5 p-3 dark:bg-white/5">
                  <div className="mb-3 flex items-center justify-between gap-2 px-1">
                    <p className="text-xs font-black text-neutral-500">Defter Sayfaları</p>
                    {selectedWork.isOwn && (
                      <button
                        type="button"
                        onClick={() => openAddPoetryPage(selectedWork)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        <Plus size={13} />
                        Yeni
                      </button>
                    )}
                  </div>

                  {entries.length > 0 ? (
                    <div className="grid gap-2">
                      {entries.map((entry, index) => (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => setSelectedEntry(entry)}
                          className={`rounded-xl p-3 text-left text-sm transition-colors ${
                            currentEntry?.id === entry.id ? "bg-blue-600 text-white" : "bg-white/70 hover:bg-white dark:bg-black/20 dark:hover:bg-black/30"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold">{entry.pageNumber || index + 1}. Sayfa</p>
                            <div className="flex shrink-0 flex-wrap justify-end gap-1">
                              {isEntryNew(entry) && <NewBadge />}
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${currentEntry?.id === entry.id ? "bg-white/20 text-white" : getEntryStatusClass(entry)}`}>
                                {getEntryStatusLabel(entry)}
                              </span>
                            </div>
                          </div>
                          <p className="mt-1 line-clamp-1 text-xs opacity-80">{entry.title}</p>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border-2 border-dashed border-black/10 p-4 text-sm text-neutral-500 dark:border-white/10">Bu defter henüz boş.</div>
                  )}
                </div>

                <div className="min-w-0 rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
                  <div className="mx-auto min-h-[28rem] max-w-2xl rounded-2xl bg-white p-6 text-neutral-950 shadow-inner dark:bg-neutral-100">
                    {currentEntry ? (
                      <>
                        <div className="mb-3 flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-neutral-500">
                          <span>Sayfa {currentEntry.pageNumber || currentIndex + 1}</span>
                          <span className="inline-flex items-center gap-1">
                            <Eye size={13} />
                            {currentEntry.views || 0}
                          </span>
                        </div>
                        <h3 className="text-center text-2xl font-black mb-6">{currentEntry.title}</h3>
                        <div data-color-mode="light" className="library-poetry-markdown mx-auto max-w-xl text-center text-base leading-8">
                          <MarkdownPreview source={getPoetryMarkdownSource(currentEntry.content)} style={{ background: "transparent", color: "inherit", padding: 0 }} />
                        </div>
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
                    {currentEntry && (
                      <button
                        type="button"
                        onClick={() => setFeedbackTarget({ title: currentEntry.title, content: currentEntry.content, categoryLabel: libraryCategoryLabels[selectedWork.category] })}
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition-all hover:scale-105 active:scale-95"
                      >
                        <Bot size={17} />
                        AI Geri Bildirimi
                        <Sparkles size={14} className="text-yellow-300" />
                      </button>
                    )}
                    <button type="button" disabled={currentIndex >= entries.length - 1} onClick={() => setSelectedEntry(entries[currentIndex + 1])} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/70 px-4 text-sm font-bold disabled:opacity-40 dark:bg-black/20">
                      Sonraki
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ) : selectedWork.category === "STORY" || selectedWork.category === "NOVEL" ? (
              <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
                <div className="rounded-3xl bg-black/5 p-3 dark:bg-white/5">
                  <div className="mb-3 flex items-center justify-between gap-2 px-1">
                    <p className="text-xs font-black text-neutral-500">Sezonlar ve Bölümler</p>
                    {selectedWork.isOwn && (
                      <button
                        type="button"
                        onClick={() => openAddEntryToWork(selectedWork, currentEntry)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        <Plus size={13} />
                        Yeni
                      </button>
                    )}
                  </div>

                  {seasons.length > 0 ? (
                    seasons.map((season) => (
                      <div key={season} className="mb-3">
                        <p className="mb-2 px-2 text-xs font-black text-neutral-500">{season}. Sezon</p>
                        <div className="grid gap-2">
                          {entries.filter((entry) => entry.season === season).map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => setSelectedEntry(entry)}
                              className={`rounded-xl p-3 text-left text-sm transition-colors ${
                                currentEntry?.id === entry.id ? "bg-blue-600 text-white" : "bg-white/70 hover:bg-white dark:bg-black/20 dark:hover:bg-black/30"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-bold">{entry.episode}. Bölüm</p>
                                <div className="flex shrink-0 flex-wrap justify-end gap-1">
                                  {isEntryNew(entry) && <NewBadge />}
                                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${currentEntry?.id === entry.id ? "bg-white/20 text-white" : getEntryStatusClass(entry)}`}>
                                    {getEntryStatusLabel(entry)}
                                  </span>
                                </div>
                              </div>
                              <p className="mt-1 line-clamp-1 text-xs opacity-80">{entry.title}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-2xl border-2 border-dashed border-black/10 p-4 text-sm text-neutral-500 dark:border-white/10">Henüz bölüm yok.</div>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="mb-3 rounded-2xl bg-black/5 p-3 dark:bg-white/5">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <label className="min-w-0">
                          <span className="sr-only">Sezon seç</span>
                          <select
                            value={currentEntry?.season || ""}
                            onChange={(event) => {
                              const nextSeason = Number(event.target.value);
                              setSelectedEntry(entries.find((entry) => entry.season === nextSeason) || null);
                            }}
                            className="h-10 rounded-xl border-2 border-black/5 bg-white/80 px-3 text-sm font-bold outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                          >
                            {seasons.map((season) => (
                              <option key={season} value={season}>
                                {season}. Sezon
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="min-w-0">
                          <span className="sr-only">Bölüm seç</span>
                          <select
                            value={currentEntry?.id || ""}
                            onChange={(event) => setSelectedEntry(entries.find((entry) => entry.id === event.target.value) || null)}
                            className="h-10 max-w-full rounded-xl border-2 border-black/5 bg-white/80 px-3 text-sm font-bold outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                          >
                            {currentSeasonEntries.map((entry) => (
                              <option key={entry.id} value={entry.id}>
                                {entry.episode}. Bölüm - {entry.title}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={currentIndex <= 0}
                          onClick={() => setSelectedEntry(entries[currentIndex - 1])}
                          className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/80 px-3 text-sm font-bold disabled:opacity-40 dark:bg-black/20"
                        >
                          <ChevronLeft size={16} />
                          Önceki
                        </button>
                        <span className="text-xs font-bold text-neutral-500">
                          {entries.length ? `${currentIndex + 1}/${entries.length}` : "0/0"}
                        </span>
                        <button
                          type="button"
                          disabled={currentIndex >= entries.length - 1}
                          onClick={() => setSelectedEntry(entries[currentIndex + 1])}
                          className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/80 px-3 text-sm font-bold disabled:opacity-40 dark:bg-black/20"
                        >
                          Sonraki
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <EntryReader
                    entry={currentEntry}
                    episodeLabel={currentEntry ? `${currentEntry.season || 1}. Sezon ${currentEntry.episode || currentIndex + 1}. Bölüm` : undefined}
                    onEdit={currentEntry?.canEdit ? () => currentEntry && openEditModal(selectedWork, currentEntry) : undefined}
                    onDelete={currentEntry?.canEdit ? () => currentEntry && deleteEntry(currentEntry.id) : undefined}
                    deleting={deletingEntryId === currentEntry?.id}
                    onGetFeedback={currentEntry?.canEdit ? () => setFeedbackTarget({ title: currentEntry.title, content: currentEntry.content, categoryLabel: libraryCategoryLabels[selectedWork.category] }) : undefined}
                  />
                </div>
              </div>
            ) : (
              <EntryReader
                entry={currentEntry}
                onEdit={currentEntry?.canEdit ? () => currentEntry && openEditModal(selectedWork, currentEntry) : undefined}
                onDelete={currentEntry?.canEdit ? () => currentEntry && deleteEntry(currentEntry.id) : undefined}
                deleting={deletingEntryId === currentEntry?.id}
                onGetFeedback={currentEntry?.canEdit ? () => setFeedbackTarget({ title: currentEntry.title, content: currentEntry.content, categoryLabel: libraryCategoryLabels[selectedWork.category] }) : undefined}
              />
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
    <div className="flex flex-col gap-6 w-full">
      {/* 1. Kütüphane Başlığı (Üstte, Kart Dışında) */}
      <div className="w-full flex items-start justify-between px-1">
        <div>
          <h1 className="text-4xl font-bold">Topluluk Kütüphanesi</h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Üyelerin şiir defterleri, sezonlu hikayeleri, romanları ve yazıları.</p>
        </div>
        <div>
          <button type="button" onClick={openCreateModal} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition-all hover:scale-105 active:scale-95 hover:bg-blue-700 whitespace-nowrap">
            <Plus size={17} />
            İçerik Ekle
          </button>
        </div>
      </div>

      {/* 2. Arama & Filtreleme Kısmı (Ayrı Bir Kart) */}
      <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex flex-col md:flex-row gap-3 flex-1 min-w-0">
            <div className="flex dark:bg-white/5 bg-black/5 p-2 items-center rounded-xl w-full px-3 py-2 pl-10 relative">
              <Search className="w-4 h-4 absolute left-3 text-neutral-400" />
              <input
                type="text"
                placeholder="Başlık, yazar, açıklama veya içerikte ara..."
                className="w-full focus:outline-none bg-transparent transition-all rounded-xl dark:text-white text-neutral-900 text-sm"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                onKeyDown={handleKeyPress}
                disabled={loading}
              />
            </div>
            <button
              type="button"
              onClick={handleSearch}
              disabled={loading}
              className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 font-medium rounded-xl flex items-center justify-center gap-2 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              Gönder
            </button>
            {activeSearch && (
              <button
                type="button"
                onClick={clearSearch}
                disabled={loading}
                className="px-4 py-2 text-sm dark:bg-white/5 bg-black/5 font-medium dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                Temizle
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((current) => !current)}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all whitespace-nowrap hover:scale-105 active:scale-95 active:rounded-3xl ${
              filtersOpen || activeFilterCount > 0
                ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                : "dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10"
            }`}
          >
            <SlidersHorizontal size={17} />
            Filtreler
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] text-white dark:bg-blue-500">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        <AnimatePresence initial={false}>
          {filtersOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <label>
                  <span className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase text-neutral-500">
                    <Filter size={13} />
                    Kategori
                  </span>
                  <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as LibraryCategory | "all")} className="h-11 w-full rounded-xl border-2 dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 px-3 text-sm font-bold outline-none focus:border-blue-500/50 transition-all">
                    <option value="all" className="dark:bg-neutral-900 bg-white dark:text-neutral-300 text-neutral-700">Tüm kategoriler</option>
                    {categories.map((category) => <option key={category} value={category} className="dark:bg-neutral-900 bg-white dark:text-neutral-300 text-neutral-700">{libraryCategoryLabels[category]}</option>)}
                  </select>
                </label>

                <label>
                  <span className="mb-2 block text-xs font-black uppercase text-neutral-500">Yayın Durumu</span>
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as LibraryStatusFilter)} className="h-11 w-full rounded-xl border-2 dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 px-3 text-sm font-bold outline-none focus:border-blue-500/50 transition-all">
                    {(Object.keys(statusFilterLabels) as LibraryStatusFilter[]).map((status) => <option key={status} value={status} className="dark:bg-neutral-900 bg-white dark:text-neutral-300 text-neutral-700">{statusFilterLabels[status]}</option>)}
                  </select>
                </label>

                <label>
                  <span className="mb-2 block text-xs font-black uppercase text-neutral-500">Kapsam</span>
                  <select value={ownershipFilter} onChange={(event) => setOwnershipFilter(event.target.value as LibraryOwnershipFilter)} className="h-11 w-full rounded-xl border-2 dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 px-3 text-sm font-bold outline-none focus:border-blue-500/50 transition-all">
                    {(Object.keys(ownershipFilterLabels) as LibraryOwnershipFilter[]).map((filter) => <option key={filter} value={filter} className="dark:bg-neutral-900 bg-white dark:text-neutral-300 text-neutral-700">{ownershipFilterLabels[filter]}</option>)}
                  </select>
                </label>

                <label>
                  <span className="mb-2 block text-xs font-black uppercase text-neutral-500">Sıralama</span>
                  <select value={sortFilter} onChange={(event) => setSortFilter(event.target.value as LibrarySortFilter)} className="h-11 w-full rounded-xl border-2 dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700 px-3 text-sm font-bold outline-none focus:border-blue-500/50 transition-all">
                    {(Object.keys(sortFilterLabels) as LibrarySortFilter[]).map((filter) => <option key={filter} value={filter} className="dark:bg-neutral-900 bg-white dark:text-neutral-300 text-neutral-700">{sortFilterLabels[filter]}</option>)}
                  </select>
                </label>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {(activeSearch || activeFilterCount > 0) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-neutral-500">Aktif filtreler:</span>
            {activeSearch && <FilterChip label={`Arama: ${activeSearch}`} onClear={clearSearch} />}
            {categoryFilter !== "all" && <FilterChip label={libraryCategoryLabels[categoryFilter]} onClear={() => setCategoryFilter("all")} />}
            {statusFilter !== "all" && <FilterChip label={statusFilterLabels[statusFilter]} onClear={() => setStatusFilter("all")} />}
            {ownershipFilter !== "all" && <FilterChip label={ownershipFilterLabels[ownershipFilter]} onClear={() => setOwnershipFilter("all")} />}
            {sortFilter !== "updated-desc" && <FilterChip label={sortFilterLabels[sortFilter]} onClear={() => setSortFilter("updated-desc")} />}
            <button type="button" onClick={resetLibraryFilters} className="rounded-full bg-black/5 px-3 py-1.5 text-xs font-bold text-neutral-600 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-300 dark:hover:bg-white/15">
              Temizle
            </button>
          </div>
        )}
      </div>

      {/* 3. Eserlerin Listelendiği Alan */}
      <div className="w-full px-1">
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
            <p className="mt-1 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">İlk şiiri, hikayeyi veya denemeyi ekleyerek topluluk rafını başlatabilirsin.</p>
          </div>
        )}
      </div>

      <AnimatePresence>{selectedWork && renderDetail()}</AnimatePresence>
      {typeof document !== "undefined" &&
        createPortal(<AnimatePresence>{deleteConfirmation && renderDeleteConfirmation()}</AnimatePresence>, document.body)}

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

                  {form.category === "POETRY" && !editingEntry && selectedPoetryWork && (
                    <div className="sm:col-span-2 rounded-2xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/10 dark:bg-black/20">
                      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-black">Şiir defterindeki sayfalar</p>
                          <p className="mt-1 text-xs text-neutral-500">Var olan sayfayı düzenlemek için seç; yeni kayıt deftere ayrı sayfa olarak eklenir.</p>
                        </div>
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                          Sonraki: {(sortEntries(selectedPoetryWork.entries).at(-1)?.pageNumber || selectedPoetryWork.entries.length || 0) + 1}. sayfa
                        </span>
                      </div>

                      {sortEntries(selectedPoetryWork.entries).length > 0 ? (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {sortEntries(selectedPoetryWork.entries).map((entry, index) => (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => openEditModal(selectedPoetryWork, entry)}
                              className="rounded-xl bg-white/70 p-3 text-left text-sm transition-colors hover:bg-white dark:bg-white/5 dark:hover:bg-white/10"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-bold">{entry.pageNumber || index + 1}. Sayfa</p>
                                <Pencil size={14} className="text-blue-500" />
                              </div>
                              <p className="mt-1 line-clamp-1 text-xs text-neutral-500">{entry.title}</p>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border-2 border-dashed border-black/10 p-4 text-sm text-neutral-500 dark:border-white/10">
                          Bu defterde henüz sayfa yok.
                        </div>
                      )}
                    </div>
                  )}

                  {(form.category === "STORY" || form.category === "NOVEL") && !editingEntry && ownWorksForCategory.length > 0 && (
                    <label>
                      <span className="mb-2 block text-sm font-bold">Seri</span>
                      <select
                        value={form.workId}
                        onChange={(event) => {
                          const workId = event.target.value;
                          const selected = ownWorksForCategory.find((work) => work.id === workId);
                          const nextEpisode = getNextEpisodeForWork(selected);

                          setForm((current) => ({
                            ...current,
                            workId,
                            workTitle: selected?.title || "",
                            season: workId === "new" ? "1" : nextEpisode.season,
                            episode: workId === "new" ? "1" : nextEpisode.episode,
                          }));
                        }}
                        className="h-11 w-full rounded-xl border-2 border-black/5 bg-black/5 px-3 text-sm outline-none focus:border-blue-500/50 dark:border-white/10 dark:bg-black/20"
                      >
                        <option value="new">Yeni seri oluştur</option>
                        {ownWorksForCategory.map((work) => <option key={work.id} value={work.id}>{work.title}</option>)}
                      </select>
                    </label>
                  )}

                  {(form.category === "STORY" || form.category === "NOVEL") && !editingEntry && selectedFormWork && (
                    <div className="sm:col-span-2 rounded-2xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/10 dark:bg-black/20">
                      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-black">Bu serinin bölümleri</p>
                          <p className="mt-1 text-xs text-neutral-500">Var olan bölümü düzenlemek için seç; yeni kayıt ayrı bölüm sayfası olarak eklenir.</p>
                        </div>
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                          Sonraki: {form.season}. sezon {form.episode}. bölüm
                        </span>
                      </div>

                      {sortEntries(selectedFormWork.entries).length > 0 ? (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {sortEntries(selectedFormWork.entries).map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => openEditModal(selectedFormWork, entry)}
                              className="rounded-xl bg-white/70 p-3 text-left text-sm transition-colors hover:bg-white dark:bg-white/5 dark:hover:bg-white/10"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-bold">
                                  {entry.season}. Sezon {entry.episode}. Bölüm
                                </p>
                                <Pencil size={14} className="text-blue-500" />
                              </div>
                              <p className="mt-1 line-clamp-1 text-xs text-neutral-500">{entry.title}</p>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border-2 border-dashed border-black/10 p-4 text-sm text-neutral-500 dark:border-white/10">
                          Bu seride henüz bölüm yok.
                        </div>
                      )}
                    </div>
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
                    <div data-color-mode="auto" className="overflow-hidden rounded-xl border-2 border-black/5 bg-white dark:border-white/10 dark:bg-black/20">
                      <MDEditor
                        value={form.content}
                        onChange={(value) => setForm((current) => ({ ...current, content: value || "" }))}
                        height={360}
                        preview="live"
                        hideToolbar={false}
                        enableScroll={true}
                        textareaProps={{
                          placeholder: form.category === "POETRY" ? "Şiirini markdown ile yaz..." : "İçeriğini markdown ile yaz...",
                        }}
                      />
                    </div>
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

      {feedbackTarget && (
        <LibraryFeedbackModal
          isOpen={!!feedbackTarget}
          onClose={() => setFeedbackTarget(null)}
          title={feedbackTarget.title}
          content={feedbackTarget.content}
          categoryLabel={feedbackTarget.categoryLabel}
        />
      )}

      <style jsx global>{`
        .library-markdown .wmde-markdown,
        .library-poetry-markdown .wmde-markdown {
          background: transparent !important;
          color: inherit !important;
          font-family: inherit !important;
        }

        .library-markdown .wmde-markdown {
          --color-fg-default: rgb(38 38 38);
          --color-fg-muted: rgb(82 82 82);
          --color-canvas-default: transparent;
          --color-canvas-subtle: rgba(0, 0, 0, 0.04);
          --color-border-default: rgba(0, 0, 0, 0.12);
          --color-accent-fg: rgb(37 99 235);
        }

        .dark .library-markdown .wmde-markdown {
          --color-fg-default: rgb(229 229 229);
          --color-fg-muted: rgb(163 163 163);
          --color-canvas-subtle: rgba(255, 255, 255, 0.08);
          --color-border-default: rgba(255, 255, 255, 0.14);
          --color-accent-fg: rgb(147 197 253);
        }

        .library-poetry-markdown .wmde-markdown {
          --color-fg-default: rgb(23 23 23);
          --color-fg-muted: rgb(82 82 82);
          --color-canvas-default: transparent;
          --color-canvas-subtle: rgba(0, 0, 0, 0.04);
          --color-border-default: rgba(0, 0, 0, 0.12);
          --color-accent-fg: rgb(29 78 216);
        }

        .library-markdown .wmde-markdown p,
        .library-poetry-markdown .wmde-markdown p {
          color: inherit !important;
          line-height: 1.9;
        }

        .library-poetry-markdown .wmde-markdown p {
          margin: 0.35rem 0;
        }

        .library-markdown .wmde-markdown h1,
        .library-markdown .wmde-markdown h2,
        .library-markdown .wmde-markdown h3,
        .library-markdown .wmde-markdown h4,
        .library-poetry-markdown .wmde-markdown h1,
        .library-poetry-markdown .wmde-markdown h2,
        .library-poetry-markdown .wmde-markdown h3,
        .library-poetry-markdown .wmde-markdown h4 {
          color: inherit !important;
          border-bottom-color: rgba(128, 128, 128, 0.22) !important;
        }

        .library-markdown .wmde-markdown a,
        .library-poetry-markdown .wmde-markdown a {
          color: var(--color-accent-fg) !important;
          font-weight: 700;
        }

        .library-markdown .wmde-markdown blockquote,
        .library-poetry-markdown .wmde-markdown blockquote {
          color: var(--color-fg-muted) !important;
          border-left-color: var(--color-border-default) !important;
          background: var(--color-canvas-subtle);
          border-radius: 0.75rem;
          padding: 0.75rem 1rem;
        }

        .library-markdown .wmde-markdown code,
        .library-poetry-markdown .wmde-markdown code {
          color: inherit !important;
          background: var(--color-canvas-subtle) !important;
        }

        .library-markdown .wmde-markdown pre,
        .library-poetry-markdown .wmde-markdown pre {
          background: var(--color-canvas-subtle) !important;
          border: 1px solid var(--color-border-default);
        }

        .library-markdown .wmde-markdown table tr,
        .library-poetry-markdown .wmde-markdown table tr {
          background: transparent !important;
          border-color: var(--color-border-default) !important;
        }

        .library-markdown .wmde-markdown table th,
        .library-markdown .wmde-markdown table td,
        .library-poetry-markdown .wmde-markdown table th,
        .library-poetry-markdown .wmde-markdown table td {
          border-color: var(--color-border-default) !important;
        }
      `}</style>
    </div>
  );
}

function EntryReader({
  entry,
  episodeLabel,
  onEdit,
  onDelete,
  deleting,
  onGetFeedback,
}: {
  entry: CommunityLibraryEntry | null;
  episodeLabel?: string;
  onEdit?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
  onGetFeedback?: () => void;
}) {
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
        {episodeLabel && <span className="rounded-full bg-black/5 px-3 py-1 text-xs font-bold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">{episodeLabel}</span>}
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${getEntryStatusClass(entry)}`}>{getEntryStatusLabel(entry)}</span>
        {isEntryNew(entry) && <NewBadge />}
        <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500">
          <Calendar size={13} />
          {formatDate(entry.publishedAt || entry.createdAt, true)}
        </span>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500">
          <Eye size={13} />
          {entry.views || 0}
        </span>
      </div>
      <h3 className="break-words text-2xl font-black leading-tight">{entry.title}</h3>
      {entry.description && <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{entry.description}</p>}
      <div className="mt-4 flex min-w-0 items-center gap-2 text-xs text-neutral-500">
        <Avatar user={entry.author} />
        <span className="truncate">{entry.author.name || "İsimsiz yazar"}</span>
      </div>
      <div data-color-mode="auto" className="library-markdown mt-6 text-sm leading-7 text-neutral-800 dark:text-neutral-200">
        <MarkdownPreview source={entry.content} style={{ background: "transparent", color: "inherit", padding: 0 }} />
      </div>
      {entry.fileUrl && (
        <Link href={entry.fileUrl} target="_blank" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-100 px-4 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-200 dark:bg-blue-500/15 dark:text-blue-300">
          <FileText size={16} />
          {entry.fileName || "Dosyayı aç"}
          {entry.fileSize ? <span className="text-xs opacity-70">({formatFileSize(entry.fileSize)})</span> : null}
        </Link>
      )}
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-black/5 pt-4 dark:border-white/5">
        {onGetFeedback ? (
          <button
            type="button"
            onClick={onGetFeedback}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] hover:from-blue-700 hover:to-indigo-700"
          >
            <Bot size={17} />
            <span>AI Geri Bildirimi Al</span>
            <Sparkles size={14} className="text-yellow-300" />
          </button>
        ) : <div />}
        {(onEdit || onDelete) && (
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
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
      </div>
    </article>
  );
}
