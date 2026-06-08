import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma";

export const libraryCategories = ["POETRY", "STORY", "NOVEL", "ESSAY", "REVIEW"] as const;
export const libraryStatuses = ["DRAFT", "PUBLISHED", "SCHEDULED"] as const;

export type LibraryCategory = (typeof libraryCategories)[number];
export type LibraryStatus = (typeof libraryStatuses)[number];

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

export function canSeeEntry(entry: { authorId: string; status: string; publishedAt: Date | string | null }, userId: string, isAdmin: boolean) {
  if (isAdmin || entry.authorId === userId) return true;
  const publishedAt = entry.publishedAt ? new Date(entry.publishedAt).getTime() : 0;
  const isDueScheduled = entry.status === "SCHEDULED" && publishedAt > 0 && publishedAt <= Date.now();
  return entry.status === "PUBLISHED" || isDueScheduled;
}

export function roundLibraryPoints(points: number) {
  return Math.round(points * 100) / 100;
}

export function calculateLibraryEntryCreatePoints(recentEntryCount: number) {
  return LIBRARY_ENTRY_CREATE_POINT_STEPS[Math.max(0, recentEntryCount)] ?? 1;
}

export async function getRecentCommunityLibraryEntryCount(tx: any, userId: string, now = new Date()) {
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  return tx.communityLibraryEntry.count({
    where: {
      authorId: userId,
      createdAt: {
        gte: twentyFourHoursAgo,
      },
    },
  });
}

export function awardCommunityLibraryUserPointsTx(tx: any, userId: string, points: number) {
  return tx.userStat.upsert({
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
  });
}

export function deductCommunityLibraryUserPointsTx(tx: any, userId: string, points: number) {
  return tx.userStat.updateMany({
    where: { id: userId },
    data: { 
      score: { decrement: points },
      communityScore: { decrement: points },
    },
  });
}

export async function saveCommunityLibraryFile(file: File | null) {
  if (!file || file.size === 0) return null;

  if (file.size > maxLibraryFileSize) {
    throw new Error("Dosya boyutu çok büyük. En fazla 10MB yükleyebilirsiniz.");
  }

  const originalName = file.name || "dosya";
  const extension = path.extname(originalName).toLowerCase();
  if (!allowedFileExtensions.has(extension)) {
    throw new Error("Geçersiz dosya formatı. PDF, DOC, DOCX, TXT veya görsel yükleyebilirsiniz.");
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", "community-library");
  await mkdir(uploadDir, { recursive: true });

  const storedName = `${uuidv4()}${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(uploadDir, storedName), buffer);

  return {
    fileUrl: `/uploads/community-library/${storedName}`,
    fileName: originalName,
    fileType: file.type || extension.replace(".", ""),
    fileSize: file.size,
  };
}
