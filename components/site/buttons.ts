/**
 * Sitenin hap biçimli düğme sınıfları.
 * "use client" içermez: sunucu bileşenleri de doğrudan içe aktarabilir
 * (istemci modülünden alınan sabitler sunucuda metin değil referans olarak gelir).
 */
export const pillBtn = {
  primary:
    "press inline-flex h-10 items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200",
  accent:
    "press inline-flex h-10 items-center justify-center gap-2 rounded-full bg-blue-600 px-5 text-[14px] font-medium text-white hover:bg-blue-500 disabled:opacity-50",
  secondary:
    "press inline-flex h-10 items-center justify-center gap-2 rounded-full bg-black/[0.05] px-5 text-[14px] font-medium hover:bg-black/[0.08] disabled:opacity-50 dark:bg-white/[0.08] dark:hover:bg-white/[0.12]",
  icon: "press inline-flex size-10 items-center justify-center rounded-full bg-black/[0.05] text-neutral-600 hover:bg-black/[0.08] dark:bg-white/[0.08] dark:text-neutral-300 dark:hover:bg-white/[0.12]",
};
