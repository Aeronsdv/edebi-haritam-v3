"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { MapPin, Eye, Route as RouteIcon } from "lucide-react";

const MiniRouteMap = dynamic(() => import("@/components/maps/MiniRouteMap"), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center bg-black/[0.04] dark:bg-white/[0.04]">
      <RouteIcon className="size-5 text-neutral-400" />
    </div>
  ),
});

export interface RouteCardData {
  id: string;
  title: string;
  description?: string | null;
  views?: number | null;
  user?: { name: string | null; image?: string | null } | null;
  markers: { id: string; title: string; lat: number; lng: number; category: string; description?: string; image?: string | null }[];
}

/**
 * Rota kartı (Rotalar sayfası ve profiller).
 * `accentStyle`: kullanıcının profilinde seçtiği kart rengi (serbest renk olduğu için satır içi).
 */
export function RouteCard({ route, index = 0, accentStyle }: { route: RouteCardData; index?: number; accentStyle?: React.CSSProperties }) {
  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: Math.min(index, 9) * 0.04, ease: [0.16, 1, 0.3, 1] }}>
      <Link
        href={`/harita/rotalar/${route.id}`}
        className="lift group block overflow-hidden rounded-[24px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]"
        style={accentStyle}
      >
        <div className="pointer-events-none relative isolate aspect-[16/10] overflow-hidden bg-black/[0.04] dark:bg-white/[0.04]">
          <MiniRouteMap markers={route.markers as any} />
          <span className="glass absolute left-3 top-3 z-[500] flex items-center gap-1 rounded-full !bg-white/80 px-2.5 py-1 text-[12px] font-medium text-neutral-900 dark:!bg-neutral-900/70 dark:text-white">
            <MapPin className="size-3.5" /> {route.markers.length} durak
          </span>
        </div>
        <div className="p-5">
          <h2 className="line-clamp-1 text-[17px] font-semibold tracking-[-0.015em]">{route.title}</h2>
          <p className="mt-1 line-clamp-2 min-h-[2.6em] text-[14px] leading-snug text-neutral-500">
            {route.description || route.markers.slice(0, 3).map((m) => m.title).join(" → ") || "Açıklama eklenmemiş."}
          </p>
          <div className="mt-4 flex items-center justify-between text-[13px] text-neutral-500">
            {route.user ? (
              <span className="flex min-w-0 items-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-black/[0.06] text-[11px] font-semibold dark:bg-white/[0.08]">
                  {route.user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={route.user.image} alt="" className="size-full object-cover" />
                  ) : (
                    (route.user.name || "?").charAt(0)
                  )}
                </span>
                <span className="truncate">{route.user.name || "Anonim"}</span>
              </span>
            ) : (
              <span />
            )}
            <span className="flex shrink-0 items-center gap-1 tabular-nums">
              <Eye className="size-3.5" /> {(route.views || 0).toLocaleString("tr-TR")}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
