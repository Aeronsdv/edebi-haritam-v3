import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "6");
        const search = searchParams.get("search") || "";
        const skip = (page - 1) * limit;

        // Build where clause for search (SQLite compatible)
        const whereClause = search ? {
            OR: [
                { title: { contains: search } },
                { description: { contains: search } }
            ]
        } : {};

        const [collections, total] = await Promise.all([
            prisma.collection.findMany({
                where: whereClause,
                skip,
                take: limit,
                // Sıralama: popular (varsayılan) | newest | a-z
                orderBy:
                    searchParams.get("sort") === "newest"
                        ? { createdAt: 'desc' }
                        : searchParams.get("sort") === "a-z"
                            ? { title: 'asc' }
                            : { views: 'desc' },
                include: {
                    user: {
                        select: {
                            name: true,
                            image: true
                        }
                    },
                    _count: {
                        select: {
                            routes: true,
                            artists: true,
                            books: true
                        }
                    }
                }
            }),
            prisma.collection.count({
                where: whereClause
            })
        ]);

        const totalPages = Math.ceil(total / limit);

        return NextResponse.json({
            collections: collections || [],
            pagination: {
                total,
                totalPages,
                currentPage: page,
                hasMore: page < totalPages,
                page,
                limit
            }
        });
    } catch (error) {
        console.error("API Error:", error);
        return NextResponse.json({ 
            collections: [],
            pagination: {
                total: 0,
                totalPages: 0,
                currentPage: 1,
                hasMore: false,
                page: 1,
                limit: 6
            },
            error: "Internal server error" 
        }, { status: 500 });
    }
}
