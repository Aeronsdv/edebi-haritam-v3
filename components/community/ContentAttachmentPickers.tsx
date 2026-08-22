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
} from "lucide-react";

// =========================================================================
// 1. YAZAR SEÇİCİ MODAL (ARTIST PICKER)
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
        setArtists(Array.isArray(data) ? data : []);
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
            className="relative w-full max-w-lg bg-white dark:bg-neutral-900 border border-black/10 dark:border-white/10 rounded-3xl p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <User size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-neutral-800 dark:text-white">Yazar Ekle</h3>
                  <p className="text-xs text-neutral-500">Gönderinize eklemek için bir yazar seçin</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 transition-colors"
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
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:border-amber-500/50 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 transition-all"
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
                  <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
                  <span className="text-xs font-medium">Yazarlar yükleniyor...</span>
                </div>
              ) : artists.length > 0 ? (
                artists.map((artist) => (
                  <div
                    key={artist.id}
                    className="flex items-center justify-between p-3 rounded-2xl border border-black/5 dark:border-white/5 hover:border-amber-500/30 hover:bg-amber-500/5 transition-all group"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-11 h-11 rounded-full overflow-hidden bg-neutral-200 dark:bg-neutral-800 shrink-0 border border-black/10 dark:border-white/10 flex items-center justify-center">
                        {artist.image ? (
                          <img
                            src={artist.image}
                            alt={artist.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User size={18} className="text-neutral-400" />
                        )}
                      </div>
                      <div className="overflow-hidden">
                        <h4 className="text-sm font-bold text-neutral-800 dark:text-white truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                          {artist.name}
                        </h4>
                        <p className="text-[11px] text-neutral-500 truncate">
                          {artist.content_tr ? artist.content_tr.slice(0, 50) + "..." : "Edebi Yazar"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelect(artist);
                        onClose();
                      }}
                      className="shrink-0 ml-2 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-semibold text-xs transition-all flex items-center gap-1 shadow-sm"
                    >
                      <span>Seç</span>
                    </button>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-neutral-400 text-center">
                  <User size={32} className="opacity-30 mb-2" />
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
// 2. KİTAP SEÇİCİ MODAL (BOOK PICKER)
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
            className="relative w-full max-w-lg bg-white dark:bg-neutral-900 border border-black/10 dark:border-white/10 rounded-3xl p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <BookIcon size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-neutral-800 dark:text-white">Kitap Ekle</h3>
                  <p className="text-xs text-neutral-500">Gönderinize eklemek için bir kitap seçin</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 transition-colors"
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
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:border-emerald-500/50 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 transition-all"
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
                  <Loader2 className="w-7 h-7 animate-spin text-emerald-500" />
                  <span className="text-xs font-medium">Kitaplar yükleniyor...</span>
                </div>
              ) : books.length > 0 ? (
                books.map((book) => (
                  <div
                    key={book.id}
                    className="flex items-center justify-between p-3 rounded-2xl border border-black/5 dark:border-white/5 hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all group"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-10 h-14 rounded-lg overflow-hidden bg-neutral-200 dark:bg-neutral-800 shrink-0 border border-black/10 dark:border-white/10 flex items-center justify-center shadow-sm">
                        {book.image ? (
                          <img
                            src={book.image}
                            alt={book.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <BookIcon size={18} className="text-neutral-400" />
                        )}
                      </div>
                      <div className="overflow-hidden">
                        <h4 className="text-sm font-bold text-neutral-800 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          {book.name}
                        </h4>
                        <p className="text-[11px] text-neutral-500 truncate">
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
                      className="shrink-0 ml-2 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-semibold text-xs transition-all flex items-center gap-1 shadow-sm"
                    >
                      <span>Seç</span>
                    </button>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-neutral-400 text-center">
                  <BookIcon size={32} className="opacity-30 mb-2" />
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
// 3. ROTA SEÇİCİ MODAL (ROUTE PICKER)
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
            className="relative w-full max-w-lg bg-white dark:bg-neutral-900 border border-black/10 dark:border-white/10 rounded-3xl p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <Compass size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-neutral-800 dark:text-white">Rota Ekle</h3>
                  <p className="text-xs text-neutral-500">Gönderinize eklemek için bir edebi rota seçin</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 transition-colors"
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
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:border-indigo-500/50 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 transition-all"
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
                  <Loader2 className="w-7 h-7 animate-spin text-indigo-500" />
                  <span className="text-xs font-medium">Rotalar yükleniyor...</span>
                </div>
              ) : filteredRoutes.length > 0 ? (
                filteredRoutes.map((route) => (
                  <div
                    key={route.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-black/5 dark:border-white/5 hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all group"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0 border border-indigo-500/20 flex items-center justify-center">
                        <MapPin size={20} />
                      </div>
                      <div className="overflow-hidden">
                        <h4 className="text-sm font-bold text-neutral-800 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {route.title}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                            {route.markers ? `${route.markers.length} Durak` : "Rota"}
                          </span>
                          {route.user?.name && (
                            <span className="text-[11px] text-neutral-500 truncate">
                              Oluşturan: {route.user.name}
                            </span>
                          )}
                        </div>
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
                      className="shrink-0 ml-2 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-semibold text-xs transition-all flex items-center gap-1 shadow-sm"
                    >
                      <span>Seç</span>
                    </button>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-neutral-400 text-center">
                  <Compass size={32} className="opacity-30 mb-2" />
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
// 4. KOLEKSİYON SEÇİCİ MODAL (COLLECTION PICKER)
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
            className="relative w-full max-w-lg bg-white dark:bg-neutral-900 border border-black/10 dark:border-white/10 rounded-3xl p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  <FolderHeart size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-neutral-800 dark:text-white">Koleksiyon Ekle</h3>
                  <p className="text-xs text-neutral-500">Gönderinize eklemek için bir koleksiyon seçin</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 transition-colors"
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
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:border-rose-500/50 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 transition-all"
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
                  <Loader2 className="w-7 h-7 animate-spin text-rose-500" />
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
                      className="flex items-center justify-between p-3 rounded-2xl border border-black/5 dark:border-white/5 hover:border-rose-500/30 hover:bg-rose-500/5 transition-all group"
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0 border border-rose-500/20 overflow-hidden flex items-center justify-center">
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
                        <div className="overflow-hidden">
                          <h4 className="text-sm font-bold text-neutral-800 dark:text-white truncate group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                            {col.title}
                          </h4>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400">
                              {itemCount > 0 ? `${itemCount} İçerik` : "Koleksiyon"}
                            </span>
                            {col.user?.name && (
                              <span className="text-[11px] text-neutral-500 truncate">
                                {col.user.name}
                              </span>
                            )}
                          </div>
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
                        className="shrink-0 ml-2 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-semibold text-xs transition-all flex items-center gap-1 shadow-sm"
                      >
                        <span>Seç</span>
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-neutral-400 text-center">
                  <FolderHeart size={32} className="opacity-30 mb-2" />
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
