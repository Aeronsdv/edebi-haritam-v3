import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, verifyUserSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string, reviewId: string }> }
) {
    try {
        const { reviewId } = await params;
        const { session, error, status } = await verifyUserSession();
        if (error || !session?.user?.id) {
            return NextResponse.json({ error: error || 'Oturum açmanız gerekiyor' }, { status: status || 401 });
        }

        const review = await prisma.userReview.findUnique({
            where: { id: reviewId },
        });

        if (!review) {
            return NextResponse.json({ error: 'Değerlendirme bulunamadı' }, { status: 404 });
        }

        if (review.reviewerId !== session.user.id && !session.user.isAdmin) {
            return NextResponse.json({ error: 'Yetkiniz yok' }, { status: 403 });
        }

        await prisma.userReview.delete({
            where: { id: reviewId },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting review:', error);
        return NextResponse.json({ error: 'Değerlendirme silinirken bir hata oluştu' }, { status: 500 });
    }
}
