"use client";

import { islandConfirm } from "@/lib/island";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

/**
 * Onay isteyen, API'ye DELETE gönderip sayfayı yenileyen küçük silme düğmesi.
 */
export default function AdminDeleteButton({
  endpoint,
  confirmText = "Bu kaydı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.",
  label,
  className,
}: {
  endpoint: string;
  confirmText?: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = React.useState(false);

  const onClick = async () => {
    if (!(await islandConfirm(confirmText))) return;
    setBusy(true);
    try {
      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Silinemedi");
      }
      toast({ title: "Silindi" });
      router.refresh();
    } catch (e) {
      toast({ variant: "destructive", title: "Silme başarısız", description: e instanceof Error ? e.message : undefined });
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={onClick}
      disabled={busy}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium text-neutral-500 transition-colors hover:bg-red-500/10 hover:text-red-600 disabled:opacity-50 dark:hover:text-red-400",
        className
      )}
      aria-label={label ?? "Sil"}
      title={label ?? "Sil"}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
      {label && <span>{label}</span>}
    </button>
  );
}
