"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BackButton from "@/components/BackButton";
import { useToast } from "@/components/ui/use-toast";
import { BannerUploadSection } from "@/components/BannerUploadSection";
import { SmartCollectionGenerator } from "@/components/collections/SmartCollectionGenerator";
import { BookOpen, User, Sparkles, X } from "lucide-react";

export default function NewCollectionPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
  });

  const [attachedBookIds, setAttachedBookIds] = useState<string[]>([]);
  const [attachedArtistIds, setAttachedArtistIds] = useState<string[]>([]);

  useEffect(() => {
    if (status === "loading") return;

    if (!session) {
      redirect("/koleksiyonlar");
    }
  }, [session, status]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const createCollection = async (
    title: string,
    description: string,
    bookIds: string[] = [],
    artistIds: string[] = [],
    banner: string = "",
    bannerPosition: string = "50"
  ) => {
    const response = await fetch("/api/collections", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title,
        description,
        banner,
        bannerPosition,
        bookIds,
        artistIds,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Koleksiyon oluşturulamadı");
    }

    const createdCollection = await response.json();
    return createdCollection;
  };

  const handleDirectCreateFromAi = async (
    title: string,
    description: string,
    bookIds: string[],
    artistIds: string[]
  ) => {
    try {
      const collection = await createCollection(title, description, bookIds, artistIds);
      toast({
        title: "🎉 Koleksiyon Oluşturuldu!",
        description: `"${title}" koleksiyonu ${bookIds.length + artistIds.length} öğe ile başarıyla oluşturuldu.`,
      });
      setIsAiModalOpen(false);
      router.push(`/koleksiyonlar/${collection.id || ""}`);
    } catch (error: any) {
      toast({
        title: "Hata",
        description: error.message || "Koleksiyon oluşturulurken bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  const handleApplyRecommendationFromAi = (
    title: string,
    description: string,
    bookIds: string[],
    artistIds: string[]
  ) => {
    setFormData({
      title: title.slice(0, 30),
      description: description.slice(0, 300),
    });
    setAttachedBookIds(bookIds);
    setAttachedArtistIds(artistIds);
    setIsAiModalOpen(false);
    toast({
      title: "✨ Öneri Uygulandı!",
      description: "Yapay zekâ tarafından hazırlanan başlık, açıklama ve ögeler forma aktarıldı.",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      toast({
        title: "Hata",
        description: "Başlık gereklidir",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    const htmlForm = e.currentTarget as HTMLFormElement;
    const data = new FormData(htmlForm);
    const banner = (data.get("banner") as string) || "";
    const bannerPosition = (data.get("bannerPosition") as string) || "50";

    try {
      const collection = await createCollection(
        formData.title,
        formData.description,
        attachedBookIds,
        attachedArtistIds,
        banner,
        bannerPosition
      );

      toast({
        title: "Başarılı",
        description: "Koleksiyon başarıyla oluşturuldu",
      });

      router.push(`/koleksiyonlar/${collection.id || ""}`);
    } catch (error) {
      toast({
        title: "Hata",
        description: error instanceof Error ? error.message : "Bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="container mx-auto p-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex justify-center items-center h-64">
            <p className="text-neutral-400">Yükleniyor...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-3 sm:p-4">
      <div className="max-w-2xl mx-auto space-y-5 sm:space-y-6">
        {/* Top Navigation & AI Action Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BackButton />
            <h1 className="text-xl sm:text-2xl font-bold truncate">Yeni Koleksiyon</h1>
          </div>

          {/* AI Recommendation Open Button */}
          <button
            type="button"
            onClick={() => setIsAiModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm transition-all hover:scale-105 active:scale-95 shadow-md shadow-blue-500/20 shrink-0"
          >
            <Sparkles size={15} className="text-amber-300" />
            <span>AI ile Öneri Al</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5 flex flex-col">
            <label htmlFor="title" className="text-xs sm:text-sm font-semibold text-neutral-700 dark:text-neutral-300">
              Başlık <span className="text-red-500">*</span>
            </label>
            <Input
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="Koleksiyon başlığı"
              required
              maxLength={30}
              className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border-2 dark:text-neutral-200 text-neutral-800 rounded-2xl h-11 text-sm focus:border-blue-500 transition-all"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-1.5 flex flex-col">
            <label htmlFor="description" className="text-xs sm:text-sm font-semibold text-neutral-700 dark:text-neutral-300">
              Açıklama <span className="text-red-500">*</span>
            </label>
            <Textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Koleksiyon hakkında kısa bir açıklama..."
              rows={3}
              maxLength={300}
              required
              className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border-2 dark:text-neutral-200 text-neutral-800 rounded-2xl text-sm focus:border-blue-500 transition-all resize-none"
              disabled={isLoading}
            />
          </div>

          {/* Attached Items Indicator (if populated via AI or selection) */}
          {(attachedBookIds.length > 0 || attachedArtistIds.length > 0) && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-700 dark:text-blue-300">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-bold flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  Ekli Ögeler:
                </span>
                {attachedBookIds.length > 0 && (
                  <span className="flex items-center gap-1 bg-blue-500/15 px-2 py-0.5 rounded-lg font-medium">
                    <BookOpen className="h-3 w-3" />
                    {attachedBookIds.length} Eser
                  </span>
                )}
                {attachedArtistIds.length > 0 && (
                  <span className="flex items-center gap-1 bg-blue-500/15 px-2 py-0.5 rounded-lg font-medium">
                    <User className="h-3 w-3" />
                    {attachedArtistIds.length} Sanatçı
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setAttachedBookIds([]);
                  setAttachedArtistIds([]);
                }}
                className="text-[11px] font-bold text-red-500 hover:underline shrink-0"
              >
                Temizle
              </button>
            </div>
          )}

          <div className="space-y-1.5 flex flex-col">
            <label className="text-xs sm:text-sm font-semibold text-neutral-700 dark:text-neutral-300">
              Kapak Fotoğrafı
            </label>
            <BannerUploadSection
              userId={session?.user?.id || "temp-col"}
              entityType="collection"
            />
          </div>

          <Button 
            type="submit" 
            className="w-full h-11 !bg-blue-600 text-white hover:!bg-blue-700 font-bold hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 rounded-2xl shadow-lg shadow-blue-500/20 text-sm"
            disabled={isLoading}
          >
            {isLoading ? "Oluşturuluyor..." : "Koleksiyon Oluştur"}
          </Button>
        </form>
      </div>

      {/* AI ÖNERİ MODAL DIALOG - COMPACT MOBILE BOTTOM SHEET & DESKTOP DIALOG */}
      {isAiModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsAiModalOpen(false);
            }
          }}
        >
          <div className="relative w-full sm:max-w-2xl max-h-[92dvh] sm:max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl dark:bg-neutral-900 bg-white border-t sm:border-2 dark:border-white/10 border-black/10 shadow-2xl overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
            
            {/* Mobile Sheet Handle Indicator */}
            <div className="w-12 h-1 rounded-full bg-neutral-300 dark:bg-neutral-700 mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />

            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 border-b dark:border-white/10 border-black/10 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-500/20 shrink-0">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-neutral-900 dark:text-white flex items-center gap-1.5 truncate">
                    Akıllı Koleksiyon Asistanı
                  </h2>
                  <p className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    Yapay zekâ ile koleksiyonunuza uygun eser ve sanatçıları keşfedin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAiModalOpen(false)}
                className="p-1.5 sm:p-2 rounded-xl dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-all shrink-0 ml-2"
                aria-label="Kapat"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 overscroll-contain">
              <SmartCollectionGenerator
                onApplyRecommendation={handleApplyRecommendationFromAi}
                onDirectCreate={handleDirectCreateFromAi}
                hideHeader
                onClose={() => setIsAiModalOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
