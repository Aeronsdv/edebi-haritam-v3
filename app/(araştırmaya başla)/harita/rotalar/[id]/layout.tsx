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
    const route = await prisma.route.findFirst({
      where: {
        OR: [
          { id: id },
          { id: decodedId },
          { title: id },
          { title: decodedId },
        ],
      },
      select: {
        id: true,
        title: true,
        description: true,
        user: {
          select: {
            name: true,
          },
        },
        markers: {
          select: {
            title: true,
            image: true,
          },
          take: 3,
        },
      },
    });

    if (!route) {
      return {
        title: 'Rota Bulunamadı',
        description: 'Aradığınız edebi rota bulunamadı veya silinmiş olabilir.',
      };
    }

    const description = cleanDescription(
      route.description,
      `${route.title} başlıklı edebi rota ile İstanbul'da yazarların ve şairlerin izinden gidin.`
    );

    const title = `${route.title} - Edebi Keşif Rotası`;
    const firstMarkerImage = route.markers.find((m) => m.image)?.image;

    return {
      title,
      description,
      keywords: [
        route.title,
        'edebi rota',
        'istanbul yürüyüş rotası',
        'edebiyat haritası',
        'edebi duraklar',
        'kültür rotası',
      ],
      openGraph: {
        title: `${route.title} | Edebî Haritam`,
        description,
        type: 'article',
        url: `https://edebiharitam.com/harita/rotalar/${route.id}`,
        images: firstMarkerImage
          ? [
              {
                url: firstMarkerImage,
                width: 1200,
                height: 630,
                alt: route.title,
              },
            ]
          : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title: `${route.title} - Edebi Rota`,
        description,
        images: firstMarkerImage ? [firstMarkerImage] : undefined,
      },
    };
  } catch (error) {
    console.error('Error generating metadata for route:', error);
    return {
      title: 'Edebi Rota',
      description: 'İstanbul edebiyat ve yürüyüş rotaları.',
    };
  }
}

export default function RouteDetailLayout({ children }: Props) {
  return <>{children}</>;
}
