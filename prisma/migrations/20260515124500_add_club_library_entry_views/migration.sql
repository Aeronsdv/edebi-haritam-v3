-- AlterTable
ALTER TABLE "ClubLibraryEntry" ADD COLUMN "views" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ClubLibraryEntryView" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "entryId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "viewedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClubLibraryEntryView_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "ClubLibraryEntry" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubLibraryEntryView_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ClubLibraryEntryView_entryId_userId_viewedAt_key" ON "ClubLibraryEntryView"("entryId", "userId", "viewedAt");

-- CreateIndex
CREATE INDEX "ClubLibraryEntryView_entryId_idx" ON "ClubLibraryEntryView"("entryId");

-- CreateIndex
CREATE INDEX "ClubLibraryEntryView_userId_idx" ON "ClubLibraryEntryView"("userId");

-- CreateIndex
CREATE INDEX "ClubLibraryEntryView_viewedAt_idx" ON "ClubLibraryEntryView"("viewedAt");
