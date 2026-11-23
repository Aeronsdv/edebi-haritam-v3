import { revalidateTag, unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

/**
 * Herkese açık ve sık okunan veriler için sunucu önbelleği.
 * Sayfalar ilk HTML'i bu verilerle doldurur, API uçları da aynı önbelleği kullanır.
 * Admin tarafında ilgili kayıt değiştiğinde invalidatePublicData() önbelleği hemen boşaltır;
 * görüntülenme sayısı gibi küçük değişiklikler en geç REVALIDATE_SECONDS içinde yansır.
 */

export const PUBLIC_TAGS = {
  artists: "public:artists",
  books: "public:books",
  markers: "public:markers",
} as const;

type PublicTag = keyof typeof PUBLIC_TAGS;

const REVALIDATE_SECONDS = 300;

/** Sanatçı detayı: id veya ad ile (URL'den gelen kodlu/kodsuz biçimler dahil). */
export function getArtistDetail(id: string) {
  const decodedId = decodeURIComponent(id).trim();
  return unstable_cache(
    () =>
      prisma.artist.findFirst({
        where: { OR: [{ id }, { id: decodedId }, { name: id }, { name: decodedId }] },
        include: { books: true, markers: true },
      }),
    ["artist-detail", decodedId],
    { tags: [PUBLIC_TAGS.artists, PUBLIC_TAGS.books, PUBLIC_TAGS.markers], revalidate: REVALIDATE_SECONDS }
  )();
}

/** Haritadaki tüm işaretler. */
export const getAllMarkers = unstable_cache(
  () => prisma.marker.findMany({ orderBy: { createdAt: "desc" } }),
  ["markers-all"],
  { tags: [PUBLIC_TAGS.markers], revalidate: REVALIDATE_SECONDS }
);

/** Yazma işleminden sonra çağrılır; verilen etiketlerdeki önbellek hemen geçersiz olur. */
export function invalidatePublicData(...tags: PublicTag[]) {
  for (const t of new Set(tags)) {
    try {
      revalidateTag(PUBLIC_TAGS[t], { expire: 0 });
    } catch (err) {
      console.warn("[public-data] önbellek temizlenemedi:", t, err);
    }
  }
}
