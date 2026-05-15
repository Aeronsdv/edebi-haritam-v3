-- CreateTable
CREATE TABLE "ClubLibraryWork" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "reviewedSubject" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClubLibraryWork_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubLibraryWork_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubLibraryEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "content" TEXT NOT NULL,
    "season" INTEGER,
    "episode" INTEGER,
    "pageNumber" INTEGER,
    "fileUrl" TEXT,
    "fileName" TEXT,
    "fileType" TEXT,
    "fileSize" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "publishedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClubLibraryEntry_workId_fkey" FOREIGN KEY ("workId") REFERENCES "ClubLibraryWork" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubLibraryEntry_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ClubLibraryWork_clubId_category_idx" ON "ClubLibraryWork"("clubId", "category");

-- CreateIndex
CREATE INDEX "ClubLibraryWork_authorId_idx" ON "ClubLibraryWork"("authorId");

-- CreateIndex
CREATE INDEX "ClubLibraryWork_createdAt_idx" ON "ClubLibraryWork"("createdAt");

-- CreateIndex
CREATE INDEX "ClubLibraryEntry_workId_idx" ON "ClubLibraryEntry"("workId");

-- CreateIndex
CREATE INDEX "ClubLibraryEntry_authorId_idx" ON "ClubLibraryEntry"("authorId");

-- CreateIndex
CREATE INDEX "ClubLibraryEntry_status_publishedAt_idx" ON "ClubLibraryEntry"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "ClubLibraryEntry_createdAt_idx" ON "ClubLibraryEntry"("createdAt");
