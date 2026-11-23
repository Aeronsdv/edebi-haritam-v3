"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useRouter, usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  CornerDownLeft,
  Sun,
  Moon,
  Laptop,
  Clock,
  Feather,
  BookOpen,
  UserRound,
  Home,
  Loader2,
  ArrowUp,
  ArrowDown,
  type LucideIcon,
} from "lucide-react";
import { allNavItems } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type PaletteItem = {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  image?: string | null;
  href?: string;
  run?: () => void;
};

const RECENT_KEY = "eh:recent-pages";
const OPEN_EVENT = "open-command-palette";

/** Herhangi bir yerden paleti açmak için */
export function openCommandPalette() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(OPEN_EVENT));
}

const norm = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i");

function readRecents(): { href: string; title: string }[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  } catch {
    return [];
  }
}

/** Ziyaret edilen sayfaları hatırlar (yalnızca bu tarayıcıda). */
function useRecentPages() {
  const pathname = usePathname();
  React.useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api")) return;
    const t = window.setTimeout(() => {
      try {
        const title = (document.title || "").split("|")[0].trim() || pathname;
        const list = readRecents().filter((r) => r.href !== pathname);
        list.unshift({ href: pathname, title });
        localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6)));
      } catch {
        /* depolama kapalı olabilir */
      }
    }, 600);
    return () => window.clearTimeout(t);
  }, [pathname]);
}

