"use client";

import { useState, useRef, useEffect, FormEvent, ChangeEvent } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import {
  Trash2,
  Save,
  BookOpen,
  ImageIcon,
  FileText,
  Calendar,
  Tag,
  Upload,
  Plus,
  X,
  Loader2,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import BackButton from "@/components/BackButton";
import { useToast } from "@/components/ui/use-toast";
import dynamic from 'next/dynamic';
import { AdminAiEnrichBar, AiFieldButton } from "@/components/admin/AdminAiEnrichBar";

const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);

interface FormData {
  name: string;
  image: string;
  content: string;
  content_info: string;
  content_summary: string;
  content_section: string;
  content_critism: string;
  content_edb: string;
  book_type: string;
  book_date: string;
  isPublished: boolean;
}

export default function EditBookPage() {
  const router = useRouter();
  const params = useParams();
  const bookId = params.id as string;
  const { toast } = useToast();

  const [form, setForm] = useState<FormData>({
    name: "",
    image: "",
    content: "",
    content_info: "",
    content_summary: "",
    content_section: "",
    content_critism: "",
    content_edb: "",
    book_type: "",
    book_date: "",
    isPublished: false,
  });

  const [pageLoading, setPageLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const [imageInput, setImageInput] = useState("");
  const [imageInputError, setImageInputError] = useState<string | null>(null);

  useEffect(() => {
    if (error && errorRef.current) {
      errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [error]);

  useEffect(() => {
    const abortController = new AbortController();

    const fetchBook = async () => {
      try {
        setPageLoading(true);
        const response = await fetch(`/api/book/${bookId}`, {
          signal: abortController.signal,
        });

        if (!response.ok) {
          throw new Error('Eser bilgileri yüklenirken bir hata oluştu');
        }

        const data = await response.json();
        setForm({
          name: data.name || '',
          image: data.image || '',
          content: data.content || '',
          content_info: data.content_info || '',
          content_summary: data.content_summary || '',
          content_section: data.content_section || '',
          content_critism: data.content_critism || '',
          content_edb: data.content_edb || '',
          book_type: data.book_type || '',
          book_date: data.book_date || '',
          isPublished: data.isPublished || false,
        });
      } catch (err) {
        if (abortController.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        if (!abortController.signal.aborted) {
          setPageLoading(false);
        }
      }
    };

    if (bookId) {
      fetchBook();
    }

    return () => {
      abortController.abort();
    };
  }, [bookId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const isValidUrl = (url: string) => {
    try {
      const trimmed = url.trim();
      if (trimmed.startsWith('/')) return true;
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadImage = async (file: File) => {
    if (!file) return;

    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append('image', file);
    formData.append('entityId', bookId);
    formData.append('entityType', 'book');
    formData.append('purpose', 'cover');

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Sunucu hatası');
      }

      const data = await response.json();

      if (data.success) {
        setForm(prev => ({
          ...prev,
          image: data.url
        }));
        return data.url;
      } else {
        setUploadError(data.error || 'Resim yükleme başarısız oldu');
        return null;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Resim yükleme sırasında bir hata oluştu';
      setUploadError(errorMessage);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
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
      const response = await fetch(`/api/admin/books/${bookId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Eser düzenlenirken hata oluştu");
      }

      toast({
        title: "Değişiklikler kaydedildi",
        description: `${form.name} başarıyla güncellendi.`,
      });
      router.push('/admin/manage/books');
      router.refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Eser düzenlenirken hata oluştu";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const filledFields = [form.name, form.image, form.content].filter(Boolean).length;
  const contentFields = [form.content, form.content_info, form.content_summary, form.content_section, form.content_critism, form.content_edb].filter(Boolean).length;

  if (pageLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-6 h-6 animate-spin dark:text-neutral-400 text-neutral-500" />
        <span className="dark:text-neutral-400 text-neutral-500 text-sm">Eser bilgileri yükleniyor...</span>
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
              {form.name ? `${form.name} Düzenleniyor` : 'Eser Düzenleniyor'}
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Eser bilgilerini düzenleyin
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
              <div className="text-[28px] leading-none font-semibold tracking-[-0.035em] tabular-nums dark:text-white">{filledFields}/3</div>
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
              <div className="text-sm dark:text-neutral-400 text-neutral-500">İçerik Alanı</div>
              <div className="text-[28px] leading-none font-semibold tracking-[-0.035em] tabular-nums dark:text-white">{contentFields}/6</div>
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
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Tür</div>
              <div className="text-2xl font-semibold dark:text-white truncate max-w-[120px]">{form.book_type || '—'}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-5">
          <div className="hidden" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-11 h-11 rounded-[13px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <Calendar className="w-6 h-6 text-neutral-500 dark:text-neutral-400" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Yayın Tarihi</div>
              <div className="text-2xl font-semibold dark:text-white truncate max-w-[120px]">{form.book_date || '—'}</div>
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
              <BookOpen className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            </div>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">Temel Bilgiler</h2>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                Eser Adı
              </Label>
              <Input
                type="text"
                name="name"
                placeholder="örn: Kuyucaklı Yusuf"
                value={form.name}
                onChange={handleChange}
                required
                className="bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  Kitap Türü
                </Label>
                <Input
                  type="text"
                  name="book_type"
                  placeholder="örn: Roman"
                  value={form.book_type}
                  onChange={handleChange}
                  className="bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Yayın Tarihi
                </Label>
                <Input
                  type="text"
                  name="book_date"
                  placeholder="örn: 1937"
                  value={form.book_date}
                  onChange={handleChange}
                  className="bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Kapak Resmi */}
        <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <ImageIcon className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            </div>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">Kapak Resmi</h2>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                type="text"
                placeholder="Resim URL'si girin veya dosya yükleyin"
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
                {uploading ? 'Yükleniyor...' : 'Yükle'}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (imageInput.trim()) {
                    if (!isValidUrl(imageInput.trim())) {
                      setImageInputError('Geçerli bir URL girin (http:// veya https:// ile başlamalı)');
                      return;
                    }
                    setImageInputError(null);
                    setForm(prev => ({ ...prev, image: imageInput.trim() }));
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
                onChange={(e) => handleFileChange(e)}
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
            {form.image && (
              <div className="flex items-center gap-4 p-3 rounded-2xl dark:bg-white/5 bg-black/5">
                <div className="relative h-24 w-24 rounded-xl overflow-hidden flex-shrink-0">
                  <Image
                    src={form.image}
                    alt="Yüklenen resim"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium dark:text-white text-neutral-900">Kapak resmi yüklendi</p>
                  <p className="text-xs dark:text-neutral-400 text-neutral-500 truncate mt-1">{form.image}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, image: '' }))}
                  className="dark:text-neutral-400 text-neutral-500 dark:hover:text-red-400 hover:text-red-500 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Section 3: İçerikler */}
        <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6 space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <FileText className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            </div>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">İçerikler</h2>
          </div>

          <AdminAiEnrichBar
            type="book"
            name={form.name}
            fields={{
              content_tr: form.content_info || form.content || '',
              content_summary: form.content_summary,
              content_critism: form.content_critism,
              content_edb: form.content_edb,
            }}
            onEnrich={(enriched) => setForm((prev) => ({ ...prev, ...enriched }))}
          />

          <div className="space-y-5 pt-2">
            <div className="flex flex-col gap-2">
              <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                İçerik
              </Label>
              <div data-color-mode="auto">
                <MDEditor
                  value={form.content}
                  onChange={(val) => setForm(prev => ({ ...prev, content: val || '' }))}
                  height={250}
                  preview="edit"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                Kitap Hakkında
              </Label>
              <div data-color-mode="auto">
                <MDEditor
                  value={form.content_info}
                  onChange={(val) => setForm(prev => ({ ...prev, content_info: val || '' }))}
                  height={250}
                  preview="edit"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                  Özet
                </Label>
                <AiFieldButton
                  label="🤖 AI ile Özet Oluştur"
                  action="generate_summary"
                  type="book"
                  name={form.name}
                  fields={{
                    content_tr: form.content_info || form.content || '',
                    content_summary: form.content_summary,
                  }}
                  onEnrich={(enriched) => setForm((prev) => ({ ...prev, ...enriched }))}
                />
              </div>
              <div data-color-mode="auto">
                <MDEditor
                  value={form.content_summary}
                  onChange={(val) => setForm(prev => ({ ...prev, content_summary: val || '' }))}
                  height={250}
                  preview="edit"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                Bölümler
              </Label>
              <div data-color-mode="auto">
                <MDEditor
                  value={form.content_section}
                  onChange={(val) => setForm(prev => ({ ...prev, content_section: val || '' }))}
                  height={250}
                  preview="edit"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                  Eleştiriler
                </Label>
                <AiFieldButton
                  label="🤖 AI ile Eleştiri Oluştur"
                  action="generate_critism"
                  type="book"
                  name={form.name}
                  fields={{
                    content_tr: form.content_info || form.content || '',
                    content_critism: form.content_critism,
                  }}
                  onEnrich={(enriched) => setForm((prev) => ({ ...prev, ...enriched }))}
                />
              </div>
              <div data-color-mode="auto">
                <MDEditor
                  value={form.content_critism}
                  onChange={(val) => setForm(prev => ({ ...prev, content_critism: val || '' }))}
                  height={250}
                  preview="edit"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                  Edebi Değeri
                </Label>
                <AiFieldButton
                  label="🤖 AI ile Tahlil Oluştur"
                  action="generate_edb"
                  type="book"
                  name={form.name}
                  fields={{
                    content_tr: form.content_info || form.content || '',
                    content_edb: form.content_edb,
                  }}
                  onEnrich={(enriched) => setForm((prev) => ({ ...prev, ...enriched }))}
                />
              </div>
              <div data-color-mode="auto">
                <MDEditor
                  value={form.content_edb}
                  onChange={(val) => setForm(prev => ({ ...prev, content_edb: val || '' }))}
                  height={250}
                  preview="edit"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 4: Yayınlama & Kaydet */}
        <div className="sticky bottom-[8.75rem] lg:bottom-4 z-30 rounded-[22px] border border-black/[0.08] bg-white/85 backdrop-blur-xl backdrop-saturate-150 shadow-[0_18px_50px_-20px_rgb(0_0_0/0.35)] dark:border-white/10 dark:bg-neutral-900/85 p-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setForm(prev => ({ ...prev, isPublished: !prev.isPublished }))}
                className={`relative w-12 h-7 rounded-full transition-all duration-200 ${
                  form.isPublished
                    ? 'bg-green-500'
                    : 'dark:bg-white/10 bg-black/10'
                }`}
              >
                <div
                  className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-200 ${
                    form.isPublished ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
              <div>
                <p className="text-sm font-medium dark:text-white text-neutral-900">
                  {form.isPublished ? 'Yayında' : 'Taslak'}
                </p>
                <p className="text-xs dark:text-neutral-400 text-neutral-500">
                  {form.isPublished
                    ? 'Eser herkese açık olacak'
                    : 'Eser taslak olarak kaydedilecek'}
                </p>
              </div>
            </div>
            <input type="hidden" name="isPublished" value={form.isPublished ? 'true' : 'false'} />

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
