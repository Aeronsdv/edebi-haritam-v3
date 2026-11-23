import { getArtistDetail } from '@/lib/public-data';
import ArtistPageClient, { type Artist } from './ArtistPageClient';

// Sanatçı verisi sunucuda önbellekten alınır ve ilk HTML'le gelir;
// bulunamazsa istemci kendi hata ekranını gösterir.
export default async function ArtistDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let initialArtist: Artist | null = null;
  try {
    // Veritabanı JSON alanları ve tarihler, istemcinin API'den aldığı biçime getirilir
    const artist = await getArtistDetail(id);
    initialArtist = artist ? (JSON.parse(JSON.stringify(artist)) as Artist) : null;
  } catch (err) {
    console.error('Sanatçı sunucuda yüklenemedi:', err);
  }
  return <ArtistPageClient initialArtist={initialArtist} />;
}
