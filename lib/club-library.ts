import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma";

export const libraryCategories = ["POETRY", "STORY", "NOVEL", "ESSAY", "REVIEW"] as const;
export const libraryStatuses = ["DRAFT", "PUBLISHED", "SCHEDULED"] as const;

export type LibraryCategory = (typeof libraryCategories)[number];
export type LibraryStatus = (typeof libraryStatuses)[number];
export type ClubRole = "PRESIDENT" | "VICE_PRESIDENT" | "MODERATOR" | "MEMBER";

export type ClubAccess =
  | { ok: true; role: ClubRole; isManager: boolean }
  | { ok: false; response: NextResponse };

export const LIBRARY_ENTRY_CREATE_POINTS = 10;
export const LIBRARY_ENTRY_CREATE_POINT_STEPS = [10, 7.5, 5, 2.5, 1] as const;
export const LIBRARY_WORK_DELETE_USER_POINTS = 10;
export const LIBRARY_ENTRY_VIEW_POINTS = 2;

const allowedFileExtensions = new Set([".pdf", ".doc", ".docx", ".txt", ".jpg", ".jpeg", ".png", ".webp"]);
const maxLibraryFileSize = 10 * 1024 * 1024;

export function isLibraryCategory(value: unknown): value is LibraryCategory {
  return typeof value === "string" && (libraryCategories as readonly string[]).includes(value);
}

export function isLibraryStatus(value: unknown): value is LibraryStatus {
  return typeof value === "string" && (libraryStatuses as readonly string[]).includes(value);
}

export async function getClubAccess(clubId: string, userId: string): Promise<ClubAccess> {
  const club = await prisma.club.findUnique({
    where: { id: clubId },
    select: { id: true, ownerId: true, vicePresidentId: true, isActive: true },
  });

  if (!club || !club.isActive) {
    return { ok: false, response: NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 }) };
  }

  const membership = await prisma.clubMember.findUnique({
    where: { clubId_userId: { clubId, userId } },
    select: { role: true },
  });

  const role =
    club.ownerId === userId
      ? "PRESIDENT"
      : club.vicePresidentId === userId
        ? "VICE_PRESIDENT"
        : membership?.role;

  if (!role) {
    return { ok: false, response: NextResponse.json({ error: "Kütüphaneyi kullanmak için kulüp üyesi olmalısınız." }, { status: 403 }) };
  }

  return { ok: true, role, isManager: role === "PRESIDENT" || role === "VICE_PRESIDENT" || role === "MODERATOR" };
}

export function getPublishData(statusValue: unknown, publishedAtValue: unknown) {
  const status = isLibraryStatus(statusValue) ? statusValue : "PUBLISHED";
  const now = new Date();

  if (status === "DRAFT") {
    return { status, publishedAt: null };
  }

  if (status === "SCHEDULED") {
    const publishedAt = typeof publishedAtValue === "string" ? new Date(publishedAtValue) : null;
    if (!publishedAt || Number.isNaN(publishedAt.getTime()) || publishedAt <= now) {
      return { error: "İleri tarihli yayın için geçerli bir gelecek tarihi seçmelisiniz." };
    }
    return { status, publishedAt };
  }

  return { status: "PUBLISHED" as const, publishedAt: now };
}

export function canSeeEntry(entry: { authorId: string; status: string; publishedAt: Date | string | null }, userId: string, isManager: boolean) {
  if (isManager || entry.authorId === userId) return true;
  const publishedAt = entry.publishedAt ? new Date(entry.publishedAt).getTime() : 0;
  const isDueScheduled = entry.status === "SCHEDULED" && publishedAt > 0 && publishedAt <= Date.now();
  return entry.status === "PUBLISHED" || isDueScheduled;
}

export function getClubMemberRoleForPoints(role: ClubRole) {
  return role === "PRESIDENT" || role === "VICE_PRESIDENT" || role === "MODERATOR" ? role : "MEMBER";
}

export function roundLibraryPoints(points: number) {
  return Math.round(points * 100) / 100;
}

export function calculateLibraryEntryCreatePoints(recentEntryCount: number) {
  return LIBRARY_ENTRY_CREATE_POINT_STEPS[Math.max(0, recentEntryCount)] ?? 1;
}

export async function getRecentLibraryEntryCount(tx: any, userId: string, now = new Date()) {
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  return tx.clubLibraryEntry.count({
    where: {
      authorId: userId,
      createdAt: {
        gte: twentyFourHoursAgo,
      },
    },
  });
}

export function awardClubLibraryUserPointsTx(tx: any, clubId: string, userId: string, role: ClubRole, points: number, clubPoints = 0, sourceKey?: string) {
  const totalClubPointsAwarded = (clubPoints > 0 ? clubPoints : 0) + points;
  const operations: Promise<any>[] = [
    tx.clubMember.upsert({
      where: { clubId_userId: { clubId, userId } },
      update: { points: { increment: points } },
      create: { clubId, userId, role: getClubMemberRoleForPoints(role), points },
    }),
    tx.userStat.upsert({
      where: { id: userId },
      update: {
        score: { increment: points },
        communityScore: { increment: points },
      },
      create: {
        id: userId,
        score: points,
        communityScore: points,
      },
    }),
    tx.club.update({
      where: { id: clubId },
      data: { points: { increment: totalClubPointsAwarded } },
    }),
    tx.clubPointLedger.create({
      data: {
        clubId,
        userId,
        source: 'CONTENT_PUBLISH',
        points,
        reason: 'Kulüp Kütüphanesine Eser/Bölüm Ekleme',
        sourceKey: sourceKey || null,
      },
    }),
  ];

  return Promise.all(operations);
}

export function deductClubLibraryUserPointsTx(tx: any, clubId: string, userId: string, points: number) {
  return Promise.all([
    tx.clubMember.updateMany({
      where: { clubId, userId },
      data: { points: { decrement: points } },
    }),
    tx.userStat.updateMany({
      where: { id: userId },
      data: {
        score: { decrement: points },
        communityScore: { decrement: points },
      },
    }),
  ]);
}

export async function saveLibraryFile(file: File | null) {
  if (!file || file.size === 0) return null;

  if (file.size > maxLibraryFileSize) {
    throw new Error("Dosya boyutu çok büyük. En fazla 10MB yükleyebilirsiniz.");
  }

  const originalName = file.name || "dosya";
  const extension = path.extname(originalName).toLowerCase();
  if (!allowedFileExtensions.has(extension)) {
    throw new Error("Geçersiz dosya formatı. PDF, DOC, DOCX, TXT veya görsel yükleyebilirsiniz.");
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", "club-library");
  await mkdir(uploadDir, { recursive: true });

  const storedName = `${uuidv4()}${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(uploadDir, storedName), buffer);

  return {
    fileUrl: `/uploads/club-library/${storedName}`,
    fileName: originalName,
    fileType: file.type || extension.replace(".", ""),
    fileSize: file.size,
  };
}
