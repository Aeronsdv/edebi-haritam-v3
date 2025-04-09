import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';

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

    // Update or create note
    const updatedItem = await prisma.collectionItem.update({
      where: {
        collectionId_itemId_itemType: {
          collectionId: params.id,
          itemId,
          itemType,
        },
      },
      data: {
        note,
      },
    });

    return NextResponse.json(updatedItem);
  } catch (error) {
    console.error('Error updating note:', error);
    return NextResponse.json(
      { error: 'Failed to update note' },
      { status: 500 }
    );
  }
}
