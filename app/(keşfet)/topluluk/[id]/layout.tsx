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
    const post = await prisma.communityPost.findFirst({
      where: {
        OR: [
          { id: id },
          { id: decodedId },
        ],
      },
      select: {
        id: true,
        content: true,
        image: true,
        author: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!post) {
      return {
        title: 'Gönderi Bulunamadı',
        description: 'Aradığınız topluluk gönderisi bulunamadı veya silinmiş olabilir.',
      };
    }

    const authorName = post.author?.name || 'Edebiyatsever';
    const excerpt = cleanDescription(post.content, 'Edebiyat Gönderisi', 60);
    const description = cleanDescription(
      post.content,
      `${authorName} adlı kullanıcının edebi paylaşımı ve tartışma konusu.`
    );

    const title = `${excerpt} - ${authorName}`;

    return {
      title,
      description,
      openGraph: {
        title: `${title} | Edebiyat Topluluğu`,
        description,
        type: 'article',
        url: `https://edebiharitam.com/topluluk/${post.id}`,
        images: post.image
          ? [
              {
                url: post.image,
                width: 1200,
                height: 630,
                alt: authorName,
              },
            ]
          : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: post.image ? [post.image] : undefined,
      },
    };
  } catch (error) {
    console.error('Error generating metadata for community post:', error);
    return {
      title: 'Topluluk Gönderisi',
      description: 'Edebiyat topluluğu tartışmaları ve paylaşımları.',
    };
  }
}

export default function CommunityPostDetailLayout({ children }: Props) {
  return <>{children}</>;
}
