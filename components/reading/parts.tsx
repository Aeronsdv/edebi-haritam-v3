import Image from "next/image";
import { BookOpen, Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Hedef halkası. Yay uzunluğu SVG özniteliğiyle verilir (satır içi stil yok). */
export function ProgressRing({ percent, size = 168, stroke = 14, children }: { percent: number; size?: number; stroke?: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-black/[0.06] dark:stroke-white/[0.08]" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(c * p) / 100} ${c}`}
          className={cn("transition-[stroke-dasharray] duration-700", p >= 100 ? "stroke-emerald-500" : "stroke-blue-600 dark:stroke-blue-500")}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export function Stars({ value, size = "size-3.5" }: { value: number | null; size?: string }) {
  if (!value) return null;
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} / 5 puan`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn(size, i <= value ? "fill-amber-400 text-amber-400" : "text-neutral-300 dark:text-neutral-600")} />
      ))}
    </span>
  );
}

export function BookCover({ src, title, className, sizes = "80px" }: { src: string | null; title: string; className?: string; sizes?: string }) {
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-neutral-200 to-neutral-300 shadow-sm dark:from-neutral-700 dark:to-neutral-800", className)}>
      {src ? (
        <Image src={src} alt={title} fill sizes={sizes} className="object-cover" />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-1 p-1.5 text-center">
          <BookOpen className="size-4 text-neutral-500" />
          <span className="line-clamp-3 text-[9px] font-medium leading-tight text-neutral-600 dark:text-neutral-300">{title}</span>
        </div>
      )}
    </div>
  );
}
