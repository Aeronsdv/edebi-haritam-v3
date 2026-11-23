"use client";

import { useState, useRef, useEffect, FormEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  BookOpen,
  Hash,
  User,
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
  Search,
  ChevronDown,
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
  id: string;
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
  artistId: string;
  isPublished: boolean;
}

export default function AddBookPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<FormData>({
    id: "",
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
    artistId: "",
    isPublished: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const [artists, setArtists] = useState<{ id: string; name: string }[]>([]);
  const [imageInput, setImageInput] = useState("");
  const [imageInputError, setImageInputError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasFetchedArtists = useRef(false);
  const [artistSearchQuery, setArtistSearchQuery] = useState("");
  const [showArtistDropdown, setShowArtistDropdown] = useState(false);

  useEffect(() => {
    if (error && errorRef.current) {
      errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [error]);

  useEffect(() => {
    if (hasFetchedArtists.current) return;
    hasFetchedArtists.current = true;

    const fetchArtists = async () => {
      try {
        const res = await fetch("/api/artists/list");
        if (!res.ok) throw new Error("Sanatçılar yüklenemedi");

        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setArtists(list.map((a: { id: string; name: string }) => ({ id: a.id, name: a.name })));
      } catch (err) {
        if (err instanceof Error) {
          console.error(err.message);
        }
      }
    };

    fetchArtists();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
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

  const uploadImage = async (file: File) => {
    if (!file) return;

    if (!form.id) {
      setUploadError('Lütfen önce eser ID\'sini girin veya oluşturun');
      return;
    }

    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append('image', file);
    formData.append('entityId', form.id || 'temp-' + Date.now());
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
      const res = await fetch("/api/admin/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Eser eklenirken hata oluştu");
      }

      toast({
        title: "Eser eklendi",
        description: `${form.name} başarıyla eklendi.`,
      });
      router.push("/admin/manage/books");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Eser eklenirken hata oluştu";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const generateIdFromName = () => {
    if (form.name.trim() === "") return;

    const replacements: Record<string, string> = {
      'ı': 'i', 'ğ': 'g', 'ü': 'u', 'ş': 's', 'ö': 'o', 'ç': 'c',
      'İ': 'i', 'Ğ': 'g', 'Ü': 'u', 'Ş': 's', 'Ö': 'o', 'Ç': 'c'
    };

    let id = form.name.toLowerCase();
    Object.keys(replacements).forEach(char => {
      id = id.replaceAll(char, replacements[char as keyof typeof replacements]);
    });
    id = id.replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');

    setForm(prev => ({ ...prev, id }));
  };

  const filledFields = [form.id, form.name, form.image, form.content].filter(Boolean).length;
  const contentFields = [form.content, form.content_info, form.content_summary, form.content_section, form.content_critism, form.content_edb].filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl sm:text-[34px] font-semibold flex items-center gap-2.5 dark:text-white text-neutral-900 tracking-[-0.035em]">
              Yeni Eser Ekle
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Yeni bir eser profili oluşturun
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
                placeholder="örn: Vatan yahut Silistre"
                value={form.name}
                onChange={handleChange}
                required
                className="bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5" />
                Eser ID
              </Label>
              <div className="flex gap-3">
                <Input
                  type="text"
                  name="id"
                  placeholder="örn: vatan_yahut_silistre"
                  value={form.id}
                  onChange={handleChange}
                  required
                  className="flex-1 bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
                />
                <Button
                  type="button"
                  onClick={generateIdFromName}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 active:scale-95 transition-all rounded-full"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Otomatik Oluştur
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                Sanatçı
              </Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                <Input
                  placeholder="Sanatçı ara..."
                  value={form.artistId ? (artists.find(a => a.id === form.artistId)?.name || '') : artistSearchQuery}
                  onChange={(e) => {
                    setArtistSearchQuery(e.target.value);
                    setForm(prev => ({ ...prev, artistId: '' }));
                    setShowArtistDropdown(true);
                  }}
                  onFocus={() => setShowArtistDropdown(true)}
                  required={!form.artistId}
                  className="pl-10 pr-8 bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
                />
                {(form.artistId || artistSearchQuery) ? (
                  <button
                    type="button"
                    onClick={() => {
                      setForm(prev => ({ ...prev, artistId: '' }));
                      setArtistSearchQuery('');
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 z-10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : (
                  <ChevronDown
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 cursor-pointer"
                    onClick={() => setShowArtistDropdown(!showArtistDropdown)}
                  />
                )}
                {showArtistDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-[9998]"
                      onClick={() => setShowArtistDropdown(false)}
                    />
                    <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border rounded-xl shadow-2xl max-h-48 overflow-y-auto">
                      {artists
                        .filter(a => !artistSearchQuery || a.name.toLowerCase().includes(artistSearchQuery.toLowerCase()))
                        .length === 0 ? (
                        <div className="px-4 py-3 text-center dark:text-neutral-400 text-neutral-500 text-sm">
                          Sanatçı bulunamadı
                        </div>
                      ) : (
                        artists
                          .filter(a => !artistSearchQuery || a.name.toLowerCase().includes(artistSearchQuery.toLowerCase()))
                          .map(artist => (
                            <button
                              key={artist.id}
                              type="button"
                              onClick={() => {
                                setForm(prev => ({ ...prev, artistId: artist.id }));
                                setArtistSearchQuery('');
                                setShowArtistDropdown(false);
                              }}
                              className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                                form.artistId === artist.id ? 'dark:bg-white/10 bg-black/10' : ''
                              }`}
                            >
                              <div className="w-7 h-7 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center flex-shrink-0">
                                <User className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" />
                              </div>
                              <span className="dark:text-white text-neutral-900 truncate">{artist.name}</span>
                            </button>
                          ))
                      )}
                    </div>
                  </>
                )}
                {/* Hidden input to make the field required work properly */}
                <input type="hidden" name="artistId" value={form.artistId} />
              </div>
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
                  placeholder="örn: Roman, Şiir, Tiyatro"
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
                  placeholder="örn: 1873"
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
            artistName={artists.find((a) => a.id === form.artistId)?.name}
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
                  artistName={artists.find((a) => a.id === form.artistId)?.name}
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
                  artistName={artists.find((a) => a.id === form.artistId)?.name}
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
                  artistName={artists.find((a) => a.id === form.artistId)?.name}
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

        {/* Section 4: Yayınlama & Ekle */}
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
                  Ekleniyor...
                </>
              ) : (
                <>
                  <BookOpen className="w-5 h-5 mr-2" />
                  Eseri Ekle
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}