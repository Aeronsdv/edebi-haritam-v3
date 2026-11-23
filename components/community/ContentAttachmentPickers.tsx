"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Search,
  Loader2,
  User,
  Book as BookIcon,
  MapPin,
  FolderHeart,
  Compass,
  Library,
  BookOpen,
  ChevronRight,
  Layers,
} from "lucide-react";
import { getTurkishCategoryLabel } from "./AttachedContentCards";

// =========================================================================
// 1. KÜTÜPHANEDEN ESER SEÇİCİ MODAL (LIBRARY WORK PICKER) -> VIOLET
// =========================================================================
interface LibraryWorkPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (work: any, entry?: any | null) => void;
}

export function LibraryWorkPickerModal({
  isOpen,
  onClose,
  onSelect,
}: LibraryWorkPickerModalProps) {
  const [search, setSearch] = useState("");
  const [works, setWorks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSearch("");
      return;
    }
    fetchWorks();
  }, [isOpen]);

  const fetchWorks = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/community/library");
      if (res.ok) {
        const data = await res.json();
        setWorks(Array.isArray(data.works) ? data.works : []);
      }
    } catch (err) {
      console.error("Kütüphane eserleri yüklenirken hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredWorks = works.filter((w) => {
    if (!search) return true;
    const s = search.toLowerCase();
    const catLabel = getTurkishCategoryLabel(w.category).toLowerCase();
    return (
      (w.title && w.title.toLowerCase().includes(s)) ||
      (w.description && w.description.toLowerCase().includes(s)) ||
      (w.category && w.category.toLowerCase().includes(s)) ||
      catLabel.includes(s) ||
      (w.entries && w.entries.some((e: any) => e.title && e.title.toLowerCase().includes(s)))
    );
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            className="relative w-full max-w-lg bg-neutral-100 dark:bg-neutral-900 border dark:border-white/10 border-black/10 rounded-[24px] p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                  <Library size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-neutral-800 dark:text-white flex items-center gap-2">
                    <span>Kütüphanemden Eser Ekle</span>
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Kendi yazdığınız bir eseri veya bölümü seçin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Search Box */}
            <div className="relative mt-4 mb-3">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Eser veya bölüm başlığı ile ara..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 transition-all"
                autoFocus
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3 min-h-[220px]">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-neutral-400">
                  <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
                  <span className="text-xs font-medium">Eserler yükleniyor...</span>
                </div>
              ) : filteredWorks.length > 0 ? (
                filteredWorks.map((work) => (
                  <div
                    key={work.id}
                    className="flex flex-col gap-2.5 p-4 rounded-2xl border dark:border-white/5 border-black/5 bg-black/5 dark:bg-white/5 hover:border-blue-500/30 transition-all"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="overflow-hidden min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-[0.06em] bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                            {getTurkishCategoryLabel(work.category)}
                          </span>
                          {work.entries && work.entries.length > 0 && (
                            <span className="text-[11px] text-neutral-500 flex items-center gap-1 font-medium">
                              <Layers size={11} />
                              {work.entries.length} Bölüm
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                          {work.title}
                        </h4>
                        {work.description && (
                          <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-1 mt-0.5">
                            {work.description}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onSelect(work, null);
                          onClose();
                        }}
                        className="shrink-0 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold text-xs transition-all flex items-center gap-1 shadow-sm shadow-blue-500/20"
                      >
                        <span>Eseri Seç</span>
                      </button>
                    </div>

                    {/* Bölümler Listesi */}
                    {work.entries && work.entries.length > 0 && (
                      <div className="mt-1 pt-2.5 border-t border-blue-500/15 flex flex-col gap-1.5">
                        <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-[0.06em]">
                          Bölümlerden Birini Seç:
                        </span>
                        <div className="flex flex-col gap-1 max-h-36 overflow-y-auto pr-1">
                          {work.entries.map((entry: any) => (
                            <div
                              key={entry.id}
                              className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl bg-black/5 dark:bg-white/5 hover:bg-blue-500/10 dark:hover:bg-blue-500/20 transition-colors"
                            >
                              <div className="flex items-center gap-2 overflow-hidden min-w-0">
                                <BookOpen size={12} className="text-blue-500 shrink-0" />
                                <span className="text-neutral-800 dark:text-neutral-200 font-medium truncate">
                                  {entry.title}
                                </span>
                                {entry.episode && (
                                  <span className="text-[10px] text-neutral-500 shrink-0">
                                    (Bölüm {entry.episode})
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelect(work, entry);
                                  onClose();
                                }}
                                className="text-blue-600 dark:text-blue-400 hover:underline font-semibold text-xs shrink-0 ml-2"
                              >
                                Bölümü Seç
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-neutral-400 text-center">
                  <Library size={32} className="opacity-30 mb-2 text-blue-500" />
                  <p className="text-sm font-medium">Eser bulunamadı</p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Kütüphanenizde henüz kendi oluşturduğunuz bir eser bulunmuyor.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// =========================================================================
// 2. YAZAR SEÇİCİ MODAL (ARTIST PICKER) -> BLUE
// =========================================================================
interface ArtistPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (artist: { id: string; name: string; image: string | null; content_tr?: string | null }) => void;
}

export function ArtistPickerModal({ isOpen, onClose, onSelect }: ArtistPickerModalProps) {
  const [search, setSearch] = useState("");
  const [artists, setArtists] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSearch("");
      return;
    }
    fetchArtists("");
  }, [isOpen]);

  const fetchArtists = async (query: string) => {
    setLoading(true);
    try {
      const url = query
        ? `/api/artists?isPublished=true&search=${encodeURIComponent(query)}&limit=30`
        : `/api/artists?isPublished=true&limit=30`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setArtists(Array.isArray(data?.artists) ? data.artists : []);
      }
    } catch (err) {
      console.error("Yazarlar yüklenirken hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    fetchArtists(val);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            className="relative w-full max-w-lg bg-neutral-100 dark:bg-neutral-900 border dark:border-white/10 border-black/10 rounded-[24px] p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                  <User size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-neutral-800 dark:text-white">Yazar Ekle</h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Gönderinize eklemek için bir edebi yazar seçin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Search Box */}
            <div className="relative mt-4 mb-3">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
              <input
                type="text"
                value={search}
                onChange={handleSearchChange}
                placeholder="Yazar adı ile ara..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 transition-all"
                autoFocus
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    fetchArtists("");
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2 min-h-[220px]">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-neutral-400">
                  <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
                  <span className="text-xs font-medium">Yazarlar yükleniyor...</span>
                </div>
              ) : artists.length > 0 ? (
                artists.map((artist) => (
                  <div
                    key={artist.id}
                    className="flex items-center justify-between p-3 rounded-2xl border border-black/5 dark:border-white/5 hover:border-blue-500/30 hover:bg-blue-500/5 transition-all group"
                  >
                    <div className="flex items-center gap-3 overflow-hidden min-w-0">
                      <div className="w-11 h-11 rounded-full overflow-hidden bg-neutral-200 dark:bg-neutral-800 shrink-0 border border-blue-500/20 flex items-center justify-center">
                        {artist.image ? (
                          <img
                            src={artist.image}
                            alt={artist.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User size={18} className="text-blue-500" />
                        )}
                      </div>
                      <div className="overflow-hidden min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400">
                            Yazar
                          </span>
                          <h4 className="text-sm font-semibold text-neutral-800 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                            {artist.name}
                          </h4>
                        </div>
                        <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                          {artist.content_tr ? artist.content_tr.slice(0, 60) + "..." : "Edebi Yazar"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelect(artist);
                        onClose();
                      }}
                      className="shrink-0 ml-2 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold text-xs transition-all flex items-center gap-1 shadow-sm shadow-blue-500/20"
                    >
                      <span>Seç</span>
                    </button>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-neutral-400 text-center">
                  <User size={32} className="opacity-30 mb-2 text-blue-500" />
                  <p className="text-sm font-medium">Yazar bulunamadı</p>
                  <p className="text-xs text-neutral-500">Farklı bir arama terimi deneyin</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// =========================================================================
// 3. KİTAP SEÇİCİ MODAL (BOOK PICKER) -> ORANGE
// =========================================================================
interface BookPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (book: { id: string; name: string; image: string | null; artist?: { id: string; name: string } | null }) => void;
}

export function BookPickerModal({ isOpen, onClose, onSelect }: BookPickerModalProps) {
  const [search, setSearch] = useState("");
  const [books, setBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSearch("");
      return;
    }
    fetchBooks("");
  }, [isOpen]);

  const fetchBooks = async (query: string) => {
    setLoading(true);
    try {
      const url = query
        ? `/api/book?isPublished=true&search=${encodeURIComponent(query)}&limit=30`
        : `/api/book?isPublished=true&limit=30`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setBooks(data.books || []);
      }
    } catch (err) {
      console.error("Kitaplar yüklenirken hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    fetchBooks(val);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            className="relative w-full max-w-lg bg-neutral-100 dark:bg-neutral-900 border dark:border-white/10 border-black/10 rounded-[24px] p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-black/[0.04] text-neutral-500 dark:text-neutral-500 border border-black/[0.08]">
                  <BookIcon size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-neutral-800 dark:text-white">Kitap Ekle</h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Gönderinize eklemek için bir kitap seçin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Search Box */}
            <div className="relative mt-4 mb-3">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
              <input
                type="text"
                value={search}
                onChange={handleSearchChange}
                placeholder="Kitap veya yazar adı ile ara..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:border-black/[0.08] focus:ring-2 focus:ring-orange-500/20 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 transition-all"
                autoFocus
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    fetchBooks("");
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2 min-h-[220px]">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-neutral-400">
                  <Loader2 className="w-7 h-7 animate-spin text-neutral-500" />
                  <span className="text-xs font-medium">Kitaplar yükleniyor...</span>
                </div>
              ) : books.length > 0 ? (
                books.map((book) => (
                  <div
                    key={book.id}
                    className="flex items-center justify-between p-3 rounded-2xl border border-black/5 dark:border-white/5 hover:border-black/[0.08] hover:bg-black/[0.04] transition-all group"
                  >
                    <div className="flex items-center gap-3 overflow-hidden min-w-0">
                      <div className="w-10 h-14 rounded-lg overflow-hidden bg-neutral-200 dark:bg-neutral-800 shrink-0 border border-black/[0.08] flex items-center justify-center shadow-sm">
                        {book.image ? (
                          <img
                            src={book.image}
                            alt={book.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <BookIcon size={18} className="text-neutral-500" />
                        )}
                      </div>
                      <div className="overflow-hidden min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded bg-black/[0.04] text-neutral-500 dark:text-neutral-500">
                            Kitap
                          </span>
                          <h4 className="text-sm font-semibold text-neutral-800 dark:text-white truncate group-hover:text-neutral-500 dark:group-hover:text-neutral-500 transition-colors">
                            {book.name}
                          </h4>
                        </div>
                        <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                          {book.artist?.name ? `Yazar: ${book.artist.name}` : "Edebi Eser"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelect(book);
                        onClose();
                      }}
                      className="shrink-0 ml-2 px-3.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-900 active:scale-95 text-white font-semibold text-xs transition-all flex items-center gap-1 shadow-sm shadow-orange-500/20"
                    >
                      <span>Seç</span>
                    </button>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-neutral-400 text-center">
                  <BookIcon size={32} className="opacity-30 mb-2 text-neutral-500" />
                  <p className="text-sm font-medium">Kitap bulunamadı</p>
                  <p className="text-xs text-neutral-500">Farklı bir arama terimi deneyin</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// =========================================================================
// 4. ROTA SEÇİCİ MODAL (ROUTE PICKER) -> GREEN / EMERALD
// =========================================================================
interface RoutePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (route: { id: string; title: string; description: string | null; markerCount?: number; user?: { id: string; name: string | null } | null }) => void;
}

export function RoutePickerModal({ isOpen, onClose, onSelect }: RoutePickerModalProps) {
  const [search, setSearch] = useState("");
  const [routes, setRoutes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSearch("");
      return;
    }
    fetchRoutes();
  }, [isOpen]);

  const fetchRoutes = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/routes");
      if (res.ok) {
        const data = await res.json();
        setRoutes(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Rotalar yüklenirken hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredRoutes = routes.filter((r) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      (r.title && r.title.toLowerCase().includes(s)) ||
      (r.description && r.description.toLowerCase().includes(s)) ||
      (r.user?.name && r.user.name.toLowerCase().includes(s))
    );
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            className="relative w-full max-w-lg bg-neutral-100 dark:bg-neutral-900 border dark:border-white/10 border-black/10 rounded-[24px] p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <Compass size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-neutral-800 dark:text-white">Rota Ekle</h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Gönderinize eklemek için bir edebi rota seçin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Search Box */}
            <div className="relative mt-4 mb-3">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rota başlığı ile ara..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 transition-all"
                autoFocus
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2 min-h-[220px]">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-neutral-400">
                  <Loader2 className="w-7 h-7 animate-spin text-emerald-500" />
                  <span className="text-xs font-medium">Rotalar yükleniyor...</span>
                </div>
              ) : filteredRoutes.length > 0 ? (
                filteredRoutes.map((route) => (
                  <div
                    key={route.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-black/5 dark:border-white/5 hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all group"
                  >
                    <div className="flex items-center gap-3 overflow-hidden min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0 border border-emerald-500/20 flex items-center justify-center">
                        <MapPin size={20} />
                      </div>
                      <div className="overflow-hidden min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            {route.markers ? `${route.markers.length} Durak` : "Rota"}
                          </span>
                          <h4 className="text-sm font-semibold text-neutral-800 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {route.title}
                          </h4>
                        </div>
                        {route.user?.name && (
                          <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                            Oluşturan: {route.user.name}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelect({
                          id: route.id,
                          title: route.title,
                          description: route.description,
                          markerCount: route.markers ? route.markers.length : 0,
                          user: route.user,
                        });
                        onClose();
                      }}
                      className="shrink-0 ml-2 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-semibold text-xs transition-all flex items-center gap-1 shadow-sm shadow-emerald-500/20"
                    >
                      <span>Seç</span>
                    </button>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-neutral-400 text-center">
                  <Compass size={32} className="opacity-30 mb-2 text-emerald-500" />
                  <p className="text-sm font-medium">Rota bulunamadı</p>
                  <p className="text-xs text-neutral-500">Farklı bir arama terimi deneyin</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// =========================================================================
// 5. KOLEKSİYON SEÇİCİ MODAL (COLLECTION PICKER) -> NEUTRAL
// =========================================================================
interface CollectionPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (collection: { id: string; title: string; description: string | null; banner: string | null; itemCount?: number; user?: { id: string; name: string | null } | null }) => void;
}

export function CollectionPickerModal({ isOpen, onClose, onSelect }: CollectionPickerModalProps) {
  const [search, setSearch] = useState("");
  const [collections, setCollections] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSearch("");
      return;
    }
    fetchCollections("");
  }, [isOpen]);

  const fetchCollections = async (query: string) => {
    setLoading(true);
    try {
      const url = query
        ? `/api/collections/popular?search=${encodeURIComponent(query)}&limit=30`
        : `/api/collections/popular?limit=30`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setCollections(data.collections || []);
      }
    } catch (err) {
      console.error("Koleksiyonlar yüklenirken hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    fetchCollections(val);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            className="relative w-full max-w-lg bg-neutral-100 dark:bg-neutral-900 border dark:border-white/10 border-black/10 rounded-[24px] p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-neutral-500/10 text-neutral-700 dark:text-neutral-300 border border-neutral-500/20">
                  <FolderHeart size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-neutral-800 dark:text-white">Koleksiyon Ekle</h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Gönderinize eklemek için bir koleksiyon seçin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Search Box */}
            <div className="relative mt-4 mb-3">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
              <input
                type="text"
                value={search}
                onChange={handleSearchChange}
                placeholder="Koleksiyon adı ile ara..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:border-neutral-500/50 focus:ring-2 focus:ring-neutral-500/20 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 transition-all"
                autoFocus
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    fetchCollections("");
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2 min-h-[220px]">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-neutral-400">
                  <Loader2 className="w-7 h-7 animate-spin text-neutral-500" />
                  <span className="text-xs font-medium">Koleksiyonlar yükleniyor...</span>
                </div>
              ) : collections.length > 0 ? (
                collections.map((col) => {
                  const itemCount = col._count
                    ? (col._count.books || 0) + (col._count.artists || 0) + (col._count.routes || 0)
                    : 0;
                  return (
                    <div
                      key={col.id}
                      className="flex items-center justify-between p-3 rounded-2xl border border-black/5 dark:border-white/5 hover:border-neutral-500/30 hover:bg-neutral-500/5 dark:hover:bg-neutral-800/40 transition-all group"
                    >
                      <div className="flex items-center gap-3 overflow-hidden min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-neutral-500/10 text-neutral-700 dark:text-neutral-300 shrink-0 border border-neutral-500/20 overflow-hidden flex items-center justify-center">
                          {col.banner ? (
                            <img
                              src={col.banner}
                              alt={col.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <FolderHeart size={20} />
                          )}
                        </div>
                        <div className="overflow-hidden min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded bg-neutral-500/10 text-neutral-700 dark:text-neutral-300">
                              {itemCount > 0 ? `${itemCount} İçerik` : "Koleksiyon"}
                            </span>
                            <h4 className="text-sm font-semibold text-neutral-800 dark:text-white truncate group-hover:text-neutral-900 dark:group-hover:text-neutral-100 transition-colors">
                              {col.title}
                            </h4>
                          </div>
                          {col.user?.name && (
                            <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                              {col.user.name}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onSelect({
                            id: col.id,
                            title: col.title,
                            description: col.description,
                            banner: col.banner,
                            itemCount,
                            user: col.user,
                          });
                          onClose();
                        }}
                        className="shrink-0 ml-2 px-3.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-900 dark:bg-neutral-200 dark:hover:bg-white dark:text-neutral-900 active:scale-95 text-white font-semibold text-xs transition-all flex items-center gap-1 shadow-sm"
                      >
                        <span>Seç</span>
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-neutral-400 text-center">
                  <FolderHeart size={32} className="opacity-30 mb-2 text-neutral-500" />
                  <p className="text-sm font-medium">Koleksiyon bulunamadı</p>
                  <p className="text-xs text-neutral-500">Farklı bir arama terimi deneyin</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
