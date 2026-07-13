import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, verifyUserSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createNotification } from '@/lib/notifications';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: userId } = await params;
        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '10');
        const skip = (page - 1) * limit;

        const reviews = await prisma.userReview.findMany({
            where: { userId },
            include: {
                reviewer: {
                    select: {
                        id: true,
                        name: true,
                        image: true,
                        isAdmin: true,
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
        });

        const total = await prisma.userReview.count({ where: { userId } });

        return NextResponse.json({
            reviews,
            pagination: {
                total,
                pages: Math.ceil(total / limit),
                page,
                limit
            }
        });
    } catch (error) {
        console.error('Error fetching reviews:', error);
        return NextResponse.json({ error: 'İncelemeler getirilirken bir hata oluştu' }, { status: 500 });
    }
}

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: userId } = await params;
        const { session, error, status } = await verifyUserSession();
        if (error || !session?.user?.id) {
            return NextResponse.json({ error: error || 'Oturum açmanız gerekiyor' }, { status: status || 401 });
        }

        const reviewerId = session.user.id;

        if (reviewerId === userId) {
            return NextResponse.json({ error: 'Kendi profilinize yorum yapamazsınız' }, { status: 400 });
        }

        const { content, rating } = await request.json();

        if (!content || !rating || rating < 1 || rating > 5) {
            return NextResponse.json({ error: 'Geçerli bir içerik ve puan girin (1-5)' }, { status: 400 });
        }

        const review = await prisma.userReview.upsert({
            where: {
                reviewerId_userId: {
                    reviewerId,
                    userId,
                }
            },
            update: {
                content,
                rating,
            },
            create: {
                reviewerId,
                userId,
                content,
                rating,
            },
            include: {
                reviewer: {
                    select: {
                        id: true,
                        name: true,
                        image: true,
                        isAdmin: true,
                    }
                }
            }
        });

        if (review.createdAt.getTime() === review.updatedAt.getTime()) {
            await createNotification({
                userId: userId,
                type: 'USER_REVIEWED',
                title: 'Yeni Bir Değerlendirme!',
                message: `${session.user.name || 'Bir kullanıcı'} profilinizde bir değerlendirme bıraktı.`,
                url: `/kullanicilar/${userId}`,
            });
        }

        return NextResponse.json({ success: true, review });
    } catch (error) {
        console.error('Error posting review:', error);
        return NextResponse.json({ error: 'Değerlendirme kaydedilirken bir hata oluştu' }, { status: 500 });
    }
}
