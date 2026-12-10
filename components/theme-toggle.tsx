"use client"

import * as React from "react"
import { Moon, Sun, Laptop, Check } from "lucide-react"
import { useTheme } from "next-themes"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const options = [
  { value: "light", label: "Aydınlık", icon: Sun },
  { value: "dark", label: "Karanlık", icon: Moon },
  { value: "system", label: "Sistem", icon: Laptop },
] as const

/** Tema değişimini (destekleyen tarayıcılarda) yumuşak bir geçişle uygular. */
function withTransition(fn: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  if (doc.startViewTransition && !reduce) doc.startViewTransition(fn)
  else fn()
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="press relative flex size-9 items-center justify-center rounded-full text-neutral-600 outline-none hover:bg-black/[0.05] hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
          aria-label="Temayı değiştir"
        >
          <Sun className="size-[18px] rotate-0 scale-100 transition-all duration-500 dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute size-[18px] rotate-90 scale-0 transition-all duration-500 dark:rotate-0 dark:scale-100" />
        </button>
      </DropdownMenuTrigger>
      {/* z-[70]: mobilde tam ekran menünün (z-[55]) üstünde açılsın; yoksa seçenekler menünün arkasında kalıyordu */}
      <DropdownMenuContent align="end" sideOffset={10} className="z-[70] w-44 rounded-2xl p-1.5">
        {options.map(({ value, label, icon: Icon }) => (
          <DropdownMenuItem
            key={value}
            onClick={() => withTransition(() => setTheme(value))}
            className="gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px]"
          >
            <Icon className="size-4 text-neutral-500" />
            {label}
            {mounted && theme === value && <Check className="ml-auto size-4 text-blue-600 dark:text-blue-400" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
