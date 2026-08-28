/**
 * SEO Yardımcı Fonksiyonları
 */

export function cleanDescription(
  text: string | null | undefined,
  fallback: string,
  maxLength = 160
): string {
  if (!text) return fallback;
  const clean = text
    .replace(/<[^>]*>?/gm, '') // HTML etiketlerini temizle
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Markdown linklerini metne çevir
    .replace(/[#*`_~>]/g, '') // Markdown sembollerini temizle
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) return fallback;
  return clean.length > maxLength ? `${clean.slice(0, maxLength - 3)}...` : clean;
}
