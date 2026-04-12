import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET: Takip edilen kullanıcılar listesi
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

        const [following, total] = await Promise.all([
            prisma.follow.findMany({
                where: { followerId: id },
                include: {
                    following: {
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
                where: { followerId: id },
            }),
        ]);

        return NextResponse.json({
            success: true,
            data: {
                users: following.map((f) => f.following),
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                },
            },
        });
    } catch (error) {
        console.error('Takip edilen listesi hatası:', error);
        return NextResponse.json(
            { error: 'Takip edilen listesi alınırken bir hata oluştu' },
            { status: 500 }
        );
    }
}
