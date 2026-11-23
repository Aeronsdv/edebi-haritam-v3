import { prisma } from "@/lib/prisma";
import type { ReadingLogItem, ReadingYear } from "@/lib/reading-shared";

export { MONTHS_TR } from "@/lib/reading-shared";
export type { ReadingLogItem, ReadingYear } from "@/lib/reading-shared";

/** Okuma hedefi ve yıllık özet hesapları (sayfa, özet ve API aynı fonksiyonu kullanır). */

export const MIN_YEAR = 2000;
export function currentYear() {
  return new Date().getFullYear();
}

export function parseYear(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= MIN_YEAR && n <= currentYear() + 1 ? n : null;
}

function yearRange(year: number) {
  return { gte: new Date(year, 0, 1), lt: new Date(year + 1, 0, 1) };
}

export async function getReadingYear(userId: string, year: number): Promise<ReadingYear> {
  const [goal, rows] = await Promise.all([
    prisma.readingGoal.findUnique({ where: { userId_year: { userId, year } }, select: { target: true } }),
    prisma.readingLog.findMany({
      where: { userId, finishedAt: yearRange(year) },
      orderBy: { finishedAt: "desc" },
      include: { book: { select: { image: true, book_type: true, artist: { select: { name: true } } } } },
    }),
  ]);

  const logs: ReadingLogItem[] = rows.map((r) => ({
    id: r.id,
    bookId: r.bookId,
    title: r.title,
    author: r.author ?? r.book?.artist?.name ?? null,
    image: r.book?.image ?? null,
    bookType: r.book?.book_type ?? null,
    pages: r.pages,
    rating: r.rating,
    note: r.note,
    finishedAt: r.finishedAt.toISOString(),
  }));

  const months = Array.from({ length: 12 }, () => 0);
  for (const l of logs) months[new Date(l.finishedAt).getMonth()]++;
  const maxMonth = Math.max(...months);

  const rated = logs.filter((l) => l.rating);
  const authors = new Map<string, number>();
  for (const l of logs) if (l.author) authors.set(l.author, (authors.get(l.author) ?? 0) + 1);
  const topAuthorEntry = [...authors.entries()].sort((a, b) => b[1] - a[1])[0];

  const typeCounts = new Map<string, number>();
  for (const l of logs) {
    // "Aşk & Toplumsal Roman" gibi değerlerden ana türü çıkar
    const t = l.bookType?.match(/roman|şiir|öykü|hikaye|deneme|gezi|tiyatro|anı|biyografi|eleştiri/i)?.[0];
    const name = t ? t.charAt(0).toLocaleUpperCase("tr-TR") + t.slice(1).toLocaleLowerCase("tr-TR") : "Diğer";
    typeCounts.set(name, (typeCounts.get(name) ?? 0) + 1);
  }

  const target = goal?.target ?? null;
  let pace: number | null = null;
  if (target && year === currentYear()) {
    const now = new Date();
    const start = new Date(year, 0, 1).getTime();
    const end = new Date(year + 1, 0, 1).getTime();
    const expected = (target * (now.getTime() - start)) / (end - start);
    pace = Math.round(logs.length - expected);
  }

  return {
    year,
    target,
    logs,
    stats: {
      count: logs.length,
      percent: target ? Math.min(100, Math.round((logs.length / target) * 100)) : null,
      pages: logs.reduce((s, l) => s + (l.pages ?? 0), 0),
      avgRating: rated.length ? Math.round((rated.reduce((s, l) => s + (l.rating ?? 0), 0) / rated.length) * 10) / 10 : null,
      months,
      busiestMonth: maxMonth > 0 ? months.indexOf(maxMonth) : null,
      topAuthor: topAuthorEntry ? { name: topAuthorEntry[0], count: topAuthorEntry[1] } : null,
      types: [...typeCounts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      favorite: [...rated].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.finishedAt.localeCompare(a.finishedAt))[0] ?? null,
      longest: [...logs].filter((l) => l.pages).sort((a, b) => (b.pages ?? 0) - (a.pages ?? 0))[0] ?? null,
      pace,
    },
  };
}

/* ───────────── Girdi doğrulama ───────────── */

function optInt(v: unknown, min: number, max: number): number | null | "invalid" {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : "invalid";
}

function optText(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
}

export type LogInput =
  | { error: string }
  | { bookId: string | null; title: string | null; author: string | null; pages: number | null; rating: number | null; note: string | null; finishedAt: Date };

export function parseLogInput(body: Record<string, unknown>): LogInput {
  const pages = optInt(body.pages, 1, 20000);
  if (pages === "invalid") return { error: "Sayfa sayısı 1 ile 20.000 arasında olmalı." };
  const rating = optInt(body.rating, 1, 5);
  if (rating === "invalid") return { error: "Puan 1 ile 5 arasında olmalı." };

  let finishedAt = new Date();
  if (body.finishedAt) {
    const d = new Date(String(body.finishedAt));
    if (Number.isNaN(d.getTime())) return { error: "Geçerli bir bitirme tarihi girin." };
    if (d.getTime() > Date.now() + 24 * 60 * 60 * 1000) return { error: "Bitirme tarihi gelecekte olamaz." };
    if (d.getFullYear() < MIN_YEAR) return { error: `Bitirme tarihi ${MIN_YEAR} veya sonrası olmalı.` };
    finishedAt = d;
  }

  const bookId = optText(body.bookId, 200);
  const title = optText(body.title, 200);
  if (!bookId && !title) return { error: "Bir eser seçin veya kitap adını yazın." };

  return { bookId, title, author: optText(body.author, 120), pages, rating, note: optText(body.note, 500), finishedAt };
}
