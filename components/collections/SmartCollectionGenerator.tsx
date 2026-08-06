"use client";

import { useState } from "react";
import { Sparkles, Loader2, BookOpen, User, Check, Zap, Edit3, Compass, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import Image from "next/image";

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
}

const PRESET_PROMPTS = [
  "Anadolu'yu anlatan romanlar",
  "Toplumcu gerçekçi klasikler",
  "İstanbul ve Boğaz şiirleri",
  "Cumhuriyet dönemi eserleri",
];

export function SmartCollectionGenerator({
  onApplyRecommendation,
  onDirectCreate,
  hideHeader = false,
}: SmartCollectionGeneratorProps) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [selectedBookIds, setSelectedBookIds] = useState<Set<string>>(new Set());
  const [selectedArtistIds, setSelectedArtistIds] = useState<Set<string>>(new Set());

  const { toast } = useToast();

  const handleGenerate = async (customPrompt?: string) => {
    const targetPrompt = customPrompt || prompt;
    if (!targetPrompt || !targetPrompt.trim()) {
      toast({
        title: "⚠️ Konu / Tema Gerekli",
        description: "Lütfen ne tür bir koleksiyon istediğinizi kısaca yazın.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setRecommendation(null);

    try {
      const res = await fetch("/api/ai/smart-collection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: targetPrompt }),
      });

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
    toast({
      title: "✏️ Forma Aktarıldı",
      description: "Başlık ve açıklama aşağıdaki forma dolduruldu. Dilediğiniz değişiklikleri yapıp kaydedebilirsiniz.",
    });
  };

  return (
    <div className="space-y-5">
      {/* Header Info */}
      {!hideHeader && (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
              Akıllı Koleksiyon Oluşturucu
              <span className="rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                AI Destekli
              </span>
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Bir tema yazın, yapay zekâ veritabanınızdaki eser ve sanatçılardan ideal bir koleksiyon oluştursun.
            </p>
          </div>
        </div>
      )}

      {/* Prompt Input & Search */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Örn: Anadolu'yu anlatan romanlar, Cumhuriyet dönemi şairleri..."
          className="flex-1 rounded-2xl border-2 border-black/10 bg-black/5 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-neutral-500 focus:border-blue-500"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleGenerate();
            }
          }}
        />
        <Button
          type="button"
          onClick={() => handleGenerate()}
          disabled={loading}
          className="rounded-2xl bg-blue-600 hover:bg-blue-700 font-bold text-white  px-6 py-3 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Hazırlanıyor...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Öneri Al
            </>
          )}
        </Button>
      </div>

      {/* Preset Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-neutral-500 dark:text-neutral-400 font-bold">Hızlı Öneriler:</span>
        {PRESET_PROMPTS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => {
              setPrompt(preset);
              handleGenerate(preset);
            }}
            className="rounded-2xl border dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 px-3 py-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 transition-all"
          >
            {preset}
          </button>
        ))}
      </div>

      {/* Recommendation Output Card */}
      {recommendation && (
        <div className="mt-4 space-y-5 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-5 backdrop-blur-md shadow-xl transition-all animate-in fade-in duration-300">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-black/5 pb-4 dark:border-white/5">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">📚</span>
                <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
                  "{recommendation.title}" Koleksiyonu
                </h3>
              </div>
              <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                {recommendation.description}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                onClick={handleTransferToForm}
                variant="outline"
                className="rounded-2xl border-blue-500/30 text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 text-xs font-bold"
              >
                <Edit3 className="mr-1.5 h-3.5 w-3.5" />
                Forma Aktar
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={handleDirectCreate}
                disabled={creating}
                className="rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md hover:scale-105 active:scale-95 text-xs"
              >
                {creating ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Zap className="mr-1.5 h-3.5 w-3.5 text-amber-300" />
                )}
                Bu Koleksiyonu Oluştur
              </Button>
            </div>
          </div>

          {/* Books Selection Grid */}
          {recommendation.books.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-blue-500" />
                  Seçilen Eserler ({selectedBookIds.size}/{recommendation.books.length})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {recommendation.books.map((book) => {
                  const isSelected = selectedBookIds.has(book.id);
                  return (
                    <div
                      key={book.id}
                      onClick={() => toggleBook(book.id)}
                      className={`flex items-center gap-3 p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                        isSelected
                          ? "border-blue-500/40 dark:bg-blue-500/10 bg-blue-50 text-neutral-900 dark:text-white"
                          : "border-black/5 bg-black/5 text-neutral-400 opacity-60 dark:border-white/5 dark:bg-white/5"
                      }`}
                    >
                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                          isSelected
                            ? "border-blue-500 bg-blue-600 text-white"
                            : "border-neutral-400 dark:border-neutral-600"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </div>

                      {book.image ? (
                        <div className="relative h-10 w-8 flex-shrink-0 overflow-hidden rounded-lg">
                          <Image src={book.image} alt={book.name} fill className="object-cover" />
                        </div>
                      ) : (
                        <div className="flex h-10 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-500/20 text-xs font-bold text-blue-500">
                          📖
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">{book.name}</p>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          {book.artistName}
                        </p>
                        {book.reason && (
                          <p className="text-[10px] text-blue-600 dark:text-blue-400 truncate mt-0.5">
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

          {/* Artists Selection Grid */}
          {recommendation.artists.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-indigo-500" />
                  Seçilen Yazar & Sanatçılar ({selectedArtistIds.size}/{recommendation.artists.length})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {recommendation.artists.map((artist) => {
                  const isSelected = selectedArtistIds.has(artist.id);
                  return (
                    <div
                      key={artist.id}
                      onClick={() => toggleArtist(artist.id)}
                      className={`flex items-center gap-3 p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                        isSelected
                          ? "border-indigo-500/40 dark:bg-indigo-500/10 bg-indigo-50 text-neutral-900 dark:text-white"
                          : "border-black/5 bg-black/5 text-neutral-400 opacity-60 dark:border-white/5 dark:bg-white/5"
                      }`}
                    >
                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                          isSelected
                            ? "border-indigo-500 bg-indigo-600 text-white"
                            : "border-neutral-400 dark:border-neutral-600"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </div>

                      {artist.image ? (
                        <div className="relative h-9 w-9 flex-shrink-0 overflow-hidden rounded-full">
                          <Image src={artist.image} alt={artist.name} fill className="object-cover" />
                        </div>
                      ) : (
                        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-500">
                          ✍️
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">{artist.name}</p>
                        {artist.reason && (
                          <p className="text-[10px] text-indigo-600 dark:text-indigo-300 truncate mt-0.5">
                            💡 {artist.reason}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
