import { NextRequest, NextResponse } from 'next/server';
import { logAdminAction } from "@/lib/admin-log";
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// PUT - Başarım güncelle
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { id: true, isAdmin: true },
        });

        if (!user?.isAdmin) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { id } = await params;
        const { name, description, icon, category, rarity, points, criteria, isHidden } = await request.json();

        if (!name || !description) {
            return NextResponse.json({ error: 'Name and description are required' }, { status: 400 });
        }

        const achievement = await prisma.achievement.update({
            where: { id },
            data: {
                name,
                description,
                icon: icon || 'Trophy',
                category: category || 'EXPLORATION',
                rarity: rarity || 'COMMON',
                points: points || 10,
                criteria: criteria || null,
                ...(typeof isHidden === 'boolean' ? { isHidden } : {}),
            },
        });

        await logAdminAction(request, { action: 'ADMIN_ACHIEVEMENT_EDIT', entityType: 'ACHIEVEMENT', entityId: id, entityName: achievement.name });
        return NextResponse.json({ achievement });
    } catch (error) {
        console.error('Error updating achievement:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// DELETE - Başarım sil
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { id: true, isAdmin: true },
        });

        if (!user?.isAdmin) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { id } = await params;

        // Önce user achievement ilişkilerini sil
        await prisma.userAchievement.deleteMany({
            where: { achievementId: id },
        });

        const achievement = await prisma.achievement.delete({
            where: { id },
        });

        await logAdminAction(request, { action: 'ADMIN_ACHIEVEMENT_DELETE', entityType: 'ACHIEVEMENT', entityId: id, entityName: achievement.name });
        return NextResponse.json({ success: true, name: achievement.name });
    } catch (error) {
        console.error('Error deleting achievement:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
