"use client"

import * as React from "react"
import { widthPct } from "@/lib/tw";
import * as ProgressPrimitive from "@radix-ui/react-progress"

import { cn } from "@/lib/utils"

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root>
>(({ className, value, ...props }, ref) => (
  <ProgressPrimitive.Root
    ref={ref}
    className={cn(
      "relative h-4 w-full overflow-hidden rounded-full dark:bg-white/5 bg-black/5",
      className
    )}
    {...props}
  >
    <ProgressPrimitive.Indicator
      className={`h-full flex-1 rounded-full bg-blue-600 transition-all ${widthPct(value || 0)}`}
    />
  </ProgressPrimitive.Root>
))
Progress.displayName = ProgressPrimitive.Root.displayName

export { Progress }
