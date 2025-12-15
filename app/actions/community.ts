'use server'

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export type CreatePostData = {
  content: string;
  image?: string;
  hashtags: string[];
  poll?: {
    question: string;
    options: string[];
    expiresIn?: number; // days
  };
};

export async function createPost(data: CreatePostData) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    throw new Error("Oturum açmanız gerekiyor.");
  }

  const { content, image, hashtags, poll } = data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Hashtag'leri işle
      // Her hashtag için: varsa count artır, yoksa oluştur
      const processedHashtags = [];
      for (const tag of hashtags) {
        // Normalize tag (lowercase, remove # if exists, trim)
        const normalizedTag = tag.replace(/^#/, '').toLowerCase().trim();
        if (!normalizedTag) continue;

        const hashtag = await tx.hashtag.upsert({
          where: { name: normalizedTag },
          update: { 
            count: { increment: 1 },
            lastUsed: new Date()
          },
          create: { 
            name: normalizedTag,
            count: 1 
          }
        });
        processedHashtags.push(hashtag);
      }

      // 2. Postu oluştur
      const post = await tx.post.create({
        data: {
          content,
          image,
          authorId: session.user.id!,
          hashtags: {
            connect: processedHashtags.map(h => ({ id: h.id }))
          },
          ...(poll && {
            poll: {
              create: {
                question: poll.question,
                expiresAt: poll.expiresIn ? new Date(Date.now() + poll.expiresIn * 24 * 60 * 60 * 1000) : null,
                options: {
                  create: poll.options.map(opt => ({ label: opt }))
                }
              }
            }
          })
        },
        include: {
          hashtags: true,
          poll: {
            include: {
              options: true
            }
          },
          author: {
            select: {
              name: true,
              image: true,
              id: true // userId for username generation if needed
            }
          }
        }
      });

      return post;
    });

    revalidatePath("/topluluk");
    return { success: true, post: result };

  } catch (error) {
    console.error("Post creation error:", error);
    return { success: false, error: "Post oluşturulurken bir hata oluştu." };
  }
}

export async function getHashtagSuggestions(query: string) {
  if (!query || query.length < 1) return [];

  const normalizedQuery = query.toLowerCase().replace(/^#/, '');

  try {
    const hashtags = await prisma.hashtag.findMany({
      where: {
        name: {
          contains: normalizedQuery
        }
      },
      orderBy: {
        count: 'desc'
      },
      take: 5
    });

    return hashtags;
  } catch (error) {
    console.error("Hashtag suggestion error:", error);
    return [];
  }
}

export async function getPosts(page = 1, limit = 10) {
  try {
    const skip = (page - 1) * limit;
    
    const posts = await prisma.post.findMany({
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            // username field is not in schema but used in UI, we might need to derive it or use email/name
            email: true 
          }
        },
        hashtags: true,
        poll: {
          include: {
            options: true
          }
        },
        _count: {
            select: {
                hashtags: true
            }
        }
      }
    });

    return posts;
  } catch (error) {
    console.error("Get posts error:", error);
    return [];
  }
}










