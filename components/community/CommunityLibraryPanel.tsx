"use client";

import { islandConfirm } from "@/lib/island";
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
import { LiteraryReaderModal } from "@/components/library/LiteraryReaderModal";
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
    <div className={`${className} flex shrink-0 items-center justify-center overflow-hidden bg-neutral-900 text-xs font-semibold text-white dark:bg-white dark:text-neutral-900`}>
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
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${newBadgeClass}`}>{label}</span>;
}

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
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
      <div className="rounded-[24px] p-5 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
          <Library size={18} className="text-blue-500" />
          Kütüphane Özeti
        </h2>
        <div className="grid gap-2 text-sm">
          <div className="flex items-center justify-between rounded-xl bg-black/[0.03] p-3 dark:bg-white/[0.04]">
            <span className="text-neutral-500">Eser</span>
            <span className="font-semibold">{loading ? "..." : works.length}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-black/[0.03] p-3 dark:bg-white/[0.04]">
            <span className="text-neutral-500">İçerik</span>
            <span className="font-semibold">{loading ? "..." : entries.length}</span>
          </div>
        </div>
      </div>

      <div className="rounded-[24px] p-5 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
          <Sparkles size={18} className="text-blue-500" />
          Son Yayınlar
        </h2>
        {latest.length > 0 ? (
          <div className="flex flex-col gap-2">
            {latest.map(({ work, entry }) => {
              const content = (
                <>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${getEntryStatusClass(entry)}`}>{getEntryStatusLabel(entry)}</span>
                    {isEntryNew(entry) && <NewBadge />}
                  </div>
                  <p className="line-clamp-2 text-sm font-semibold">{entry.title}</p>
                  <p className="mt-1 text-xs text-neutral-500">{libraryCategoryLabels[work.category]} · {work.author.name || "İsimsiz"}</p>
                </>
              );

              return onOpenWork ? (
                <button key={entry.id} type="button" onClick={() => onOpenWork(work)} className="rounded-2xl bg-black/[0.03] p-3 text-left transition-colors hover:bg-black/[0.06] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]">
                  {content}
                </button>
              ) : (
                <div key={entry.id} className="rounded-2xl bg-black/[0.03] p-3 text-left dark:bg-white/[0.04]">
                  {content}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-black/10 p-4 text-sm dark:border-white/10">
            <p className="font-semibold">Henüz yayın yok</p>
            <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Üyeler içerik ekledikçe burada görünür.</p>
          </div>
        )}
      </div>

      <div className="rounded-[24px] p-5 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
          <BookOpen size={18} className="text-blue-500" />
          Kategoriler
        </h2>
        <div className="flex flex-col gap-2">
          {categories.map((category) => (
            <div key={category} className="flex items-center justify-between rounded-xl bg-black/[0.03] p-3 text-sm dark:bg-white/[0.04]">
              <span>{libraryCategoryLabels[category]}</span>
              <span className="font-semibold">{works.filter((work) => work.category === category).length}</span>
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

    const ok = await islandConfirm({
      title: isLastEntryInWork ? "Son içeriği sil" : "İçeriği sil",
      description: isLastEntryInWork
        ? `Bu son ${entryLabel} silinirse "${workForEntry?.title || "eser"}" tamamen silinir. Eser sahibinden 10 puan düşer.`
        : `Bu ${entryLabel} silinecek.`,
      confirmLabel: isLastEntryInWork ? "Devam et" : "Sil",
      destructive: true,
    });
    if (!ok) return;
    if (isLastEntryInWork) {
      const sure = await islandConfirm({
        title: "Son onay",
        description: "Bu işlem geri alınamaz ve 10 puan kaybı uygulanır.",
        confirmLabel: "Sil",
        destructive: true,
      });
      if (!sure) return;
    }
    void performDeleteEntry(entryId);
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
    }
  };

  const deleteWork = async (work: CommunityLibraryWork) => {
    if (deletingWorkId) return;

    const ok = await islandConfirm({
      title: "Seriyi sil",
      description: `"${work.title}" tamamen silinecek. İçindeki tüm sayfa ve bölümler kaldırılır; eser sahibinden 10 puan düşer.`,
      confirmLabel: "Devam et",
      destructive: true,
    });
    if (!ok) return;
    const sure = await islandConfirm({
      title: "Son onay",
      description: "Bu işlem geri alınamaz ve 10 puan kaybı uygulanır.",
      confirmLabel: "Sil",
      destructive: true,
    });
    if (!sure) return;
    void performDeleteWork(work);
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
    }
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
      <article
        key={work.id}
        className={`group flex min-h-[17rem] flex-col justify-between rounded-[24px] border bg-white p-5 transition-shadow hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] dark:bg-white/[0.03] ${
          work.isFollowing
            ? "border-amber-400/50 dark:border-amber-400/30"
            : hasNewEpisode
            ? "border-[#30d158]/40"
            : "border-black/[0.06] dark:border-white/[0.07]"
        }`}
      >
        <div>
          {/* Card Top: Category, Badges, Entry Count */}
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-black/[0.04] text-neutral-700 dark:bg-white/[0.07] dark:text-neutral-200">
                <CategoryIcon category={work.category} size={19} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-medium text-neutral-500">
                    {libraryCategoryLabels[work.category]}
                  </span>
                  {work.isFollowing && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2.5 py-0.5 text-[11px] font-semibold text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300">
                      <Star size={11} className="fill-current" />
                      Takipte
                    </span>
                  )}
                  {hasNewEpisode && <NewBadge label="Yeni bölüm" />}
                </div>
              </div>
            </div>
            <span className="shrink-0 text-[12px] tabular-nums text-neutral-400">
              {work.entryCount} {work.category === "POETRY" ? "sayfa" : "bölüm"}
            </span>
          </div>

          {/* Work Title */}
          <h3 className="line-clamp-2 break-words text-[18px] font-semibold leading-snug tracking-[-0.02em] text-neutral-900 dark:text-white">
            {work.title}
          </h3>

          {/* New episode callout */}
          {hasNewEpisode && latestNewEntry && (
            <div className="mt-2.5 rounded-xl bg-emerald-50 p-2.5 text-xs text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
              <p className="font-semibold">Yeni Bölüm: {latestNewEntry.season}. Sezon {latestNewEntry.episode}. Bölüm</p>
              <p className="mt-0.5 line-clamp-1 opacity-85">{latestNewEntry.title}</p>
            </div>
          )}

          {/* Description Preview */}
          <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-neutral-500 dark:text-neutral-400">
            {work.category === "POETRY"
              ? getVisiblePreview(firstEntry) || "Bu defter henüz ilk şiirini bekliyor."
              : work.description || firstEntry?.description || getVisiblePreview(firstEntry) || categoryHints[work.category]}
          </p>

          {work.category === "REVIEW" && work.reviewedSubject && (
            <div className="mt-2.5 rounded-xl bg-black/[0.03] p-2.5 text-[12.5px] dark:bg-white/[0.04]">
              <span className="font-semibold text-neutral-500">İncelenen: </span>
              <span className="font-semibold">{work.reviewedSubject}</span>
            </div>
          )}
        </div>

        {/* Card Bottom: Author & Action Buttons */}
        <div className="mt-4 border-t border-black/[0.06] pt-3 dark:border-white/[0.07]">
          <div className="mb-3 flex items-center justify-between gap-2 text-xs text-neutral-500">
            <div className="flex min-w-0 items-center gap-2">
              <Avatar user={work.author} className="size-7 rounded-full text-[10px]" />
              <span className="truncate font-medium">{work.author.name || "İsimsiz yazar"}</span>
            </div>
            <span className="shrink-0">{publishedCount} yayında</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedWork(work);
                setSelectedEntry(sortedEntries[0] || null);
              }}
              className="press inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-neutral-900 px-4 text-[14px] font-medium text-white transition-colors hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              <BookOpen size={16} />
              <span>Oku</span>
            </button>

            {canFollowWork(work) && (
              <button
                type="button"
                onClick={() => toggleFollowWork(work)}
                disabled={followingWorkId === work.id}
                aria-label={work.isFollowing ? "Takibi Bırak" : "Takip Et"}
                className={`press inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-50 ${
                  work.isFollowing
                    ? "bg-amber-400/15 text-amber-600 dark:text-amber-300"
                    : "bg-black/[0.04] text-neutral-600 hover:bg-black/[0.08] dark:bg-white/[0.07] dark:text-neutral-300 dark:hover:bg-white/[0.12]"
                }`}
                title={work.isFollowing ? "Takibi Bırak" : "Takip Et"}
              >
                {followingWorkId === work.id ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Star size={16} className={work.isFollowing ? "fill-current text-yellow-500" : ""} />
                )}
              </button>
            )}

            {work.canEdit && (
              <button
                type="button"
                onClick={() => deleteWork(work)}
                disabled={deletingWorkId === work.id}
                aria-label="Sil"
                className="press inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-neutral-500 transition-colors hover:bg-red-500/10 hover:text-red-600 disabled:opacity-50 dark:bg-white/[0.07] dark:hover:text-red-400"
                title="Sil"
              >
                {deletingWorkId === work.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Başlık */}
      <div className="flex items-end justify-between gap-4 px-1">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">Topluluk</p>
          <h1 className="mt-1 text-4xl font-semibold tracking-[-0.04em] sm:text-[44px]">Kütüphane</h1>
          <p className="mt-1 text-[15px] text-neutral-500 dark:text-neutral-400">Şiir defterleri, sezonlu hikâyeler, romanlar ve denemeler.</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="press inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900"
        >
          <Plus className="size-4" /> Ekle
        </button>
      </div>

      {/* Kategoriler */}
      <div className="no-scrollbar -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
        <div className="inline-flex rounded-[14px] bg-black/[0.04] p-1 dark:bg-white/[0.06]">
          {(["all", ...categories] as const).map((catKey) => {
            const isSelected = categoryFilter === catKey;
            const count = catKey === "all" ? works.length : works.filter((w) => w.category === catKey).length;
            return (
              <button
                key={catKey}
                type="button"
                onClick={() => setCategoryFilter(catKey === "all" || isSelected ? "all" : catKey)}
                className={`relative flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-3.5 text-[13.5px] font-medium transition-colors ${
                  isSelected ? "text-neutral-900 dark:text-white" : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                }`}
              >
                {isSelected && (
                  <motion.span layoutId="libraryCategory" transition={{ type: "spring", stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-[10px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-white/[0.14]" />
                )}
                <span className="relative flex items-center gap-1.5">
                  {catKey === "all" ? <Library size={15} /> : <CategoryIcon category={catKey} size={15} />}
                  {catKey === "all" ? "Tümü" : libraryCategoryLabels[catKey]}
                  {count > 0 && <span className="text-[12px] tabular-nums text-neutral-400">{count}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Arama ve filtreler */}
      <div>
        <div className="flex gap-2">
          <label className="flex h-11 min-w-0 flex-1 items-center rounded-[16px] bg-black/[0.04] px-3.5 dark:bg-white/[0.06]">
            <Search className="size-[17px] shrink-0 text-neutral-400" />
            <input
              type="text"
              placeholder="Eser, yazar veya içerik ara"
              className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[15px] outline-none placeholder:text-neutral-400"
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setActiveSearch(event.target.value);
              }}
              disabled={loading}
            />
            {searchTerm && (
              <button type="button" onClick={clearSearch} className="flex size-6 items-center justify-center rounded-full bg-black/[0.08] text-neutral-500 dark:bg-white/[0.12]" aria-label="Aramayı temizle">
                <X className="size-3.5" />
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={() => setFiltersOpen((current) => !current)}
            aria-label="Filtreler"
            className={`press relative inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[16px] px-3.5 text-[14px] font-medium transition-colors sm:px-4 ${
              filtersOpen || activeFilterCount > 0
                ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                : "bg-black/[0.04] text-neutral-700 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-300"
            }`}
          >
            <SlidersHorizontal size={17} />
            <span className="hidden sm:inline">Filtreler</span>
            {activeFilterCount > 0 && <span className="rounded-full bg-blue-600 px-1.5 text-[11px] text-white">{activeFilterCount}</span>}
          </button>
        </div>

        {/* Filter Drawer */}
        <AnimatePresence initial={false}>
          {filtersOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-2 grid gap-3 rounded-[20px] p-4 sm:grid-cols-2 lg:grid-cols-3 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
                <label>
                  <span className="mb-1.5 block text-[12px] font-medium text-neutral-500">Yayın Durumu</span>
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as LibraryStatusFilter)}
                    className="h-11 w-full rounded-xl bg-black/[0.04] px-3 text-[14px] outline-none focus:ring-2 focus:ring-blue-500/30 dark:bg-white/[0.06]"
                  >
                    {(Object.keys(statusFilterLabels) as LibraryStatusFilter[]).map((status) => (
                      <option key={status} value={status}>
                        {statusFilterLabels[status]}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span className="mb-1.5 block text-[12px] font-medium text-neutral-500">Kapsam</span>
                  <select
                    value={ownershipFilter}
                    onChange={(event) => setOwnershipFilter(event.target.value as LibraryOwnershipFilter)}
                    className="h-11 w-full rounded-xl bg-black/[0.04] px-3 text-[14px] outline-none focus:ring-2 focus:ring-blue-500/30 dark:bg-white/[0.06]"
                  >
                    {(Object.keys(ownershipFilterLabels) as LibraryOwnershipFilter[]).map((filter) => (
                      <option key={filter} value={filter}>
                        {ownershipFilterLabels[filter]}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span className="mb-1.5 block text-[12px] font-medium text-neutral-500">Sıralama</span>
                  <select
                    value={sortFilter}
                    onChange={(event) => setSortFilter(event.target.value as LibrarySortFilter)}
                    className="h-11 w-full rounded-xl bg-black/[0.04] px-3 text-[14px] outline-none focus:ring-2 focus:ring-blue-500/30 dark:bg-white/[0.06]"
                  >
                    {(Object.keys(sortFilterLabels) as LibrarySortFilter[]).map((filter) => (
                      <option key={filter} value={filter}>
                        {sortFilterLabels[filter]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Filter Badges */}
        {(activeSearch || activeFilterCount > 0) && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {activeSearch && <FilterChip label={`Arama: ${activeSearch}`} onClear={clearSearch} />}
            {categoryFilter !== "all" && <FilterChip label={libraryCategoryLabels[categoryFilter]} onClear={() => setCategoryFilter("all")} />}
            {statusFilter !== "all" && <FilterChip label={statusFilterLabels[statusFilter]} onClear={() => setStatusFilter("all")} />}
            {ownershipFilter !== "all" && <FilterChip label={ownershipFilterLabels[ownershipFilter]} onClear={() => setOwnershipFilter("all")} />}
            {sortFilter !== "updated-desc" && <FilterChip label={sortFilterLabels[sortFilter]} onClear={() => setSortFilter("updated-desc")} />}
            <button
              type="button"
              onClick={resetLibraryFilters}
              className="px-2 py-1 text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Temizle
            </button>
          </div>
        )}
      </div>

      {/* 4. Eserlerin Listelendiği Alan */}
      <div className="w-full">
        {error && (
          <div className="mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div key={item} className="h-64 animate-pulse rounded-[24px] bg-black/[0.04] dark:bg-white/[0.05]" />
            ))}
          </div>
        ) : filteredWorks.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">{filteredWorks.map(renderWorkCard)}</div>
        ) : (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-[24px] p-8 text-center border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
            <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
              <Library size={30} />
            </div>
            <p className="font-semibold text-base text-neutral-800 dark:text-neutral-200">Kütüphane henüz boş</p>
            <p className="mt-1 max-w-sm text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
              İlk şiiri, hikayeyi veya denemeyi ekleyerek topluluk rafını başlatabilirsin.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="press mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900"
            >
              <Plus size={16} />
              <span>İlk İçeriği Ekle</span>
            </button>
          </div>
        )}
      </div>

      {/* 5. Literary Reader Modal Component */}
      <LiteraryReaderModal
        isOpen={!!selectedWork}
        onClose={() => {
          setSelectedWork(null);
          setSelectedEntry(null);
        }}
        work={
          selectedWork
            ? {
                id: selectedWork.id,
                title: selectedWork.title,
                category: selectedWork.category,
                description: selectedWork.description,
                reviewedSubject: selectedWork.reviewedSubject,
                author: selectedWork.author,
                entries: selectedWork.entries,
                entryCount: selectedWork.entryCount,
                isOwn: selectedWork.isOwn,
                canEdit: selectedWork.canEdit,
                isFollowing: selectedWork.isFollowing,
                followerCount: selectedWork.followerCount,
              }
            : null
        }
        initialEntryId={selectedEntry?.id}
        onToggleFollow={(w) => {
          const workObj = works.find((item) => item.id === w.id);
          if (workObj) void toggleFollowWork(workObj);
        }}
        isFollowingLoading={!!followingWorkId}
        onEditEntry={(w, e) => {
          const workObj = works.find((item) => item.id === w.id);
          const entryObj = workObj?.entries.find((item) => item.id === e.id);
          if (workObj && entryObj) openEditModal(workObj, entryObj);
        }}
        onDeleteEntry={(entryId) => deleteEntry(entryId)}
        isDeletingEntry={!!deletingEntryId}
        onDeleteWork={(w) => {
          const workObj = works.find((item) => item.id === w.id);
          if (workObj) deleteWork(workObj);
        }}
        isDeletingWork={!!deletingWorkId}
        onOpenAddEntry={(w, currentEntry) => {
          const workObj = works.find((item) => item.id === w.id);
          if (workObj) {
            if (workObj.category === "POETRY") openAddPoetryPage(workObj);
            else openAddEntryToWork(workObj, currentEntry as any);
          }
        }}
      />

      <AnimatePresence>
        {modalOpen && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !submitting && setModalOpen(false)}>
            <motion.form onSubmit={submitEntry} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[24px] border border-black/10 bg-white dark:border-white/10 dark:bg-neutral-950" initial={{ opacity: 0, scale: 0.96, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98, y: 16 }} onClick={(event) => event.stopPropagation()}>
              <div className="p-5 sm:p-6">
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-semibold">{editingEntry ? "İçeriği Düzenle" : "Kütüphaneye İçerik Ekle"}</h2>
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
                    <span className="mb-2 block text-sm font-semibold">Kategori</span>
                    <select disabled={!!editingEntry} value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as LibraryCategory, workId: "new" }))} className="h-11 w-full rounded-xl border border-transparent bg-black/[0.04] px-3 text-[15px] outline-none focus:border-blue-500/50 disabled:opacity-60 dark:bg-white/[0.06]">
                      {categories.map((category) => <option key={category} value={category}>{libraryCategoryLabels[category]}</option>)}
                    </select>
                  </label>

                  {form.category === "POETRY" && !editingEntry && selectedPoetryWork && (
                    <div className="sm:col-span-2 rounded-2xl border border-black/[0.06] p-4 dark:bg-white/[0.06]">
                      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold">Şiir defterindeki sayfalar</p>
                          <p className="mt-1 text-xs text-neutral-500">Var olan sayfayı düzenlemek için seç; yeni kayıt deftere ayrı sayfa olarak eklenir.</p>
                        </div>
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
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
                                <p className="font-semibold">{entry.pageNumber || index + 1}. Sayfa</p>
                                <Pencil size={14} className="text-blue-500" />
                              </div>
                              <p className="mt-1 line-clamp-1 text-xs text-neutral-500">{entry.title}</p>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-black/10 p-4 text-sm text-neutral-500 dark:border-white/10">
                          Bu defterde henüz sayfa yok.
                        </div>
                      )}
                    </div>
                  )}

                  {(form.category === "STORY" || form.category === "NOVEL") && !editingEntry && ownWorksForCategory.length > 0 && (
                    <label>
                      <span className="mb-2 block text-sm font-semibold">Seri</span>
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
                        className="h-11 w-full rounded-xl border border-transparent bg-black/[0.04] px-3 text-[15px] outline-none focus:border-blue-500/50 dark:bg-white/[0.06]"
                      >
                        <option value="new">Yeni seri oluştur</option>
                        {ownWorksForCategory.map((work) => <option key={work.id} value={work.id}>{work.title}</option>)}
                      </select>
                    </label>
                  )}

                  {(form.category === "STORY" || form.category === "NOVEL") && !editingEntry && selectedFormWork && (
                    <div className="sm:col-span-2 rounded-2xl border border-black/[0.06] p-4 dark:bg-white/[0.06]">
                      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold">Bu serinin bölümleri</p>
                          <p className="mt-1 text-xs text-neutral-500">Var olan bölümü düzenlemek için seç; yeni kayıt ayrı bölüm sayfası olarak eklenir.</p>
                        </div>
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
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
                                <p className="font-semibold">
                                  {entry.season}. Sezon {entry.episode}. Bölüm
                                </p>
                                <Pencil size={14} className="text-blue-500" />
                              </div>
                              <p className="mt-1 line-clamp-1 text-xs text-neutral-500">{entry.title}</p>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-black/10 p-4 text-sm text-neutral-500 dark:border-white/10">
                          Bu seride henüz bölüm yok.
                        </div>
                      )}
                    </div>
                  )}

                  {!editingEntry && form.category !== "POETRY" && form.workId === "new" && (
                    <label className={form.category === "STORY" || form.category === "NOVEL" ? "" : "sm:col-span-2"}>
                      <span className="mb-2 block text-sm font-semibold">{form.category === "REVIEW" ? "İnceleme başlığı" : form.category === "ESSAY" ? "Deneme başlığı" : "Seri adı"}</span>
                      <input value={form.workTitle} onChange={(event) => setForm((current) => ({ ...current, workTitle: event.target.value }))} className="h-11 w-full rounded-xl border border-transparent bg-black/[0.04] px-3 text-[15px] outline-none focus:border-blue-500/50 dark:bg-white/[0.06]" />
                    </label>
                  )}

                  {form.category === "REVIEW" && !editingEntry && (
                    <label className="sm:col-span-2">
                      <span className="mb-2 block text-sm font-semibold">İncelenen eser / yazar</span>
                      <input value={form.reviewedSubject} onChange={(event) => setForm((current) => ({ ...current, reviewedSubject: event.target.value }))} className="h-11 w-full rounded-xl border border-transparent bg-black/[0.04] px-3 text-[15px] outline-none focus:border-blue-500/50 dark:bg-white/[0.06]" />
                    </label>
                  )}

                  {(form.category === "STORY" || form.category === "NOVEL") && (
                    <>
                      <label>
                        <span className="mb-2 block text-sm font-semibold">Sezon</span>
                        <input type="number" min={1} max={999} value={form.season} onChange={(event) => setForm((current) => ({ ...current, season: event.target.value }))} className="h-11 w-full rounded-xl border border-transparent bg-black/[0.04] px-3 text-[15px] outline-none focus:border-blue-500/50 dark:bg-white/[0.06]" />
                      </label>
                      <label>
                        <span className="mb-2 block text-sm font-semibold">Bölüm</span>
                        <input type="number" min={1} max={999} value={form.episode} onChange={(event) => setForm((current) => ({ ...current, episode: event.target.value }))} className="h-11 w-full rounded-xl border border-transparent bg-black/[0.04] px-3 text-[15px] outline-none focus:border-blue-500/50 dark:bg-white/[0.06]" />
                      </label>
                    </>
                  )}

                  <label className="sm:col-span-2">
                    <span className="mb-2 block text-sm font-semibold">{form.category === "POETRY" ? "Şiir başlığı" : form.category === "STORY" || form.category === "NOVEL" ? "Bölüm başlığı" : "Yazı başlığı"}</span>
                    <input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="h-11 w-full rounded-xl border border-transparent bg-black/[0.04] px-3 text-[15px] outline-none focus:border-blue-500/50 dark:bg-white/[0.06]" />
                  </label>

                  <label className="sm:col-span-2">
                    <span className="mb-2 block text-sm font-semibold">Kısa açıklama</span>
                    <input value={form.description} maxLength={280} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="h-11 w-full rounded-xl border border-transparent bg-black/[0.04] px-3 text-[15px] outline-none focus:border-blue-500/50 dark:bg-white/[0.06]" />
                  </label>

                  <label className="sm:col-span-2">
                    <span className="mb-2 block text-sm font-semibold">İçerik</span>
                    <div data-color-mode="auto" className="overflow-hidden rounded-xl border border-black/5 bg-white dark:bg-white/[0.06]">
                      <MDEditor
                        value={form.content}
                        onChange={(value) => setForm((current) => ({ ...current, content: value || "" }))}
                        height={360}
                        preview="live"
                        previewOptions={{ breaks: true } as any}
                        hideToolbar={false}
                        enableScroll={true}
                        textareaProps={{
                          placeholder: form.category === "POETRY" ? "Şiirini markdown ile yaz..." : "İçeriğini markdown ile yaz...",
                        }}
                      />
                    </div>
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-semibold">Yayın durumu</span>
                    <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as LibraryStatus }))} className="h-11 w-full rounded-xl border border-transparent bg-black/[0.04] px-3 text-[15px] outline-none focus:border-blue-500/50 dark:bg-white/[0.06]">
                      <option value="PUBLISHED">Hemen yayınla</option>
                      <option value="DRAFT">Taslak</option>
                      <option value="SCHEDULED">İleri tarihli</option>
                    </select>
                  </label>

                  {form.status === "SCHEDULED" && (
                    <label>
                      <span className="mb-2 block text-sm font-semibold">Yayın tarihi</span>
                      <input type="datetime-local" value={form.publishedAt} onChange={(event) => setForm((current) => ({ ...current, publishedAt: event.target.value }))} className="h-11 w-full rounded-xl border border-transparent bg-black/[0.04] px-3 text-[15px] outline-none focus:border-blue-500/50 dark:bg-white/[0.06]" />
                    </label>
                  )}

                  <label className={form.status === "SCHEDULED" ? "sm:col-span-2" : ""}>
                    <span className="mb-2 block text-sm font-semibold">Dosya eki</span>
                    <span className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-black/10 bg-black/5 px-3 text-sm text-neutral-500 dark:bg-white/[0.06]">
                      <Upload size={16} />
                      <span className="truncate">{form.file?.name || "PDF, DOC, TXT veya görsel"}</span>
                    </span>
                    <input type="file" className="sr-only" accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.webp" onChange={(event) => setForm((current) => ({ ...current, file: event.target.files?.[0] || null }))} />
                  </label>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button type="button" onClick={() => setModalOpen(false)} disabled={submitting} className="inline-flex h-11 items-center justify-center rounded-xl bg-black/5 px-5 text-sm font-semibold text-neutral-700 hover:bg-black/10 disabled:opacity-60 dark:bg-white/10 dark:text-neutral-200">
                    Vazgeç
                  </button>
                  <button type="submit" disabled={submitting} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">
                    {submitting && <Loader2 size={17} className="animate-spin" />}
                    {editingEntry ? "Güncelle" : "Kaydet"}
                  </button>
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


