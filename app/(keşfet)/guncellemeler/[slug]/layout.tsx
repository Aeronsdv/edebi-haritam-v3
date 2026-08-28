import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { cleanDescription } from '@/lib/seo';

interface Props {
  params: Promise<{ slug: string }>;
  children: React.ReactNode;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug).trim();

  try {
    const update = await prisma.siteUpdate.findFirst({
      where: {
        OR: [
          { slug: slug },
          { slug: decodedSlug },
          { id: slug },
          { id: decodedSlug },
        ],
      },
      select: {
        id: true,
        title: true,
        excerpt: true,
        content: true,
        version: true,
        category: true,
        slug: true,
      },
    });

    if (!update) {
      return {
        title: 'Güncelleme Bulunamadı',
        description: 'Aradığınız sürüm notu bulunamadı.',
      };
    }

    const description = cleanDescription(
      update.excerpt || update.content,
      `${update.title} sürüm güncellemesi ve sistem yenilikleri.`
    );

    const title = `${update.title}${update.version ? ` (${update.version})` : ''} - Sürüm Notları`;

    return {
      title,
      description,
      openGraph: {
        title: `${title} | Edebî Haritam`,
        description,
        type: 'article',
        url: `https://edebiharitam.com/guncellemeler/${update.slug}`,
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
      },
    };
  } catch (error) {
    console.error('Error generating metadata for update:', error);
    return {
      title: 'Sistem Güncellemesi',
      description: 'Edebî Haritam sürüm notları ve değişiklik günlükleri.',
    };
  }
}

export default function UpdateDetailLayout({ children }: Props) {
  return <>{children}</>;
}
