"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image";
import { signIn, signOut } from "next-auth/react";
import { Session } from "next-auth";
import ai from "@/public/ai.gif"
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

import edebi from "@/public/edebiharitam.png"
import { motion } from 'framer-motion';
import { Settings, LogOut, ChevronDown, ChevronRight, Home, Users, MapPin, LogIn, AlignJustify, Shield, Crown, Cookie, UserCheck } from "lucide-react";
import { NotificationBell } from "./notifications/NotificationBell";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetOverlay,
  SheetPortal,
} from "@/components/ui/sheet"
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { ThemeToggle } from "@/components/theme-toggle";

const discover: { title: string; href: string; description: string }[] = [
    {
        title: "Sanatçılar",
        href: "/sanatcilar",
        description:
        "Favori sanatçıları takip edin ve yeni sanatçılar keşfedin.",
    },
    {
        title: "Eserler",
        href: "/eserler",
        description:
        "Favori eserlerinizi takip edin ve yeni eserler keşfedin.",
    },
    {
        title: "Eser Karşılaştırma",
        href: "/karsilastir",
        description:
        "İki veya daha fazla eseri tematik, dönemsel ve edebi akım açısından AI ile karşılaştırın.",
    },
    {
        title: "Edebi Quiz",
        href: "/quiz",
        description:
        "AI üretimli edebi sorularla bilginizi sınayın ve puan kazanın.",
    },
    {
        title: "Koleksiyonlar",
        href: "/koleksiyonlar",
        description:
        "Yeni koleksiyonlar oluşturun ve koleksiyonları keşfedin.",
    },
    {
        title: "Harita",
        href: "/harita",
        description: "Edebiyatın İstanbul'daki izlerini keşfedin.",
    }
]

const institutional: { title: string; href: string; description: string }[] = [
    {
      title: "Hakkımızda",
      href: "/hakkimizda",
      description:
        "Karmaşadan Uzak, Potansiyele Yakın!",
    },
    {
      title: "Gizlilik Politikası",
      href: "/gizlilik-politikasi",
      description:
        "Gizliliğiniz bizim için esastır.",
    },
    {
      title: "Misyonumuz",
      href: "/misyonumuz",
      description: "İstanbul'un edebiyatını keşfedin, yeni seslerle buluşun.",
    },
    {
      title: "Vizyonumuz",
      href: "/vizyonumuz",
      description: "İstanbul’un hikâyelerini keşfedin, edebiyatın geleceğini inşa edin.",
    }
]

const another: { title: string; href: string; description: string }[] = [ 
    {
        title: "Güncellemeler",
        href: "/guncellemeler",
        description: "Güncellemeleri inceleyin.",
    },
    {
        title: "Haberler",
        href: "/haberler",
        description: "Edebiyat dünyasındaki gelişmeleri takip edin.",
    },
    {
      title: "Kullanıcılar",
      href: "/kullanicilar",
      description: "Topluluk üyelerini keşfedin ve profilleri inceleyin.",
    },
    {
      title: "Edebi Asistan",
      href: "/edebi-asistan",
      description: "Edebiyat asistanınızla tanışın.",
    }
]

