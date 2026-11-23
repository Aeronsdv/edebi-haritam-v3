"use client";

import * as React from "react";
import { Loader2, Share2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

/**
 * Yıllık özet kartını (1080×1920 PNG) paylaşır.
 * Telefonda sistemin paylaşım menüsü açılır (Instagram, WhatsApp…); desteklemeyen tarayıcıda görsel indirilir.
 */
export default function ShareWrappedButton({ year, className, label = "Paylaş" }: { year: number; className?: string; label?: string }) {
  const { toast } = useToast();
  const [busy, setBusy] = React.useState(false);

  const share = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setBusy(true);
    try {
      const res = await fetch(`/api/wrapped/share-image?year=${year}`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const file = new File([blob], `edebi-yilim-${year}.png`, { type: "image/png" });

      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `${year} Edebî Yılım`, text: "#EdebîYılım edebiharitam.com" });
        } catch (err) {
          // Kullanıcı paylaşım menüsünü kapattıysa hata gösterme
          if ((err as Error)?.name !== "AbortError") throw err;
        }
        return;
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast({ title: "Görsel indirildi", description: "Hikâyende paylaşmaya hazır." });
    } catch {
      toast({ variant: "destructive", title: "Paylaşım görseli hazırlanamadı", description: "Biraz sonra tekrar deneyin." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      disabled={busy}
      className={cn(
        "press inline-flex h-11 items-center gap-2 rounded-full bg-white/20 px-5 text-[15px] font-semibold text-white backdrop-blur hover:bg-white/30 disabled:opacity-60",
        className
      )}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Share2 className="size-4" />}
      {label}
    </button>
  );
}