export default function CommandPalette() {
  const router = useRouter();
  const { setTheme } = useTheme();
  const { data: session } = useSession();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const [remote, setRemote] = React.useState<PaletteItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [recents, setRecents] = React.useState<{ href: string; title: string }[]>([]);
  const listRef = React.useRef<HTMLDivElement>(null);

  useRecentPages();

  // Kısayollar: ⌘K / Ctrl+K ve "/"
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      if (e.key === "/" && !open) {
        const el = e.target as HTMLElement;
        const typing = el?.closest("input, textarea, [contenteditable='true'], select");
        if (!typing) {
          e.preventDefault();
          setOpen(true);
        }
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, [open]);

  React.useEffect(() => {
    if (open) {
      setRecents(readRecents());
    } else {
      setQuery("");
      setRemote([]);
    }
    setActive(0);
  }, [open]);

  // Sanatçı ve eser araması (debounce)
  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setRemote([]);
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const t = window.setTimeout(async () => {
      try {
        const [artistsRes, booksRes] = await Promise.allSettled([
          fetch(`/api/artists?isPublished=true&limit=5&search=${encodeURIComponent(q)}`, { signal: ctrl.signal }).then(async (r) => (r.ok ? ((await r.json()).artists ?? []) : [])),
          fetch(`/api/book?isPublished=true&limit=5&search=${encodeURIComponent(q)}`, { signal: ctrl.signal }).then((r) => (r.ok ? r.json() : { books: [] })),
        ]);
        const artists: PaletteItem[] =
          artistsRes.status === "fulfilled" && Array.isArray(artistsRes.value)
            ? artistsRes.value.slice(0, 5).map((a: { id: string; name: string; image?: string | null }) => ({
                id: `artist-${a.id}`,
                group: "Sanatçılar",
                title: a.name,
                subtitle: "Sanatçı",
                icon: Feather,
                image: a.image,
                href: `/sanatci/${a.id}`,
              }))
            : [];
        const books: PaletteItem[] =
          booksRes.status === "fulfilled" && Array.isArray(booksRes.value?.books)
            ? booksRes.value.books.slice(0, 5).map((b: { id: string; name: string; image?: string | null; artist?: { name?: string } }) => ({
                id: `book-${b.id}`,
                group: "Eserler",
                title: b.name,
                subtitle: b.artist?.name ?? "Eser",
                icon: BookOpen,
                image: b.image,
                href: `/eser/${b.id}`,
              }))
            : [];
        setRemote([...artists, ...books]);
      } catch {
        /* iptal edildi */
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 220);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [query]);

  const items = React.useMemo<PaletteItem[]>(() => {
    const q = norm(query.trim());
    const actions: PaletteItem[] = [
      { id: "home", group: "Eylemler", title: "Ana sayfa", icon: Home, href: "/" },
      ...(session?.user?.id
        ? [{ id: "me", group: "Eylemler", title: "Profilim", icon: UserRound, href: `/kullanicilar/${session.user.id}` }]
        : []),
      { id: "light", group: "Eylemler", title: "Aydınlık temaya geç", icon: Sun, run: () => setTheme("light") },
      { id: "dark", group: "Eylemler", title: "Karanlık temaya geç", icon: Moon, run: () => setTheme("dark") },
      { id: "system", group: "Eylemler", title: "Sistem temasını kullan", icon: Laptop, run: () => setTheme("system") },
    ];
    const pages: PaletteItem[] = allNavItems.map((n) => ({
      id: `page-${n.href}`,
      group: "Sayfalar",
      title: n.title,
      subtitle: n.description,
      icon: n.icon,
      href: n.href,
    }));

    if (!q) {
      const recentItems: PaletteItem[] = recents.slice(0, 4).map((r) => ({
        id: `recent-${r.href}`,
        group: "Son ziyaretler",
        title: r.title,
        subtitle: r.href,
        icon: Clock,
        href: r.href,
      }));
      return [...recentItems, ...pages.slice(0, 8), ...actions];
    }

    const match = (title: string, extra = "") => norm(`${title} ${extra}`).includes(q);
    const pageMatches = pages.filter((p) => {
      const nav = allNavItems.find((n) => `page-${n.href}` === p.id);
      return match(p.title, `${p.subtitle ?? ""} ${(nav?.keywords ?? []).join(" ")}`);
    });
    const actionMatches = actions.filter((a) => match(a.title, "tema"));
    return [...remote, ...pageMatches, ...actionMatches];
  }, [query, remote, recents, session?.user?.id, setTheme]);

  React.useEffect(() => {
    setActive((a) => Math.min(a, Math.max(0, items.length - 1)));
  }, [items.length]);

  React.useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const select = (item?: PaletteItem) => {
    if (!item) return;
    setOpen(false);
    if (item.run) item.run();
    else if (item.href) router.push(item.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % Math.max(items.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + items.length) % Math.max(items.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      select(items[active]);
    }
  };

  // Gruplara ayır (sıra korunur)
  const grouped = React.useMemo(() => {
    const out: { group: string; entries: { item: PaletteItem; index: number }[] }[] = [];
    items.forEach((item, index) => {
      const last = out[out.length - 1];
      if (last && last.group === item.group) last.entries.push({ item, index });
      else out.push({ group: item.group, entries: [{ item, index }] });
    });
    return out;
  }, [items]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-[100] bg-black/25 backdrop-blur-[2px] dark:bg-black/50"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount onKeyDown={onKeyDown} aria-describedby={undefined}>
              <motion.div
                className="fixed left-1/2 top-[12vh] z-[101] w-[calc(100%-2rem)] max-w-[640px] overflow-hidden rounded-[22px] border border-black/[0.08] bg-white/85 shadow-[0_40px_100px_-20px_rgb(0_0_0/0.35)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10 dark:bg-neutral-900/85"
                initial={{ opacity: 0, scale: 0.96, y: -8, x: "-50%" }}
                animate={{ opacity: 1, scale: 1, y: 0, x: "-50%" }}
                exit={{ opacity: 0, scale: 0.97, y: -6, x: "-50%" }}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              >
                <Dialog.Title className="sr-only">Hızlı arama</Dialog.Title>
                <div className="flex items-center gap-3 border-b border-black/[0.06] px-5 dark:border-white/[0.08]">
                  {loading ? (
                    <Loader2 className="size-5 shrink-0 animate-spin text-neutral-400" />
                  ) : (
                    <Search className="size-5 shrink-0 text-neutral-400" />
                  )}
                  <input
                    autoFocus
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActive(0);
                    }}
                    placeholder="Sanatçı, eser veya sayfa ara…"
                    className="h-14 w-full bg-transparent text-[16px] tracking-[-0.01em] text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-white"
                  />
                  <span className="kbd max-sm:hidden">esc</span>
                </div>

                <div ref={listRef} className="max-h-[min(60vh,440px)] overflow-y-auto overscroll-contain p-2">
                  {items.length === 0 && !loading && (
                    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                      <div className="app-icon size-11 bg-neutral-100 text-neutral-400 shadow-none dark:bg-white/[0.06]">
                        <Search className="size-5" />
                      </div>
                      <p className="text-sm font-medium text-neutral-900 dark:text-white">Sonuç bulunamadı</p>
                      <p className="text-[13px] text-neutral-500">“{query}” için eşleşme yok. Farklı bir kelime deneyin.</p>
                    </div>
                  )}

                  {grouped.map(({ group, entries }) => (
                    <div key={group} className="mb-1">
                      <div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-400">
                        {group}
                      </div>
                      {entries.map(({ item, index }) => {
                        const Icon = item.icon ?? Search;
                        const isActive = index === active;
                        return (
                          <button
                            key={item.id}
                            data-index={index}
                            onMouseMove={() => setActive(index)}
                            onClick={() => select(item)}
                            className={cn(
                              "relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left outline-none transition-colors",
                              isActive ? "text-neutral-900 dark:text-white" : "text-neutral-700 dark:text-neutral-300"
                            )}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="palette-active"
                                className="absolute inset-0 rounded-xl bg-black/[0.05] dark:bg-white/[0.08]"
                                transition={{ type: "spring", stiffness: 500, damping: 38 }}
                              />
                            )}
                            <span className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[9px] bg-neutral-100 text-blue-600 dark:bg-white/[0.07] dark:text-blue-400">
                              {item.image ? (
                                <Image src={item.image} alt="" fill sizes="32px" className="object-cover" unoptimized />
                              ) : (
                                <Icon className="size-[17px]" />
                              )}
                            </span>
                            <span className="relative min-w-0 flex-1">
                              <span className="block truncate text-[14px] font-medium tracking-[-0.01em]">{item.title}</span>
                              {item.subtitle && (
                                <span className="block truncate text-[12px] text-neutral-500 dark:text-neutral-400">{item.subtitle}</span>
                              )}
                            </span>
                            {isActive && <CornerDownLeft className="relative size-4 text-neutral-400" />}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-black/[0.06] px-4 py-2.5 text-[12px] text-neutral-500 dark:border-white/[0.08]">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <span className="kbd"><ArrowUp className="size-3" /></span>
                      <span className="kbd"><ArrowDown className="size-3" /></span>
                      gezin
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="kbd"><CornerDownLeft className="size-3" /></span>
                      aç
                    </span>
                  </div>
                  <span className="max-sm:hidden">
                    <span className="kbd">⌘</span> <span className="kbd">K</span> ile her yerden açın
                  </span>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
