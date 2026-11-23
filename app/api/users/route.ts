import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireBrowserSession } from "@/lib/api-gateway/session";

export async function GET(request: NextRequest) {
  const authCheck = await requireBrowserSession();
  if (authCheck.error) return authCheck.error;

  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20') || 20));
    const offset = (page - 1) * limit;

    const whereClause = query ? {
      OR: [
        { name: { contains: query } },
        { bio: { contains: query } }
      ]
    } : {};

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        select: {
          id: true,
          name: true,
          bio: true,
          image: true,
          isAdmin: true,
          verified: true,
          createdAt: true,
          themeColor: true,
          buttonColor: true,
          userStats: {
            select: {
              score: true,
              communityScore: true,
              achievementScore: true
            }
          },
          _count: {
            select: {
              routes: true,
              collections: true,
              artistEdits: true,
              bookEdits: true,
              followers: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip: offset,
        take: limit
      }),
      prisma.user.count({
        where: whereClause
      })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Kullanıcılar listesi hatası:', error);
    return NextResponse.json(
      { error: 'Kullanıcılar listelenirken bir hata oluştu' },
      { status: 500 }
    );
  }
}
