import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from '@/lib/auth';
import { logActivity } from '@/lib/activity-logger';

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    
    if (!session?.user || !session.user.email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
        where: { email: session.user.email },
    });

    if (!user?.isAdmin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { title, content, tags, image, slug } = await req.json();

    if (!title || !content || !tags || !slug) {
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    try {
        const news = await prisma.news.create({
            data: {
                title,
                content,
                tags,
                image,
                slug,
                authorId: user.id,
            },
        });

        // Log activity
        await logActivity({
            userId: user.id,
            action: "ADMIN_NEWS_ADD",
            entityType: "NEWS",
            entityId: news.id,
            entityName: news.title,
            isAdmin: true,
        });

        return NextResponse.json(news);
    } catch (error) {
        console.error("Error creating news:", error);
        return NextResponse.json(
            { error: "Failed to create news" },
            { status: 500 }
        );
    }
}

export async function GET() {
    const session = await getServerSession(authOptions);
    
    if (!session?.user || !session.user.email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
        where: { email: session.user.email },
    });

    if (!user?.isAdmin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const news = await prisma.news.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                author: {
                    select: {
                        name: true,
                        email: true,
                    },
                },
            },
        });

        return NextResponse.json(news);
    } catch (error) {
        console.error("Error fetching news:", error);
        return NextResponse.json(
            { error: "Failed to fetch news" },
            { status: 500 }
        );
    }
}
