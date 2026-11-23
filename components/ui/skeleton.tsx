import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-xl dark:bg-white/[0.07] bg-black/[0.06]", className)}
      {...props}
    />
  )
}

export { Skeleton }
