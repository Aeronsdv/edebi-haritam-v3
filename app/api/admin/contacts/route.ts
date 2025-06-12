import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user?.isAdmin) {
      return NextResponse.json(
        { error: "Admin yetkisi gereklidir" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    // Build where clause
    const where: any = {};
    if (status && ['OPEN', 'IN_PROGRESS', 'CLOSED'].includes(status)) {
      where.status = status;
    }
    if (category && ['FEEDBACK', 'COMPLAINT', 'REQUEST', 'GENERAL'].includes(category)) {
      where.category = category;
    }

    // Get contacts with pagination
    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          messages: {
            orderBy: {
              createdAt: "desc",
            },
            take: 1, // Only latest message for preview
          },
        },
        orderBy: [
          { status: "asc" }, // OPEN first, then IN_PROGRESS, then CLOSED
          { createdAt: "desc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.contact.count({ where }),
    ]);

    // Get statistics
    const stats = await prisma.contact.groupBy({
      by: ['status'],
      _count: {
        id: true,
      },
    });

    const categoryStats = await prisma.contact.groupBy({
      by: ['category'],
      _count: {
        id: true,
      },
    });

    return NextResponse.json({
      contacts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      stats: {
        byStatus: stats.reduce((acc, stat) => {
          acc[stat.status] = stat._count.id;
          return acc;
        }, {} as Record<string, number>),
        byCategory: categoryStats.reduce((acc, stat) => {
          acc[stat.category] = stat._count.id;
          return acc;
        }, {} as Record<string, number>),
      },
    });

  } catch (error) {
    console.error("Admin contacts API error:", error);
    return NextResponse.json(
      { error: "Sunucu hatası oluştu" },
      { status: 500 }
    );
  }
}
