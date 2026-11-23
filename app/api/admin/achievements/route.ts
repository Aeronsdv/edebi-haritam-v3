import { NextRequest, NextResponse } from 'next/server';
import { logAdminAction } from "@/lib/admin-log";
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET - Tüm başarımları getir
export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { isAdmin: true },
        });

        if (!user?.isAdmin) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const achievements = await prisma.achievement.findMany({
            orderBy: { name: 'asc' },
            include: {
                _count: {
                    select: { userAchievements: true },
                },
            },
        });

        return NextResponse.json({ achievements });
    } catch (error) {
        console.error('Error fetching achievements:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// POST - Yeni başarım oluştur
export async function POST(request: NextRequest) {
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

        const { name, description, icon, category, rarity, points, criteria, isHidden } = await request.json();

        if (!name || !description) {
            return NextResponse.json({ error: 'Name and description are required' }, { status: 400 });
        }

        const achievement = await prisma.achievement.create({
            data: {
                name,
                description,
                icon: icon || 'Trophy',
                category: category || 'EXPLORATION',
                rarity: rarity || 'COMMON',
                points: points || 10,
                criteria: criteria || null,
                isHidden: isHidden || false,
            },
        });

        await logAdminAction(request, { action: 'ADMIN_ACHIEVEMENT_ADD', entityType: 'ACHIEVEMENT', entityId: achievement.id, entityName: achievement.name });
        return NextResponse.json({ achievement });
    } catch (error) {
        console.error('Error creating achievement:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
