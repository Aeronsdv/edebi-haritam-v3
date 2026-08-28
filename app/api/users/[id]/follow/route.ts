import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, verifyUserSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createNotification } from '@/lib/notifications';
import { NotificationType } from '@prisma/client';
import { logActivity } from '@/lib/activity-logger';

// GET: Takip durumunu kontrol et
export async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);
        const { id } = await context.params;

        if (!session?.user?.id) {
            return NextResponse.json({ isFollowing: false });
        }

        const follow = await prisma.follow.findUnique({
            where: {
                followerId_followingId: {
                    followerId: session.user.id,
                    followingId: id,
                },
            },
        });

        return NextResponse.json({ isFollowing: !!follow });
    } catch (error) {
        console.error('Takip durumu kontrol hatası:', error);
        return NextResponse.json({ isFollowing: false });
    }
}

// POST: Takip et
export async function POST(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { session, error, status } = await verifyUserSession();
        const { id } = await context.params;
 
        if (error || !session?.user?.id) {
            return NextResponse.json(
                { error: error || 'Oturum açmanız gerekiyor' },
                { status: status || 401 }
            );
        }

        // Kendini takip edemez
        if (session.user.id === id) {
            return NextResponse.json(
                { error: 'Kendinizi takip edemezsiniz' },
                { status: 400 }
            );
        }

        // Hedef kullanıcının var olduğunu kontrol et
        const targetUser = await prisma.user.findUnique({
            where: { id },
            select: { id: true, name: true },
        });

        if (!targetUser) {
            return NextResponse.json(
                { error: 'Kullanıcı bulunamadı' },
                { status: 404 }
            );
        }

        // Zaten takip ediyor mu kontrol et
        const existingFollow = await prisma.follow.findUnique({
            where: {
                followerId_followingId: {
                    followerId: session.user.id,
                    followingId: id,
                },
            },
        });

        if (existingFollow) {
            return NextResponse.json(
                { error: 'Zaten takip ediyorsunuz' },
                { status: 400 }
            );
        }

        // Takip et
        await prisma.follow.create({
            data: {
                followerId: session.user.id,
                followingId: id,
            },
        });

        // Bildirim gönder
        const followerUser = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { name: true },
        });

        await createNotification({
            userId: id,
            type: NotificationType.USER_FOLLOWED,
            title: 'Yeni takipçi!',
            message: `${followerUser?.name || 'Bir kullanıcı'} sizi takip etmeye başladı.`,
            url: `/kullanicilar/${session.user.id}`,
        });

        // Güncel takipçi sayısını döndür
        const followerCount = await prisma.follow.count({
            where: { followingId: id },
        });

        // Log the activity
        await logActivity({
            userId: session.user.id,
            action: 'USER_FOLLOW',
            entityType: 'USER',
            entityId: id,
            entityName: targetUser?.name || undefined,
        });

        // Daily task progress
        try {
            const { progressDailyTask } = await import('@/lib/daily-tasks');
            await progressDailyTask(session.user.id, 'FOLLOW_USER');
        } catch (taskErr) {
            console.error('Daily task progress error for FOLLOW_USER:', taskErr);
        }

        return NextResponse.json({
            success: true,
            followerCount,
        });
    } catch (error) {
        console.error('Takip etme hatası:', error);
        return NextResponse.json(
            { error: 'Takip edilirken bir hata oluştu' },
            { status: 500 }
        );
    }
}

// DELETE: Takibi bırak
export async function DELETE(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { session, error, status } = await verifyUserSession();
        const { id } = await context.params;
 
        if (error || !session?.user?.id) {
            return NextResponse.json(
                { error: error || 'Oturum açmanız gerekiyor' },
                { status: status || 401 }
            );
        }

        await prisma.follow.deleteMany({
            where: {
                followerId: session.user.id,
                followingId: id,
            },
        });

        // Güncel takipçi sayısını döndür
        const followerCount = await prisma.follow.count({
            where: { followingId: id },
        });

        // Get target user details for log
        const targetUser = await prisma.user.findUnique({
            where: { id },
            select: { name: true },
        });

        // Log the activity
        await logActivity({
            userId: session.user.id,
            action: 'USER_UNFOLLOW',
            entityType: 'USER',
            entityId: id,
            entityName: targetUser?.name || undefined,
        });

        // Daily task rollback
        try {
            const { decrementDailyTask } = await import('@/lib/daily-tasks');
            await decrementDailyTask(session.user.id, 'FOLLOW_USER');
        } catch (taskErr) {
            console.error('Daily task decrement error for FOLLOW_USER:', taskErr);
        }

        return NextResponse.json({
            success: true,
            followerCount,
        });
    } catch (error) {
        console.error('Takip bırakma hatası:', error);
        return NextResponse.json(
            { error: 'Takip bırakılırken bir hata oluştu' },
            { status: 500 }
        );
    }
}
