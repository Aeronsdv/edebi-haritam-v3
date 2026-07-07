import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id: postId } = await params;

    const comments = await (prisma as any).communityPostComment.findMany({
      where: { postId },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const serializedComments = comments.map((comment: any) => ({
      id: comment.id,
      content: comment.content,
      createdAt: comment.createdAt,
      author: {
        id: comment.author.id,
        name: comment.author.name || "Edebi Haritam Üyesi",
        username: comment.author.email ? comment.author.email.split("@")[0] : "edebi_uye",
        image: comment.author.image,
      },
    }));

    return NextResponse.json({ comments: serializedComments });
  } catch (error) {
    console.error("Comments GET error:", error);
    return NextResponse.json({ error: "Yorumlar yüklenirken bir hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const userId = session.user.id;
    const { id: postId } = await params;
    const body = await req.json();
    const { content } = body;

    if (!content || content.trim() === "") {
      return NextResponse.json({ error: "Yorum içeriği boş olamaz." }, { status: 400 });
    }

    // Gönderi var mı kontrol et
    const postExists = await (prisma as any).communityPost.findUnique({
      where: { id: postId },
    });

    if (!postExists) {
      return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });
    }

    // Yorum oluştur
    const newComment = await (prisma as any).communityPostComment.create({
      data: {
        postId,
        content,
        authorId: userId,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
      },
    });

    const serializedComment = {
      id: newComment.id,
      content: newComment.content,
      createdAt: newComment.createdAt,
      author: {
        id: newComment.author.id,
        name: newComment.author.name || "Edebi Haritam Üyesi",
        username: newComment.author.email ? newComment.author.email.split("@")[0] : "edebi_uye",
        image: newComment.author.image,
      },
    };

    return NextResponse.json({ success: true, comment: serializedComment });
  } catch (error) {
    console.error("Comments POST error:", error);
    return NextResponse.json({ error: "Yorum eklenirken bir hata oluştu." }, { status: 500 });
  }
}
