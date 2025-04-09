import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { addHours, isBefore } from 'date-fns';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const collectionId = params.id;
    const session = await getServerSession(authOptions);

    // Check if user is authenticated
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user from database based on session email
    const user = await prisma.user.findUnique({
      where: { email: session.user.email || "" },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userId = user.id;

    // Check if there's already a view from this user for this collection in the last 24 hours
    const lastView = await prisma.collectionView.findFirst({
      where: {
        collectionId,
        userId,
      },
      orderBy: {
        viewedAt: 'desc',
      },
    });

    const currentTime = new Date();
    
    // If user has viewed this collection before
    if (lastView) {
      const twentyFourHoursAgo = addHours(lastView.viewedAt, 24);
      
      // If last view was less than 24 hours ago, don't increment view count
      if (isBefore(currentTime, twentyFourHoursAgo)) {
        return NextResponse.json({ 
          message: 'View already recorded in the last 24 hours'
        });
      }
    }

    // Create a new view record
    await prisma.collectionView.create({
      data: {
        collectionId,
        userId,
        viewedAt: currentTime,
      },
    });

    // Increment the collection's view count
    await prisma.collection.update({
      where: { id: collectionId },
      data: { views: { increment: 1 } },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error recording collection view:', error);
    return NextResponse.json(
      { error: 'Failed to record view' },
      { status: 500 }
    );
  }
} 