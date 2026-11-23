"use client";

import { signIn } from "next-auth/react";
import { islandConfirm } from "@/lib/island";

/**
 * Yalnızca üyelere açık bir istek 401 döndüyse düz hata yerine Dinamik Ada'da
 * giriş çağrısı gösterir. 401 değilse false döner ve çağıran normal akışına devam eder.
 *
 *   const res = await fetch("/api/ai/...", ...);
 *   if (await promptSignInIfNeeded(res)) return;
 */
export async function promptSignInIfNeeded(
  res: Response,
  feature = "Yapay zekâ özellikleri"
): Promise<boolean> {
  if (res.status !== 401) return false;
  const ok = await islandConfirm({
    title: "Bu özellik için giriş yapın",
    description: `${feature} yalnızca üyelere açık. Google hesabınızla birkaç saniyede giriş yapabilirsiniz.`,
    confirmLabel: "Giriş yap",
    cancelLabel: "Şimdi değil",
    destructive: false,
  });
  if (ok) void signIn("google", { callbackUrl: window.location.href });
  return true;
}
