import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const take = 9; // items per page
        const skip = (page - 1) * take;

        const [collections, total] = await Promise.all([
            prisma.collection.findMany({
                skip,
                take,
                orderBy: {
                    views: 'desc'
                },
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
            prisma.collection.count()
        ]);

        const totalPages = Math.ceil(total / take);

        return NextResponse.json({
            collections,
            pagination: {
                total,
                totalPages,
                currentPage: page,
                hasMore: page < totalPages
            }
        });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
