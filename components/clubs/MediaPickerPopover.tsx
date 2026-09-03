"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import {
  Search,
  Sparkles,
  Smile,
  Film,
  Plus,
  Trash2,
  Loader2,
  X,
} from "lucide-react";

interface MediaPickerPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "gifs" | "stickers";
  onSelectGif: (gifUrl: string) => void;
  onSelectSticker?: (stickerUrl: string, name?: string) => void;
  onOpenStickerMaker?: () => void;
  hideStickersTab?: boolean;
  position?: "top" | "bottom";
}

interface GifItem {
  id: string;
  title: string;
  url: string;
  previewUrl: string;
}

interface CustomStickerItem {
  id: string;
  name?: string | null;
  url: string;
}

interface CustomGifItem {
  id: string;
  title?: string | null;
  url: string;
  previewUrl?: string | null;
}

const GIF_CATEGORIES = [
  { id: "edebiyat", label: "📚 Edebiyat" },
  { id: "alkis", label: "👏 Alkış" },
  { id: "dusunce", label: "🤔 Düşünce" },
  { id: "kutlama", label: "🎉 Kutlama" },
  { id: "komik", label: "😂 Komik" },
  { id: "selam", label: "👋 Selam" },
];

const CURATED_STICKERS = [
  { id: "st-1", name: "Kitap Kurdu", url: "https://api.dicebear.com/7.x/bottts/svg?seed=bookworm" },
  { id: "st-2", name: "Düşünür Şair", url: "https://api.dicebear.com/7.x/bottts/svg?seed=poet" },
  { id: "st-3", name: "Kahve & Kalem", url: "https://api.dicebear.com/7.x/bottts/svg?seed=coffee" },
  { id: "st-4", name: "Edebiyat Ustası", url: "https://api.dicebear.com/7.x/bottts/svg?seed=master" },
  { id: "st-5", name: "Şiir Ruhu", url: "https://api.dicebear.com/7.x/bottts/svg?seed=poetry" },
  { id: "st-6", name: "Bilge Baykuş", url: "https://api.dicebear.com/7.x/bottts/svg?seed=owl" },
  { id: "st-7", name: "Eleştirmen", url: "https://api.dicebear.com/7.x/bottts/svg?seed=critic" },
  { id: "st-8", name: "Gece Kuşu", url: "https://api.dicebear.com/7.x/bottts/svg?seed=owl2" },
];

