import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';
import { logActivity } from '@/lib/activity-logger';

// Kitap Ekleme
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Yetkilendirme hatası' }, { status: 401 });
    }

    const {
      id,
      name,
      image,
      content,
      content_info,
      content_summary,
      content_section,
      content_critism,
      content_edb,
      book_type,
      book_date,
      artistId,
      isPublished
    } = await req.json();

    // User bilgilerini alalım
    const user = await prisma.user.findUnique({
      where: { email: session.user.email || '' }
    });

    if (!user) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 });
    }

    // Aynı ID'ye sahip eser var mı kontrol et
    const existingBook = await prisma.book.findUnique({ where: { id } });
    if (existingBook) {
      return NextResponse.json({ message: `"${id}" ID'sine sahip bir eser zaten mevcut. Lütfen farklı bir ID kullanın.` }, { status: 409 });
    }

    // Kitap ekleyelim
    const book = await prisma.book.create({
      data: {
        id,
        name,
        image,
        content,
        content_info,
        content_summary,
        content_section,
        content_critism,
        content_edb,
        book_type,
        book_date,
        artistId,
        isPublished: isPublished || false,
        lastUpdateUser: { userId: user.id, userName: user.name }
      }
    });

    // Log activity
    await logActivity({
      userId: user.id,
      action: "ADMIN_BOOK_ADD",
      entityType: "BOOK",
      entityId: book.id,
      entityName: book.name,
      isAdmin: true,
    });

    return NextResponse.json(book, { status: 201 });
  } catch (error) {
    console.error('Kitap ekleme hatası:', error);
    return NextResponse.json({ error: 'Kitap eklenirken bir hata oluştu' }, { status: 500 });
  }
}