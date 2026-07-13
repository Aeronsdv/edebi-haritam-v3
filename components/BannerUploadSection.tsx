"use client";

import { useState, useRef } from 'react';
import { Camera, Upload, X, Loader2, Move } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BannerEditorModal } from './BannerEditorModal';

interface BannerUploadSectionProps {
  userId: string;
  entityType?: 'user' | 'collection';
  currentBanner?: string | null;
  currentBannerPosition?: number;
}

export function BannerUploadSection({ userId, entityType = 'user', currentBanner, currentBannerPosition = 50 }: BannerUploadSectionProps) {
  const [preview, setPreview] = useState<string | null>(currentBanner || null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string>(currentBanner || '');
  const [position, setPosition] = useState<number>(currentBannerPosition);
  const [showEditor, setShowEditor] = useState(false);
  const [editorImageUrl, setEditorImageUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setError('Geçersiz dosya formatı. JPG, PNG, WEBP veya GIF yükleyin.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Dosya boyutu 5MB\'dan büyük olamaz.');
      return;
    }

    setError(null);
    setUploading(true);

    // Read file for immediate preview
    const reader = new FileReader();
    reader.readAsDataURL(file);
    const dataUrl = await new Promise<string>((resolve) => {
      reader.onload = (e) => resolve(e.target?.result as string);
    });

    // Aspect ratio check (warning only)
    await new Promise<void>((resolve) => {
      const img = new window.Image();
      img.onload = () => {
        const ratio = img.width / img.height;
        if (Math.abs(ratio - 16 / 9) > 0.15) {
          setError(`Görsel oranı ${img.width}×${img.height}. 16:9 önerilir — kırpılmış görünebilir.`);
        }
        resolve();
      };
      img.src = dataUrl;
    });

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('entityId', userId);
      formData.append('entityType', entityType);
      formData.append('purpose', 'banner');

      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();

      if (data.success) {
        setUploadedUrl(data.url);
        setPreview(data.url);
        setEditorImageUrl(data.url);
        setShowEditor(true);
      } else {
        setError(data.error || 'Yükleme başarısız.');
      }
    } catch {
      setError('Yükleme sırasında bir hata oluştu.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemove = () => {
    setPreview(null);
    setUploadedUrl('');
    setPosition(50);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openEditor = () => {
    setEditorImageUrl(preview || '');
    setShowEditor(true);
  };

  const handleEditorConfirm = (pos: number) => {
    setPosition(pos);
    setShowEditor(false);
  };

  return (
    <>
      {/* Hidden inputs submitted with the form */}
      <input type="hidden" name="banner" value={uploadedUrl} />
      <input type="hidden" name="bannerPosition" value={String(position)} />

      {/* Preview area — exact h-74 to match profile page */}
      <div
        className="relative h-74 w-full rounded-2xl overflow-hidden dark:bg-white/5 bg-black/5 border-2 dark:border-white/10 border-black/10 cursor-pointer group"
        onClick={() => !uploading && !preview && fileInputRef.current?.click()}
      >
        {preview ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Kapak fotoğrafı önizleme"
              className="absolute inset-0 w-full h-full"
              style={{ objectFit: 'cover', objectPosition: `center ${position}%` }}
            />
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 dark:text-neutral-400 text-neutral-500">
            <Upload className="w-10 h-10" />
            <div className="text-center">
              <p className="text-sm font-medium">Kapak fotoğrafı yükle</p>
              <p className="text-xs mt-1 dark:text-neutral-500 text-neutral-400">16:9 önerilir · JPG, PNG, WEBP · Maks 5MB</p>
            </div>
          </div>
        )}

        {/* Loading overlay */}
        {uploading && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
            <div className="flex flex-col items-center gap-2 text-white">
              <Loader2 className="w-8 h-8 animate-spin" />
              <span className="text-sm font-medium">Yükleniyor...</span>
            </div>
          </div>
        )}

        {/* Profile preview label */}
        <div className="absolute top-2 left-2 z-10">
          <span className="text-xs px-2 py-1 rounded-lg dark:bg-black/60 bg-white/70 dark:text-neutral-300 text-neutral-600 font-medium backdrop-blur-sm">
            Yaklaşık önizleme
          </span>
        </div>

        {/* Click to edit overlay when image exists */}
        {preview && !uploading && (
          <div
            className="absolute inset-0 flex items-end justify-center pb-4 cursor-pointer"
            onClick={openEditor}
          >
            <span className="text-xs px-3 py-1.5 rounded-xl bg-black/50 text-white backdrop-blur-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity">
              Konumu düzenlemek için tıkla
            </span>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2 flex-wrap">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 hover:dark:bg-white/10 hover:bg-black/10 dark:text-neutral-300 text-neutral-600 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl
          "
        >
          <Camera className="w-4 h-4 mr-2" />
          {preview ? 'Görseli Değiştir' : 'Görsel Seç'}
        </Button>

        {preview && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openEditor}
            disabled={uploading}
            className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 hover:dark:bg-white/10 hover:bg-black/10 dark:text-neutral-300 text-neutral-600 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl
            "
          >
            <Move className="w-4 h-4 mr-2" />
            Konumu Düzenle
          </Button>
        )}

        {preview && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRemove}
            disabled={uploading}
            className="dark:bg-red-500/10 bg-red-100 dark:text-red-400 !text-red-700 dark:border-red-500/20 border-red-200 hover:dark:bg-red-500/20 hover:bg-red-200 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl
            "
          >
            <X className="w-4 h-4 mr-1" />
            Kaldır
          </Button>
        )}
      </div>

      {/* Warning */}
      {error && (
        <p className="text-sm text-amber-500 dark:text-amber-400 flex items-start gap-1">
          <span className="mt-0.5">⚠</span>
          <span>{error}</span>
        </p>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.gif"
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* Discord-style editor modal */}
      {showEditor && editorImageUrl && (
        <BannerEditorModal
          imageUrl={editorImageUrl}
          initialPosition={position}
          onConfirm={handleEditorConfirm}
          onClose={() => setShowEditor(false)}
        />
      )}
    </>
  );
}

