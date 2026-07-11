"use client";

import Link from "next/link";
import { BarChart3 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface LeaderboardDialogButtonProps {
  buttonColor?: string | null;
}

function getContrastTextColor(hex: string) {
  if (!hex || hex === 'transparent') return '#ffffff';
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return yiq >= 128 ? '#000000' : '#ffffff';
}

export function LeaderboardDialogButton({ buttonColor }: LeaderboardDialogButtonProps) {
  return (
    <Link href="/kullanicilar/skor-tablosu" className="w-full">
      <Button 
        className="w-full rounded-2xl border-2 dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 dark:text-white transition-all hover:scale-105 active:scale-95 active:rounded-3xl"
        style={buttonColor ? {
          backgroundColor: buttonColor,
          color: getContrastTextColor(buttonColor),
          borderColor: 'transparent'
        } : undefined}
      >
        <BarChart3 className="w-4 h-4 mr-2" />
        Puan Liderlik Tablosu
      </Button>
    </Link>
  );
}
