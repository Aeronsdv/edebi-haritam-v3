"use client";

import { signIn } from "next-auth/react";
import { BookMarked } from "lucide-react";
import { pillBtn } from "@/components/site/kit";

export default function ReadingSignIn() {
  return (
    <div className="mx-auto mt-16 max-w-md rounded-[28px] border border-black/[0.06] bg-white p-8 text-center dark:border-white/[0.07] dark:bg-white/[0.03]">
      <span className="mx-auto flex size-14 items-center justify-center rounded-[18px] bg-blue-500/10 text-blue-600 dark:text-blue-400">
        <BookMarked className="size-7" strokeWidth={1.6} />
      </span>
      <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.02em]">Okuma hedefini takip et</h1>
      <p className="mt-2 text-[15px] text-neutral-500 dark:text-neutral-400">
        Yıllık hedef koy, bitirdiğin kitapları ekle ve yıl sonunda okuma özetini gör. Başlamak için giriş yap.
      </p>
      <button type="button" onClick={() => signIn("google")} className={`${pillBtn.accent} mt-6`}>
        Google ile giriş yap
      </button>
    </div>
  );
}
