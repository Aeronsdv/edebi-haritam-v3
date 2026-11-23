import { logActivity } from '@/lib/activity-logger';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/api-gateway/session';
import { invalidatePublicData } from '@/lib/public-data';

// Admin eser: ekleme (eski: POST /api/admin/book/add)

// Kitap Ekleme
export async function POST(req: NextRequest) {
  // Gateway de denetler; bu ikinci katman rotanın tek başına güvenli kalmasını sağlar.
  const authCheck = await requireAdminSession();
  if (authCheck.error) return authCheck.error;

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

    if (!id || !name) {
      return NextResponse.json({ error: 'id ve name alanları zorunlu.' }, { status: 400 });
    }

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

    invalidatePublicData('artists', 'books', 'markers');
    return NextResponse.json(book, { status: 201 });
  } catch (error) {
    console.error('Kitap ekleme hatası:', error);
    return NextResponse.json({ error: 'Kitap eklenirken bir hata oluştu' }, { status: 500 });
  }
}
