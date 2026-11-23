/**
 * Çalışma anında hesaplanan konum/boyut değerlerini (ör. açılır menü koordinatları,
 * mobil klavye yüksekliği) JSX'te `style={{}}` yazmadan elemana uygular.
 * Sabit görünüm her zaman Tailwind sınıflarıyla verilir; bu yalnızca ölçülen değerler içindir.
 *
 * Kullanım: <div ref={styleRef({ top: pos.top, left: pos.left })} className="fixed ..." />
 */
const UNITLESS = new Set(["opacity", "zIndex", "flexGrow", "flexShrink", "scale"]);

export type DynamicStyle = Record<string, string | number | undefined | null>;

export function applyStyle(el: HTMLElement | null, style: DynamicStyle) {
  if (!el) return;
  for (const [key, raw] of Object.entries(style)) {
    const value = raw == null ? "" : typeof raw === "number" && !UNITLESS.has(key) ? `${raw}px` : String(raw);
    // camelCase anahtarları CSSStyleDeclaration doğrudan kabul eder
    (el.style as unknown as Record<string, string>)[key] = value;
  }
}

export function styleRef(style: DynamicStyle) {
  return (el: HTMLElement | null) => applyStyle(el, style);
}
