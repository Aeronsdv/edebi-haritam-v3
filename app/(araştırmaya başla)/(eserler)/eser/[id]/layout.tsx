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
    const book = await prisma.book.findFirst({
      where: {
        OR: [
          { id: id },
          { id: decodedId },
          { name: id },
          { name: decodedId },
        ],
      },
      select: {
        id: true,
        name: true,
        image: true,
        content_summary: true,
        content_info: true,
        content: true,
        book_type: true,
        artist: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!book) {
      return {
        title: 'Eser Bulunamadı',
        description: 'Aradığınız edebi eser bulunamadı veya yayından kaldırılmış olabilir.',
      };
    }

    const artistName = book.artist?.name || 'Türk Edebiyatı';
    const description = cleanDescription(
      book.content_summary || book.content_info || book.content,
      `${book.name} (${artistName}) eseri hakkında özet, tahlil, karakter incelemeleri ve geçtiği edebi mekanlar.`
    );

    const title = `${book.name} - ${artistName}`;

    return {
      title,
      description,
      keywords: [
        book.name,
        artistName,
        `${book.name} özeti`,
        `${book.name} konusu`,
        `${book.name} tahlili`,
        book.book_type || 'roman',
        'türk edebiyatı',
        'edebi harita',
      ],
      openGraph: {
        title: `${book.name} (${artistName}) | Edebî Haritam`,
        description,
        type: 'book',
        url: `https://edebiharitam.com/eser/${book.id}`,
        images: book.image
          ? [
              {
                url: book.image,
                width: 800,
                height: 1200,
                alt: `${book.name} - ${artistName}`,
              },
            ]
          : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title: `${book.name} - ${artistName}`,
        description,
        images: book.image ? [book.image] : undefined,
      },
    };
  } catch (error) {
    console.error('Error generating metadata for book:', error);
    return {
      title: 'Eser İncelemesi',
      description: 'Türk edebiyatı eserleri, roman ve şiir tahlilleri.',
    };
  }
}

export default function BookLayout({ children }: Props) {
  return <>{children}</>;
}