export function MediaPickerPopover({
  isOpen,
  onClose,
  onSelectGif,
  onSelectSticker,
  onOpenStickerMaker,
  initialTab = "gifs",
  hideStickersTab = false,
  position = "top",
}: MediaPickerPopoverProps) {
  const showStickers = !hideStickersTab && !!onSelectSticker;
  const [activeTab, setActiveTab] = React.useState<"gifs" | "stickers">(
    showStickers && initialTab === "stickers" ? "stickers" : "gifs"
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const popoverRef = React.useRef<HTMLDivElement>(null);

  const [isMounted, setIsMounted] = React.useState(false);
  const [isMobileScreen, setIsMobileScreen] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
    const checkMobile = () => setIsMobileScreen(window.innerWidth < 640);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Click outside listener for PC
  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const timer = setTimeout(() => {
      document.addEventListener("mousedown", handlePointerDown);
      document.addEventListener("touchstart", handlePointerDown);
    }, 60);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [isOpen, onClose]);

  // Synchronize initialTab
  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(showStickers && initialTab === "stickers" ? "stickers" : "gifs");
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen, initialTab, showStickers]);

  // GIF state
  const [gifs, setGifs] = React.useState<GifItem[]>([]);
  const [loadingGifs, setLoadingGifs] = React.useState(false);

  // Custom Saved GIFs state
  const [customGifs, setCustomGifs] = React.useState<CustomGifItem[]>([]);
  const [loadingCustomGifs, setLoadingCustomGifs] = React.useState(false);

  // Custom Stickers state
  const [customStickers, setCustomStickers] = React.useState<CustomStickerItem[]>([]);
  const [loadingStickers, setLoadingStickers] = React.useState(false);

  // Load Saved GIFs
  const loadCustomGifs = React.useCallback(() => {
    if (!isOpen) return;

    setLoadingCustomGifs(true);
    fetch("/api/gifs/saved")
      .then((res) => res.json())
      .then((data) => {
        setCustomGifs(data.gifs || []);
      })
      .catch((err) => console.error("Fetch custom gifs error:", err))
      .finally(() => setLoadingCustomGifs(false));
  }, [isOpen]);

  React.useEffect(() => {
    loadCustomGifs();
  }, [loadCustomGifs]);

  const handleDeleteCustomGif = async (e: React.MouseEvent, gifId: string) => {
    e.stopPropagation();
    try {
      await fetch(`/api/gifs/saved?id=${encodeURIComponent(gifId)}`, {
        method: "DELETE",
      });
      setCustomGifs((prev) => prev.filter((g) => g.id !== gifId));
    } catch (err) {
      console.error("Delete custom gif error:", err);
    }
  };

  // Fetch GIFs from API
  const fetchGifs = React.useCallback(
    async (query = "", category: string | null = null) => {
      setLoadingGifs(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (category) params.set("category", category);
        params.set("limit", "30");

        const res = await fetch(`/api/gifs?${params.toString()}`);
        const data = await res.json();
        setGifs(data.gifs || []);
      } catch (err) {
        console.error("Failed to fetch GIFs:", err);
      } finally {
        setLoadingGifs(false);
      }
    },
    []
  );

  // Debounced search
  React.useEffect(() => {
    if (!isOpen || activeTab !== "gifs") return;

    const timer = setTimeout(() => {
      fetchGifs(searchQuery, selectedCategory);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategory, activeTab, isOpen, fetchGifs]);

  // Load User Custom Stickers
  const loadCustomStickers = React.useCallback(() => {
    if (!isOpen || activeTab !== "stickers" || !showStickers) return;

    setLoadingStickers(true);
    fetch("/api/stickers")
      .then((res) => res.json())
      .then((data) => {
        setCustomStickers(data.stickers || []);
      })
      .catch((err) => console.error("Fetch stickers error:", err))
      .finally(() => setLoadingStickers(false));
  }, [isOpen, activeTab, showStickers]);

  React.useEffect(() => {
    loadCustomStickers();
  }, [loadCustomStickers]);

  const handleDeleteCustomSticker = async (e: React.MouseEvent, stickerId: string) => {
    e.stopPropagation();
    try {
      await fetch(`/api/stickers?id=${encodeURIComponent(stickerId)}`, {
        method: "DELETE",
      });
      setCustomStickers((prev) => prev.filter((s) => s.id !== stickerId));
    } catch (err) {
      console.error("Delete sticker error:", err);
    }
  };

  if (!isOpen) return null;

  const contentUI = (
    <>
      {/* Header with Tabs */}
      <div className="flex items-center justify-between border-b border-black/5 p-2 dark:border-white/10 shrink-0">
        {showStickers ? (
          <div className="flex items-center gap-1 rounded-2xl bg-black/5 p-1 dark:bg-white/10">
            <button
              type="button"
              onClick={() => setActiveTab("gifs")}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                activeTab === "gifs"
                  ? "bg-white text-purple-600 shadow-sm dark:bg-neutral-800 dark:text-purple-400"
                  : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
              }`}
            >
              <Film size={13} />
              <span>GIFler</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("stickers")}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                activeTab === "stickers"
                  ? "bg-white text-amber-600 shadow-sm dark:bg-neutral-800 dark:text-amber-400"
                  : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
              }`}
            >
              <Smile size={13} />
              <span>Çıkartmalar</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-2 py-1 font-bold text-xs text-purple-600 dark:text-purple-400">
            <Film size={15} />
            <span>GIF Arama & Seçici</span>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-black/5 text-neutral-500 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-white/20 transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      {/* GIF Tab Content */}
      {activeTab === "gifs" && (
        <div className="flex flex-col p-3 overflow-hidden w-full max-w-full min-w-0 box-border">
          {/* Search bar */}
          <div className="relative mb-2.5 shrink-0 w-full max-w-full min-w-0">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSelectedCategory(null);
              }}
              placeholder="GIF ara... (kitap, alkış, düşünce...)"
              className="w-full box-border rounded-xl border border-black/10 bg-black/5 py-2 pl-8 pr-3 text-xs outline-none focus:border-blue-500 dark:border-white/10 dark:bg-white/5 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400"
            />
          </div>

          {/* Custom Saved GIFs Section */}
          {!searchQuery.trim() && !selectedCategory && customGifs.length > 0 && (
            <div className="mb-2.5 border-b border-black/5 dark:border-white/10 pb-2.5 shrink-0 w-full max-w-full min-w-0">
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Kaydedilen GIF&apos;lerim ({customGifs.length})
              </p>
              <div className="grid grid-cols-3 gap-2 max-h-28 sm:max-h-32 overflow-y-auto pr-1 w-full max-w-full min-w-0">
                {customGifs.map((gif) => (
                  <div
                    key={gif.id}
                    className="group relative flex h-20 w-full overflow-hidden rounded-lg bg-black/5 hover:opacity-90 active:scale-95 transition-all dark:bg-white/5 cursor-pointer min-w-0"
                    onClick={() => onSelectGif(gif.url)}
                  >
                    <img
                      src={gif.previewUrl || gif.url}
                      alt={gif.title || "GIF"}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={(e) => handleDeleteCustomGif(e, gif.id)}
                      title="GIF'i Sil"
                      className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-md group-hover:opacity-100 transition-opacity z-10"
                    >
                      <Trash2 size={10} />
                    </button>
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="rounded-md bg-purple-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
                        Gönder
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Categories */}
          <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar shrink-0 w-full max-w-full min-w-0">
            {GIF_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(selectedCategory === cat.id ? null : cat.id);
                  setSearchQuery("");
                }}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                  selectedCategory === cat.id
                    ? "bg-purple-600 text-white shadow-sm"
                    : "bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10 text-neutral-700 dark:text-neutral-300"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* GIF Grid */}
          <div className="grid h-64 sm:h-56 grid-cols-3 gap-2 overflow-y-auto pr-1 w-full max-w-full min-w-0">
            {loadingGifs ? (
              <div className="col-span-3 flex h-full items-center justify-center py-10">
                <Loader2 size={24} className="animate-spin text-purple-500" />
              </div>
            ) : gifs.length > 0 ? (
              gifs.map((gif) => (
                <button
                  key={gif.id}
                  type="button"
                  onClick={() => onSelectGif(gif.url)}
                  className="group relative flex h-24 w-full overflow-hidden rounded-lg bg-black/5 hover:opacity-90 active:scale-95 transition-all dark:bg-white/5 min-w-0"
                >
                  <img
                    src={gif.previewUrl || gif.url}
                    alt={gif.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="rounded-md bg-purple-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
                      Gönder
                    </span>
                  </div>
                </button>
              ))
            ) : (
              <div className="col-span-3 flex flex-col items-center justify-center p-6 text-center text-xs text-neutral-400">
                <Film size={28} className="mb-2 opacity-50" />
                <p>Uygun GIF bulunamadı.</p>
              </div>
            )}
          </div>

          {/* GIPHY Attribution */}
          <div className="mt-2 flex items-center justify-between border-t border-black/5 dark:border-white/10 pt-1.5 px-0.5 text-[10px] text-neutral-400 shrink-0 w-full max-w-full min-w-0">
            <span>GIF Arama & Trendler</span>
            <span className="font-black tracking-wider uppercase text-purple-500/80">Powered by GIPHY</span>
          </div>
        </div>
      )}

      {/* Stickers Tab Content */}
      {activeTab === "stickers" && (
        <div className="flex flex-col p-3 overflow-hidden w-full max-w-full min-w-0 box-border">
          {/* Compact Minimalist Sticker Maker Button */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenStickerMaker?.();
            }}
            className="mb-2.5 flex w-full items-center justify-center gap-2 rounded-xl bg-black/5 py-2 px-3 text-xs font-bold text-neutral-700 hover:bg-black/10 dark:bg-white/5 dark:text-neutral-200 dark:hover:bg-white/10 transition-colors active:scale-95 shrink-0"
          >
            <Plus size={14} />
            <span>Çıkartma Oluştur</span>
          </button>

          {/* Sticker Grid Container */}
          <div className="flex h-64 flex-col gap-3 overflow-y-auto pr-1 w-full max-w-full min-w-0">
            {/* Custom User Stickers */}
            {customStickers.length > 0 && (
              <div className="w-full min-w-0">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  Özel Çıkartmalarım ({customStickers.length})
                </p>
                <div className="grid grid-cols-4 gap-2 w-full min-w-0">
                  {customStickers.map((sticker) => (
                    <div
                      key={sticker.id}
                      className="group relative flex aspect-square cursor-pointer items-center justify-center rounded-2xl border border-black/5 bg-black/5 p-1.5 hover:bg-black/10 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 transition-all min-w-0"
                      onClick={() => onSelectSticker?.(sticker.url, sticker.name || undefined)}
                    >
                      <img
                        src={sticker.url}
                        alt={sticker.name || "Çıkartma"}
                        className="h-full w-full object-contain filter drop-shadow-md"
                      />
                      <button
                        type="button"
                        onClick={(e) => handleDeleteCustomSticker(e, sticker.id)}
                        title="Çıkartmayı Sil"
                        className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-md group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Curated Pre-made Stickers */}
            <div className="w-full min-w-0">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Edebi Çıkartmalar
              </p>
              <div className="grid grid-cols-4 gap-2 w-full min-w-0">
                {CURATED_STICKERS.map((sticker) => (
                  <button
                    key={sticker.id}
                    type="button"
                    onClick={() => onSelectSticker?.(sticker.url, sticker.name)}
                    className="flex aspect-square items-center justify-center rounded-2xl border border-black/5 bg-black/5 p-1.5 hover:scale-105 hover:bg-black/10 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 active:scale-95 transition-all min-w-0"
                  >
                    <img
                      src={sticker.url}
                      alt={sticker.name}
                      className="h-full w-full object-contain filter drop-shadow-md"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (!isMounted) return null;

  // Render via createPortal directly into document.body to avoid clipping by overflow-hidden containers
  return createPortal(
    <>
      {/* Mobile only backdrop */}
      {isMobileScreen && (
        <div
          style={{ zIndex: 100001 }}
          className="fixed inset-0 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={onClose}
        />
      )}

      {/* Popover Card: Floating dropdown on PC, Bottom sheet on mobile */}
      <div
        ref={popoverRef}
        style={{ zIndex: 100002 }}
        className={`fixed overflow-hidden border border-black/10 bg-white shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#0c0d14]/98 flex flex-col box-border animate-in fade-in zoom-in-95 duration-150 ${
          isMobileScreen
            ? "inset-x-3 bottom-3 max-h-[82vh] rounded-3xl slide-in-from-bottom-4"
            : "bottom-24 right-7 sm:right-8 w-[22rem] max-h-[27rem] rounded-2xl slide-in-from-bottom-2 shadow-2xl ring-1 ring-black/5 dark:ring-white/10"
        }`}
      >
        {contentUI}
      </div>
    </>,
    document.body
  );
}
