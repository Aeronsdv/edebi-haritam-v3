"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image";
import { signIn, signOut } from "next-auth/react";
import { Session } from "next-auth";
import { useState } from "react";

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
import { Settings, LogOut } from "lucide-react";
import { NotificationBell } from "./notifications/NotificationBell";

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
      title: "Topluluk",
      href: "/topluluk",
      description: "Topluluğa katılın ve edebiyatseverlerle tanışın.",
    },    {
      title: "Kullanıcılar",
      href: "/kullanicilar",
      description: "Topluluk üyelerini keşfedin ve profilleri inceleyin.",
    },
    {
      title: "Güncellemeler",
      href: "/güncellemeler",
      description: "Güncellemeleri inceleyin.",
    },
    {
      title: "Haberler",
      href: "/haberler",
      description: "Edebiyat dünyasındaki gelişmeleri takip edin.",
    },
    {
      title: "Edebi Asistan",
      href: "/edebi-asistan",
      description: "Edebiyat asistanınızla tanışın.",
    }
]

export default function Navbar({ session }: { session: Session | null }) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false)

    const formatName = (name: string | null | undefined) => {
        if (!name) return '';
        const parts = name.split(' ');
        if (parts.length > 1) {
            return `${parts[0]} ${parts[1][0]}.`;
        }
        return parts[0];
    }

    return (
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
                              <NavigationMenuTrigger>Diğer</NavigationMenuTrigger>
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
                            <Link href="/iletisim" legacyBehavior passHref>
                              <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                                İletişim
                              </NavigationMenuLink>
                            </Link>
                          </motion.div>
                        </NavigationMenuItem>
                    </NavigationMenuList>
                </NavigationMenu>
                
                <motion.div
                  initial={{ opacity: 0, filter: "blur(22px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)"}}
                  transition={{ duration: 1.5, delay: 0.5 }}
                >
                  <div className="flex justify-end relative">
                    {session?.user?.image ? (
                        <>
                            <div className="flex z-50 items-center gap-2">
                              <NotificationBell />
                              <div 
                                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                  className="flex gap-2 items-center hover:bg-white/5 rounded-full transition p-1 pl-2.5 cursor-pointer"
                              >
                                <h4 className="text-white font-semibold">
                                    {formatName(session?.user?.name)}
                                </h4>
                                <Image
                                    src={session.user.image}
                                    alt="Profil Resmi"
                                    width={40}
                                    height={40}
                                    className="rounded-full"
                                />
                              </div>
                            </div>
                            
                            {isDropdownOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.2 }}
                                    className="absolute top-full right-0 mt-2 w-48 bg-white/5 rounded-xl shadow-lg border border-white/5 overflow-hidden z-199 backdrop-blur-3xl"
                                >
                                    <Link 
                                        href={`/kullanicilar/${session.user.id}`}
                                        className="block px-4 py-3 border-b border-white/5 hover:bg-white/5 transition"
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
                                                <h4 className="text-sm font-semibold text-white">{formatName(session?.user?.name)}</h4>
                                                <p className="text-xs text-zinc-400">#{session.user.id?.slice(-11) || 'user'}</p>
                                            </div>
                                        </div>
                                    </Link>
                                    <div className="p-1">
                                        <Link 
                                            href="/ayarlar" 
                                            className="px-3 py-1.5 text-sm text-white hover:bg-white/5 transition flex items-center gap-2 rounded-md w-full"
                                        >
                                            <Settings size={16} />
                                            Ayarlar
                                        </Link>
                                    </div>
                                    <div className="border-t border-white/5">
                                        <button
                                            onClick={() => signOut()}
                                            className="w-full px-3 py-1.5 text-sm text-red-500 hover:bg-red-500/5 transition flex items-center gap-2"
                                        >
                                            <LogOut size={16} />
                                            Çıkış Yap
                                        </button>
                                    </div>
                                </motion.div>
                            )}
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
    )
}

const ListItem = React.forwardRef<
  React.ElementRef<"a">,
  React.ComponentPropsWithoutRef<"a">
>(({ className, title, children, ...props }, ref) => {
  return (
    <li>
      <NavigationMenuLink asChild>
        <a
          ref={ref}
          className={cn(
            "block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors",
            className
          )}
          {...props}
        >
          <div className="text-sm text-white font-semibold leading-none">{title}</div>
          <p className="line-clamp-2 text-sm text-neutral-400 leading-snug">
            {children}
          </p>
        </a>
      </NavigationMenuLink>
    </li>
  )
})
ListItem.displayName = "ListItem"
