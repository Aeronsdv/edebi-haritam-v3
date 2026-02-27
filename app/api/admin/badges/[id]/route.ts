import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logActivity } from '@/lib/activity-logger';

// PUT - Badge güncelle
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
        const { name, description, color, textColor, isActive } = await request.json();

        if (!name) {
            return NextResponse.json({ error: 'Badge name is required' }, { status: 400 });
        }

        const badge = await prisma.badge.update({
            where: { id },
            data: {
                name,
                description: description || null,
                color: color || 'bg-blue-500',
                textColor: textColor || 'text-white',
                ...(typeof isActive === 'boolean' ? { isActive } : {}),
            },
        });

        await logActivity({
            userId: user.id,
            action: 'ADMIN_BADGE_EDIT',
            entityType: 'BADGE',
            entityId: badge.id,
            entityName: badge.name,
            isAdmin: true,
        });

        return NextResponse.json({ badge });
    } catch (error) {
        console.error('Error updating badge:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// DELETE - Badge sil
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

        // Önce user badge ilişkilerini sil
        await prisma.userBadge.deleteMany({
            where: { badgeId: id },
        });

        const badge = await prisma.badge.delete({
            where: { id },
        });

        await logActivity({
            userId: user.id,
            action: 'ADMIN_BADGE_DELETE',
            entityType: 'BADGE',
            entityId: badge.id,
            entityName: badge.name,
            isAdmin: true,
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting badge:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
