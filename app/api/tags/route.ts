import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  if (!query) return NextResponse.json([]);

  const tags = await prisma.tag.findMany({
    where: {
      name: {
        contains: query
      }
    },
    take: 5,
    orderBy: {
      usageCount: 'desc'
    }
  });

  return NextResponse.json(tags);
}










