"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ShieldCheck, PanelLeft, X, ChevronRight, ArrowUpRight } from "lucide-react";
import {
  adminNav,
  findAdminNavItem,
  isAdminNavActive,
  type AdminCountKey,
  type AdminNavItem,
} from "@/lib/admin-navigation";
import { cn } from "@/lib/utils";

type Counts = Partial<Record<AdminCountKey, number>>;

const norm = (s: string) =>
  s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

/** /admin/add/x ve /admin/edit/x yollarını ilgili yönetim sayfasına eşler. */
function resolveSection(pathname: string) {
  const m = pathname.match(/^\/admin\/(add|edit)\/([^/]+)/);
  const mapped = m ? `/admin/manage/${m[2]}` : pathname;
  return { item: findAdminNavItem(mapped), mode: m?.[1] as "add" | "edit" | undefined };
}

export default function AdminShell({
  counts,
  user,
  children,
}: {
  counts: Counts;
  user: { name: string | null; image: string | null };
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/admin";
  const [drawer, setDrawer] = React.useState(false);
  const { item: current, mode } = resolveSection(pathname);
  const group = adminNav.find((g) => g.items.includes(current as AdminNavItem));

  React.useEffect(() => setDrawer(false), [pathname]);

  const pending =
    (counts.artistEdits ?? 0) + (counts.bookEdits ?? 0) + (counts.clubRequests ?? 0) + (counts.openContacts ?? 0);

  return (
    <div className="mx-auto flex w-full max-w-[98.6rem] gap-8 px-4 pb-16 lg:px-8">
      {/* Masaüstü kenar çubuğu */}
      <aside className="sticky top-24 hidden h-[calc(100vh-7rem)] w-[272px] shrink-0 lg:block">
        <SidebarContent counts={counts} pathname={pathname} user={user} pending={pending} />
      </aside>

      {/* Mobil çekmece */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              className="fixed inset-0 z-[70] bg-black/30 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.aside
              className="fixed inset-y-3 left-3 z-[71] w-[min(300px,85vw)] rounded-[24px] border border-black/[0.06] bg-white/95 p-3 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-neutral-900/95 lg:hidden"
              initial={{ x: "-110%" }}
              animate={{ x: 0 }}
              exit={{ x: "-110%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
            >
              <button
                onClick={() => setDrawer(false)}
                className="absolute right-3 top-3 z-10 flex size-8 items-center justify-center rounded-full bg-black/[0.05] dark:bg-white/[0.08]"
                aria-label="Menüyü kapat"
              >
                <X className="size-4" />
              </button>
              <SidebarContent counts={counts} pathname={pathname} user={user} pending={pending} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* İçerik */}
      <div className="min-w-0 flex-1">
        <div className="mb-6 flex items-center gap-3">
          <button
            onClick={() => setDrawer(true)}
            className="press flex size-10 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-neutral-700 dark:bg-white/[0.06] dark:text-neutral-200 lg:hidden"
            aria-label="Yönetim menüsü"
          >
            <PanelLeft className="size-[18px]" />
          </button>
          <nav aria-label="Konum" className="flex min-w-0 items-center gap-1 text-[13px] text-neutral-500">
            <Link href="/admin" className="hover:text-neutral-900 dark:hover:text-white">Yönetim</Link>
            {group && group.title !== "Genel" && (
              <>
                <ChevronRight className="size-3.5 shrink-0 text-neutral-300 dark:text-neutral-600" />
                <span className="truncate">{group.title}</span>
              </>
            )}
            {current && current.href !== "/admin" && (
              <>
                <ChevronRight className="size-3.5 shrink-0 text-neutral-300 dark:text-neutral-600" />
                <Link href={current.href} className="truncate font-medium text-neutral-800 hover:text-neutral-900 dark:text-neutral-200 dark:hover:text-white">
                  {current.title}
                </Link>
              </>
            )}
            {mode && (
              <>
                <ChevronRight className="size-3.5 shrink-0 text-neutral-300 dark:text-neutral-600" />
                <span className="truncate">{mode === "add" ? "Yeni ekle" : "Düzenle"}</span>
              </>
            )}
          </nav>
        </div>
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}

function SidebarContent({
  counts,
  pathname,
  user,
  pending,
}: {
  counts: Counts;
  pathname: string;
  user: { name: string | null; image: string | null };
  pending: number;
}) {
  const [q, setQ] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const nq = norm(q.trim());

  const groups = adminNav
    .map((g) => ({ ...g, items: g.items.filter((i) => !nq || norm(`${i.title} ${i.description}`).includes(nq)) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="flex h-full flex-col">
      {/* Başlık */}
      <div className="mb-4 flex items-center gap-3 px-2 pt-1">
        <span className="app-icon size-10 bg-gradient-to-b from-neutral-700 to-neutral-900 dark:from-neutral-600 dark:to-neutral-800">
          <ShieldCheck className="size-5" strokeWidth={1.8} />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold tracking-[-0.02em]">Yönetim</p>
          <p className="truncate text-[12px] text-neutral-500">{pending > 0 ? `${pending} iş onay bekliyor` : "Her şey yolunda"}</p>
        </div>
      </div>

      {/* Arama */}
      <label className="relative mb-3 block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setQ("")}
          placeholder="Bölüm ara…"
          className="h-9 w-full rounded-xl bg-black/[0.04] pl-9 pr-3 text-[13px] outline-none ring-blue-500/40 placeholder:text-neutral-400 focus:ring-2 dark:bg-white/[0.06]"
        />
      </label>

      {/* Bağlantılar */}
      <nav className="-mx-1 flex-1 overflow-y-auto overscroll-contain px-1 pb-4">
        {groups.map((g) => (
          <div key={g.title} className="mb-4">
            <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-[0.07em] text-neutral-400">{g.title}</p>
            {g.items.map((item) => {
              const active = isAdminNavActive(pathname, item) || (item.href !== "/admin" && resolveSection(pathname).item?.href === item.href);
              const count = item.countKey ? counts[item.countKey] : undefined;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-[7px] text-[13.5px] transition-colors",
                    active
                      ? "font-medium text-neutral-900 dark:text-white"
                      : "text-neutral-600 hover:bg-black/[0.035] hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/[0.04] dark:hover:text-white"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-nav-active"
                      className="absolute inset-0 rounded-xl bg-black/[0.06] dark:bg-white/[0.08]"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                  <item.icon className={cn("relative size-[17px] shrink-0", active ? "text-blue-600 dark:text-blue-400" : "text-neutral-400 group-hover:text-neutral-600 dark:group-hover:text-neutral-300")} strokeWidth={1.8} />
                  <span className="relative flex-1 truncate">{item.title}</span>
                  {typeof count === "number" && count > 0 && (
                    <span
                      className={cn(
                        "relative rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                        item.attention ? "bg-[#ff3b30] text-white" : "text-neutral-400"
                      )}
                    >
                      {count > 999 ? `${Math.floor(count / 1000)}B` : count}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
        {groups.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-neutral-500">Eşleşen bölüm yok</p>}
      </nav>

      {/* Alt: kullanıcı */}
      <div className="flex items-center gap-2.5 border-t border-black/[0.06] px-2 pt-3 dark:border-white/[0.07]">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="size-8 rounded-full object-cover" />
        ) : (
          <span className="flex size-8 items-center justify-center rounded-full bg-neutral-200 text-[13px] font-semibold dark:bg-white/10">
            {(user.name ?? "?").charAt(0)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium">{user.name ?? "Yönetici"}</p>
          <p className="text-[11.5px] text-neutral-500">Yönetici</p>
        </div>
        <Link href="/" className="flex size-8 items-center justify-center rounded-full text-neutral-500 hover:bg-black/[0.05] hover:text-neutral-900 dark:hover:bg-white/[0.08] dark:hover:text-white" title="Siteye dön">
          <ArrowUpRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
