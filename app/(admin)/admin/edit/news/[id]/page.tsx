"use client";

import { useState, useRef, useEffect, FormEvent } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import {
    Newspaper,
    Hash,
    Tag,
    ImageIcon,
    FileText,
    Save,
    Loader2,
    Sparkles,
    AlertCircle,
    X,
    Upload,
    Eye,
    Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import BackButton from "@/components/BackButton";
import { useToast } from "@/components/ui/use-toast";
import dynamic from "next/dynamic";
import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";

const MDEditor = dynamic(
    () => import("@uiw/react-md-editor").then((mod) => mod.default),
    { ssr: false }
);

interface FormData {
    title: string;
    content: string;
    tags: string;
    image: string;
    slug: string;
    isPublished: boolean;
}

export default function EditNews() {
    const router = useRouter();
    const paramsHook = useParams();
    const newsId = paramsHook.id as string;
    const { toast } = useToast();

    const [pageLoading, setPageLoading] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const errorRef = useRef<HTMLDivElement>(null);
    const [imageInput, setImageInput] = useState("");
    const [imageInputError, setImageInputError] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [formData, setFormData] = useState<FormData>({
        title: "",
        content: "",
        tags: "",
        image: "",
        slug: "",
        isPublished: false,
    });

    useEffect(() => {
        const abortController = new AbortController();

        const fetchNews = async () => {
            try {
                setPageLoading(true);
                const res = await fetch(`/api/admin/news/${newsId}`, {
                    signal: abortController.signal,
                });
                if (!res.ok) throw new Error("Haber bilgileri yüklenirken bir hata oluştu");
                const data = await res.json();
                setFormData({
                    title: data.title || "",
                    content: data.content || "",
                    tags: data.tags || "",
                    image: data.image || "",
                    slug: data.slug || "",
                    isPublished: data.isPublished || false,
                });
            } catch (err) {
                if (abortController.signal.aborted) return;
                setError(err instanceof Error ? err.message : "Bir hata oluştu");
            } finally {
                if (!abortController.signal.aborted) {
                    setPageLoading(false);
                }
            }
        };

        if (newsId) {
            fetchNews();
        }

        return () => {
            abortController.abort();
        };
    }, [newsId]);

    useEffect(() => {
        if (error && errorRef.current) {
            errorRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }, [error]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleContentChange = (value?: string) => {
        setFormData((prev) => ({
            ...prev,
            content: value || "",
        }));
    };

    const isValidUrl = (url: string) => {
        try {
            const trimmed = url.trim();
            if (trimmed.startsWith("/")) return true;
            const parsed = new URL(trimmed);
            return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
            return false;
        }
    };

    const generateSlugFromTitle = () => {
        if (formData.title.trim() === "") return;

        const replacements: Record<string, string> = {
            ı: "i", ğ: "g", ü: "u", ş: "s", ö: "o", ç: "c",
            İ: "i", Ğ: "g", Ü: "u", Ş: "s", Ö: "o", Ç: "c",
        };

        let slug = formData.title.toLowerCase();
        Object.keys(replacements).forEach((char) => {
            slug = slug.replaceAll(char, replacements[char as keyof typeof replacements]);
        });
        slug = slug.replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

        setFormData((prev) => ({ ...prev, slug }));
    };

    const uploadImage = async (file: File) => {
        if (!file) return;

        setUploading(true);
        setUploadError(null);
        const formDataUpload = new FormData();
        formDataUpload.append("image", file);
        formDataUpload.append("entityId", newsId);
        formDataUpload.append("entityType", "news");
        formDataUpload.append("purpose", "cover");

        try {
            const response = await fetch("/api/upload", {
                method: "POST",
                body: formDataUpload,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Sunucu hatası");
            }

            const data = await response.json();

            if (data.success) {
                setFormData((prev) => ({ ...prev, image: data.url }));
                return data.url;
            } else {
                setUploadError(data.error || "Resim yükleme başarısız oldu");
                return null;
            }
        } catch (error) {
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : "Resim yükleme sırasında bir hata oluştu";
            setUploadError(errorMessage);
            return null;
        } finally {
            setUploading(false);
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            await uploadImage(file);
        }
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const res = await fetch(`/api/admin/news/${newsId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });

            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.message || "Haber düzenlenirken hata oluştu");
            }

            toast({
                title: "Değişiklikler kaydedildi",
                description: `"${formData.title}" başarıyla güncellendi.`,
            });
            router.push("/admin/manage/news");
            router.refresh();
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : "Haber düzenlenirken hata oluştu";
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const filledFields = [
        formData.title,
        formData.slug,
        formData.content,
        formData.tags,
    ].filter(Boolean).length;

    const tagCount = formData.tags
        ? formData.tags.split(",").filter((t) => t.trim()).length
        : 0;

    if (pageLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px] gap-3">
                <Loader2 className="w-6 h-6 animate-spin dark:text-neutral-400 text-neutral-500" />
                <span className="dark:text-neutral-400 text-neutral-500 text-sm">Haber bilgileri yükleniyor...</span>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div>
                        <h1 className="text-3xl sm:text-[34px] font-semibold flex items-center gap-2.5 dark:text-white text-neutral-900 tracking-[-0.035em]">
                            {formData.title ? `${formData.title}` : "Haber Düzenleniyor"}
                        </h1>
                        <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
                            Haber içeriğini düzenleyin
                        </p>
                    </div>
                </div>
            </div>

            {/* Progress Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="relative overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-5">
                    <div className="hidden" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-11 h-11 rounded-[13px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
                            <Sparkles className="w-6 h-6 text-neutral-500 dark:text-neutral-400" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Tamamlanan</div>
                            <div className="text-[28px] leading-none font-semibold tracking-[-0.035em] tabular-nums dark:text-white">{filledFields}/4</div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-5">
                    <div className="hidden" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-11 h-11 rounded-[13px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
                            <Tag className="w-6 h-6 text-neutral-500 dark:text-neutral-400" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Etiketler</div>
                            <div className="text-[28px] leading-none font-semibold tracking-[-0.035em] tabular-nums dark:text-white">{tagCount}</div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-5">
                    <div className="hidden" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-11 h-11 rounded-[13px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
                            <ImageIcon className="w-6 h-6 text-neutral-500 dark:text-neutral-400" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">Görsel</div>
                            <div className="text-[28px] leading-none font-semibold tracking-[-0.035em] tabular-nums dark:text-white">{formData.image ? "✓" : "—"}</div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-5">
                    <div className="hidden" aria-hidden />
                    <div className="relative flex items-center gap-3">
                        <div className="w-11 h-11 rounded-[13px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
                            <FileText className="w-6 h-6 text-neutral-500 dark:text-neutral-400" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">İçerik</div>
                            <div className="text-[28px] leading-none font-semibold tracking-[-0.035em] tabular-nums dark:text-white">
                                {formData.content.length > 0 ? `${formData.content.length}` : "—"}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Error Alert */}
            {error && (
                <div ref={errorRef} className="flex items-center gap-3 p-4 rounded-2xl bg-red-500/[0.08] text-red-700 dark:text-red-300">
                    <AlertCircle className="w-5 h-5 dark:text-red-400 text-red-600 flex-shrink-0" />
                    <p className="dark:text-red-400 text-red-600 text-sm">{error}</p>
                    <button onClick={() => setError(null)} className="ml-auto">
                        <X className="w-4 h-4 dark:text-red-400 text-red-600" />
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Section 1: Temel Bilgiler */}
                <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
                            <Newspaper className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                        </div>
                        <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">Temel Bilgiler</h2>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                                <Newspaper className="w-3.5 h-3.5" />
                                Başlık
                            </Label>
                            <Input
                                type="text"
                                name="title"
                                placeholder="Örnek Haber Başlığı"
                                value={formData.title}
                                onChange={handleChange}
                                required
                                className="bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                                <Hash className="w-3.5 h-3.5" />
                                URL Slug
                            </Label>
                            <div className="flex gap-3">
                                <Input
                                    type="text"
                                    name="slug"
                                    placeholder="ornek-haber-basligi"
                                    value={formData.slug}
                                    onChange={handleChange}
                                    required
                                    className="flex-1 bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
                                />
                                <Button
                                    type="button"
                                    onClick={generateSlugFromTitle}
                                    className="dark:bg-white/5 bg-black/5 dark:border-white/5 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 active:scale-95 transition-all rounded-full"
                                >
                                    <Sparkles className="w-4 h-4 mr-2" />
                                    Otomatik Oluştur
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                                <Tag className="w-3.5 h-3.5" />
                                Etiketler (virgülle ayırın)
                            </Label>
                            <Input
                                type="text"
                                name="tags"
                                placeholder="edebiyat, roman, şiir"
                                value={formData.tags}
                                onChange={handleChange}
                                required
                                className="bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
                            />
                            {tagCount > 0 && (
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {formData.tags.split(",").filter((t) => t.trim()).map((tag, i) => (
                                        <span
                                            key={i}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-black/[0.05] text-neutral-700 dark:bg-white/[0.08] dark:text-neutral-200"
                                        >
                                            <Tag className="w-3 h-3" />
                                            {tag.trim()}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Section 2: Kapak Görseli */}
                <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
                            <ImageIcon className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                        </div>
                        <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">Kapak Görseli</h2>
                    </div>

                    <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row gap-3">
                            <Input
                                type="text"
                                placeholder="Görsel URL'si girin veya dosya yükleyin"
                                value={imageInput}
                                onChange={(e) => {
                                    setImageInput(e.target.value);
                                    if (imageInputError) setImageInputError(null);
                                }}
                                className="flex-1 bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
                            />
                            <Button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={uploading}
                                className="!bg-blue-600 hover:!bg-blue-700 text-white active:scale-95 transition-all rounded-full"
                            >
                                {uploading ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <Upload className="w-4 h-4 mr-2" />
                                )}
                                {uploading ? "Yükleniyor..." : "Yükle"}
                            </Button>
                            <Button
                                type="button"
                                onClick={() => {
                                    if (imageInput.trim()) {
                                        if (!isValidUrl(imageInput.trim())) {
                                            setImageInputError(
                                                "Geçerli bir URL girin (http:// veya https:// ile başlamalı)"
                                            );
                                            return;
                                        }
                                        setImageInputError(null);
                                        setFormData((prev) => ({ ...prev, image: imageInput.trim() }));
                                        setImageInput("");
                                    }
                                }}
                                className="!bg-blue-600 hover:!bg-blue-500 text-white active:scale-95 transition-all rounded-full"
                            >
                                <Plus className="w-4 h-4 mr-2" />
                                Ekle
                            </Button>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                accept="image/*"
                                className="hidden"
                            />
                        </div>
                        {uploadError && (
                            <p className="text-sm dark:text-red-400 text-red-600 flex items-center gap-1.5">
                                <AlertCircle className="w-3.5 h-3.5" />
                                {uploadError}
                            </p>
                        )}
                        {imageInputError && (
                            <p className="text-sm dark:text-red-400 text-red-600 flex items-center gap-1.5">
                                <AlertCircle className="w-3.5 h-3.5" />
                                {imageInputError}
                            </p>
                        )}
                        {formData.image ? (
                            <div className="flex items-center gap-4 p-3 rounded-2xl dark:bg-white/5 bg-black/5">
                                <div className="relative h-24 w-24 rounded-xl overflow-hidden flex-shrink-0">
                                    <Image
                                        src={formData.image}
                                        alt="Kapak görseli"
                                        fill
                                        className="object-cover"
                                    />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium dark:text-white text-neutral-900">Kapak görseli yüklendi</p>
                                    <p className="text-xs dark:text-neutral-400 text-neutral-500 truncate mt-1">{formData.image}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setFormData((prev) => ({ ...prev, image: "" }))}
                                    className="dark:text-neutral-400 text-neutral-500 dark:hover:text-red-400 hover:text-red-500 transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-10 rounded-2xl border-3 border-dashed dark:border-white/5 border-black/5">
                                <ImageIcon className="w-8 h-8 dark:text-neutral-600 text-neutral-300 mb-2" />
                                <p className="text-sm dark:text-neutral-500 text-neutral-400">Henüz kapak görseli eklenmedi</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Section 3: İçerik */}
                <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
                            <FileText className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                        </div>
                        <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">İçerik</h2>
                        {formData.content.length > 0 && (
                            <span className="ml-2 h-5 px-2 text-xs rounded-full bg-black/[0.06] text-neutral-600 dark:bg-white/[0.1] dark:text-neutral-300 flex items-center justify-center">
                                {formData.content.length} karakter
                            </span>
                        )}
                    </div>

                    <div className="space-y-4">
                        <div data-color-mode="auto">
                            <MDEditor
                                value={formData.content}
                                onChange={handleContentChange}
                                height={500}
                                preview="live"
                                hideToolbar={false}
                                enableScroll={true}
                                textareaProps={{
                                    placeholder: "Haber içeriğini markdown formatında yazın...",
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* Section 4: Yayınlama & Kaydet */}
                <div className="sticky bottom-[8.75rem] lg:bottom-4 z-30 rounded-[22px] border border-black/[0.08] bg-white/85 backdrop-blur-xl backdrop-saturate-150 shadow-[0_18px_50px_-20px_rgb(0_0_0/0.35)] dark:border-white/10 dark:bg-neutral-900/85 p-4 sm:px-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <button
                                type="button"
                                onClick={() =>
                                    setFormData((prev) => ({ ...prev, isPublished: !prev.isPublished }))
                                }
                                className={`relative w-12 h-7 rounded-full transition-all duration-200 ${formData.isPublished
                                        ? "bg-green-500"
                                        : "dark:bg-white/10 bg-black/10"
                                    }`}
                            >
                                <div
                                    className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-200 ${formData.isPublished ? "left-6" : "left-1"
                                        }`}
                                />
                            </button>
                            <div>
                                <p className="text-sm font-medium dark:text-white text-neutral-900">
                                    {formData.isPublished ? "Yayında" : "Taslak"}
                                </p>
                                <p className="text-xs dark:text-neutral-400 text-neutral-500">
                                    {formData.isPublished
                                        ? "Haber herkese açık olacak"
                                        : "Haber taslak olarak kaydedilecek"}
                                </p>
                            </div>
                        </div>

                        <Button
                            type="submit"
                            disabled={loading}
                            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white font-medium active:scale-[0.98] transition-all rounded-full px-7 h-11 text-[15px] shadow-[0_8px_24px_-8px_rgb(69_82_230/0.6)]"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                    Kaydediliyor...
                                </>
                            ) : (
                                <>
                                    <Save className="w-5 h-5 mr-2" />
                                    Değişiklikleri Kaydet
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}