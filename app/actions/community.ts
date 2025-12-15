"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createPost(formData: FormData) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { success: false, error: "Giriş yapmalısınız." };
  }

  const content = formData.get("content") as string;
  const image = formData.get("image") as string; // URL from client upload
  const tagsJson = formData.get("tags") as string;
  const pollJson = formData.get("poll") as string;

  if (!content) {
    return { success: false, error: "İçerik boş olamaz." };
  }

  const tags = tagsJson ? JSON.parse(tagsJson) : [];
  const poll = pollJson ? JSON.parse(pollJson) : null;

  try {
    // Transaction to handle post, tags, and poll creation
    const post = await prisma.$transaction(async (tx) => {
      // Handle tags
      const tagConnects = [];
      for (const tagName of tags) {
        // Normalize tag: remove #
        const normalizedTag = tagName.replace(/^#/, "");
        
        let tag = await tx.tag.findUnique({ where: { name: normalizedTag } });
        
        if (tag) {
            // Increment usage count if tag exists
            await tx.tag.update({
                where: { id: tag.id },
                data: { usageCount: { increment: 1 } }
            });
        } else {
            // Create new tag if not exists
            tag = await tx.tag.create({
                data: { name: normalizedTag, usageCount: 1 }
            });
        }
        tagConnects.push({ id: tag.id });
      }

      // Create Post
      const newPost = await tx.post.create({
        data: {
          content,
          image: image || null,
          authorId: session.user.id!,
          tags: {
            connect: tagConnects
          },
          ...(poll ? {
            poll: {
                create: {
                    question: poll.question,
                    endDate: poll.endDate ? new Date(poll.endDate) : null,
                    options: {
                        create: poll.options.map((opt: string) => ({ label: opt }))
                    }
                }
            }
          } : {})
        }
      });

      return newPost;
    });

    revalidatePath("/(keşfet)/topluluk");
    return { success: true, post };

  } catch (error) {
    console.error("Create post error:", error);
    return { success: false, error: "Paylaşım oluşturulurken bir hata oluştu." };
  }
}

export async function searchTags(query: string) {
    if (!query) return [];
    const tags = await prisma.tag.findMany({
        where: {
            name: {
                contains: query
            }
        },
        take: 5,
        orderBy: {
            usageCount: 'desc'
        }
    });
    return tags;
}

export async function getPosts(page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const posts = await prisma.post.findMany({
        take: limit,
        skip: skip,
        orderBy: { createdAt: 'desc' },
        include: {
            author: {
                select: {
                    id: true,
                    name: true,
                    image: true,
                    email: true
                }
            },
            tags: true,
            poll: {
                include: {
                    options: {
                        include: {
                            votes: true
                        }
                    },
                    votes: true
                }
            }
        }
    });
    return posts;
}

export async function votePoll(pollId: string, optionId: string) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return { success: false, error: "Giriş yapmalısınız." };
    }

    try {
        await prisma.$transaction(async (tx) => {
             // Check if already voted
             const existingVote = await tx.pollVote.findUnique({
                 where: {
                     userId_pollId: {
                         userId: session.user.id!,
                         pollId
                     }
                 }
             });

             if (existingVote) {
                 throw new Error("Zaten oy kullandınız.");
             }

             await tx.pollVote.create({
                 data: {
                     userId: session.user.id!,
                     pollId,
                     optionId
                 }
             });
             
             // Update counters
             await tx.poll.update({
                 where: { id: pollId },
                 data: { totalVotes: { increment: 1 } }
             });

             await tx.pollOption.update({
                 where: { id: optionId },
                 data: { voteCount: { increment: 1 } }
             });
        });
        
        revalidatePath("/(keşfet)/topluluk");
        return { success: true };
    } catch (error) {
        console.error("Vote error:", error);
        return { success: false, error: (error as Error).message };
    }
}

