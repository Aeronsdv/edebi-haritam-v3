"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BookPlus, ChevronLeft, ChevronRight, Loader2, Plus, Search, Sparkles, Star, Target, Trash2, X } from "lucide-react";
import { EmptyState, ErrorState, PageHero, pillBtn } from "@/components/site/kit";
import { useToast } from "@/components/ui/use-toast";
import { islandConfirm, islandPrompt } from "@/lib/island";
import { MONTHS_TR, type ReadingLogItem, type ReadingYear } from "@/lib/reading-shared";
import { cn } from "@/lib/utils";
import { BookCover, ProgressRing, Stars } from "./parts";

const inputCls =
  "h-11 w-full rounded-xl border border-black/[0.08] bg-white px-3.5 text-[14.5px] outline-none ring-blue-500/30 placeholder:text-neutral-400 focus:border-blue-500/50 focus:ring-4 dark:border-white/10 dark:bg-white/[0.04]";

function todayInput() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

interface SiteBook {
  id: string;
  name: string;
  image: string | null;
  artist?: { name?: string } | null;
}

/* ───────────── Kitap ekleme paneli ───────────── */

function AddBookPanel({ year, onAdded, onClose }: { year: number; onAdded: () => void; onClose: () => void }) {
  const { toast } = useToast();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SiteBook[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [picked, setPicked] = React.useState<SiteBook | null>(null);
  const [manual, setManual] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [author, setAuthor] = React.useState("");
  const [pages, setPages] = React.useState("");
  const [rating, setRating] = React.useState(0);
  const [date, setDate] = React.useState(() => (year === new Date().getFullYear() ? todayInput() : `${year}-12-31`));
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (manual || picked || query.trim().length < 2) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await fetch(`/api/book?isPublished=true&limit=6&search=${encodeURIComponent(query.trim())}`, { signal: ctrl.signal });
        const d = await r.json();
        setResults(Array.isArray(d.books) ? d.books : []);
      } catch {
        /* iptal edildi */
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query, manual, picked]);

  const canSave = picked || (manual && title.trim());

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const res = await fetch("/api/reading/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(picked ? { bookId: picked.id } : { title: title.trim(), author: author.trim() || undefined }),
          pages: pages ? Number(pages) : undefined,
          rating: rating || undefined,
          finishedAt: date ? new Date(`${date}T12:00:00`).toISOString() : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Kitap eklenemedi.");
      toast({ title: "Kitap eklendi", description: picked?.name ?? title.trim() });
      onAdded();
      onClose();
    } catch (e) {
      toast({ variant: "destructive", title: "Eklenemedi", description: e instanceof Error ? e.message : undefined });
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="mb-6 rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-sm dark:border-white/[0.07] dark:bg-white/[0.03] max-sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Okuduğun bir kitabı ekle</h2>
        <button type="button" onClick={onClose} className={pillBtn.icon} aria-label="Kapat">
          <X className="size-4" />
        </button>
      </div>

      {!manual ? (
        picked ? (
          <div className="flex items-center gap-3 rounded-2xl bg-black/[0.03] p-3 dark:bg-white/[0.05]">
            <BookCover src={picked.image} title={picked.name} className="h-16 w-11" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{picked.name}</p>
              {picked.artist?.name && <p className="truncate text-[13px] text-neutral-500">{picked.artist.name}</p>}
            </div>
            <button type="button" onClick={() => setPicked(null)} className="text-[13px] font-medium text-blue-600 dark:text-blue-400">
              Değiştir
            </button>
          </div>
        ) : (
          <div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
              <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Sitedeki eserlerde ara…" className={cn(inputCls, "pl-10")} />
              {searching && <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-neutral-400" />}
            </div>
            {results.length > 0 && (
              <ul className="mt-2 divide-y divide-black/[0.05] overflow-hidden rounded-2xl border border-black/[0.06] dark:divide-white/[0.06] dark:border-white/[0.07]">
                {results.map((b) => (
                  <li key={b.id}>
                    <button type="button" onClick={() => setPicked(b)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                      <BookCover src={b.image} title={b.name} className="h-12 w-8" />
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium">{b.name}</span>
                        {b.artist?.name && <span className="block truncate text-[12.5px] text-neutral-500">{b.artist.name}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" onClick={() => setManual(true)} className="mt-3 text-[13.5px] font-medium text-blue-600 dark:text-blue-400">
              Sitede yok mu? Kitabı elle ekle
            </button>
          </div>
        )
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Kitap adı" maxLength={200} className={inputCls} />
          <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Yazar (isteğe bağlı)" maxLength={120} className={inputCls} />
          <button type="button" onClick={() => setManual(false)} className="justify-self-start text-[13.5px] font-medium text-blue-600 dark:text-blue-400">
            Sitedeki eserlerde ara
          </button>
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-neutral-600 dark:text-neutral-300">Bitirdiğin tarih</span>
          <input type="date" value={date} max={todayInput()} onChange={(e) => setDate(e.target.value)} className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-neutral-600 dark:text-neutral-300">Sayfa sayısı</span>
          <input type="number" inputMode="numeric" min={1} max={20000} value={pages} onChange={(e) => setPages(e.target.value)} placeholder="İsteğe bağlı" className={inputCls} />
        </label>
        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-neutral-600 dark:text-neutral-300">Puanın</span>
          <div className="flex h-11 items-center gap-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <button key={i} type="button" onClick={() => setRating(i === rating ? 0 : i)} aria-label={`${i} yıldız`} className="press p-0.5">
                <Star className={cn("size-6", i <= rating ? "fill-amber-400 text-amber-400" : "text-neutral-300 dark:text-neutral-600")} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={pillBtn.secondary}>Vazgeç</button>
        <button type="button" onClick={save} disabled={!canSave || saving} className={pillBtn.accent}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Ekle
        </button>
      </div>
    </motion.div>
  );
}

/* ───────────── Sayfa ───────────── */

function paceText(data: ReadingYear) {
  const { pace, count } = data.stats;
  if (!data.target) return null;
  if (count >= data.target) return "Hedefine ulaştın, tebrikler! 🎉";
  if (pace === null) return `${data.target - count} kitap kaldı`;
  if (pace > 0) return `Planın ${pace} kitap önündesin`;
  if (pace < 0) return `Planın ${-pace} kitap gerisindesin`;
  return "Tam planladığın hızdasın";
}

/** currentWrappedOpen: bu yılın özeti açık mı (Aralık'ta veya admin erken açınca). Geçmiş yıllar hep açık. */
export default function ReadingClient({ initialYear, currentWrappedOpen }: { initialYear: number; currentWrappedOpen: boolean }) {
  const { toast } = useToast();
  const thisYear = new Date().getFullYear();
  const [year, setYear] = React.useState(initialYear);
  const [data, setData] = React.useState<ReadingYear | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [adding, setAdding] = React.useState(false);
  const wrappedOpen = year < thisYear || currentWrappedOpen;

  const load = React.useCallback(async (y: number) => {
    setError(null);
    try {
      const r = await fetch(`/api/reading?year=${y}`, { cache: "no-store" });
      if (!r.ok) throw new Error();
      setData(await r.json());
    } catch {
      setError("Okuma listen yüklenemedi.");
    }
  }, []);

  React.useEffect(() => {
    setData(null);
    void load(year);
  }, [year, load]);

  const setGoal = async () => {
    const value = await islandPrompt({
      title: `${year} için kaç kitap okumak istiyorsun?`,
      description: "Hedefi kaldırmak için 0 yaz.",
      defaultValue: data?.target ? String(data.target) : "12",
      confirmLabel: "Kaydet",
    });
    if (value === null) return;
    const target = Number(value.trim());
    if (!Number.isInteger(target) || target < 0 || target > 1000) {
      toast({ variant: "destructive", title: "Geçersiz hedef", description: "0 ile 1000 arasında bir sayı yaz." });
      return;
    }
    const r = await fetch("/api/reading/goal", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ year, target }) });
    if (!r.ok) {
      toast({ variant: "destructive", title: "Hedef kaydedilemedi" });
      return;
    }
    void load(year);
  };

  const remove = async (log: ReadingLogItem) => {
    if (!(await islandConfirm({ title: `"${log.title}" listeden kaldırılsın mı?`, confirmLabel: "Kaldır", destructive: true }))) return;
    const r = await fetch(`/api/reading/logs/${log.id}`, { method: "DELETE" });
    if (!r.ok) {
      toast({ variant: "destructive", title: "Kaldırılamadı" });
      return;
    }
    setData((d) => (d ? { ...d, logs: d.logs.filter((l) => l.id !== log.id) } : d));
    void load(year);
  };

  const byMonth = React.useMemo(() => {
    const groups = new Map<number, ReadingLogItem[]>();
    for (const l of data?.logs ?? []) {
      const m = new Date(l.finishedAt).getMonth();
      groups.set(m, [...(groups.get(m) ?? []), l]);
    }
    return [...groups.entries()].sort((a, b) => b[0] - a[0]);
  }, [data]);

  return (
    <>
      <PageHero
        eyebrow="Okuma hedefim"
        title={
          <span className="inline-flex items-center gap-3">
            <button type="button" onClick={() => setYear((y) => y - 1)} disabled={year <= 2000} className={pillBtn.icon} aria-label="Önceki yıl">
              <ChevronLeft className="size-5" />
            </button>
            <span className="tabular-nums">{year}</span>
            <button type="button" onClick={() => setYear((y) => y + 1)} disabled={year >= thisYear} className={pillBtn.icon} aria-label="Sonraki yıl">
              <ChevronRight className="size-5" />
            </button>
          </span>
        }
        description="Yıllık hedefini koy, bitirdiğin kitapları ekle; yıl sonunda okuma özetin hazır olsun."
      >
        <button type="button" onClick={() => setAdding(true)} className={pillBtn.accent}>
          <BookPlus className="size-4" /> Kitap ekle
        </button>
      </PageHero>

      <AnimatePresence>{adding && <AddBookPanel year={year} onAdded={() => load(year)} onClose={() => setAdding(false)} />}</AnimatePresence>

      {error && <ErrorState text={error} onRetry={() => load(year)} />}

      {!data && !error && (
        <div className="flex h-60 items-center justify-center">
          <Loader2 className="size-6 animate-spin text-neutral-400" />
        </div>
      )}

      {data && (
        <>
          <section className="mb-8 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            <div className="flex items-center gap-6 rounded-[28px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03] max-sm:flex-col max-sm:text-center">
              <ProgressRing percent={data.stats.percent ?? 0}>
                <span className="text-[40px] font-semibold leading-none tracking-[-0.04em] tabular-nums">{data.stats.count}</span>
                <span className="mt-1 text-[13px] text-neutral-500">{data.target ? `/ ${data.target} kitap` : "kitap"}</span>
              </ProgressRing>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-neutral-500">{year} hedefi</p>
                {data.target ? (
                  <>
                    <p className="mt-1 text-[26px] font-semibold tracking-[-0.03em]">%{data.stats.percent} tamamlandı</p>
                    <p className="mt-1 text-[15px] text-neutral-500 dark:text-neutral-400">{paceText(data)}</p>
                  </>
                ) : (
                  <p className="mt-1 text-[17px] text-neutral-600 dark:text-neutral-300">Bu yıl için henüz bir hedef koymadın.</p>
                )}
                <button type="button" onClick={setGoal} className={cn(pillBtn.secondary, "mt-4")}>
                  <Target className="size-4" /> {data.target ? "Hedefi değiştir" : "Hedef koy"}
                </button>
              </div>
            </div>

            <Link
              href={`/okuma/ozet/${year}`}
              className="press group relative flex flex-col justify-between overflow-hidden rounded-[28px] bg-gradient-to-br from-fuchsia-600 via-violet-600 to-blue-600 p-6 text-white"
            >
              <Sparkles className="size-6 opacity-80" />
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-white/70">Yıllık özet</p>
                <p className="mt-1 text-[28px] font-semibold leading-tight tracking-[-0.03em]">{year} Edebî Yılın</p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-[14.5px] font-medium text-white/90">
                  {wrappedOpen ? "Özetini gör" : "Aralık'ta açılıyor"} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </p>
              </div>
            </Link>
          </section>

          {data.logs.length === 0 ? (
            <EmptyState
              icon={BookPlus}
              title={`${year} listen boş`}
              text="Bitirdiğin ilk kitabı ekleyerek başla. Eser sayfalarındaki “Okudum” düğmesiyle de ekleyebilirsin."
              action={
                <button type="button" onClick={() => setAdding(true)} className={pillBtn.accent}>
                  <Plus className="size-4" /> Kitap ekle
                </button>
              }
            />
          ) : (
            <div className="space-y-8">
              {byMonth.map(([month, logs]) => (
                <section key={month}>
                  <h2 className="mb-3 flex items-baseline gap-2 text-[19px] font-semibold tracking-[-0.02em]">
                    {MONTHS_TR[month]} <span className="text-[14px] font-medium text-neutral-400">{logs.length} kitap</span>
                  </h2>
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {logs.map((l) => (
                      <li key={l.id} className="group flex items-center gap-3.5 rounded-[22px] border border-black/[0.06] bg-white p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
                        <BookCover src={l.image} title={l.title} className="h-[72px] w-12" />
                        <div className="min-w-0 flex-1">
                          {l.bookId ? (
                            <Link href={`/eser/${l.bookId}`} className="line-clamp-2 text-[15px] font-medium leading-snug hover:underline">
                              {l.title}
                            </Link>
                          ) : (
                            <p className="line-clamp-2 text-[15px] font-medium leading-snug">{l.title}</p>
                          )}
                          {l.author && <p className="truncate text-[13px] text-neutral-500">{l.author}</p>}
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-neutral-400">
                            <span>{new Date(l.finishedAt).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}</span>
                            {l.pages && <span>· {l.pages.toLocaleString("tr-TR")} sayfa</span>}
                            <Stars value={l.rating} size="size-3" />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(l)}
                          className="rounded-full p-2 text-neutral-400 opacity-0 transition hover:bg-red-500/10 hover:text-red-500 focus:opacity-100 group-hover:opacity-100 max-sm:opacity-100"
                          aria-label={`${l.title} kaydını kaldır`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
