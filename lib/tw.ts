/**
 * Dinamik yüzdeleri satır içi stil kullanmadan Tailwind sınıflarına çevirir.
 * Tailwind sınıfları derleme anında kaynak koddan okuduğu için tüm değerler
 * burada açıkça yazılıdır (%5 adımlarla).
 */

const W = [
  "w-[0%]", "w-[5%]", "w-[10%]", "w-[15%]", "w-[20%]", "w-[25%]", "w-[30%]", "w-[35%]", "w-[40%]", "w-[45%]", "w-[50%]",
  "w-[55%]", "w-[60%]", "w-[65%]", "w-[70%]", "w-[75%]", "w-[80%]", "w-[85%]", "w-[90%]", "w-[95%]", "w-[100%]",
];

const H = [
  "h-[0%]", "h-[5%]", "h-[10%]", "h-[15%]", "h-[20%]", "h-[25%]", "h-[30%]", "h-[35%]", "h-[40%]", "h-[45%]", "h-[50%]",
  "h-[55%]", "h-[60%]", "h-[65%]", "h-[70%]", "h-[75%]", "h-[80%]", "h-[85%]", "h-[90%]", "h-[95%]", "h-[100%]",
];

const OBJ_Y = [
  "object-[center_0%]", "object-[center_5%]", "object-[center_10%]", "object-[center_15%]", "object-[center_20%]", "object-[center_25%]",
  "object-[center_30%]", "object-[center_35%]", "object-[center_40%]", "object-[center_45%]", "object-[center_50%]", "object-[center_55%]",
  "object-[center_60%]", "object-[center_65%]", "object-[center_70%]", "object-[center_75%]", "object-[center_80%]", "object-[center_85%]",
  "object-[center_90%]", "object-[center_95%]", "object-[center_100%]",
];

const step = (v: number) => Math.min(20, Math.max(0, Math.round((Number.isFinite(v) ? v : 0) / 5)));

/** 0–100 arası değeri genişlik sınıfına çevirir. */
export const widthPct = (v: number) => W[step(v)];

/** 0–100 arası değeri yükseklik sınıfına çevirir. */
export const heightPct = (v: number) => H[step(v)];

/** Kapak görselinin dikey konumu (0 = üst, 100 = alt). */
export const objectY = (v: number | string | null | undefined) => OBJ_Y[step(Number(v ?? 50))];

/** İskelet satırları için azalan genişlikler. */
export const SKELETON_WIDTHS = ["w-[90%]", "w-[82%]", "w-[74%]", "w-[66%]", "w-[58%]", "w-[50%]"];
