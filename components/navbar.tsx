"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { signIn, signOut, useSession } from "next-auth/react"
import { Session } from "next-auth"
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "framer-motion"
import {
  Search,
  Home,
  Feather,
  Map,
  MessagesSquare,
  LayoutGrid,
  LogOut,
  KeyRound,
  Shield,
  Crown,
  Cookie,
  UserRound,
  UserCog,
  ChevronRight,
  X,
  Bot,
  MessageCircle,
  BookMarked,
} from "lucide-react"

import edebi from "@/public/edebiharitam.png"
import { cn } from "@/lib/utils"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { NotificationBell } from "./notifications/NotificationBell"
import { ThemeToggle } from "@/components/theme-toggle"
import { openCommandPalette } from "@/components/CommandPalette"
import { navGroups, discoverNav, exploreNav, aboutNav, type NavItem } from "@/lib/navigation"

const formatName = (name: string | null | undefined) => {
  if (!name) return ""
  const parts = name.split(" ")
  return parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : parts[0]
}

const isActivePath = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/")

const openCookieSettings = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("open-cookie-settings"))
}

export default function Navbar({ session: serverSession }: { session: Session | null }) {
  // Oturum canlı olarak istemciden okunur. Sunucudan gelen oturum yalnızca ilk çizimde (istemci henüz
  // yüklenirken) kullanılır: kök layout sayfa içi gezinmede yeniden çizilmediği için yalnız ona güvenmek
  // navbar'ın giriş yapılmışken "Giriş yap" göstermesine yol açıyordu.
  const { data: liveSession, status } = useSession()
  const session = status === "loading" ? serverSession : liveSession
  const pathname = usePathname() || "/"
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = React.useState(false)
  const [menuOpen, setMenuOpen] = React.useState(false)

  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 8))

  React.useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  React.useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [menuOpen])

  return (
    <>
      {/* ───────────── Üst çubuk (tüm ekranlar) ───────────── */}
      <header className="pointer-events-none sticky top-0 z-50 w-full px-3 pt-3 lg:px-6 lg:pt-4">
        <div
          className={cn(
            // Sayfa içeriğiyle aynı genişlik (kapsayıcılar max-w-[83rem] + lg:px-6 = 80rem)
            "pointer-events-auto relative mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 rounded-full pl-2.5 pr-2"
          )}
        >
          {/* Cam zemin ayrı katmanda: iç içe backdrop-filter açılır menülerin blur'unu bozmasın */}
          <span
            aria-hidden
            className={cn(
              "absolute inset-0 -z-10 rounded-full border bg-white/75 backdrop-blur-2xl backdrop-saturate-150 transition-[box-shadow,border-color] duration-700 dark:bg-neutral-900/75",
              scrolled
                ? "border-black/[0.08] shadow-[0_12px_40px_-14px_rgb(0_0_0/0.28)] dark:border-white/[0.1]"
                : "border-black/[0.05] shadow-[0_4px_20px_-12px_rgb(0_0_0/0.15)] dark:border-white/[0.07]"
            )}
          />
          {/* Logo */}
          <Link href="/" className="press group flex shrink-0 items-center gap-2.5 rounded-full" aria-label="Edebî Haritam ana sayfa">
            <Image src={edebi} alt="" width={36} height={36} sizes="36px" className="size-9 rounded-[11px] shadow-sm transition-transform duration-500 group-hover:rotate-[-6deg]" priority />
            <span className="whitespace-nowrap pr-1 text-[15px] font-semibold tracking-[-0.02em] text-neutral-900 dark:text-white max-sm:hidden lg:max-xl:hidden">
              Edebî Haritam
            </span>
          </Link>

          {/* Masaüstü menü */}
          <NavigationMenu className="hidden min-w-0 flex-none lg:flex">
            <NavigationMenuList className="gap-1">
              <MegaMenu title="Araştır" items={discoverNav} feature={{
                title: "Haritada keşfedin",
                text: "250'den fazla edebi mekânı interaktif harita üzerinde gezin.",
                href: "/harita",
                icon: Map,
              }} />
              <MegaMenu title="Keşfet" items={exploreNav} feature={{
                title: "Edebi Asistan",
                text: "Sorularınızı sorun, eser önerileri alın, metinleri özetleyin.",
                href: "/edebi-asistan",
                icon: Bot,
              }} />
              <MegaMenu title="Hakkımızda" items={aboutNav} compact />
              <NavigationMenuItem>
                <NavigationMenuLink asChild className={navigationMenuTriggerStyle()}>
                  <Link href="/topluluk" className="!flex-row gap-1.5">
                    Topluluk
                    <span className="rounded-full bg-blue-600/10 px-1.5 py-[1px] text-[10px] font-semibold tracking-wide text-blue-600 dark:bg-blue-400/15 dark:text-blue-300">
                      BETA
                    </span>
                  </Link>
                </NavigationMenuLink>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>

          {/* Sağ taraf */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={openCommandPalette}
              className="press group flex size-9 items-center justify-center gap-2 rounded-full text-neutral-600 hover:bg-black/[0.05] hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white md:h-9 md:w-44 md:justify-start lg:w-9 lg:justify-center lg:px-0 lg:bg-transparent xl:w-44 xl:justify-start xl:pl-3 xl:pr-1.5 xl:bg-black/[0.04] dark:xl:bg-white/[0.06] md:bg-black/[0.04] md:pl-3 md:pr-1.5 md:text-neutral-500 dark:md:bg-white/[0.06] dark:md:text-neutral-400"
              aria-label="Ara"
            >
              <Search className="size-[17px] shrink-0 md:size-4" />
              <span className="hidden flex-1 text-left text-[13px] md:inline lg:hidden xl:inline">Ara…</span>
              <span className="hidden h-6 items-center rounded-full bg-white px-2 text-[11px] font-medium text-neutral-500 shadow-[0_0_0_0.5px_rgb(0_0_0/0.08)] dark:bg-white/[0.08] dark:text-neutral-400 dark:shadow-none md:inline-flex lg:hidden xl:inline-flex">
                ⌘K
              </span>
            </button>

            <div className="max-lg:hidden">
              <ThemeToggle />
            </div>

            {session?.user ? (
              <>
                <MessagesButton />
                <NotificationBell />
                <UserMenu session={session} />
              </>
            ) : (
              <button
                onClick={() => signIn("google")}
                className="press ml-0.5 h-10 rounded-full bg-neutral-900 px-4 text-[13px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                Giriş yap
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ───────────── Mobil alt sekme çubuğu ───────────── */}
      <MobileTabBar pathname={pathname} menuOpen={menuOpen} onMenu={() => setMenuOpen((o) => !o)} />

      {/* ───────────── Mobil tam ekran menü ───────────── */}
      <AnimatePresence>
        {menuOpen && <MobileMenu session={session} pathname={pathname} onClose={() => setMenuOpen(false)} />}
      </AnimatePresence>
    </>
  )
}

/* ------------------------------------------------------------------ */

function AppIcon({ icon: Icon, className }: { icon: NavItem["icon"]; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center text-neutral-500 transition-colors duration-300 group-hover:text-neutral-900 dark:text-neutral-400 dark:group-hover:text-white",
        className
      )}
    >
      <Icon className="size-[18px]" strokeWidth={1.9} />
    </span>
  )
}

