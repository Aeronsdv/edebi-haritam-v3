"use server"

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function searchTags(query: string) {
  if (!query || query.length < 1) return [];
  
  // Remove # if present
  const cleanQuery = query.replace(/^#/, '');
  
  try {
    const tags = await prisma.tag.findMany({
      where: {
        name: {
          contains: cleanQuery,
        }
      },
      take: 5,
      orderBy: {
        usageCount: 'desc'
      }
    });
    return tags;
  } catch (error) {
    console.error("Error searching tags:", error);
    return [];
  }
}

export async function createPost(formData: {
  content: string;
  imageUrl?: string;
  tags: string[];
  poll?: {
    question: string;
    options: string[];
  }
}) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    return { success: false, error: "Oturum açmanız gerekiyor." };
  }

  const { content, imageUrl, tags, poll } = formData;

  try {
    // 1. Etiketleri işle (varsa arttır, yoksa oluştur)
    // Transaction içinde yaparsak daha güvenli olur ama sqlite bazen transactionlarda sorun çıkarabilir, basit tutalım.
    
    // Create Post
    const post = await prisma.post.create({
      data: {
        content,
        image: imageUrl,
        authorId: session.user.id,
        // Poll varsa oluştur
        poll: poll ? {
          create: {
            question: poll.question,
            options: {
              create: poll.options.map(opt => ({ label: opt }))
            }
          }
        } : undefined
      }
    });

    // 2. Etiketleri bağla ve sayaçları arttır
    for (const tagName of tags) {
      // Başındaki # işaretini kaldır
      const cleanTagName = tagName.replace(/^#/, '');
      
      // Etiketi bul veya oluştur
      const tag = await prisma.tag.upsert({
        where: { name: cleanTagName },
        update: { 
          usageCount: { increment: 1 }
        },
        create: {
          name: cleanTagName,
          usageCount: 1
        }
      });

      // Post ile ilişkilendir
      await prisma.post.update({
        where: { id: post.id },
        data: {
          tags: {
            connect: { id: tag.id }
          }
        }
      });
    }

    revalidatePath("/topluluk");
    return { success: true, post };

  } catch (error) {
    console.error("Post creation error:", error);
    return { success: false, error: "Bir hata oluştu." };
  }
}










