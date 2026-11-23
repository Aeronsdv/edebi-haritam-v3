import { NextRequest, NextResponse } from "next/server";
import { requireBrowserSession } from "@/lib/api-gateway/session";
import { prisma } from "@/lib/prisma";
import { parseLogInput } from "@/lib/reading";

const MAX_LOGS_PER_DAY = 50;

// Okunan kitap ekle: POST { bookId? | title, author?, pages?, rating?, note?, finishedAt? }
export async function POST(request: NextRequest) {
  const auth = await requireBrowserSession();
  if (auth.error) return auth.error;
  const userId = auth.session.user.id;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  const input = parseLogInput(body);
  if ("error" in input) return NextResponse.json({ error: input.error }, { status: 400 });

  // Kötüye kullanıma karşı günlük üst sınır
  const today = await prisma.readingLog.count({ where: { userId, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });
  if (today >= MAX_LOGS_PER_DAY) {
    return NextResponse.json({ error: "Bir günde en fazla 50 kitap ekleyebilirsiniz." }, { status: 429 });
  }

  let { title, author } = input;
  if (input.bookId) {
    const book = await prisma.book.findUnique({
      where: { id: input.bookId },
      select: { name: true, isPublished: true, artist: { select: { name: true } } },
    });
    if (!book || !book.isPublished) return NextResponse.json({ error: "Eser bulunamadı." }, { status: 404 });
    title = book.name;
    author = book.artist?.name ?? author;

    const year = input.finishedAt.getFullYear();
    const dup = await prisma.readingLog.findFirst({
      where: { userId, bookId: input.bookId, finishedAt: { gte: new Date(year, 0, 1), lt: new Date(year + 1, 0, 1) } },
      select: { id: true },
    });
    if (dup) return NextResponse.json({ error: `Bu eseri ${year} listenize zaten eklediniz.` }, { status: 409 });
  }

  const log = await prisma.readingLog.create({
    data: {
      userId,
      bookId: input.bookId,
      title: title!,
      author,
      pages: input.pages,
      rating: input.rating,
      note: input.note,
      finishedAt: input.finishedAt,
    },
    select: { id: true, finishedAt: true },
  });
  return NextResponse.json(log, { status: 201 });
}
