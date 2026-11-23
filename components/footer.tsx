'use client';

import edebi from "@/public/edebiharitam.png";
import Image from "next/image";
import Link from "next/link";
import { Youtube, Instagram, ArrowUpRight, Search } from "lucide-react";
import { discoverNav, exploreNav, aboutNav } from "@/lib/navigation";
import { openCommandPalette } from "@/components/CommandPalette";

const columns = [
  { title: "Araştır", items: discoverNav.slice(0, 6) },
  { title: "Keşfet", items: exploreNav.slice(0, 6) },
  { title: "Kurumsal", items: aboutNav },
];

const Footer = () => {
  return (
    <footer className="relative z-10 mt-24 border-t border-black/[0.06] bg-neutral-50/70 dark:border-white/[0.06] dark:bg-white/[0.015]">
      <div className="mx-auto max-w-[83rem] px-5 pb-28 pt-14 lg:px-6 lg:pb-10">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <div className="mb-4 flex items-center gap-3">
              <Image src={edebi} width={40} height={40} sizes="40px" alt="" className="rounded-[11px] shadow-sm" />
              <p className="text-lg font-semibold tracking-[-0.02em]">Edebî Haritam</p>
            </div>
            <p className="text-[14px] leading-relaxed text-neutral-500 dark:text-neutral-400">
              İstanbul&apos;un kültürel zenginliğini edebiyatla keşfeden; yazarları, okurları ve genç yetenekleri
              bir araya getiren açık bir edebiyat platformu.
            </p>

            <button
              onClick={openCommandPalette}
              className="press mt-6 flex h-10 w-full max-w-xs items-center gap-2 rounded-full border border-black/[0.08] bg-white px-4 text-[13px] text-neutral-500 shadow-sm hover:text-neutral-800 dark:border-white/10 dark:bg-white/[0.04] dark:hover:text-white"
            >
              <Search className="size-4" />
              Hızlı arama
              <span className="kbd ml-auto">⌘K</span>
            </button>

            <div className="mt-6 flex items-center gap-2">
              <SocialLink href="https://www.youtube.com/@edebiharitam" label="YouTube">
                <Youtube className="size-[18px]" />
              </SocialLink>
              <SocialLink href="https://www.instagram.com/edebiharitam/" label="Instagram">
                <Instagram className="size-[18px]" />
              </SocialLink>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {columns.map((col) => (
              <div key={col.title}>
                <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-neutral-400">{col.title}</p>
                <ul className="space-y-2">
                  {col.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="text-[14px] text-neutral-600 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                  {col.title === "Kurumsal" && (
                    <li>
                      <button
                        onClick={() => window.dispatchEvent(new Event("open-cookie-settings"))}
                        className="text-[14px] text-neutral-600 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                      >
                        Çerez Tercihleri
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-black/[0.06] pt-6 text-[12.5px] text-neutral-500 dark:border-white/[0.06] sm:flex-row">
          <p>© 2022–{new Date().getFullYear()} Edebî Haritam. Tüm hakları saklıdır.</p>
          <Link
            target="_blank"
            href="https://aentstudio.com.tr"
            className="group inline-flex items-center gap-1 transition-colors hover:text-neutral-900 dark:hover:text-white"
          >
            Aent Studio tarafından geliştirildi
            <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </footer>
  );
};

function SocialLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="press flex size-9 items-center justify-center rounded-full border border-black/[0.08] bg-white text-neutral-600 hover:text-neutral-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-400 dark:hover:text-white"
    >
      {children}
    </a>
  );
}

export default Footer;
