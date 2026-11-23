import { prisma } from "@/lib/prisma";
import { currentYear } from "@/lib/reading";

/**
 * Yıllık okuma özeti ("Wrapped") ne zaman açık?
 *  - auto (varsayılan): içinde bulunulan yılın özeti Aralık'ta açılır
 *  - on:  admin erken açtı, hemen açık
 *  - off: admin kapattı, bu yılın özeti Aralık'ta da açılmaz
 * Geçmiş yılların özetleri her zaman açıktır.
 */

export type WrappedMode = "auto" | "on" | "off";
const KEY = "wrapped.mode";
export const WRAPPED_MONTH = 11; // Aralık (0 tabanlı)

export async function getWrappedMode(): Promise<WrappedMode> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: KEY }, select: { value: true } });
    return row?.value === "on" || row?.value === "off" ? row.value : "auto";
  } catch {
    return "auto";
  }
}

export async function setWrappedMode(mode: WrappedMode, updatedBy?: string) {
  await prisma.siteSetting.upsert({
    where: { key: KEY },
    create: { key: KEY, value: mode, updatedBy },
    update: { value: mode, updatedBy },
  });
}

export function isWrappedOpen(year: number, mode: WrappedMode, now = new Date()): boolean {
  if (year < currentYear()) return true;
  if (year > currentYear()) return false;
  if (mode === "on") return true;
  if (mode === "off") return false;
  return now.getMonth() >= WRAPPED_MONTH;
}

export async function getWrappedStatus() {
  const mode = await getWrappedMode();
  const year = currentYear();
  return { year, mode, open: isWrappedOpen(year, mode), opensOn: `${year}-12-01` };
}
