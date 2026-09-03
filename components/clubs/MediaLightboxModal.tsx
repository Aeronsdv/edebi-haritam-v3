"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import {
  X,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Copy,
  Check,
  Trash2,
  MoreVertical,
  ShieldAlert,
  Loader2,
  Calendar,
  User as UserIcon,
  BookmarkPlus,
  Sparkles,
} from "lucide-react";

interface MediaLightboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  mediaUrl: string;
  mediaType?: string | null;
  fileName?: string | null;
  authorName?: string | null;
  createdAt?: string | null;
  canDelete?: boolean;
  onDeleteMessage?: () => Promise<void>;
  onSaveSticker?: (stickerUrl: string, name?: string) => Promise<void>;
  onSaveGif?: (gifUrl: string, title?: string) => Promise<void>;
}

export function MediaLightboxModal({
  isOpen,
  onClose,
  mediaUrl,
  mediaType,
  fileName,
  authorName,
  createdAt,
  canDelete,
  onDeleteMessage,
  onSaveSticker,
  onSaveGif,
}: MediaLightboxModalProps) {
  const [isMounted, setIsMounted] = React.useState(false);
  const [zoom, setZoom] = React.useState(1);
  const [rotation, setRotation] = React.useState(0);
  const [copied, setCopied] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [savingMedia, setSavingMedia] = React.useState(false);
  const [savedMediaSuccess, setSavedMediaSuccess] = React.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  const isSticker = mediaType === "STICKER";
  const isGif = mediaType === "GIF";

  const menuRef = React.useRef<HTMLDivElement | null>(null);

  // Reset state on open
  React.useEffect(() => {
    if (isOpen) {
      setZoom(1);
      setRotation(0);
      setCopied(false);
      setShowDeleteConfirm(false);
      setMobileMenuOpen(false);
      setSavingMedia(false);
      setSavedMediaSuccess(false);
    }
  }, [isOpen, mediaUrl]);

  // Handle escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Click outside to close mobile dropdown menu
  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [mobileMenuOpen]);

  if (!isOpen || !mediaUrl) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.origin + mediaUrl);
    setCopied(true);
    setMobileMenuOpen(false);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = mediaUrl;
    link.download = fileName || `medya-${Date.now()}`;
    link.target = "_blank";
    link.click();
    setMobileMenuOpen(false);
  };

  const handleSaveMedia = async () => {
    if (isSticker && onSaveSticker) {
      setSavingMedia(true);
      try {
        await onSaveSticker(mediaUrl, fileName || "Çıkartma");
        setSavedMediaSuccess(true);
        setTimeout(() => setSavedMediaSuccess(false), 2500);
      } catch (err) {
        console.error("Save sticker error:", err);
      } finally {
        setSavingMedia(false);
      }
    } else if (isGif && onSaveGif) {
      setSavingMedia(true);
      try {
        await onSaveGif(mediaUrl, fileName || "Kaydedilen GIF");
        setSavedMediaSuccess(true);
        setTimeout(() => setSavedMediaSuccess(false), 2500);
      } catch (err) {
        console.error("Save GIF error:", err);
      } finally {
        setSavingMedia(false);
      }
    }
  };

  const handleDelete = async () => {
    if (!onDeleteMessage) return;
    setDeleting(true);
    try {
      await onDeleteMessage();
      onClose();
    } catch (err) {
      console.error("Delete media error:", err);
    } finally {
      setDeleting(false);
    }
  };

  if (!isMounted || !isOpen || !mediaUrl) return null;

  return createPortal(
    <div
      style={{ zIndex: 100005 }}
      className="fixed inset-0 flex flex-col bg-black/95 backdrop-blur-2xl animate-in fade-in duration-200"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-3 sm:px-6 text-white relative z-30 mt-20 sm:mt-0">
        {/* Info on Left */}
        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          <div className="min-w-0">
            <h3 className="truncate text-xs font-bold sm:text-base">
              {fileName || (mediaType === "GIF" ? "Animasyonlu GIF" : mediaType === "STICKER" ? "Çıkartma" : "Görsel Önizleme")}
            </h3>
            {(authorName || createdAt) && (
              <p className="flex items-center gap-2 text-[11px] text-neutral-400 sm:text-xs">
                {authorName && (
                  <span className="flex items-center gap-1 truncate max-w-28 sm:max-w-44">
                    <UserIcon size={11} className="shrink-0" />
                    <span className="truncate">{authorName}</span>
                  </span>
                )}
                {createdAt && (
                  <span className="flex items-center gap-1 shrink-0">
                    <Calendar size={11} />
                    {new Date(createdAt).toLocaleDateString("tr-TR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {/* Action Controls on Right */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Top Bar Save Button (Only for Stickers and GIFs, NOT regular photos or files) */}
          {(isSticker || isGif) && (
            <button
              type="button"
              onClick={handleSaveMedia}
              disabled={savingMedia || savedMediaSuccess}
              title={isSticker ? "Çıkartmalarıma Kaydet" : "GIF'lerime Kaydet"}
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold active:scale-95 transition-all border ${
                isSticker
                  ? "bg-amber-500/20 text-amber-300 hover:bg-amber-500 hover:text-white border-amber-500/30"
                  : "bg-purple-500/20 text-purple-300 hover:bg-purple-500 hover:text-white border-purple-500/30"
              }`}
            >
              {savingMedia ? (
                <Loader2 size={14} className="animate-spin" />
              ) : savedMediaSuccess ? (
                <Check size={14} className="text-emerald-400" />
              ) : (
                <BookmarkPlus size={14} />
              )}
              <span className="inline">
                {savedMediaSuccess ? "Kaydedildi" : isSticker ? "Çıkartmayı Kaydet" : "GIF'i Kaydet"}
              </span>
            </button>
          )}

          {/* Desktop Toolbar: Shown on sm and wider screens */}
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(z + 0.25, 3))}
              title="Yakınlaştır"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all"
            >
              <ZoomIn size={16} />
            </button>

            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(z - 0.25, 0.5))}
              title="Uzaklaştır"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all"
            >
              <ZoomOut size={16} />
            </button>

            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              title="Döndür"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all"
            >
              <RotateCw size={16} />
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              title="Bağlantıyı Kopyala"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all"
            >
              {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              title="İndir"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all"
            >
              <Download size={16} />
            </button>

            {canDelete && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                title="Medyayı Sil (Yönetici & Yazar)"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white active:scale-95 transition-all"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>

          {/* Mobile Dropdown Menu (Bundles actions into a single clean popover) */}
          <div className="relative sm:hidden" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              title="Aksiyonlar"
              className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-all ${
                mobileMenuOpen
                  ? "bg-white text-neutral-900 border-white"
                  : "bg-white/10 text-white border-white/10 hover:bg-white/20"
              }`}
            >
              <MoreVertical size={16} />
            </button>

            {mobileMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-white/15 bg-neutral-900/95 p-1.5 text-white shadow-2xl backdrop-blur-xl animate-in zoom-in-95 duration-150">
                <button
                  type="button"
                  onClick={() => {
                    setZoom((z) => Math.min(z + 0.25, 3));
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-white/10 transition-colors text-left"
                >
                  <ZoomIn size={15} />
                  <span>Yakınlaştır</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setZoom((z) => Math.max(z - 0.25, 0.5));
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-white/10 transition-colors text-left"
                >
                  <ZoomOut size={15} />
                  <span>Uzaklaştır</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRotation((r) => (r + 90) % 360);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-white/10 transition-colors text-left"
                >
                  <RotateCw size={15} />
                  <span>Döndür</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-white/10 transition-colors text-left"
                >
                  <Copy size={15} />
                  <span>Bağlantıyı Kopyala</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownload}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-white/10 transition-colors text-left"
                >
                  <Download size={15} />
                  <span>İndir</span>
                </button>

                {canDelete && (
                  <>
                    <div className="my-1 h-px bg-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setShowDeleteConfirm(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/20 transition-colors text-left"
                    >
                      <Trash2 size={15} />
                      <span>Medyayı Sil</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="h-5 w-px bg-white/20 mx-0.5" />

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/30 active:scale-95 transition-all"
          >
            <X size={17} />
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden p-4 select-none cursor-grab active:cursor-grabbing"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <img
          src={mediaUrl}
          alt={fileName || "Görsel"}
          style={{
            transform: `scale(${zoom}) rotate(${rotation}deg)`,
            transition: "transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)",
          }}
          className="max-h-[82vh] max-w-[90vw] object-contain filter drop-shadow-2xl rounded-lg"
        />
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-neutral-900 p-6 text-white shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/20 text-red-500 mb-4">
              <ShieldAlert size={26} />
            </div>
            <h4 className="text-lg font-black">Medyayı Sil</h4>
            <p className="mt-2 text-xs text-neutral-400 leading-5">
              Bu mesajı ve paylaşılan medyayı sohbet odasından kalıcı olarak silmek istediğinizden emin misiniz?
            </p>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-neutral-400 hover:bg-white/10 transition-colors"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 active:scale-95 transition-all disabled:opacity-50"
              >
                {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                <span>Evet, Sil</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