function MegaMenu({
  title,
  items,
  feature,
  compact,
}: {
  title: string
  items: NavItem[]
  feature?: { title: string; text: string; href: string; icon: NavItem["icon"] }
  compact?: boolean
}) {
  return (
    <NavigationMenuItem>
      <NavigationMenuTrigger>{title}</NavigationMenuTrigger>
      <NavigationMenuContent>
        <div className={cn("flex gap-2 p-2", compact ? "w-[440px]" : "w-[780px]")}>
          <ul className={cn("grid flex-1 gap-0.5", compact ? "grid-cols-1" : "grid-cols-2")}>
            {items.map((item, i) => (
              <motion.li
                key={item.href}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.025, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              >
                <NavigationMenuLink asChild>
                  <Link
                    href={item.href}
                    className="group !flex !flex-row items-center gap-3 rounded-2xl !p-2.5 transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                  >
                    <AppIcon icon={item.icon} />
                    <span className="min-w-0">
                      <span className="block text-[14px] font-medium tracking-[-0.01em] text-neutral-900 dark:text-white">{item.title}</span>
                      <span className="block text-[12.5px] leading-snug text-neutral-500 dark:text-neutral-400">{item.description}</span>
                    </span>
                  </Link>
                </NavigationMenuLink>
              </motion.li>
            ))}
          </ul>
          {feature && (
            <NavigationMenuLink asChild>
              <Link
                href={feature.href}
                className="group relative flex w-[220px] shrink-0 !flex-col justify-end overflow-hidden rounded-2xl bg-neutral-900 !p-5 text-white dark:bg-white/[0.06]"
              >
                <span aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full bg-blue-500/40 blur-3xl transition-transform duration-700 group-hover:scale-125" />
                <span aria-hidden className="absolute -bottom-12 -left-8 size-32 rounded-full bg-sky-300/25 blur-3xl" />
                <feature.icon className="relative mb-auto size-7 !text-white/90" strokeWidth={1.6} />
                <span className="relative mt-10 block text-[15px] font-semibold tracking-[-0.01em]">{feature.title}</span>
                <span className="relative mt-1 block text-[12.5px] leading-snug text-white/65">{feature.text}</span>
                <span className="relative mt-3 inline-flex items-center gap-0.5 text-[12.5px] font-medium text-blue-300">
                  Keşfet <ChevronRight className="size-3.5 !text-blue-300 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </NavigationMenuLink>
          )}
        </div>
      </NavigationMenuContent>
    </NavigationMenuItem>
  )
}

