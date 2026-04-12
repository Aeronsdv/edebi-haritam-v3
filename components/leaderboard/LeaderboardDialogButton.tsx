"use client";

import Link from "next/link";
import { BarChart3 } from "lucide-react";

import { Button } from "@/components/ui/button";

export function LeaderboardDialogButton() {
  return (
    <Link href="/kullanicilar/skor-tablosu" className="w-full">
      <Button className="w-full rounded-2xl border-2 dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 dark:text-white transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
        <BarChart3 className="w-4 h-4 mr-2" />
        Puan Liderlik Tablosu
      </Button>
    </Link>
  );
}
