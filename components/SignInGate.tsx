"use client";

import { signIn } from "next-auth/react";
import { motion } from "framer-motion";
import { MessagesSquare, Users, PenLine, Heart, type LucideIcon } from "lucide-react";

const perks: { icon: LucideIcon; text: string }[] = [
  { icon: PenLine, text: "Düşüncelerini paylaş" },
  { icon: Users, text: "Kulüplere katıl" },
  { icon: Heart, text: "Beğen ve kaydet" },
];

/** Giriş gerektiren sayfalar için sade, Apple tarzı karşılama ekranı. */
export default function SignInGate({
  title = "Topluluğa katıl",
  description = "Paylaşımları görmek, fikirlerini yazmak ve tartışmalara katılmak için giriş yap.",
  icon: Icon = MessagesSquare,
}: {
  title?: string;
  description?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex min-h-[65vh] items-center justify-center px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="surface w-full max-w-md rounded-[32px] p-8 text-center sm:p-10"
      >
        <motion.span
          initial={{ scale: 0.6, rotate: -8, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }}
          className="app-icon mx-auto size-16 bg-gradient-to-b from-blue-500 to-blue-700"
        >
          <Icon className="size-8" strokeWidth={1.7} />
        </motion.span>
        <h1 className="mt-6 text-[28px] font-semibold tracking-[-0.03em]">{title}</h1>
        <p className="mx-auto mt-2 max-w-sm text-pretty text-[15px] leading-relaxed text-neutral-500 dark:text-neutral-400">
          {description}
        </p>

        <ul className="mt-7 grid grid-cols-3 gap-2">
          {perks.map(({ icon: P, text }) => (
            <li key={text} className="flex flex-col items-center gap-2 rounded-2xl bg-black/[0.03] px-2 py-3 text-[12px] text-neutral-600 dark:bg-white/[0.04] dark:text-neutral-400">
              <P className="size-[18px] text-blue-600 dark:text-blue-400" strokeWidth={1.8} />
              {text}
            </li>
          ))}
        </ul>

        <button
          onClick={() => signIn("google")}
          className="press mt-7 flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl bg-neutral-900 text-[15px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          <svg className="size-[18px]" viewBox="0 0 24 24" aria-hidden>
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
          </svg>
          Google ile devam et
        </button>
        <p className="mt-4 text-[12px] text-neutral-400">Giriş yaparak gizlilik politikamızı kabul etmiş olursunuz.</p>
      </motion.div>
    </div>
  );
}
