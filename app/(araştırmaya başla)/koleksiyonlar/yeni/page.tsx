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
import posthog from "posthog-js";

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
      posthog.capture("collection_created", {
        creation_method: "ai_direct",
        book_count: bookIds.length,
        artist_count: artistIds.length,
      });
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
      description: "Yapay zeka tarafından hazırlanan başlık, açıklama ve ögeler forma aktarıldı.",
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

      posthog.capture("collection_created", {
        creation_method: attachedBookIds.length > 0 || attachedArtistIds.length > 0 ? "ai_assisted" : "manual",
        book_count: attachedBookIds.length,
        artist_count: attachedArtistIds.length,
        has_banner: Boolean(banner),
      });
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
    <div className="container mx-auto p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BackButton />
            <h1 className="text-2xl font-bold">Yeni Koleksiyon</h1>
          </div>

          {/* AI Öneri Modal Açma Butonu */}
          <button
            type="button"
            onClick={() => setIsAiModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm transition-all hover:scale-105 active:scale-95 shrink-0"
          >
            <Sparkles size={16} />
            <span>AI ile Öneri Al</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2 flex flex-col">
            <label htmlFor="title" className="text-sm font-medium">
              Başlık
            </label>
            <Input
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="Koleksiyon başlığı"
              required
              maxLength={30}
              className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-400 text-neutral-500 rounded-xl"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2 flex flex-col">
            <label htmlFor="description" className="text-sm font-medium">
              Açıklama
            </label>
            <Textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Koleksiyon hakkında kısa bir açıklama"
              rows={4}
              maxLength={300}
              required
              className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-400 text-neutral-500 rounded-xl"
              disabled={isLoading}
            />
          </div>

          {/* Attached Items Indicator (if populated via AI or selection) */}
          {(attachedBookIds.length > 0 || attachedArtistIds.length > 0) && (
            <div className="flex items-center gap-4 rounded-xl border border-violet-500/20 bg-violet-500/10 p-3 text-xs text-violet-700 dark:text-violet-300">
              <span className="font-semibold">Ekli Ögeler:</span>
              {attachedBookIds.length > 0 && (
                <span className="flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5" />
                  {attachedBookIds.length} Eser
                </span>
              )}
              {attachedArtistIds.length > 0 && (
                <span className="flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  {attachedArtistIds.length} Sanatçı
                </span>
              )}
            </div>
          )}

          <div className="space-y-2 flex flex-col">
            <label className="text-sm font-medium">
              Kapak Fotoğrafı
            </label>
            <BannerUploadSection
              userId={session?.user?.id || "temp-col"}
              entityType="collection"
            />
          </div>

          <Button 
            type="submit" 
            className="w-full !bg-blue-600 text-white hover:text-neutral-900 hover:!bg-blue-700 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 rounded-xl"
            disabled={isLoading}
          >
            {isLoading ? "Oluşturuluyor..." : "Koleksiyon Oluştur"}
          </Button>
        </form>
      </div>

      {/* AI ÖNERİ MODAL DIALOG */}
      {isAiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl dark:bg-neutral-900/95 bg-white/95 border-2 dark:border-white/10 border-black/10 p-6 md:p-8 backdrop-blur-xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-4 border-b dark:border-white/10 border-black/10 gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2 flex-wrap">
                    Akıllı Koleksiyon Oluşturucu
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    Bir tema yazın, yapay zekâ veritabanınızdaki eser ve sanatçılardan ideal bir koleksiyon oluştursun.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAiModalOpen(false)}
                className="p-2.5 rounded-2xl dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 text-neutral-400 hover:text-white transition-all border border-transparent dark:hover:border-white/10 shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <SmartCollectionGenerator
              onApplyRecommendation={handleApplyRecommendationFromAi}
              onDirectCreate={handleDirectCreateFromAi}
              hideHeader
            />
          </div>
        </div>
      )}
    </div>
  );
}
