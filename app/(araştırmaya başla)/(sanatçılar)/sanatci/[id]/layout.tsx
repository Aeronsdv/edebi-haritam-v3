import type { Metadata } from 'next';
import { getArtistDetail } from '@/lib/public-data';
import { cleanDescription } from '@/lib/seo';

interface Props {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  try {
    // Sayfayla aynı önbellek kaydı kullanılır; veritabanına ikinci kez gidilmez
    const artist = await getArtistDetail(id);

    if (!artist) {
      return {
        title: 'Sanatçı Bulunamadı',
        description: 'Aradığınız sanatçı profili bulunamadı veya yayından kaldırılmış olabilir.',
      };
    }

    const description = cleanDescription(
      artist.content_tr || artist.content_edb,
      `${artist.name} kimdir? Eserleri, edebiyat tarihindeki yeri, biyografisi ve İstanbul'daki edebi mekanları.`
    );

    const title = `${artist.name} - Hayatı, Eserleri ve Edebi Haritası`;

    return {
      title,
      description,
      keywords: [
        artist.name,
        `${artist.name} kimdir`,
        `${artist.name} eserleri`,
        `${artist.name} hayatı`,
        'türk edebiyatı',
        'şair',
        'yazar',
        'edebiyat haritası',
      ],
      openGraph: {
        title: `${artist.name} | Edebî Haritam`,
        description,
        type: 'profile',
        url: `https://edebiharitam.com/sanatci/${artist.id}`,
        images: artist.image
          ? [
              {
                url: artist.image,
                width: 800,
                height: 800,
                alt: artist.name,
              },
            ]
          : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title: `${artist.name} | Edebî Haritam`,
        description,
        images: artist.image ? [artist.image] : undefined,
      },
    };
  } catch (error) {
    console.error('Error generating metadata for artist:', error);
    return {
      title: 'Sanatçı Profili',
      description: 'Türk edebiyatı sanatçı ve yazarları hakkında detaylı bilgiler.',
    };
  }
}

export default function ArtistLayout({ children }: Props) {
  return <>{children}</>;
}