export default function Navbar({ session }: { session: Session | null }) {
    const [isOpen, setIsOpen] = React.useState(false);
    const [openSection, setOpenSection] = React.useState<string | null>(null);
    const [isSettingsOpenDesktop, setIsSettingsOpenDesktop] = React.useState(false);
    const [isSettingsOpenMobileSheet, setIsSettingsOpenMobileSheet] = React.useState(false);
    const [isSettingsOpenMobileNav, setIsSettingsOpenMobileNav] = React.useState(false);

    const formatName = (name: string | null | undefined) => {
        if (!name) return '';
        const parts = name.split(' ');
        if (parts.length > 1) {
            return `${parts[0]} ${parts[1][0]}.`;
        }
        return parts[0];
    }

    const toggleSection = (section: string) => {
        setOpenSection(openSection === section ? null : section);
    }

    return (
        <>
            {/* Desktop Navbar */}
            <div className="mx-auto items-center hidden lg:flex justify-center max-w-[98.6rem] w-full pr-10 pl-10 pt-10 pb-30">
                <div className="relative w-full flex items-center justify-between">
                    <motion.div
                      initial={{ opacity: 0, filter: "blur(22px)" }}
                      animate={{ opacity: 1, filter: "blur(0px)"}}
                      transition={{ duration: 1.5, delay: 0.5 }}
                    >
                      <Link href="/">
                        <Image src={edebi} alt="Edebi Haritam" width={40} className="flex justify-start rounded-xl" />
                      </Link>
                    </motion.div>
                    

                    <NavigationMenu className="hidden lg:flex items-center justify-center">
                        <NavigationMenuList>
                            <NavigationMenuItem>
                               <motion.div
                                  initial={{ opacity: 0, y: -25}}
                                  animate={{ opacity: 1, y: 0}}
                                  transition={{ duration: 1.5, delay: 1 }}
                                >
                                  <NavigationMenuTrigger>Araştırmaya Başla</NavigationMenuTrigger>
                                </motion.div>
                            <NavigationMenuContent>
                                <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px] ">
                                {discover.map((discover) => (
                                    <ListItem
                                    key={discover.title}
                                    title={discover.title}
                                    href={discover.href}
                                    >
                                    {discover.description}
                                    </ListItem>
                                ))}
                                </ul>
                            </NavigationMenuContent>
                            </NavigationMenuItem>
                            <NavigationMenuItem>
                                <motion.div
                                  initial={{ opacity: 0, y: -25}}
                                  animate={{ opacity: 1, y: 0}}
                                  transition={{ duration: 1.5, delay: 1.2 }}
                                >
                                  <NavigationMenuTrigger>Bizi Yakından Tanı</NavigationMenuTrigger>
                                </motion.div>
                            <NavigationMenuContent>
                                <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px] ">
                                {institutional.map((institutional) => (
                                    <ListItem
                                    key={institutional.title}
                                    title={institutional.title}
                                    href={institutional.href}
                                    >
                                    {institutional.description}
                                    </ListItem>
                                ))}
                                </ul>
                            </NavigationMenuContent>
                            </NavigationMenuItem>
                            <NavigationMenuItem>
                                <motion.div
                                  initial={{ opacity: 0, y: -25}}
                                  animate={{ opacity: 1, y: 0}}
                                  transition={{ duration: 1.5, delay: 1.4 }}
                                >
                                  <NavigationMenuTrigger>Keşfet</NavigationMenuTrigger>
                                </motion.div>
                            <NavigationMenuContent>
                                <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px] ">
                                {another.map((another) => (
                                    <ListItem
                                    key={another.title}
                                    title={another.title}
                                    href={another.href}
                                    >
                                    {another.description}
                                    </ListItem>
                                ))}
                                </ul>
                            </NavigationMenuContent>
                            </NavigationMenuItem>
                            <NavigationMenuItem>
                              <motion.div
                                initial={{ opacity: 0, y: -25}}
                                animate={{ opacity: 1, y: 0}}
                                transition={{ duration: 1.5, delay: 1.6 }}
                              >
                                <NavigationMenuLink asChild className={navigationMenuTriggerStyle()}>
                                  <Link href="/topluluk">
                                    <span className="relative">
                                      Topluluk
                                      <span className="absolute -top-3 -right-3 text-[9px] font-bold bg-blue-500 text-white px-1 py-0.5 rounded-full leading-none">BETA</span>
                                    </span>
                                  </Link>
                                </NavigationMenuLink>
                              </motion.div>
                            </NavigationMenuItem>
                            <NavigationMenuItem>
                              <motion.div
                                initial={{ opacity: 0, y: -25}}
                                animate={{ opacity: 1, y: 0}}
                                transition={{ duration: 1.5, delay: 1.8 }}
                              >
                                <NavigationMenuLink asChild className={navigationMenuTriggerStyle()}>
                                  <Link href="/iletisim">
                                    İletişim
                                  </Link>
                                </NavigationMenuLink>
                              </motion.div>
                            </NavigationMenuItem>
                        </NavigationMenuList>
                    </NavigationMenu>
                    
                    <motion.div
                      initial={{ opacity: 0, filter: "blur(22px)" }}
                      animate={{ opacity: 1, filter: "blur(0px)"}}
                      transition={{ duration: 1.5, delay: 0.5 }}
                    >
                      <div className="flex justify-end relative items-center gap-2">
                        <ThemeToggle />
                        {session?.user?.image ? (
                            <>
                                <div className="flex z-50 items-center gap-2">
                                  <NotificationBell />
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <div 
                                          className="flex gap-2 items-center dark:hover:bg-white/5 hover:bg-black/5 rounded-full transition p-1 pl-2.5 cursor-pointer"
                                      >
                                        <h4 className="dark:text-white text-neutral-900 font-semibold">
                                            {formatName(session?.user?.name)}
                                        </h4>
                                        <div className="relative">
                                            <Image
                                                src={session.user.image}
                                                alt="Profil Resmi"
                                                width={40}
                                                height={40}
                                                className="rounded-full"
                                            />
                                            {session.user.isAdmin && (
                                                <div className="absolute -top-1 -right-1 w-4 h-4 rotate-30">
                                                    <Crown size={16} className="text-yellow-500 fill-yellow-500" />
                                                </div>
                                            )}
                                        </div>
                                      </div>
                                    </PopoverTrigger>
                                    <PopoverContent 
                                        className="w-48 dark:bg-black/50 bg-white/50 rounded-xl shadow-lg border-2 dark:border-white/10 border-black/10 overflow-hidden backdrop-blur-3xl p-0"
                                        align="end"
                                    >
                                        <Link 
                                            href={`/kullanicilar/${session.user.id}`}
                                            className="block px-4 py-3 border-b-2 dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 transition"
                                        >
                                            <div className="flex items-center gap-2">
                                                <Image
                                                    src={session.user.image}
                                                    alt="Profil Resmi"
                                                    width={32}
                                                    height={32}
                                                    className="rounded-full"
                                                />
                                                <div>
                                                    <h4 className="text-sm font-semibold dark:text-white">{formatName(session?.user?.name)}</h4>
                                                    <p className="text-xs dark:text-neutral-400 text-neutral-500">#{session.user.id?.slice(-11) || 'user'}</p>
                                                </div>
                                            </div>
                                        </Link>
                                        <div className="p-1">
                                            {session.user.isAdmin && (
                                                <Link 
                                                    href="/admin" 
                                                    className="px-3 py-1.5 text-sm dark:text-white dark:hover:bg-white/5 hover:bg-black/5 transition flex items-center gap-2 rounded-md w-full"
                                                >
                                                    <Shield size={16} />
                                                    Admin Panel
                                                </Link>
                                            )}
                                            <div>
                                                <button
                                                    onClick={() => setIsSettingsOpenDesktop(!isSettingsOpenDesktop)}
                                                    className="px-3 py-1.5 text-sm dark:text-white dark:hover:bg-white/5 hover:bg-black/5 transition flex items-center justify-between rounded-md w-full cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 select-none"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <Settings size={16} />
                                                        <span>Ayarlar</span>
                                                    </div>
                                                    <ChevronDown size={14} className={cn("transition-transform duration-200", isSettingsOpenDesktop && "rotate-180")} />
                                                </button>

                                                {isSettingsOpenDesktop && (
                                                    <div className="ml-3 pl-2 border-l-2 dark:border-white/10 border-black/10 my-1 space-y-1">
                                                        <Link
                                                            href={session?.user?.id ? `/kullanicilar/${session.user.id}/duzenle` : '/ayarlar'}
                                                            className="px-2.5 py-1.5 text-xs dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/5 hover:bg-black/5 transition flex items-center gap-2 rounded-md w-full outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 select-none"
                                                        >
                                                            <UserCheck size={14} />
                                                            <span>Profili Düzenle</span>
                                                        </Link>
                                                        <button
                                                            onClick={() => {
                                                                if (typeof window !== 'undefined') {
                                                                    window.dispatchEvent(new Event('open-cookie-settings'));
                                                                }
                                                            }}
                                                            className="px-2.5 py-1.5 text-xs dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/5 hover:bg-black/5 transition flex items-center gap-2 rounded-md w-full text-left cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 select-none"
                                                        >
                                                            <Cookie size={14} />
                                                            <span>Çerezleri Yönet</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>


                                        </div>
                                        <div className="border-t-2 dark:border-white/10 border-black/10">
                                            <button
                                                onClick={() => signOut()}
                                                className="w-full px-3 py-1.5 text-sm outline-0 text-red-500 hover:bg-red-500/5 transition flex items-center gap-2"
                                            >
                                                <LogOut size={16} />
                                                Çıkış Yap
                                            </button>
                                        </div>
                                    </PopoverContent>
                                  </Popover>
                                </div>
                            </>
                            ) : (
                            <div className="flex gap-3 items-center">
                          

                                <button
                                    onClick={() => signIn("google")} 
                                    className="px-4 py-2 bg-blue-600 text-white rounded-full hover:bg-blue-600 transition"
                                >
                                    Giriş yap
                                </button>
                            </div>
                        )}
                      </div>
                    </motion.div>            
                    
                </div>
            </div>

            {/* Mobile Navbar */}
            <div className="lg:hidden">
                {/* Bottom Navigation - Island Morphic Design */}
                <div className="fixed bottom-5 left-5 right-5 z-50">
                    <div className="dark:bg-white/5 bg-black/5 backdrop-blur-3xl rounded-3xl border-2 dark:border-white/5 border-black/5 shadow-2xl py-3">
                        <div className="flex items-center justify-around">
                            {/* Ana Sayfa */}
                            <Link href="/" className="flex flex-col items-center gap-1 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 transition-all duration-200 group">
                                <Home size={20} className="dark:text-white text-neutral-900 group-hover:text-blue-400 transition-colors" />
                            </Link>

                            {/* Sanatçılar */}
                            <Link href="/sanatcilar" className="flex flex-col items-center gap-1 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 transition-all duration-200 group">
                                <Users size={20} className="dark:text-white text-neutral-900 group-hover:text-blue-400 transition-colors" />
                            </Link>

                            {/* Harita */}
                            <Link href="/harita" className="flex flex-col items-center gap-1 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 transition-all duration-200 group">
                                <MapPin size={20} className="dark:text-white text-neutral-900 group-hover:text-blue-400 transition-colors" />
                            </Link>

                            {/* Theme Toggle */}
                            <ThemeToggle />

                            {/* Mobile Menu */}
                            <Sheet open={isOpen} onOpenChange={setIsOpen}>
                                <SheetTrigger asChild>
                                    <button className="flex flex-col items-center gap-1 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 transition-all duration-200 group">
                                        <AlignJustify size={20} className="dark:text-white text-neutral-900 group-hover:text-blue-400 transition-colors" />
                                    </button>
                                </SheetTrigger>
                                <SheetPortal>
                                    <SheetOverlay className="dark:!bg-black/80  backdrop-blur-sm" />
                                    <SheetContent side="right" className="w-80 dark:!bg-black/95 !bg-white/95 backdrop-blur-xl border-l-2 dark:border-white/10 border-black/10 p-0">
                                        <SheetHeader className="p-6 border-b border-white/10">
                                            <VisuallyHidden>
                                                <SheetTitle>Navigasyon Menüsü</SheetTitle>
                                            </VisuallyHidden>
                                            {/* User Profile Section - Mobile */}
                                            {session?.user?.image ? (
                                                <div className="p-4 dark:bg-white/5 bg-black/5 rounded-lg">
                                                    <Link 
                                                        href={`/kullanicilar/${session.user.id}`}
                                                        className="flex items-center gap-3"
                                                        onClick={() => setIsOpen(false)}
                                                    >
                                                        <div className="relative">
                                                            <Image
                                                                src={session.user.image}
                                                                alt="Profil Resmi"
                                                                width={48}
                                                                height={48}
                                                                className="rounded-full"
                                                            />
                                                            {session.user.isAdmin && (
                                                                <div className="absolute -top-1 -right-1 w-5 h-5 rotate-30">
                                                                    <Crown size={20} className="text-yellow-500 fill-yellow-500" />
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div>
                                                            <h4 className="dark:text-white text-neutral-900 font-semibold">{formatName(session?.user?.name)}</h4>
                                                            <p className="text-xs dark:text-neutral-400 text-neutral-500">#{session.user.id?.slice(-11) || 'user'}</p>
                                                        </div>
                                                    </Link>
                                                </div>
                                            ) : (
                                                <div className="mb-6">
                                                    <button
                                                        onClick={() => signIn("google")} 
                                                        className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                                                    >
                                                        Giriş yap
                                                    </button>
                                                </div>
                                            )}
                                        </SheetHeader>
                                    
                                    <div className="flex flex-col h-full">
                                        <div className="flex-1 overflow-y-auto p-4">

                                            {/* Navigation Sections */}
                                            <div className="space-y-2">
                                                {/* Araştırmaya Başla */}
                                                <div>
                                                    <button
                                                        onClick={() => toggleSection('discover')}
                                                        className="w-full flex items-center justify-between p-3 dark:text-white dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition"
                                                    >
                                                        <span className="font-medium">Araştırmaya Başla</span>
                                                        {openSection === 'discover' ? (
                                                            <ChevronDown size={18} />
                                                        ) : (
                                                            <ChevronRight size={18} />
                                                        )}
                                                    </button>
                                                    {openSection === 'discover' && (
                                                        <div className="ml-4 mt-2 space-y-1">
                                                            {discover.map((item) => (
                                                                <Link
                                                                    key={item.title}
                                                                    href={item.href}
                                                                    className="block p-3 text-sm dark:text-white dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition"
                                                                    onClick={() => setIsOpen(false)}
                                                                >
                                                                    <div className="font-medium">{item.title}</div>
                                                                    <div className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">{item.description}</div>
                                                                </Link>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Bizi Yakından Tanı */}
                                                <div>
                                                    <button
                                                        onClick={() => toggleSection('institutional')}
                                                        className="w-full flex items-center justify-between p-3 dark:text-white dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition"
                                                    >
                                                        <span className="font-medium">Bizi Yakından Tanı</span>
                                                        {openSection === 'institutional' ? (
                                                            <ChevronDown size={18} />
                                                        ) : (
                                                            <ChevronRight size={18} />
                                                        )}
                                                    </button>
                                                    {openSection === 'institutional' && (
                                                        <div className="ml-4 mt-2 space-y-1">
                                                            {institutional.map((item) => (
                                                                <Link
                                                                    key={item.title}
                                                                    href={item.href}
                                                                    className="block p-3 text-sm dark:text-white dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition"
                                                                    onClick={() => setIsOpen(false)}
                                                                >
                                                                    <div className="font-medium">{item.title}</div>
                                                                    <div className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">{item.description}</div>
                                                                </Link>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Diğer */}
                                                <div>
                                                    <button
                                                        onClick={() => toggleSection('another')}
                                                        className="w-full flex items-center justify-between p-3 dark:text-white dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition"
                                                    >
                                                        <span className="font-medium">Keşfet</span>
                                                        {openSection === 'another' ? (
                                                            <ChevronDown size={18} />
                                                        ) : (
                                                            <ChevronRight size={18} />
                                                        )}
                                                    </button>
                                                    {openSection === 'another' && (
                                                        <div className="ml-4 mt-2 space-y-1">
                                                            {another.map((item) => (
                                                                <Link
                                                                    key={item.title}
                                                                    href={item.href}
                                                                    className="block p-3 text-sm dark:text-white dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition"
                                                                    onClick={() => setIsOpen(false)}
                                                                >
                                                                    <div className="font-medium">{item.title}</div>
                                                                    <div className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">{item.description}</div>
                                                                </Link>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                <Link
                                                    href="/topluluk"
                                                    className="block p-3 dark:text-white dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition"
                                                    onClick={() => setIsOpen(false)}
                                                >
                                                    <span className="relative">
                                                        Topluluk
                                                        <span className="absolute -top-3 -right-3 text-[9px] font-bold bg-blue-500 text-white px-1 py-0.5 rounded-full leading-none">BETA</span>
                                                    </span>
                                                </Link>

                                                {/* İletişim */}
                                                <Link
                                                    href="/iletisim"
                                                    className="block p-3 dark:text-white dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition"
                                                    onClick={() => setIsOpen(false)}
                                                >
                                                    <span className="font-medium">İletişim</span>
                                                </Link>
                                            </div>
                                        </div>

                                        {/* Bottom Actions */}
                                        {session?.user?.image && (
                                            <div className="p-4 space-y-2">
                                                {session.user.isAdmin && (
                                                    <Link 
                                                        href="/admin" 
                                                        className="flex items-center gap-3 p-3 dark:text-white dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition"
                                                        onClick={() => setIsOpen(false)}
                                                    >
                                                        <Shield size={18} />
                                                        <span>Admin Panel</span>
                                                    </Link>
                                                )}
                                                <div>
                                                    <button
                                                        onClick={() => setIsSettingsOpenMobileSheet(!isSettingsOpenMobileSheet)}
                                                        className="w-full flex items-center justify-between p-3 dark:text-white dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 select-none"
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <Settings size={18} />
                                                            <span>Ayarlar</span>
                                                        </div>
                                                        <ChevronDown size={18} className={cn("transition-transform duration-200", isSettingsOpenMobileSheet && "rotate-180")} />
                                                    </button>

                                                    {isSettingsOpenMobileSheet && (
                                                        <div className="ml-5 pl-3 border-l-2 dark:border-white/10 border-black/10 my-1 space-y-1">
                                                            <Link
                                                                href={session?.user?.id ? `/kullanicilar/${session.user.id}/duzenle` : '/ayarlar'}
                                                                className="flex items-center gap-2 p-2 text-sm dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 select-none"
                                                                onClick={() => setIsOpen(false)}
                                                            >
                                                                <UserCheck size={16} />
                                                                <span>Profili Düzenle</span>
                                                            </Link>
                                                            <button
                                                                onClick={() => {
                                                                    setIsOpen(false);
                                                                    if (typeof window !== 'undefined') {
                                                                        window.dispatchEvent(new Event('open-cookie-settings'));
                                                                    }
                                                                }}
                                                                className="w-full flex items-center gap-2 p-2 text-sm text-left dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/5 hover:bg-black/5 rounded-lg transition cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 select-none"
                                                            >
                                                                <Cookie size={16} />
                                                                <span>Çerezleri Yönet</span>
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>



                                                <button
                                                    onClick={() => {
                                                        signOut();
                                                        setIsOpen(false);
                                                    }}
                                                    className="w-full flex items-center outline-0 gap-3 p-3 text-red-400 hover:bg-red-500/10 rounded-lg transition"
                                                >
                                                    <LogOut size={18} />
                                                    <span>Çıkış Yap</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    </SheetContent>
                                </SheetPortal>
                            </Sheet>

                            {/* Giriş Yap / Profil */}
                            {session?.user?.image ? (
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <button className="flex flex-col items-center gap-1 p-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 transition-all duration-200 group">
                                            <div className="relative">
                                                <Image
                                                    src={session.user.image}
                                                    alt="Profil"
                                                    width={24}
                                                    height={24}
                                                    className="rounded-full group-hover:scale-110 transition-transform"
                                                />
                                                {session.user.isAdmin && (
                                                    <div className="absolute -top-1 -right-1 w-3 h-3 rotate-30">
                                                        <Crown size={12} className="text-yellow-500 fill-yellow-500" />
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    </PopoverTrigger>
                                    <PopoverContent 
                                        className="w-48 dark:bg-black/50 bg-white/50 rounded-xl shadow-lg border-2 dark:border-white/10 border-black/10 overflow-hidden backdrop-blur-xl p-0 mb-6 -mx-4"
                                        align="end"
                                        side="top"
                                    >
                                        <Link 
                                            href={`/kullanicilar/${session.user.id}`}
                                            className="block px-4 py-3 border-b-2 dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 transition"
                                        >
                                            <div className="flex items-center gap-2">
                                                <Image
                                                    src={session.user.image}
                                                    alt="Profil Resmi"
                                                    width={32}
                                                    height={32}
                                                    className="rounded-full"
                                                />
                                                <div>
                                                    <h4 className="text-sm font-semibold dark:text-white">{formatName(session?.user?.name)}</h4>
                                                    <p className="text-xs dark:text-neutral-400 text-neutral-500">#{session.user.id?.slice(-11) || 'user'}</p>
                                                </div>
                                            </div>
                                        </Link>
                                        <div className="p-1">
                                            {session.user.isAdmin && (
                                                <Link 
                                                    href="/admin" 
                                                    className="px-3 py-1.5 text-sm dark:text-white dark:hover:bg-white/5 hover:bg-black/5 transition flex items-center gap-2 rounded-md w-full"
                                                >
                                                    <Shield size={16} />
                                                    Admin Panel
                                                </Link>
                                            )}
                                            <div>
                                                <button
                                                    onClick={() => setIsSettingsOpenMobileNav(!isSettingsOpenMobileNav)}
                                                    className="px-3 py-1.5 text-sm dark:text-white dark:hover:bg-white/5 hover:bg-black/5 transition flex items-center justify-between rounded-md w-full cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 select-none"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <Settings size={16} />
                                                        <span>Ayarlar</span>
                                                    </div>
                                                    <ChevronDown size={14} className={cn("transition-transform duration-200", isSettingsOpenMobileNav && "rotate-180")} />
                                                </button>

                                                {isSettingsOpenMobileNav && (
                                                    <div className="ml-3 pl-2 border-l-2 dark:border-white/10 border-black/10 my-1 space-y-1">
                                                        <Link
                                                            href={session?.user?.id ? `/kullanicilar/${session.user.id}/duzenle` : '/ayarlar'}
                                                            className="px-2.5 py-1.5 text-xs dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/5 hover:bg-black/5 transition flex items-center gap-2 rounded-md w-full outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 select-none"
                                                        >
                                                            <UserCheck size={14} />
                                                            <span>Profili Düzenle</span>
                                                        </Link>
                                                        <button
                                                            onClick={() => {
                                                                if (typeof window !== 'undefined') {
                                                                    window.dispatchEvent(new Event('open-cookie-settings'));
                                                                }
                                                            }}
                                                            className="px-2.5 py-1.5 text-xs dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/5 hover:bg-black/5 transition flex items-center gap-2 rounded-md w-full text-left cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 select-none"
                                                        >
                                                            <Cookie size={14} />
                                                            <span>Çerezleri Yönet</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>


                                        </div>
                                        <div className="border-t-2 dark:border-white/10 border-black/10">
                                            <button
                                                onClick={() => signOut()}
                                                className="w-full px-3 py-1.5 text-sm outline-0 text-red-500 hover:bg-red-500/5 transition flex items-center gap-2"
                                            >
                                                <LogOut size={16} />
                                                Çıkış Yap
                                            </button>
                                        </div>
                                    </PopoverContent>
                                </Popover>
                            ) : (
                                <button
                                    onClick={() => signIn("google")}
                                    className="flex flex-col items-center gap-1 p-3 rounded-xl hover:bg-white/5 transition-all duration-200 group"
                                >
                                    <LogIn size={20} className="dark:text-white text-neutral-900 group-hover:text-blue-400 transition-colors" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Notification Bell for mobile when logged in */}
                {session?.user?.image ? (
                    <div className="fixed top-5 right-5 z-40">
                        <div className="backdrop-blur-xl rounded-full border-2 dark:border-white/10 border-black/10">
                            <NotificationBell />
                        </div>
                    </div>
                ) : (
                    <Link href="/edebi-asistan" className="fixed top-5 right-5 z-40">
                        <div className="fixed top-5 right-5 z-40">
                            <div className="backdrop-blur-xl rounded-full border-2 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10">
                                <Image
                                src={ai}
                                alt="Logo"
                                width={40}
                                height={40}
                                className="rounded-full p-2"
                                />
                            </div>
                        </div>
                    </Link>
                )}
            </div>
        </>
    )
}

const ListItem = React.forwardRef<
  React.ElementRef<"a">,
  React.ComponentPropsWithoutRef<"a"> & { href: string }
>(({ className, title, children, ...props }, ref) => {
  return (
    <li>
      <NavigationMenuLink asChild>
        <Link
          ref={ref}
          className={cn(
            "block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors",
            className
          )}
          {...props}
        >
          <div className="text-sm dark:text-white text-neutral-900 font-semibold leading-none">{title}</div>
          <p className="line-clamp-2 text-sm dark:text-neutral-400 text-neutral-500 leading-snug">
            {children}
          </p>
        </Link>
      </NavigationMenuLink>
    </li>
  )
})
ListItem.displayName = "ListItem"
