import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { prisma } from "@/lib/prisma";
import { authOptions } from '@/lib/auth';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;

    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user?.isAdmin) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const formData = await request.formData();
    const status = formData.get('status') as 'APPROVED' | 'REJECTED' | 'PENDING';
    const reviewNotes = formData.get('reviewNotes') as string;
    const score = parseInt(formData.get('score') as string);
    const name = formData.get('name') as string;
    const content_tr = formData.get('content_tr') as string;
    const content_en = formData.get('content_en') as string;
    const content_edb = formData.get('content_edb') as string;
    const content_edb_en = formData.get('content_edb_en') as string;

    const edit = await prisma.artistEdit.findUnique({
      where: { id },
      include: { user: true }
    });

    if (!edit) {
      return new NextResponse("Edit not found", { status: 404 });
    }

    await prisma.artistEdit.update({
      where: { id },
      data: {
        status,
        reviewNotes,
        name,
        content_tr,
        content_en,
        content_edb,
        content_edb_en,
        reviewedBy: user.id,
        reviewedAt: new Date(),
      }
    });

    // Update user's score
    const pointsToAdd = status === 'APPROVED' ? score : Math.floor(score / 5);
    await prisma.userStat.upsert({
      where: { id: edit.userId },
      create: {
        id: edit.userId,
        score: pointsToAdd,
      },
      update: {
        score: {
          increment: pointsToAdd
        }
      }
    });

    // If approved, update the artist content
    if (status === 'APPROVED') {
      await prisma.artist.update({
        where: { id: edit.artistId },
        data: {
          name,
          content_tr,
          content_en,
          content_edb,
          content_edb_en,
        }
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ARTIST_EDIT_UPDATE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await context.params;

    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user?.isAdmin) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const body = await request.json();
    const { status, reviewNotes, score, name, content_tr, content_en, content_edb, content_edb_en } = body;

    const edit = await prisma.artistEdit.findUnique({
      where: { id },
      include: { user: true }
    });

    if (!edit) {
      return new NextResponse("Edit not found", { status: 404 });
    }

    await prisma.artistEdit.update({
      where: { id },
      data: {
        status,
        reviewNotes,
        name,
        content_tr,
        content_en,
        content_edb,
        content_edb_en,
        reviewedBy: user.id,
        reviewedAt: new Date(),
      }
    });

    // Update user's score
    const pointsToAdd = status === 'APPROVED' ? score : Math.floor(score / 5);
    await prisma.userStat.update({
      where: { id: edit.userId },
      data: {
        score: {
          increment: pointsToAdd
        }
      }
    });

    // If approved, update the artist content
    if (status === 'APPROVED') {
      await prisma.artist.update({
        where: { id: edit.artistId },
        data: {
          name,
          content_tr,
          content_en,
          content_edb,
          content_edb_en,
        }
      });
    }

    return new NextResponse("Success", { status: 200 });
  } catch (error) {
    console.error("[ARTIST_EDIT_UPDATE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
