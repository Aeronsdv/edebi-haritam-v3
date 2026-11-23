"use client"; // Bunu eklediğine emin ol

import { SessionProvider } from "next-auth/react";
import type { Session } from "next-auth";

/** Sunucuda okunan oturum varsa başlangıç değeri olarak verilir; istemci ilk anda boş (yükleniyor) başlamaz. */
export default function SessionProviderWrapper({
  children,
  session,
}: {
  children: React.ReactNode;
  session?: Session | null;
}) {
  // Yalnızca oturum varsa başlangıç değeri verilir. null verilirse NextAuth istemcide hiç sorgulamaz;
  // sunucu oturumu bir sebeple göremediyse istemci de "çıkış yapılmış" sanıp öyle kalırdı.
  return <SessionProvider session={session ?? undefined}>{children}</SessionProvider>;
}
