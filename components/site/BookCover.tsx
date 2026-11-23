"use client";

import { useState } from "react";
import Image from "next/image";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Kitap kapağı: gerçek kitap oranı (2:3), cilt gölgesi ve görsel yüklenemezse
 * başlıklı sade bir yedek kapak.
 */
export function BookCover({ src, title, sizes = "160px", className, priority }: { src?: string | null; title: string; sizes?: string; className?: string; priority?: boolean }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={cn("relative aspect-[2/3] overflow-hidden rounded-[10px] bg-neutral-200 ring-1 ring-black/5 dark:bg-white/[0.06] dark:ring-white/10", className)}>
      {src && !broken ? (
        <Image src={src} alt={title} fill sizes={sizes} priority={priority} className="object-cover" onError={() => setBroken(true)} />
      ) : (
        <div className="flex size-full flex-col justify-between bg-gradient-to-br from-neutral-100 to-neutral-200 p-[10%] dark:from-white/[0.06] dark:to-white/[0.02]">
          <BookOpen className="size-5 text-neutral-400" strokeWidth={1.4} />
          <span className="line-clamp-4 font-serif text-[clamp(10px,1.2vw,15px)] leading-tight text-neutral-600 dark:text-neutral-300">{title}</span>
        </div>
      )}
      <span className="pointer-events-none absolute inset-y-0 left-0 w-[6%] bg-gradient-to-r from-black/20 via-black/5 to-transparent" />
    </div>
  );
}
