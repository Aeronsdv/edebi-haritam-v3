import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ItemType } from '@prisma/client';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const collectionId = params.id;
    const session = await getServerSession(authOptions);

    // Check if user is authenticated
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if the collection belongs to the user
    const collection = await prisma.collection.findUnique({
      where: { id: collectionId },
      select: { userId: true },
    });

    if (!collection) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }

    if (collection.userId !== user.id) {
      return NextResponse.json(
        { error: 'You do not have permission to add items to this collection' },
        { status: 403 }
      );
    }

    // Parse request body
    const { itemId, itemType, note } = await req.json();

    // Validate request body
    if (!itemId || !itemType) {
      return NextResponse.json(
        { error: 'Item ID and type are required' },
        { status: 400 }
      );
    }

    // Validate item type
    if (!Object.values(ItemType).includes(itemType)) {
      return NextResponse.json(
        { error: 'Invalid item type' },
        { status: 400 }
      );
    }

    // Check if the item exists
    let itemExists = false;
    
    if (itemType === ItemType.BOOK) {
      const book = await prisma.book.findUnique({
        where: { id: itemId },
      });
      itemExists = !!book;
    } else if (itemType === ItemType.ARTIST) {
      const artist = await prisma.artist.findUnique({
        where: { id: itemId },
      });
      itemExists = !!artist;
    }
    
    if (!itemExists) {
      return NextResponse.json(
        { error: 'Item not found' },
        { status: 404 }
      );
    }

    // Check if the item is already in the collection
    const existingItem = await prisma.collectionItem.findUnique({
      where: {
        collectionId_itemId_itemType: {
          collectionId,
          itemId,
          itemType,
        },
      },
    });

    if (existingItem) {
      return NextResponse.json(
        { error: 'This item is already in the collection' },
        { status: 400 }
      );
    }

    // Add the item to the collection
    const collectionItem = await prisma.collectionItem.create({
      data: {
        collectionId,
        itemId,
        itemType,
        note: note || null,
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

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const collectionId = params.id;
    
    // Get collection items
    const items = await prisma.collectionItem.findMany({
      where: { collectionId },
      orderBy: { createdAt: 'desc' },
    });
    
    return NextResponse.json(items);
  } catch (error) {
    console.error('Error fetching collection items:', error);
    return NextResponse.json(
      { error: 'Failed to fetch collection items' },
      { status: 500 }
    );
  }
} 