/*
  Warnings:

  - You are about to drop the `Update` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "Update";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "SiteUpdate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "excerpt" TEXT,
    "category" TEXT NOT NULL,
    "version" TEXT,
    "tags" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "views" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "authorId" TEXT NOT NULL,
    CONSTRAINT "SiteUpdate_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SiteUpdateView" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "updateId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "viewedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SiteUpdateView_updateId_fkey" FOREIGN KEY ("updateId") REFERENCES "SiteUpdate" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SiteUpdateView_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "SiteUpdate_slug_key" ON "SiteUpdate"("slug");

-- CreateIndex
CREATE INDEX "SiteUpdate_slug_idx" ON "SiteUpdate"("slug");

-- CreateIndex
CREATE INDEX "SiteUpdate_publishedAt_idx" ON "SiteUpdate"("publishedAt");

-- CreateIndex
CREATE INDEX "SiteUpdate_category_idx" ON "SiteUpdate"("category");

-- CreateIndex
CREATE INDEX "SiteUpdateView_updateId_idx" ON "SiteUpdateView"("updateId");

-- CreateIndex
CREATE INDEX "SiteUpdateView_userId_idx" ON "SiteUpdateView"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SiteUpdateView_updateId_userId_viewedAt_key" ON "SiteUpdateView"("updateId", "userId", "viewedAt");
