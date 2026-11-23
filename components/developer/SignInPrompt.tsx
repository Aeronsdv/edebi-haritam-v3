"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { KeyRound } from "lucide-react";
import { Card, primaryButton, secondaryButton } from "./ui";

export default function SignInPrompt() {
  return (
    <Card className="mx-auto mt-10 max-w-md text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
        <KeyRound size={22} />
      </div>
      <h1 className="text-xl font-semibold text-neutral-900 dark:text-white">Geliştirici API&apos;si</h1>
      <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
        API anahtarı oluşturmak ve kullanımınızı görmek için oturum açın.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => signIn("google")} className={primaryButton}>
          Google ile oturum aç
        </button>
        <Link href="/gelistirici/dokuman" className={secondaryButton}>Dokümanı incele</Link>
      </div>
    </Card>
  );
}
