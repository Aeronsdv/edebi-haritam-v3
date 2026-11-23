import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from '@/lib/auth';
import { logActivity } from '@/lib/activity-logger';
import { requireAdminSession } from '@/lib/api-gateway/session';

export async function GET(
    req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  // Gateway de denetler; bu ikinci katman rotanın tek başına güvenli kalmasını sağlar.
  const authCheck = await requireAdminSession();
  if (authCheck.error) return authCheck.error;

    const session = await getServerSession(authOptions);
    const { id } = await context.params;
    
    if (!session?.user?.email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const news = await prisma.news.findUnique({
            where: { id },
            include: {
                author: {
                    select: {
                        name: true,
                        email: true,
                    },
                },
            },
        });

        if (!news) {
            return NextResponse.json({ error: "News not found" }, { status: 404 });
        }

        return NextResponse.json(news);
    } catch (error) {
        console.error("Error fetching news:", error);
        return NextResponse.json(
            { error: "Failed to fetch news" },
            { status: 500 }
        );
    }
}

export async function PATCH(
    req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;
    
    if (!session?.user?.email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
        where: { email: session.user.email },
    });

    if (!user?.isAdmin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await req.json();

    try {
        const news = await prisma.news.update({
            where: { id },
            data,
        });

        // Log activity
        await logActivity({
            userId: user.id,
            action: "ADMIN_NEWS_EDIT",
            entityType: "NEWS",
            entityId: news.id,
            entityName: news.title,
            isAdmin: true,
        });

        return NextResponse.json(news);
    } catch (error) {
        console.error("Error updating news:", error);
        return NextResponse.json(
            { error: "Failed to update news" },
            { status: 500 }
        );
    }
}

export async function DELETE(
    req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;
    
    if (!session?.user?.email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
        where: { email: session.user.email },
    });

    if (!user?.isAdmin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        // Get news info before delete
        const news = await prisma.news.findUnique({
            where: { id },
            select: { title: true }
        });

        await prisma.news.delete({
            where: { id },
        });

        // Log activity
        if (news) {
            await logActivity({
                userId: user.id,
                action: "ADMIN_NEWS_DELETE",
                entityType: "NEWS",
                entityId: id,
                entityName: news.title,
                isAdmin: true,
            });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting news:", error);
        return NextResponse.json(
            { error: "Failed to delete news" },
            { status: 500 }
        );
    }
}
