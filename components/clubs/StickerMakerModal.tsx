"use client";

import * as React from "react";
import {
  X,
  Sparkles,
  Type,
  Move,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Upload,
  Send,
  Download,
  BookmarkPlus,
  Loader2,
  Smile,
  Palette,
  Check,
  Shapes,
} from "lucide-react";

interface StickerMakerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendSticker: (stickerDataUrl: string, stickerName?: string) => Promise<void>;
  onSaveToCollection?: (stickerDataUrl: string, stickerName?: string) => Promise<void>;
}

const EMOJI_BADGES = ["📖", "✍️", "☕", "🎭", "🌟", "💡", "🔥", "👑", "📜", "📚", "❤️", "🦉"];
const TEXT_COLORS = ["#FFFFFF", "#000000", "#3B82F6", "#EF4444", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899"];
const SWATCH_BG: Record<string, string> = {
  "#FFFFFF": "bg-[#FFFFFF]", "#000000": "bg-[#000000]", "#3B82F6": "bg-[#3B82F6]", "#EF4444": "bg-[#EF4444]",
  "#10B981": "bg-[#10B981]", "#F59E0B": "bg-[#F59E0B]", "#8B5CF6": "bg-[#8B5CF6]", "#EC4899": "bg-[#EC4899]",
};
const TEXT_FONTS = ["font-sans", "font-serif", "font-mono"];

export function StickerMakerModal({
  isOpen,
  onClose,
  onSendSticker,
  onSaveToCollection,
}: StickerMakerModalProps) {
  const [imageSrc, setImageSrc] = React.useState<string | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const [rotation, setRotation] = React.useState(0);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragStart, setDragStart] = React.useState({ x: 0, y: 0 });

  // Customization
  const [stickerShape, setStickerShape] = React.useState<"circle" | "rounded" | "badge">("circle");
  const [hasWhiteBorder, setHasWhiteBorder] = React.useState(true);
  const [stickerText, setStickerText] = React.useState("");
  const [textColor, setTextColor] = React.useState("#FFFFFF");
  const [textFont, setTextFont] = React.useState("font-sans");
  const [textPosition, setTextPosition] = React.useState<"bottom" | "top" | "center">("bottom");
  const [selectedEmoji, setSelectedEmoji] = React.useState<string | null>(null);

  const [saving, setSaving] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [savedSuccess, setSavedSuccess] = React.useState(false);

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Set default sample image if none selected
  React.useEffect(() => {
    if (isOpen && !imageSrc) {
      // Create a nice default literary silhouette sticker canvas
      setImageSrc("/favicon.ico");
    }
  }, [isOpen, imageSrc]);

  // Handle file select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === "string") {
        setImageSrc(event.target.result);
        setZoom(1);
        setRotation(0);
        setPan({ x: 0, y: 0 });
      }
    };
    reader.readAsDataURL(file);
  };

  // Render sticker to canvas
  const drawSticker = React.useCallback(
    (canvas: HTMLCanvasElement): string => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return "";

      const size = 512;
      canvas.width = size;
      canvas.height = size;

      ctx.clearRect(0, 0, size, size);

      const center = size / 2;
      const radius = size * 0.44;

      // 1. Clip path according to shape
      ctx.save();
      ctx.beginPath();

      if (stickerShape === "circle") {
        ctx.arc(center, center, radius, 0, Math.PI * 2);
      } else if (stickerShape === "rounded") {
        const r = 48;
        const x = center - radius;
        const y = center - radius;
        const w = radius * 2;
        const h = radius * 2;
        ctx.roundRect(x, y, w, h, r);
      } else {
        // Badge / Star shape
        ctx.arc(center, center, radius, 0, Math.PI * 2);
      }

      ctx.closePath();

      // Shadow
      if (hasWhiteBorder) {
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 18;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 8;
      }

      // Draw background fill if shape has border
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      // Reset shadow for inner content
      ctx.shadowColor = "transparent";
      ctx.clip();

      // 2. Draw user image inside clipped area
      if (imageSrc) {
        const img = new Image();
        img.src = imageSrc;

        ctx.save();
        ctx.translate(center + pan.x, center + pan.y);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.scale(zoom, zoom);

        const imgWidth = radius * 2.2;
        const imgHeight = radius * 2.2;
        ctx.drawImage(img, -imgWidth / 2, -imgHeight / 2, imgWidth, imgHeight);
        ctx.restore();
      }

      // 3. Draw emoji overlay if selected
      if (selectedEmoji) {
        ctx.font = "72px 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = 10;
        ctx.fillText(selectedEmoji, center + radius * 0.55, center - radius * 0.55);
        ctx.shadowColor = "transparent";
      }

      // 4. Draw Text Overlay with Die-Cut Border
      if (stickerText.trim()) {
        const text = stickerText.trim().toUpperCase();
        let textY = center;
        if (textPosition === "top") textY = center - radius * 0.6;
        if (textPosition === "bottom") textY = center + radius * 0.65;

        ctx.font = "bold 34px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        // Thick black or white stroke around text for readability
        ctx.lineJoin = "round";
        ctx.miterLimit = 2;
        ctx.strokeStyle = textColor === "#000000" ? "#FFFFFF" : "#000000";
        ctx.lineWidth = 9;
        ctx.strokeText(text, center, textY);

        ctx.fillStyle = textColor;
        ctx.fillText(text, center, textY);
      }

      ctx.restore();

      // 5. Draw die-cut outer border stroke
      if (hasWhiteBorder) {
        ctx.save();
        ctx.beginPath();
        if (stickerShape === "circle") {
          ctx.arc(center, center, radius, 0, Math.PI * 2);
        } else if (stickerShape === "rounded") {
          const r = 48;
          ctx.roundRect(center - radius, center - radius, radius * 2, radius * 2, r);
        } else {
          ctx.arc(center, center, radius, 0, Math.PI * 2);
        }
        ctx.closePath();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 14;
        ctx.stroke();
        ctx.restore();
      }

      return canvas.toDataURL("image/png");
    },
    [imageSrc, zoom, rotation, pan, stickerShape, hasWhiteBorder, selectedEmoji, stickerText, textColor, textPosition]
  );

  // Redraw preview whenever state changes
  React.useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    drawSticker(canvasRef.current);
  }, [isOpen, drawSticker]);

  if (!isOpen) return null;

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: Math.max(-150, Math.min(150, e.clientX - dragStart.x)),
      y: Math.max(-150, Math.min(150, e.clientY - dragStart.y)),
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleExportDataUrl = (): string => {
    if (!canvasRef.current) return "";
    return drawSticker(canvasRef.current);
  };

  const handleSend = async () => {
    const dataUrl = handleExportDataUrl();
    if (!dataUrl) return;

    setSending(true);
    try {
      await onSendSticker(dataUrl, stickerText || "Özel Çıkartma");
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  const handleSaveToCollection = async () => {
    const dataUrl = handleExportDataUrl();
    if (!dataUrl) return;

    setSaving(true);
    try {
      if (onSaveToCollection) {
        await onSaveToCollection(dataUrl, stickerText || "Özel Çıkartma");
      } else {
        // Send to api/stickers
        await fetch("/api/stickers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: stickerText || "Özel Çıkartma",
            dataUrl,
          }),
        });
      }
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err) {
      console.error("Save sticker error:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = () => {
    const dataUrl = handleExportDataUrl();
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.download = `cikartma-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border border-black/10 bg-white shadow-2xl dark:border-white/15 dark:bg-neutral-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/5 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white">
              <Sparkles size={18} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-white">Çıkartma Stüdyosu</h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Kendi özel edebi çıkartmanı oluştur ve gönder</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 text-neutral-500 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-white/20 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Studio Content Grid */}
        <div className="flex flex-1 flex-col overflow-y-auto p-4 sm:flex-row sm:gap-6 sm:p-6">
          {/* Canvas & Preview Side */}
          <div className="flex flex-col items-center justify-center rounded-2xl bg-neutral-100/70 p-4 dark:bg-neutral-950/50 sm:w-1/2">
            <div
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className="relative flex h-60 w-60 sm:h-64 sm:w-64 cursor-grab items-center justify-center active:cursor-grabbing select-none"
            >
              <canvas
                ref={canvasRef}
                className="h-full w-full object-contain filter drop-shadow-xl transition-transform"
              />
            </div>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-all"
              >
                <Upload size={14} />
                <span>Fotoğraf Seç</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                title="Döndür"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-black/10 bg-white text-neutral-700 hover:bg-black/5 dark:border-white/10 dark:bg-neutral-800 dark:text-neutral-200 transition-colors"
              >
                <RotateCw size={14} />
              </button>

              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(z + 0.15, 2.5))}
                title="Büyüt"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-black/10 bg-white text-neutral-700 hover:bg-black/5 dark:border-white/10 dark:bg-neutral-800 dark:text-neutral-200 transition-colors"
              >
                <ZoomIn size={14} />
              </button>

              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(z - 0.15, 0.5))}
                title="Küçült"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-black/10 bg-white text-neutral-700 hover:bg-black/5 dark:border-white/10 dark:bg-neutral-800 dark:text-neutral-200 transition-colors"
              >
                <ZoomOut size={14} />
              </button>
            </div>
            <p className="mt-2 text-[11px] text-neutral-400">Görseli taşımak için sürükleyebilirsiniz</p>
          </div>

          {/* Controls Side */}
          <div className="mt-4 flex flex-1 flex-col gap-4 sm:mt-0">
            {/* Shape & Border */}
            <div>
              <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 flex items-center gap-1 mb-1.5">
                <Shapes size={13} className="text-neutral-400" />
                Şekil & Kenarlık
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStickerShape("circle")}
                  className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition-all ${
                    stickerShape === "circle"
                      ? "border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"
                      : "border-black/10 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
                  }`}
                >
                  Daire
                </button>
                <button
                  type="button"
                  onClick={() => setStickerShape("rounded")}
                  className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition-all ${
                    stickerShape === "rounded"
                      ? "border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"
                      : "border-black/10 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
                  }`}
                >
                  Kare
                </button>
                <button
                  type="button"
                  onClick={() => setHasWhiteBorder((b) => !b)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                    hasWhiteBorder
                      ? "border-neutral-900 bg-neutral-900 text-white font-semibold dark:border-white dark:bg-white dark:text-neutral-900"
                      : "border-black/10 opacity-60 dark:border-white/10"
                  }`}
                >
                  Beyaz Çerçeve
                </button>
              </div>
            </div>

            {/* Custom Text */}
            <div>
              <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 flex items-center gap-1 mb-1.5">
                <Type size={13} className="text-blue-500" />
                Çıkartma Yazısı
              </label>
              <input
                type="text"
                maxLength={24}
                value={stickerText}
                onChange={(e) => setStickerText(e.target.value)}
                placeholder="Örn: MUAZZAM!, OKUYORUM..."
                className="w-full rounded-xl border border-black/10 bg-black/[0.03] px-3 py-2 text-xs font-semibold outline-none focus:border-blue-500 dark:border-white/10 dark:bg-white/[0.04]"
              />

              {/* Text position & colors */}
              {stickerText.trim() && (
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex gap-1">
                    {(["bottom", "center", "top"] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setTextPosition(pos)}
                        className={`rounded-lg px-2 py-1 text-[10px] font-semibold uppercase transition-colors ${
                          textPosition === pos
                            ? "bg-blue-600 text-white"
                            : "bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20"
                        }`}
                      >
                        {pos === "bottom" ? "Alt" : pos === "top" ? "Üst" : "Orta"}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    {TEXT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setTextColor(c)}
                        className={`h-5 w-5 rounded-full ${SWATCH_BG[c]} border border-black/20 shadow-sm transition-transform ${
                          textColor === c ? "scale-125 ring-2 ring-blue-500" : "hover:scale-[1.02]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Emoji Stamp Badges */}
            <div>
              <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 flex items-center gap-1 mb-1.5">
                <Smile size={13} className="text-neutral-400" />
                Damga Emojisi
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedEmoji(null)}
                  className={`flex h-8 w-8 items-center justify-center rounded-xl border text-xs font-semibold ${
                    !selectedEmoji
                      ? "border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-950/40"
                      : "border-black/10 hover:bg-black/5 dark:border-white/10"
                  }`}
                >
                  Yok
                </button>
                {EMOJI_BADGES.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setSelectedEmoji(emoji)}
                    className={`flex h-8 w-8 items-center justify-center rounded-xl text-base transition-transform ${
                      selectedEmoji === emoji
                        ? "bg-blue-500/15 scale-110 ring-2 ring-blue-500"
                        : "hover:bg-black/5 dark:hover:bg-white/10"
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/5 bg-neutral-50 px-5 py-3.5 dark:border-white/10 dark:bg-neutral-950/40">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-1.5 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-black/5 dark:border-white/10 dark:bg-neutral-800 dark:text-neutral-200 transition-colors"
            >
              <Download size={14} />
              <span className="hidden sm:inline">PNG İndir</span>
            </button>

            <button
              type="button"
              onClick={handleSaveToCollection}
              disabled={saving || savedSuccess}
              className="flex items-center gap-1.5 rounded-xl border border-black/10 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-black/5 dark:border-white/10 dark:bg-neutral-800 dark:text-neutral-200 transition-colors disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : savedSuccess ? (
                <Check size={14} className="text-emerald-500" />
              ) : (
                <BookmarkPlus size={14} className="text-neutral-500" />
              )}
              <span>{savedSuccess ? "Kaydedildi!" : "Çıkartmalarıma Kaydet"}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-black/5 dark:text-neutral-400 dark:hover:bg-white/5 transition-colors"
            >
              Vazgeç
            </button>

            <button
              type="button"
              onClick={handleSend}
              disabled={sending}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-md hover:bg-blue-700 active:scale-[0.97] transition-all disabled:opacity-50"
            >
              {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              <span>Sohbete Gönder</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