function UserMenu({ session }: { session: Session }) {
  const user = session.user!
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="press relative ml-0.5 flex items-center gap-2 rounded-full p-0.5 outline-none hover:bg-black/[0.05] dark:hover:bg-white/[0.08] xl:pr-3" aria-label="Hesap menüsü">
          <Avatar src={user.image} name={user.name} size={32} />
          {user.isAdmin && (
            <Crown className="absolute -left-0.5 -top-1 size-3.5 -rotate-12 fill-amber-400 text-amber-400" />
          )}
          <span className="whitespace-nowrap text-[13px] font-medium text-neutral-800 dark:text-neutral-200 max-xl:hidden">{formatName(user.name)}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-64 rounded-2xl p-1.5">
        <DropdownMenuLabel className="p-0">
          <Link href={`/kullanicilar/${user.id}`} className="flex items-center gap-3 rounded-xl p-2.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]">
            <Avatar src={user.image} name={user.name} size={40} />
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold text-neutral-900 dark:text-white">{user.name}</span>
              <span className="block truncate text-[12px] font-normal text-neutral-500">Profili görüntüle</span>
            </span>
          </Link>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <MenuLink href={`/kullanicilar/${user.id}`} icon={UserRound}>Profilim</MenuLink>
        <MenuLink href={`/kullanicilar/${user.id}/duzenle`} icon={UserCog}>Profili düzenle</MenuLink>
        <MenuLink href="/okuma" icon={BookMarked}>Okuma hedefim</MenuLink>
        <MenuLink href="/gelistirici" icon={KeyRound}>Geliştirici API</MenuLink>
        {user.isAdmin && <MenuLink href="/admin" icon={Shield}>Yönetim paneli</MenuLink>}
        <DropdownMenuItem onClick={openCookieSettings} className="gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px]">
          <Cookie className="size-4 text-neutral-500" /> Çerez tercihleri
        </DropdownMenuItem>
        <DropdownMenuItem onClick={openCommandPalette} className="gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px]">
          <Search className="size-4 text-neutral-500" /> Hızlı arama
          <span className="kbd ml-auto">⌘K</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => signOut()}
          className="gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] text-red-500 focus:bg-red-500/10 focus:text-red-600 dark:focus:text-red-400"
        >
          <LogOut className="size-4" /> Çıkış yap
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MessagesButton() {
  const [unread, setUnread] = React.useState(0)
  React.useEffect(() => {
    const on = (e: Event) => setUnread(Number((e as CustomEvent).detail) || 0)
    window.addEventListener("dm-unread-count", on)
    return () => window.removeEventListener("dm-unread-count", on)
  }, [])
  return (
    <button
      onClick={() => window.dispatchEvent(new Event("open-direct-messages"))}
      className="press relative flex size-9 items-center justify-center rounded-full text-neutral-600 hover:bg-black/[0.05] hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white lg:hidden"
      aria-label="Direkt mesajlar"
    >
      <MessageCircle className="size-[18px]" />
      {unread > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff3b30] px-1 text-[10px] font-semibold text-white ring-2 ring-background">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  )
}

function MenuLink({ href, icon: Icon, children }: { href: string; icon: NavItem["icon"]; children: React.ReactNode }) {
  return (
    <DropdownMenuItem asChild className="gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px]">
      <Link href={href}>
        <Icon className="size-4 text-neutral-500" />
        {children}
      </Link>
    </DropdownMenuItem>
  )
}

const AVATAR_SIZE: Record<number, string> = { 32: "size-8", 40: "size-10", 48: "size-12" };

function Avatar({ src, name, size }: { src?: string | null; name?: string | null; size: 32 | 40 | 48 }) {
  if (src) {
    return <Image src={src} alt={name ?? "Profil"} width={size} height={size} className={`${AVATAR_SIZE[size]} rounded-full object-cover ring-1 ring-black/5 dark:ring-white/10`} />
  }
  return (
    <span
      className={`${AVATAR_SIZE[size]} flex items-center justify-center rounded-full bg-gradient-to-b from-blue-500 to-blue-700 text-[13px] font-semibold text-white`}
    >
      {(name ?? "?").charAt(0).toUpperCase()}
    </span>
  )
}

/* ------------------------------------------------------------------ */

const tabs = [
  { href: "/", label: "Ana Sayfa", icon: Home },
  { href: "/sanatcilar", label: "Sanatçılar", icon: Feather },
  { href: "/harita", label: "Harita", icon: Map },
  { href: "/topluluk", label: "Topluluk", icon: MessagesSquare },
]

function MobileTabBar({ pathname, menuOpen, onMenu }: { pathname: string; menuOpen: boolean; onMenu: () => void }) {
  const activeHref = menuOpen ? "__menu" : tabs.find((t) => isActivePath(pathname, t.href))?.href
  return (
    <nav className="fixed inset-x-3 bottom-3 z-[60] lg:hidden" aria-label="Alt gezinme">
      <div className="glass mx-auto flex max-w-md items-center justify-between rounded-[26px] border border-black/[0.06] p-1.5 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.25)] dark:border-white/[0.08]">
        {tabs.map((t) => (
          <TabButton key={t.href} href={t.href} label={t.label} icon={t.icon} active={activeHref === t.href} />
        ))}
        <TabButton label="Menü" icon={menuOpen ? X : LayoutGrid} active={activeHref === "__menu"} onClick={onMenu} />
      </div>
    </nav>
  )
}

function TabButton({
  href,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  href?: string
  label: string
  icon: NavItem["icon"]
  active: boolean
  onClick?: () => void
}) {
  const inner = (
    <>
      {active && (
        <motion.span
          layoutId="tab-active"
          className="absolute inset-0 rounded-[20px] bg-black/[0.06] dark:bg-white/[0.1]"
          transition={{ type: "spring", stiffness: 500, damping: 36 }}
        />
      )}
      <Icon className={cn("relative size-[21px] transition-transform duration-300", active && "scale-105")} strokeWidth={active ? 2.2 : 1.8} />
      <span className="relative text-[10px] font-medium tracking-[-0.01em]">{label}</span>
    </>
  )
  const cls = cn(
    "press relative flex flex-1 flex-col items-center gap-0.5 rounded-[20px] py-1.5",
    active ? "text-neutral-900 dark:text-white" : "text-neutral-500 dark:text-neutral-400"
  )
  return href ? (
    <Link href={href} className={cls} aria-current={active ? "page" : undefined}>
      {inner}
    </Link>
  ) : (
    <button onClick={onClick} className={cls} aria-expanded={active}>
      {inner}
    </button>
  )
}

function MobileMenu({ session, pathname, onClose }: { session: Session | null; pathname: string; onClose: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-[55] overflow-y-auto bg-background/80 backdrop-blur-2xl lg:hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.div
        className="mx-auto max-w-md px-5 pb-32 pt-6"
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 16, opacity: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 34 }}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-[28px] font-semibold tracking-[-0.03em]">Menü</h2>
          <ThemeToggle />
        </div>

        {session?.user ? (
          <Link
            href={`/kullanicilar/${session.user.id}`}
            onClick={onClose}
            className="press mb-6 flex items-center gap-3 rounded-2xl bg-black/[0.03] p-3.5 dark:bg-white/[0.04]"
          >
            <Avatar src={session.user.image} name={session.user.name} size={48} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{session.user.name}</span>
              <span className="block text-[13px] text-neutral-500">Profili görüntüle</span>
            </span>
            <ChevronRight className="size-5 text-neutral-400" />
          </Link>
        ) : (
          <button
            onClick={() => signIn("google")}
            className="press mb-6 w-full rounded-2xl bg-neutral-900 py-3.5 font-medium text-white dark:bg-white dark:text-neutral-900"
          >
            Google ile giriş yap
          </button>
        )}

        <button
          onClick={() => {
            onClose()
            setTimeout(openCommandPalette, 50)
          }}
          className="press mb-7 flex w-full items-center gap-3 rounded-2xl bg-black/[0.04] px-4 py-3 text-left text-neutral-500 dark:bg-white/[0.06]"
        >
          <Search className="size-[18px]" /> Sanatçı, eser veya sayfa ara…
        </button>

        {navGroups.map((group, gi) => (
          <motion.section
            key={group.id}
            className="mb-7"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + gi * 0.06, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <h3 className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-[0.06em] text-neutral-400">{group.title}</h3>
            <div className="overflow-hidden rounded-2xl bg-black/[0.03] dark:bg-white/[0.04]">
              {group.items.map((item) => {
                const active = isActivePath(pathname, item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-3 pl-3.5 transition-colors active:bg-black/[0.05] dark:active:bg-white/[0.06]",
                      active && "bg-black/[0.04] dark:bg-white/[0.06]"
                    )}
                  >
                    <item.icon
                      className={cn("size-[19px] shrink-0", active ? "text-neutral-900 dark:text-white" : "text-neutral-500 dark:text-neutral-400")}
                      strokeWidth={1.8}
                    />
                    <span className="flex flex-1 items-center gap-3 border-b border-black/[0.05] py-3 pr-3.5 group-last:border-b-0 dark:border-white/[0.06]">
                      <span className={cn("flex-1 text-[15px] text-neutral-800 dark:text-neutral-200", active && "font-semibold text-neutral-900 dark:text-white")}>{item.title}</span>
                      {active && <span className="size-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />}
                      <ChevronRight className="size-4 text-neutral-300 dark:text-neutral-600" />
                    </span>
                  </Link>
                )
              })}
            </div>
          </motion.section>
        ))}

        {session?.user && (
          <div className="overflow-hidden rounded-2xl bg-black/[0.03] p-1 dark:bg-white/[0.04]">
            <Link href="/okuma" onClick={onClose} className="flex items-center gap-3 rounded-[20px] px-3 py-2.5">
              <BookMarked className="size-[18px] text-neutral-500" /> Okuma hedefim
            </Link>
            <Link href="/gelistirici" onClick={onClose} className="flex items-center gap-3 rounded-[20px] px-3 py-2.5">
              <KeyRound className="size-[18px] text-neutral-500" /> Geliştirici API
            </Link>
            {session.user.isAdmin && (
              <Link href="/admin" onClick={onClose} className="flex items-center gap-3 rounded-[20px] px-3 py-2.5">
                <Shield className="size-[18px] text-neutral-500" /> Yönetim paneli
              </Link>
            )}
            <button onClick={() => { onClose(); openCookieSettings() }} className="flex w-full items-center gap-3 rounded-[20px] px-3 py-2.5 text-left">
              <Cookie className="size-[18px] text-neutral-500" /> Çerez tercihleri
            </button>
            <button onClick={() => signOut()} className="flex w-full items-center gap-3 rounded-[20px] px-3 py-2.5 text-left text-red-500">
              <LogOut className="size-[18px]" /> Çıkış yap
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}
