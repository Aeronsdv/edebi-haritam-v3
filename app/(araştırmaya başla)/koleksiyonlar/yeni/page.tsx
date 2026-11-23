"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import { BannerUploadSection } from "@/components/BannerUploadSection";
import { SmartCollectionGenerator } from "@/components/collections/SmartCollectionGenerator";
import { BookOpen, User, Sparkles, X, Loader2, Library } from "lucide-react";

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

    if (!session) router.replace("/koleksiyonlar/kesfet");
  }, [session, status, router]);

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
        title: "Koleksiyon oluşturuldu",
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
      title: "Öneri forma aktarıldı",
      description: "Başlığı ve açıklamayı dilediğiniz gibi düzenleyebilirsiniz.",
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

  if (status === "loading" || !session) {
    return (
      <div className="mx-auto max-w-5xl animate-pulse px-5 pt-10">
        <div className="h-12 w-1/2 rounded-2xl bg-black/[0.06] dark:bg-white/[0.07]" />
        <div className="mt-8 h-72 rounded-[24px] bg-black/[0.04] dark:bg-white/[0.04]" />
      </div>
    );
  }

  const fieldCls =
    "w-full rounded-xl border border-black/[0.08] bg-white px-3.5 text-[15px] outline-none ring-blue-500/30 placeholder:text-neutral-400 focus:border-blue-500/50 focus:ring-4 disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.04]";
  const itemCount = attachedBookIds.length + attachedArtistIds.length;

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 lg:px-10">
      <motion.header
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col gap-5 pb-8 pt-6 sm:flex-row sm:items-end sm:justify-between lg:pt-10"
      >
        <div>
          <Link href="/koleksiyonlar" className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 hover:underline dark:text-blue-400">
            Koleksiyonlarım
          </Link>
          <h1 className="mt-1 text-4xl font-semibold tracking-[-0.04em] sm:text-[52px] sm:leading-[1.04]">Yeni koleksiyon</h1>
          <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-neutral-500 dark:text-neutral-400">
            Bir ad ve kısa bir açıklama yeter. Sanatçıları, eserleri ve rotaları sonra ekleyebilirsiniz.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAiModalOpen(true)}
          className="press inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          <Sparkles className="size-4" /> AI ile öner
        </button>
      </motion.header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <label htmlFor="title" className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Ad</label>
              <span className="text-[12px] tabular-nums text-neutral-400">{formData.title.length}/30</span>
            </div>
            <input
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="Örn. Boğaz'ın şairleri"
              required
              maxLength={30}
              autoFocus
              disabled={isLoading}
              className={`${fieldCls} h-12 text-[17px] font-medium`}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <label htmlFor="description" className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Açıklama</label>
              <span className="text-[12px] tabular-nums text-neutral-400">{formData.description.length}/300</span>
            </div>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Bu koleksiyon neyi bir araya getiriyor?"
              rows={4}
              maxLength={300}
              required
              disabled={isLoading}
              className={`${fieldCls} resize-none py-3 leading-relaxed`}
            />
          </div>

          <AnimatePresence>
            {itemCount > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-blue-600/[0.06] px-4 py-3 text-[14px] dark:bg-blue-400/10">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Sparkles className="size-4 text-blue-600 dark:text-blue-400" />
                    {attachedBookIds.length > 0 && <span className="flex items-center gap-1"><BookOpen className="size-4 text-neutral-500" /> {attachedBookIds.length} eser</span>}
                    {attachedArtistIds.length > 0 && <span className="flex items-center gap-1"><User className="size-4 text-neutral-500" /> {attachedArtistIds.length} sanatçı</span>}
                    <span className="text-neutral-500">eklenecek</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachedBookIds([]);
                      setAttachedArtistIds([]);
                    }}
                    className="text-[13px] font-medium text-neutral-500 hover:text-red-500"
                  >
                    Kaldır
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-2">
            <label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Kapak fotoğrafı <span className="font-normal text-neutral-400">· isteğe bağlı</span></label>
            <BannerUploadSection userId={session?.user?.id || "temp-col"} entityType="collection" />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Link href="/koleksiyonlar" className="press inline-flex h-11 items-center rounded-full px-5 text-[15px] font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.08]">
              Vazgeç
            </Link>
            <button
              type="submit"
              disabled={isLoading || !formData.title.trim()}
              className="press inline-flex h-11 items-center gap-2 rounded-full bg-blue-600 px-6 text-[15px] font-medium text-white hover:bg-blue-500 disabled:opacity-40"
            >
              {isLoading && <Loader2 className="size-4 animate-spin" />}
              {isLoading ? "Oluşturuluyor…" : "Oluştur"}
            </button>
          </div>
        </form>

        {/* Canlı önizleme */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-neutral-400">Önizleme</p>
          <div className="overflow-hidden rounded-[24px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
            <div className="relative flex aspect-[16/9] items-end overflow-hidden bg-gradient-to-br from-neutral-100 to-neutral-200 p-5 dark:from-white/[0.06] dark:to-white/[0.02]">
              <span aria-hidden className="pointer-events-none absolute -right-2 -top-8 select-none font-serif text-[180px] leading-none text-neutral-900/10 dark:text-white/10">
                {(formData.title.trim().charAt(0) || "K").toLocaleUpperCase("tr")}
              </span>
              <Library className="relative size-6 text-neutral-400" strokeWidth={1.4} />
            </div>
            <div className="p-5">
              <p className="line-clamp-1 text-[17px] font-semibold tracking-[-0.015em]">{formData.title || "Koleksiyon adı"}</p>
              <p className="mt-1 line-clamp-2 min-h-[2.6em] text-[14px] leading-snug text-neutral-500">{formData.description || "Açıklama burada görünecek."}</p>
              <p className="mt-4 text-[13px] text-neutral-500">{itemCount > 0 ? `${itemCount} öğe` : "Henüz boş"}</p>
            </div>
          </div>
        </aside>
      </div>

      {/* Yapay zekâ önerisi */}
      <AnimatePresence>
        {isAiModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={(e) => e.target === e.currentTarget && setIsAiModalOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl dark:bg-neutral-900 sm:max-h-[88vh] sm:max-w-2xl sm:rounded-[28px]"
            >
              <div className="mx-auto mb-1 mt-2.5 h-1 w-10 shrink-0 rounded-full bg-black/15 dark:bg-white/20 sm:hidden" />
              <div className="flex shrink-0 items-center justify-between gap-3 px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Koleksiyon asistanı</h2>
                  <p className="truncate text-[13px] text-neutral-500">Bir tema yazın; uygun eser ve sanatçıları önersin.</p>
                </div>
                <button type="button" onClick={() => setIsAiModalOpen(false)} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 hover:bg-black/[0.08] dark:bg-white/[0.08]" aria-label="Kapat">
                  <X className="size-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6 sm:px-6">
                <SmartCollectionGenerator
                  onApplyRecommendation={handleApplyRecommendationFromAi}
                  onDirectCreate={handleDirectCreateFromAi}
                  hideHeader
                  onClose={() => setIsAiModalOpen(false)}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
