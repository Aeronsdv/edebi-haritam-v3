"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export { Reveal, Stagger, StaggerItem, CountUp } from "./motion";

/**
 * iOS uygulama simgesi görünümünde ikon kutusu (squircle + iç parlama).
 * `tint` bir Tailwind gradyan çifti alır, ör. "from-blue-500 to-blue-700".
 */
export function AppIcon({
  icon: Icon,
  tint = "from-blue-500 to-blue-700",
  className,
  iconClassName,
}: {
  icon: LucideIcon;
  tint?: string;
  className?: string;
  iconClassName?: string;
}) {
  return (
    <span
      className={cn(
        "app-icon relative size-11 shrink-0 bg-gradient-to-b",
        tint,
        className
      )}
    >
      <span aria-hidden className="absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/25 to-transparent" />
      <Icon className={cn("relative size-[22px]", iconClassName)} strokeWidth={1.8} />
    </span>
  );
}
