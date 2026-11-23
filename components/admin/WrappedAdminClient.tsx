"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarClock, Eye, EyeOff, Loader2, Sparkles } from "lucide-react";
import { ListHeader, btn } from "@/components/admin/list-kit";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

type Mode = "auto" | "on" | "off";

interface Summary {
  year: number;
  mode: Mode;
  open: boolean;
  opensOn: string;
  readers: number;
  books: number;
  goals: number;
}

const OPTIONS: Array<{ mode: Mode; title: string; text: string; icon: typeof Sparkles }> = [
  { mode: "auto", title: "Otomatik", text: "Aralık'ın ilk gününde kendiliğinden açılır.", icon: CalendarClock },
  { mode: "on", title: "Şimdi aç", text: "Aralık'ı beklemeden herkese hemen açılır.", icon: Eye },
  { mode: "off", title: "Kapalı", text: "Bu yılın özeti Aralık'ta da açılmaz.", icon: EyeOff },
];

export default function WrappedAdminClient() {
  const { toast } = useToast();
  const [data, setData] = React.useState<Summary | null>(null);
  const [saving, setSaving] = React.useState<Mode | null>(null);

  const load = React.useCallback(async () => {
    const r = await fetch("/api/admin/wrapped", { cache: "no-store" });
    if (r.ok) setData(await r.json());
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const choose = async (mode: Mode) => {
    if (!data || mode === data.mode) return;
    setSaving(mode);
    try {
      const r = await fetch("/api/admin/wrapped", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode }) });
      if (!r.ok) throw new Error();
      const next: Summary = await r.json();
      setData(next);
      toast({ title: "Ayar kaydedildi", description: next.open ? "Yıllık özet şu an kullanıcılara açık." : "Yıllık özet şu an kapalı." });
    } catch {
      toast({ variant: "destructive", title: "Ayar kaydedilemedi" });
    } finally {
      setSaving(null);
    }
  };

  return (
    <div>
      <ListHeader
        title="Yıllık okuma özeti"
        description="Kullanıcıların yıllık özetinin (sitede geçen süre, en çok gezilen sanatçılar, okunan kitaplar) ne zaman açılacağını seçin. Özet açıldığında giriş yapan kullanıcılara renkli bir duyuru gösterilir."
        onRefresh={load}
      >
        {data && (
          <Link href={`/okuma/ozet/${data.year}`} className={btn.secondary}>
            <Sparkles className="size-4" /> Özeti önizle
          </Link>
        )}
      </ListHeader>

      {!data ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="size-5 animate-spin text-neutral-400" />
        </div>
      ) : (
        <>
          <div
            className={cn(
              "mb-6 overflow-hidden rounded-[24px] p-6 text-white",
              data.open ? "bg-gradient-to-r from-fuchsia-600 via-violet-600 to-blue-600" : "bg-neutral-900 dark:bg-white/[0.06]"
            )}
          >
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-white/70">{data.year} Edebî Yılın</p>
            <p className="mt-1 text-[26px] font-semibold tracking-[-0.03em]">{data.open ? "Şu an açık" : "Şu an kapalı"}</p>
            <p className="mt-1 text-[14px] text-white/75">
              {data.mode === "auto" && !data.open && "1 Aralık'ta kendiliğinden açılacak."}
              {data.mode === "auto" && data.open && "Aralık geldiği için otomatik olarak açıldı."}
              {data.mode === "on" && "Erken açıldı; Aralık beklenmiyor."}
              {data.mode === "off" && "Kapatıldı; Aralık'ta da açılmayacak."}
            </p>
            <div className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-[14px]">
              <span><strong className="text-[20px] font-semibold tabular-nums">{data.readers}</strong> okur</span>
              <span><strong className="text-[20px] font-semibold tabular-nums">{data.books}</strong> kitap kaydı</span>
              <span><strong className="text-[20px] font-semibold tabular-nums">{data.goals}</strong> hedef</span>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Özetin açılma zamanı">
            {OPTIONS.map((o) => {
              const active = data.mode === o.mode;
              return (
                <button
                  key={o.mode}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => choose(o.mode)}
                  disabled={!!saving}
                  className={cn(
                    "press flex flex-col items-start gap-3 rounded-[20px] border p-5 text-left transition-colors",
                    active
                      ? "border-blue-500 bg-blue-500/[0.06] ring-4 ring-blue-500/10"
                      : "border-black/[0.06] bg-white hover:bg-black/[0.02] dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:bg-white/[0.05]"
                  )}
                >
                  <span className={cn("flex size-10 items-center justify-center rounded-full", active ? "bg-blue-600 text-white" : "bg-black/[0.05] text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300")}>
                    {saving === o.mode ? <Loader2 className="size-[18px] animate-spin" /> : <o.icon className="size-[18px]" />}
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold">{o.title}</span>
                    <span className="mt-0.5 block text-[13.5px] text-neutral-500 dark:text-neutral-400">{o.text}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-[13px] text-neutral-500">Geçmiş yılların özetleri her zaman açıktır. Bu ayar yalnızca {data.year} özetini etkiler.</p>
        </>
      )}
    </div>
  );
}
