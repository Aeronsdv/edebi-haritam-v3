import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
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
  const decodedId = decodeURIComponent(id).trim();

  try {
    const club = await prisma.club.findFirst({
      where: {
        OR: [
          { id: id },
          { id: decodedId },
          { slug: id },
          { slug: decodedId },
          { name: id },
          { name: decodedId },
        ],
      },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        logo: true,
        cover: true,
        category: true,
      },
    });

    if (!club) {
      return {
        title: 'Kulüp Bulunamadı',
        description: 'Aradığınız edebi kulüp bulunamadı veya kapatılmış olabilir.',
      };
    }

    const description = cleanDescription(
      club.description,
      `${club.name} edebi kulübüne katılın, okuma etkinliklerinde yer alın ve toplulukla edebiyatı keşfedin.`
    );

    const title = `${club.name} - Edebi Kulüp & Okuma Grubu`;
    const image = club.cover || club.logo;

    return {
      title,
      description,
      keywords: [
        club.name,
        'edebiyat kulübü',
        'kitap kulübü',
        'okuma grubu',
        club.category || 'edebiyat',
        'edebiyat topluluğu',
      ],
      openGraph: {
        title: `${club.name} | Edebî Kulüp`,
        description,
        type: 'website',
        url: `https://edebiharitam.com/topluluk/kuluplerim/${club.slug || club.id}`,
        images: image
          ? [
              {
                url: image,
                width: 1200,
                height: 630,
                alt: club.name,
              },
            ]
          : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title: `${club.name} - Edebi Kulüp`,
        description,
        images: image ? [image] : undefined,
      },
    };
  } catch (error) {
    console.error('Error generating metadata for club:', error);
    return {
      title: 'Edebi Kulüp Detayı',
      description: 'Edebiyat kulüpleri ve okuma toplulukları.',
    };
  }
}

export default function ClubDetailLayout({ children }: Props) {
  return <>{children}</>;
}
