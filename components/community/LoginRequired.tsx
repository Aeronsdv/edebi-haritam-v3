"use client";

import * as React from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Lock } from "lucide-react";

interface LoginRequiredProps {
  title?: string;
  description?: string;
}

export function LoginRequired({
  title = "Bu Sayfaya Erişmek İçin Giriş Yapmalısın",
  description = "Bu sayfadaki içeriklere erişmek ve topluluk etkinliklerine katılmak için bir hesaba ihtiyacın var.",
}: LoginRequiredProps) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-12 text-center max-w-md mx-auto">
      <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 shadow-inner">
        <Lock size={36} className="text-blue-500 animate-pulse" />
        <div className="absolute -inset-0.5 -z-10 rounded-3xl bg-gradient-to-r from-blue-500 to-indigo-500 opacity-20 blur-xl"></div>
      </div>
      <h2 className="mb-3 text-2xl font-black tracking-tight dark:text-white text-neutral-900">
        {title}
      </h2>
      <p className="mb-8 text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
        {description}
      </p>
      <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
        <button
          onClick={() => signIn("google")}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-bold text-white transition-all hover:scale-105 active:scale-95 hover:bg-blue-700 whitespace-nowrap shadow-lg shadow-blue-500/20"
        >
          Google ile Giriş Yap
        </button>
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-black/5 bg-black/5 px-6 text-sm font-bold text-neutral-700 transition-all hover:scale-105 active:scale-95 dark:border-white/5 dark:bg-white/5 dark:text-neutral-300 whitespace-nowrap"
        >
          Ana Sayfaya Dön
        </Link>
      </div>
    </div>
  );
}
