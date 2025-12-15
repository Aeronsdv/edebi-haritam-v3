import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const posts = await prisma.post.findMany({
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            // Assuming we don't have username in User model based on schema, maybe email or derive it.
            // Looking at page.tsx mock data, it has 'username'. 
            // Looking at User model: name, email. No username field. 
            // I'll use email part or name as username for now.
          }
        },
        tags: {
          include: {
            tag: true
          }
        },
        poll: {
          include: {
            options: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    return NextResponse.json(posts);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch posts' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  
  if (!session || !session.user || !session.user.id) {
     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { content, mediaUrl, tags, poll } = body; 
    
    // Create tags if not exist
    const tagConnections = [];
    if (tags && tags.length > 0) {
      for (const tagName of tags) {
        // Remove # if present
        const cleanTagName = tagName.replace(/^#/, '');
        
        const tag = await prisma.tag.upsert({
          where: { name: cleanTagName },
          update: { usageCount: { increment: 1 } },
          create: { name: cleanTagName, usageCount: 1 }
        });
        tagConnections.push({ tagId: tag.id });
      }
    }

    const postData: any = {
      content,
      mediaUrl,
      authorId: session.user.id,
      tags: {
        create: tagConnections
      }
    };

    if (poll) {
      postData.poll = {
        create: {
          question: poll.question,
          options: {
            create: poll.options.map((opt: string) => ({ label: opt }))
          },
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 1 day default
        }
      };
    }

    const post = await prisma.post.create({
      data: postData,
      include: {
        author: true,
        tags: { include: { tag: true } },
        poll: { include: { options: true } }
      }
    });

    return NextResponse.json(post);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to create post' }, { status: 500 });
  }
}










