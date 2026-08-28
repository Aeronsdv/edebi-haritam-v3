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
    const collection = await prisma.collection.findFirst({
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
        banner: true,
        user: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!collection) {
      return {
        title: 'Koleksiyon Bulunamadı',
        description: 'Aradığınız edebi koleksiyon bulunamadı veya silinmiş olabilir.',
      };
    }

    const creator = collection.user?.name || 'Edebiyatsever';
    const description = cleanDescription(
      collection.description,
      `${collection.title} - ${creator} tarafından derlenen özel yazar, eser ve rota koleksiyonu.`
    );

    const title = `${collection.title} - Edebi Koleksiyon`;

    return {
      title,
      description,
      keywords: [
        collection.title,
        'edebi koleksiyon',
        'kitap koleksiyonu',
        'yazar koleksiyonu',
        'türk edebiyatı',
        'edebiyat derlemesi',
      ],
      openGraph: {
        title: `${collection.title} | Edebî Haritam`,
        description,
        type: 'article',
        url: `https://edebiharitam.com/koleksiyonlar/${collection.id}`,
        images: collection.banner
          ? [
              {
                url: collection.banner,
                width: 1200,
                height: 630,
                alt: collection.title,
              },
            ]
          : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title: `${collection.title} - Edebi Koleksiyon`,
        description,
        images: collection.banner ? [collection.banner] : undefined,
      },
    };
  } catch (error) {
    console.error('Error generating metadata for collection:', error);
    return {
      title: 'Edebi Koleksiyon',
      description: 'Tematik edebiyat ve yazar koleksiyonları.',
    };
  }
}

export default function CollectionDetailLayout({ children }: Props) {
  return <>{children}</>;
}
