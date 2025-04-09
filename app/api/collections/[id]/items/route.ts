import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

// Add item to collection
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { itemId, itemType, note } = body;

    // Verify collection ownership
    const collection = await prisma.collection.findUnique({
      where: {
        id: params.id,
        userId: (session.user as any).id,
      },
    });

    if (!collection) {
      return NextResponse.json(
        { error: 'Collection not found or unauthorized' },
        { status: 404 }
      );
    }

    // Check if item exists based on type
    if (itemType === 'BOOK') {
      const book = await prisma.book.findUnique({
        where: { id: itemId },
      });
      if (!book) {
        return NextResponse.json(
          { error: 'Book not found' },
          { status: 404 }
        );
      }
    } else if (itemType === 'ARTIST') {
      const artist = await prisma.artist.findUnique({
        where: { id: itemId },
      });
      if (!artist) {
        return NextResponse.json(
          { error: 'Artist not found' },
          { status: 404 }
        );
      }
    }

    // Add item to collection
    const collectionItem = await prisma.collectionItem.create({
      data: {
        collectionId: params.id,
        itemId,
        itemType,
        note,
      },
    });

    return NextResponse.json(collectionItem);
  } catch (error) {
    console.error('Error adding item to collection:', error);
    return NextResponse.json(
      { error: 'Failed to add item to collection' },
      { status: 500 }
    );
  }
}
