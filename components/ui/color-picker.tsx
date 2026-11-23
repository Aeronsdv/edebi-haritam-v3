"use client"

import * as React from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Palette, Check } from "lucide-react"

const PRESET_COLORS = [
  "#2563eb", // blue-600
  "#16a34a", // green-600
  "#dc2626", // red-600
  "#ca8a04", // yellow-600
  "#9333ea", // purple-600
  "#db2777", // pink-600
  "#ea580c", // orange-600
  "#0ea5e9", // sky-500
  "#14b8a6", // teal-500
  "#4f46e5", // indigo-600
  "#e11d48", // rose-600
  "#000000", // black
  "#1a1a1a", // dark bg
  "#ffffff"  // white
]

export function ColorPicker({ 
  name, 
  defaultValue, 
  placeholder = "Varsayılan" 
}: { 
  name: string
  defaultValue?: string | null
  placeholder?: string
}) {
  const [color, setColor] = React.useState(defaultValue || "")

  return (
    <Popover>
      <input type="hidden" name={name} value={color} />
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start text-left font-normal dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 hover:bg-black/10 dark:hover:bg-white/10 h-11 rounded-xl"
        >
          <div 
            className={`w-5 h-5 rounded-md mr-3 border border-black/10 dark:border-white/10 flex-shrink-0 relative overflow-hidden`}
          >
            {color ? (
              <div className="absolute inset-0" style={{ backgroundColor: color }} />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-transparent">
                <div className="w-full h-px bg-red-500 rotate-45 transform origin-center" />
              </div>
            )}
          </div>
          {color ? (
            <span className="uppercase text-sm font-medium">{color}</span>
          ) : (
            <span className="text-muted-foreground text-sm">{placeholder}</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3 rounded-2xl bg-white/95 backdrop-blur-xl dark:bg-neutral-900/95 border dark:border-white/10 border-black/10 shadow-2xl rounded-2xl" align="start">
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <Palette className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            <span className="text-sm font-medium dark:text-neutral-200">Renk Seçin</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {PRESET_COLORS.map((preset) => (
              <button
                key={preset}
                type="button"
                className="w-7 h-7 rounded-full border border-black/10 dark:border-white/10 flex items-center justify-center transition-transform active:scale-[0.97]"
                style={{ backgroundColor: preset }}
                onClick={() => setColor(preset)}
                title={preset}
              >
                {color?.toLowerCase() === preset.toLowerCase() && (
                  <Check className={`w-3 h-3 ${preset === '#ffffff' ? 'text-black' : 'text-white'}`} strokeWidth={3} />
                )}
              </button>
            ))}
          </div>
          
          <div className="pt-3 border-t dark:border-white/10 border-black/10">
            <div className="flex items-center gap-2">
              <div className="relative w-8 h-8 rounded-lg overflow-hidden border dark:border-white/20 border-black/20 flex-shrink-0 cursor-pointer">
                <input
                  type="color"
                  value={color || "#000000"}
                  onChange={(e) => setColor(e.target.value)}
                  className="absolute -top-4 -left-4 w-16 h-16 cursor-pointer border-0 p-0"
                />
              </div>
              <Input
                value={color}
                onChange={(e) => {
                  setColor(e.target.value)
                }}
                placeholder="#000000"
                className="h-8 flex-1 uppercase text-sm font-mono dark:bg-white/5 bg-black/5"
                maxLength={7}
              />
            </div>
            <Button 
              type="button" 
              variant="outline" 
              size="sm" 
              className="w-full mt-3 h-8 text-xs rounded-lg dark:hover:bg-red-500/10 hover:bg-red-50 dark:hover:text-red-400 hover:text-red-600 transition-colors"
              onClick={() => setColor("")}
            >
              Varsayılana Dön (Temizle)
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
