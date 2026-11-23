"use client";

import * as React from "react";
import {
  UploadCloud,
  Image as ImageIcon,
  Link as LinkIcon,
  Trash2,
  Check,
  Loader2,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface ClubImageUploaderProps {
  type: "logo" | "cover";
  value: string;
  onChange: (url: string) => void;
  clubId?: string;
  label?: string;
  description?: string;
}

export function ClubImageUploader({
  type,
  value,
  onChange,
  clubId = "temp-club",
  label,
  description,
}: ClubImageUploaderProps) {
  const { toast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [mode, setMode] = React.useState<"upload" | "url">("upload");
  const [urlInput, setUrlInput] = React.useState(value || "");
  const [previewError, setPreviewError] = React.useState(false);

  React.useEffect(() => {
    setUrlInput(value || "");
    setPreviewError(false);
  }, [value]);

  const defaultLabel = type === "logo" ? "Kulüp Logosu" : "Kapak Görseli";
  const defaultDesc =
    type === "logo"
      ? "Kare formatta (önerilen 512x512px), PNG veya JPG."
      : "Geniş formatta (önerilen 1200x400px), banner görseli.";

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    // Check size (max 5MB)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      toast({
        title: "Dosya boyutu çok büyük",
        description: "Görsel boyutu en fazla 5MB olabilir.",
        variant: "destructive",
      });
      return;
    }

    // Check type
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!validTypes.includes(file.type)) {
      toast({
        title: "Geçersiz dosya formatı",
        description: "Lütfen JPG, PNG, WebP veya GIF formatında bir görsel seçin.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    setPreviewError(false);

    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("entityId", clubId);
      formData.append("entityType", "CLUB");
      formData.append("purpose", type.toUpperCase());

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Görsel yüklenirken bir hata oluştu.");
      }

      onChange(data.url);
      setUrlInput(data.url);
      toast({
        title: "Görsel yüklendi",
        description: `${defaultLabel} başarıyla güncellendi.`,
      });
    } catch (err: any) {
      toast({
        title: "Yükleme Başarısız",
        description: err.message || "Görsel sunucuya yüklenemedi.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleApplyUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      onChange("");
      return;
    }
    onChange(trimmed);
    toast({
      title: "URL Uygulandı",
      description: `${defaultLabel} bağlantısı kaydedildi.`,
    });
  };

  const handleRemove = () => {
    onChange("");
    setUrlInput("");
    setPreviewError(false);
    toast({
      title: "Görsel Kaldırıldı",
      description: `${defaultLabel} kaldırıldı.`,
    });
  };

  const hasImage = Boolean(value && value.trim() && !previewError);

  return (
    <div className="flex flex-col gap-2">
      {/* Header Info & Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
            <ImageIcon size={14} className="text-blue-500" />
            {label || defaultLabel}
          </label>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{description || defaultDesc}</p>
        </div>

        {/* Upload Mode Pill */}
        <div className="flex items-center gap-1 rounded-xl bg-black/[0.03] p-0.5 dark:bg-white/[0.04]">
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={`flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold transition-all ${
              mode === "upload"
                ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-white"
                : "text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
            }`}
          >
            <UploadCloud size={12} />
            Yükle
          </button>
          <button
            type="button"
            onClick={() => setMode("url")}
            className={`flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold transition-all ${
              mode === "url"
                ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-white"
                : "text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
            }`}
          >
            <LinkIcon size={12} />
            URL
          </button>
        </div>
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Image Preview or Dropzone */}
      {hasImage ? (
        <div className="relative overflow-hidden rounded-2xl transition-all">
          {type === "logo" ? (
            <div className="flex items-center gap-3">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-black/10 dark:bg-white/10">
                <img
                  src={value}
                  alt={defaultLabel}
                  onError={() => setPreviewError(true)}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-black/5 px-3 py-1.5 text-xs font-semibold text-neutral-700 transition-all hover:bg-black/10 active:scale-[0.97] dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                >
                  {isUploading ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                  Değiştir
                </button>
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 transition-all hover:bg-red-500/20 active:scale-[0.97] dark:text-red-400"
                >
                  <Trash2 size={13} />
                  Kaldır
                </button>
              </div>
            </div>
          ) : (
            <div className="group relative h-28 w-full overflow-hidden rounded-2xl bg-black/10 dark:bg-white/10">
              <img
                src={value}
                alt={defaultLabel}
                onError={() => setPreviewError(true)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                  <Check size={11} className="text-emerald-400" /> Kapak Görseli
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="inline-flex items-center gap-1 rounded-xl bg-white/90 px-2.5 py-1 text-xs font-semibold text-neutral-900 shadow-sm backdrop-blur-sm transition-all hover:bg-white active:scale-[0.97]"
                  >
                    {isUploading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                    Değiştir
                  </button>
                  <button
                    type="button"
                    onClick={handleRemove}
                    disabled={isUploading}
                    className="inline-flex items-center gap-1 rounded-xl bg-red-600/90 px-2.5 py-1 text-xs font-semibold text-white shadow-sm backdrop-blur-sm transition-all hover:bg-red-600 active:scale-[0.97]"
                  >
                    <Trash2 size={12} />
                    Kaldır
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Empty Dropzone / URL field without nested background layers */
        <div>
          {mode === "upload" ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !isUploading && fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed p-4 text-center transition-all ${
                isDragging
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-black/10 hover:border-blue-500/50 hover:bg-black/[0.02] dark:border-white/10 dark:hover:border-blue-500/50 dark:hover:bg-white/[0.02]"
              }`}
            >
              {isUploading ? (
                <div className="flex items-center gap-2 py-2">
                  <Loader2 size={18} className="animate-spin text-blue-500" />
                  <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Yükleniyor...</span>
                </div>
              ) : (
                <>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
                    <UploadCloud size={18} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      Görsel seç veya buraya sürükle
                    </p>
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                      PNG, JPG, WebP (Max 5MB)
                    </p>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://..."
                className="flex-1 rounded-xl border border-black/5 bg-black/[0.03] px-3 py-2 text-xs outline-none transition-colors focus:border-blue-500 dark:border-white/5 dark:bg-white/[0.04]"
              />
              <button
                type="button"
                onClick={handleApplyUrl}
                className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-blue-700 active:scale-[0.97]"
              >
                <Check size={13} />
                Uygula
              </button>
            </div>
          )}

          {previewError && (
            <div className="mt-1.5 flex items-center gap-1 rounded-xl bg-red-500/10 p-2 text-xs text-red-600 dark:text-red-400">
              <AlertCircle size={13} className="shrink-0" />
              <span>Görsel yüklenemedi. Lütfen geçerli bir resim linki veya dosyası seçin.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
