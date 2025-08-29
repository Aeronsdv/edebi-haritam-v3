"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function ThemeToggle() {
  const { setTheme } = useTheme()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="bg-black/5 dark:bg-white/5 dark:hover:bg-white dark:hover:text-neutral-900 hover:bg-neutral-900 hover:text-white rounded-full outline-0 max-md:!bg-transparent" size="icon">
          <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="dark:bg-black/50 bg-white/50 backdrop-blur-md border-2 dark:border-white/10 border-black/10 rounded-xl">
        <DropdownMenuItem className="dark:hover:!bg-white/5 hover:!bg-black/5 rounded-md" onClick={() => setTheme("light")}>
          Aydınlık
        </DropdownMenuItem>
        <DropdownMenuItem className="dark:hover:!bg-white/5 hover:!bg-black/5 rounded-md" onClick={() => setTheme("dark")}>
          Karanlık
        </DropdownMenuItem>
        <DropdownMenuItem className="dark:hover:!bg-white/5 hover:!bg-black/5 rounded-md" onClick={() => setTheme("system")}>
          Sistem
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
