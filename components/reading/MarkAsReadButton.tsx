"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { BookCheck, BookPlus, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { promptSignInIfNeeded } from "@/lib/sign-in-prompt";
import { cn } from "@/lib/utils";

const base = "press inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-medium";

/** Eser sayfasında: bu yılın okuma listesine ekler. Zaten ekliyse okuma sayfasına bağlantı olur. */
export default function MarkAsReadButton({ bookId, bookName }: { bookId: string; bookName: string }) {
  const { status } = useSession();
  const { toast } = useToast();
  const [read, setRead] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let alive = true;
    fetch(`/api/reading?bookId=${encodeURIComponent(bookId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => alive && d && setRead(!!d.read))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [bookId, status]);

  if (read) {
    return (
      <Link href="/okuma" className={cn(base, "bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-400")}>
        <BookCheck className="size-4" /> Okundu
      </Link>
    );
  }

  const mark = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/reading/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId }),
      });
      if (await promptSignInIfNeeded(res, "Okuma listesi")) return;
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setRead(true);
        return;
      }
      if (!res.ok) throw new Error(data.error);
      setRead(true);
      toast({ title: "Okuma listene eklendi", description: `${bookName} — puan ve sayfa sayısını “Okuma hedefim” sayfasından ekleyebilirsin.` });
    } catch (e) {
      toast({ variant: "destructive", title: "Eklenemedi", description: e instanceof Error && e.message ? e.message : undefined });
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={mark}
      disabled={busy}
      className={cn(base, "bg-black/[0.06] text-neutral-700 hover:bg-black/[0.09] disabled:opacity-60 dark:bg-white/[0.1] dark:text-neutral-200")}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <BookPlus className="size-4" />} Okudum
    </button>
  );
}
