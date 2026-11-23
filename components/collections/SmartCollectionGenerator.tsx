"use client";

import { useState, useEffect } from "react";
import {
  Sparkles,
  Loader2,
  BookOpen,
  User,
  Check,
  Zap,
  Edit3,
  X,
  RefreshCw,
  Layers,
  CheckSquare,
  Square,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import Image from "next/image";
import { promptSignInIfNeeded } from "@/lib/sign-in-prompt";

interface BookItem {
  id: string;
  name: string;
  artistName: string;
  type: string;
  image?: string | null;
  reason?: string;
}

interface ArtistItem {
  id: string;
  name: string;
  image?: string | null;
  reason?: string;
}

interface Recommendation {
  title: string;
  description: string;
  theme: string;
  books: BookItem[];
  artists: ArtistItem[];
}

interface SmartCollectionGeneratorProps {
  onApplyRecommendation: (
    title: string,
    description: string,
    bookIds: string[],
    artistIds: string[]
  ) => void;
  onDirectCreate: (
    title: string,
    description: string,
    bookIds: string[],
    artistIds: string[]
  ) => Promise<void>;
  hideHeader?: boolean;
  onClose?: () => void;
}

const PRESET_PROMPTS = [
  { label: "Anadolu Romanları", icon: "🌾", query: "Anadolu'yu anlatan romanlar ve kır hayatı" },
  { label: "İstanbul Şiirleri", icon: "🏙️", query: "İstanbul ve Boğaz şiirleri, kent hüznü" },
  { label: "Toplumcu Gerçekçi", icon: "📖", query: "Toplumcu gerçekçi klasikler ve işçi edebiyatı" },
  { label: "Cumhuriyet Dönemi", icon: "🇹🇷", query: "Cumhuriyet dönemi roman ve öyküleri" },
  { label: "Garip Akımı", icon: "📜", query: "Garip akımı ve yenilikçi şairler" },
  { label: "Tasavvuf & Felsefe", icon: "✨", query: "Tasavvufi ve felsefi derinliği olan eserler" },
];

const LOADING_TIPS = [
  "📚 Edebiyat veritabanı taranıyor...",
  "✍️ Usta yazarlar ve şairler eşleştiriliyor...",
  "✨ Eserlerin edebi temaları analiz ediliyor...",
  "🎨 Özel koleksiyon başlığı ve açıklaması hazırlanıyor...",
];

export function SmartCollectionGenerator({
  onApplyRecommendation,
  onDirectCreate,
  hideHeader = false,
  onClose,
}: SmartCollectionGeneratorProps) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingTipIndex, setLoadingTipIndex] = useState(0);
  const [creating, setCreating] = useState(false);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [selectedBookIds, setSelectedBookIds] = useState<Set<string>>(new Set());
  const [selectedArtistIds, setSelectedArtistIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<"all" | "books" | "artists">("all");

  const { toast } = useToast();

  // Rotate loading tips
  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => {
      setLoadingTipIndex((prev) => (prev + 1) % LOADING_TIPS.length);
    }, 1800);
    return () => clearInterval(interval);
  }, [loading]);

  const handleGenerate = async (customPrompt?: string) => {
    const targetPrompt = (customPrompt || prompt).trim();
    if (!targetPrompt) {
      toast({
        title: "⚠️ Konu / Tema Gerekli",
        description: "Lütfen ne tür bir koleksiyon istediğinizi kısaca yazın.",
        variant: "destructive",
      });
      return;
    }

    if (customPrompt) {
      setPrompt(customPrompt);
    }

    setLoading(true);
    setRecommendation(null);
    setActiveTab("all");

    try {
      const res = await fetch("/api/ai/smart-collection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: targetPrompt }),
      });
      if (await promptSignInIfNeeded(res)) return;

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Öneri üretilemedi.");
      }

      const rec: Recommendation = data.recommendation;
      setRecommendation(rec);

      // Select all suggested items by default
      setSelectedBookIds(new Set(rec.books.map((b) => b.id)));
      setSelectedArtistIds(new Set(rec.artists.map((a) => a.id)));

      toast({
        title: "✨ Koleksiyon Önerisi Hazır!",
        description: `"${rec.title}" koleksiyonu AI tarafından oluşturuldu.`,
      });
    } catch (err: any) {
      toast({
        title: "❌ Hata",
        description: err.message || "Bir sorun oluştu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleBook = (id: string) => {
    setSelectedBookIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleArtist = (id: string) => {
    setSelectedArtistIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (!recommendation) return;
    setSelectedBookIds(new Set(recommendation.books.map((b) => b.id)));
    setSelectedArtistIds(new Set(recommendation.artists.map((a) => a.id)));
  };

  const deselectAll = () => {
    setSelectedBookIds(new Set());
    setSelectedArtistIds(new Set());
  };

  const handleDirectCreate = async () => {
    if (!recommendation) return;
    setCreating(true);
    try {
      await onDirectCreate(
        recommendation.title,
        recommendation.description,
        Array.from(selectedBookIds),
        Array.from(selectedArtistIds)
      );
    } finally {
      setCreating(false);
    }
  };

  const handleTransferToForm = () => {
    if (!recommendation) return;
    onApplyRecommendation(
      recommendation.title,
      recommendation.description,
      Array.from(selectedBookIds),
      Array.from(selectedArtistIds)
    );
  };

  const totalSelected = selectedBookIds.size + selectedArtistIds.size;
  const totalSuggested = recommendation ? recommendation.books.length + recommendation.artists.length : 0;
  const allSelected = totalSuggested > 0 && totalSelected === totalSuggested;

  return (
    <div className="flex flex-col space-y-4">
      {/* Header Info */}
      {!hideHeader && (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
            <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-white truncate">
                Akıllı Koleksiyon Oluşturucu
              </h2>
              <span className="rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.06em] shrink-0">
                AI
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 truncate">
              Bir tema yazın, yapay zekâ sizin için en uygun eserleri derlesin.
            </p>
          </div>
        </div>
      )}

      {/* Prompt Search Input - Compact Unified Bar */}
      <div className="space-y-2">
        <div className="relative flex items-center">
          <div className="absolute left-3 flex items-center pointer-events-none text-neutral-400">
            <Search className="h-4 w-4" />
          </div>

          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Bir tema veya konu yazın... (örn: Anadolu, Şiir)"
            className="w-full pl-9 pr-24 sm:pr-28 h-11 rounded-2xl border border-black/10 bg-black/[0.03] text-xs sm:text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-blue-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-neutral-500 transition-all shadow-inner"
            disabled={loading || creating}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleGenerate();
              }
            }}
          />

          {prompt && !loading && (
            <button
              type="button"
              onClick={() => setPrompt("")}
              className="absolute right-20 sm:right-24 p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          <Button
            type="button"
            onClick={() => handleGenerate()}
            disabled={loading || !prompt.trim() || creating}
            size="sm"
            className="absolute right-1.5 h-8 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm active:scale-[0.97] transition-all disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <Sparkles className="mr-1 h-3.5 w-3.5" />
                <span className="hidden sm:inline">Öneri Al</span>
                <span className="sm:hidden">Bul</span>
              </>
            )}
          </Button>
        </div>

        {/* Horizontal Swipeable Preset Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 -mx-1 px-1">
          <span className="text-[10px] font-semibold text-neutral-400 shrink-0 uppercase tracking-[0.06em] mr-0.5">
            Temalar:
          </span>
          {PRESET_PROMPTS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setPrompt(preset.query);
                handleGenerate(preset.query);
              }}
              disabled={loading || creating}
              className="inline-flex items-center gap-1 shrink-0 rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 transition-all active:scale-[0.97] disabled:opacity-50"
            >
              <span>{preset.icon}</span>
              <span>{preset.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Loading Animation State */}
      {loading && (
        <div className="flex flex-col items-center justify-center p-8 rounded-2xl border border-blue-500/20 bg-blue-600 backdrop-blur-sm space-y-3 animate-in fade-in duration-300">
          <div className="relative flex items-center justify-center">
            <div className="absolute h-12 w-12 rounded-full bg-blue-500/20 animate-ping" />
            <div className="h-10 w-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-lg">
              <Sparkles className="h-5 w-5 animate-spin" />
            </div>
          </div>
          <div className="text-center space-y-1">
            <p className="text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              Yapay Zekâ Koleksiyonu Hazırlıyor
            </p>
            <p className="text-[11px] text-blue-600 dark:text-blue-400 font-medium transition-all duration-300 min-h-[16px]">
              {LOADING_TIPS[loadingTipIndex]}
            </p>
          </div>
        </div>
      )}

      {/* Recommendation Results */}
      {recommendation && !loading && (
        <div className="space-y-3 animate-in fade-in duration-300">
          {/* Summary Card */}
          <div className="p-3 sm:p-4 rounded-2xl border border-black/[0.06] bg-black/[0.02] dark:border-white/[0.07] dark:bg-white/[0.03]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs">📚</span>
                  <h3 className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-white leading-tight">
                    {recommendation.title}
                  </h3>
                  <span className="rounded-md bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 px-1.5 py-0.2 text-[9px] font-semibold">
                    {recommendation.theme || "AI Seçkisi"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 leading-relaxed">
                  {recommendation.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleGenerate()}
                title="Yeni bir öneri üret"
                className="p-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-all shrink-0 active:rotate-180"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Filter Tabs & Quick Selection Toolbar */}
          <div className="flex items-center justify-between gap-2 border-b border-black/10 dark:border-white/10 pb-2">
            {/* Segment Controls */}
            <div className="flex items-center gap-1 p-0.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/5 dark:border-white/5">
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                  activeTab === "all"
                    ? "bg-white dark:bg-neutral-800 text-blue-600 dark:text-blue-400 shadow-sm"
                    : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                }`}
              >
                Tümü ({totalSuggested})
              </button>
              {recommendation.books.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("books")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all ${
                    activeTab === "books"
                      ? "bg-white dark:bg-neutral-800 text-blue-600 dark:text-blue-400 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  <BookOpen className="h-3 w-3" />
                  <span>Eserler ({recommendation.books.length})</span>
                </button>
              )}
              {recommendation.artists.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("artists")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all ${
                    activeTab === "artists"
                      ? "bg-white dark:bg-neutral-800 text-blue-600 dark:text-blue-400 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  <User className="h-3 w-3" />
                  <span>Yazarlar ({recommendation.artists.length})</span>
                </button>
              )}
            </div>

            {/* Quick Toggle Select All */}
            <button
              type="button"
              onClick={allSelected ? deselectAll : selectAll}
              className="text-[11px] font-semibold text-neutral-500 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1 transition-colors px-1 py-0.5 rounded"
            >
              {allSelected ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Temizle</span>
                </>
              ) : (
                <>
                  <CheckSquare className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Tümünü Seç</span>
                </>
              )}
            </button>
          </div>

          {/* Items List - Compact Card Grid */}
          <div className="space-y-3 max-h-[38vh] sm:max-h-[42vh] overflow-y-auto pr-1 no-scrollbar">
            {/* Books Section */}
            {(activeTab === "all" || activeTab === "books") && recommendation.books.length > 0 && (
              <div className="space-y-1.5">
                {activeTab === "all" && (
                  <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-400 flex items-center gap-1">
                    <BookOpen className="h-3 w-3 text-blue-500" />
                    Eserler ({selectedBookIds.size}/{recommendation.books.length})
                  </span>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {recommendation.books.map((book) => {
                    const isSelected = selectedBookIds.has(book.id);
                    return (
                      <div
                        key={book.id}
                        onClick={() => toggleBook(book.id)}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all cursor-pointer select-none ${
                          isSelected
                            ? "border-blue-500/40 bg-blue-500/10 dark:bg-blue-500/15 text-neutral-900 dark:text-white"
                            : "border-black/5 dark:border-white/5 bg-black/5 dark:bg-white/5 text-neutral-400 opacity-60"
                        } hover:scale-[1.01] active:scale-[0.99]`}
                      >
                        {/* Checkbox */}
                        <div
                          className={`flex h-4 w-4 items-center justify-center rounded border transition-colors shrink-0 ${
                            isSelected
                              ? "border-blue-500 bg-blue-600 text-white"
                              : "border-neutral-400 dark:border-neutral-600 bg-transparent"
                          }`}
                        >
                          {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </div>

                        {/* Thumbnail */}
                        {book.image ? (
                          <div className="relative h-9 w-7 flex-shrink-0 overflow-hidden rounded-md border border-black/10 dark:border-white/10">
                            <Image src={book.image} alt={book.name} fill className="object-cover" />
                          </div>
                        ) : (
                          <div className="flex h-9 w-7 flex-shrink-0 items-center justify-center rounded-md bg-blue-500/20 text-[10px] text-blue-500 font-semibold">
                            📖
                          </div>
                        )}

                        {/* Content */}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate leading-tight">{book.name}</p>
                          <p className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                            {book.artistName} • {book.type}
                          </p>
                          {book.reason && (
                            <p className="text-[9px] text-blue-600 dark:text-blue-400 truncate mt-0.5 font-medium">
                              💡 {book.reason}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Artists Section */}
            {(activeTab === "all" || activeTab === "artists") && recommendation.artists.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {activeTab === "all" && (
                  <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-400 flex items-center gap-1">
                    <User className="h-3 w-3 text-blue-500" />
                    Yazarlar & Sanatçılar ({selectedArtistIds.size}/{recommendation.artists.length})
                  </span>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {recommendation.artists.map((artist) => {
                    const isSelected = selectedArtistIds.has(artist.id);
                    return (
                      <div
                        key={artist.id}
                        onClick={() => toggleArtist(artist.id)}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all cursor-pointer select-none ${
                          isSelected
                            ? "border-blue-500/40 bg-blue-500/10 dark:bg-blue-500/15 text-neutral-900 dark:text-white"
                            : "border-black/5 dark:border-white/5 bg-black/5 dark:bg-white/5 text-neutral-400 opacity-60"
                        } hover:scale-[1.01] active:scale-[0.99]`}
                      >
                        {/* Checkbox */}
                        <div
                          className={`flex h-4 w-4 items-center justify-center rounded border transition-colors shrink-0 ${
                            isSelected
                              ? "border-blue-500 bg-blue-600 text-white"
                              : "border-neutral-400 dark:border-neutral-600 bg-transparent"
                          }`}
                        >
                          {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </div>

                        {/* Avatar */}
                        {artist.image ? (
                          <div className="relative h-8 w-8 flex-shrink-0 overflow-hidden rounded-full border border-black/10 dark:border-white/10">
                            <Image src={artist.image} alt={artist.name} fill className="object-cover" />
                          </div>
                        ) : (
                          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-[10px] text-blue-500 font-semibold">
                            ✍️
                          </div>
                        )}

                        {/* Content */}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate leading-tight">{artist.name}</p>
                          {artist.reason ? (
                            <p className="text-[9px] text-blue-600 dark:text-blue-300 truncate mt-0.5 font-medium">
                              💡 {artist.reason}
                            </p>
                          ) : (
                            <p className="text-[10px] text-neutral-500 dark:text-neutral-400">Yazar / Şair</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Bottom Action Bar */}
          <div className="pt-2 border-t border-black/10 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-400 w-full sm:w-auto justify-between sm:justify-start">
              <span className="font-semibold flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-blue-500" />
                <span>{totalSelected} öge seçildi</span>
              </span>
              <span className="text-[11px] text-neutral-400">
                ({selectedBookIds.size} Eser, {selectedArtistIds.size} Yazar)
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                type="button"
                size="sm"
                onClick={handleTransferToForm}
                disabled={creating || totalSelected === 0}
                variant="outline"
                className="flex-1 sm:flex-initial h-9 rounded-xl border-black/10 dark:border-white/10 dark:bg-white/5 bg-black/5 hover:bg-black/10 dark:hover:bg-white/10 text-xs font-semibold transition-all"
              >
                <Edit3 className="mr-1.5 h-3.5 w-3.5 text-neutral-500" />
                <span>Forma Doldur</span>
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={handleDirectCreate}
                disabled={creating || totalSelected === 0}
                className="flex-1 sm:flex-initial h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md active:scale-[0.97] transition-all disabled:opacity-50"
              >
                {creating ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    <span>Oluşturuluyor...</span>
                  </>
                ) : (
                  <>
                    <Zap className="mr-1.5 h-3.5 w-3.5 text-amber-300 fill-amber-300" />
                    <span>Hemen Oluştur</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
