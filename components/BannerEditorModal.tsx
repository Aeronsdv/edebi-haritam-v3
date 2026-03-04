"use client";

import { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X, GripHorizontal } from 'lucide-react';

interface BannerEditorModalProps {
  imageUrl: string;
  initialPosition?: number; // 0–100 vertical %
  onConfirm: (position: number) => void;
  onClose: () => void;
}

export function BannerEditorModal({ imageUrl, initialPosition = 50, onConfirm, onClose }: BannerEditorModalProps) {
  const [position, setPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastYRef = useRef(0);
  const imgNaturalRef = useRef({ w: 0, h: 0 });

  const getHiddenHeight = useCallback(() => {
    if (!containerRef.current || !imgNaturalRef.current.w) return 100;
    const cW = containerRef.current.clientWidth;
    const cH = containerRef.current.clientHeight;
    const renderedH = (imgNaturalRef.current.h / imgNaturalRef.current.w) * cW;
    return Math.max(0, renderedH - cH);
  }, []);

  const applyDelta = useCallback((deltaY: number) => {
    const hiddenH = getHiddenHeight();
    if (hiddenH <= 0) return;
    const deltaPercent = (deltaY / hiddenH) * 100;
    setPosition(prev => Math.max(0, Math.min(100, prev - deltaPercent)));
  }, [getHiddenHeight]);

  // Mouse events
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    lastYRef.current = e.clientY;
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: MouseEvent) => {
      applyDelta(e.clientY - lastYRef.current);
      lastYRef.current = e.clientY;
    };
    const onUp = () => setIsDragging(false);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
  }, [isDragging, applyDelta]);

  // Touch events
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    lastYRef.current = e.touches[0].clientY;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    applyDelta(e.touches[0].clientY - lastYRef.current);
    lastYRef.current = e.touches[0].clientY;
  }, [applyDelta]);

  const positionLabel =
    position <= 5 ? 'En üst' :
    position <= 25 ? 'Üst' :
    position <= 40 ? 'Üste yakın' :
    position <= 60 ? 'Merkez' :
    position <= 75 ? 'Alta yakın' :
    position <= 95 ? 'Alt' : 'En alt';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-[95vw] dark:bg-neutral-900 bg-white rounded-3xl overflow-hidden border-2 dark:border-white/10 border-black/10 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b dark:border-white/10 border-black/10">
          <h2 className="text-lg font-semibold dark:text-white text-neutral-900">Kapak Fotoğrafını Konumlandır</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 transition-all hover:scale-105 active:scale-95 active:rounded-3xl"
          >
            <X className="w-5 h-5 dark:text-neutral-400 text-neutral-500" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Label row */}
          <div className="flex items-center justify-between">
            <p className="text-sm dark:text-neutral-400 text-neutral-500">
              Profil sayfasında tam olarak bu şekilde görünecek:
            </p>
            <span className="text-xs px-3 py-1 rounded-full dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-600 font-medium tabular-nums">
              {positionLabel} · {Math.round(position)}%
            </span>
          </div>

          {/* Preview — exact same h-74 as profile page */}
          <div
            ref={containerRef}
            className={`relative h-74 w-full overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt=""
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ objectFit: 'cover', objectPosition: `center ${position}%` }}
              onLoad={(e) => {
                const img = e.currentTarget;
                imgNaturalRef.current = { w: img.naturalWidth, h: img.naturalHeight };
              }}
              draggable={false}
            />

            {/* Drag hint — fades while dragging */}
            <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${isDragging ? 'opacity-0' : 'opacity-100'}`}>
              <div className="flex flex-col items-center gap-1.5 bg-black/50 backdrop-blur-sm rounded-2xl px-5 py-3 pointer-events-none">
                <GripHorizontal className="w-5 h-5 text-white" />
                <span className="text-xs text-white font-medium">Yukarı / aşağı sürükle</span>
              </div>
            </div>

            {/* Top & bottom crop lines */}
            <div className="absolute inset-x-0 top-0 h-0.5 bg-white/30 pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/30 pointer-events-none" />
          </div>

          {/* Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs dark:text-neutral-400 text-neutral-500">
              <span>↑ Üst</span>
              <span className="font-medium dark:text-neutral-300 text-neutral-600">Dikey konum</span>
              <span>Alt ↓</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(position)}
              onChange={(e) => setPosition(Number(e.target.value))}
              className="w-full h-2 rounded-full cursor-pointer accent-blue-500"
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-1">
            <Button
              type="button"
              onClick={onClose}
              className="flex-1 dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 dark:text-white text-neutral-900 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
            >
              İptal
            </Button>
            <Button
              type="button"
              onClick={() => onConfirm(Math.round(position))}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
            >
              Uygula
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
