import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET: Takipçi listesi
export async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const offset = (page - 1) * limit;

        const [followers, total] = await Promise.all([
            prisma.follow.findMany({
                where: { followingId: id },
                include: {
                    follower: {
                        select: {
                            id: true,
                            name: true,
                            image: true,
                            verified: true,
                            bio: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
                skip: offset,
                take: limit,
            }),
            prisma.follow.count({
                where: { followingId: id },
            }),
        ]);

        return NextResponse.json({
            success: true,
            data: {
                users: followers.map((f) => f.follower),
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                },
            },
        });
    } catch (error) {
        console.error('Takipçi listesi hatası:', error);
        return NextResponse.json(
            { error: 'Takipçi listesi alınırken bir hata oluştu' },
            { status: 500 }
        );
    }
}
