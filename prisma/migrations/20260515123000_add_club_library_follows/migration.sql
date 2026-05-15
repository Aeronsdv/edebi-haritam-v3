-- CreateTable
CREATE TABLE "ClubLibraryFollow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClubLibraryFollow_workId_fkey" FOREIGN KEY ("workId") REFERENCES "ClubLibraryWork" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubLibraryFollow_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ClubLibraryFollow_workId_userId_key" ON "ClubLibraryFollow"("workId", "userId");

-- CreateIndex
CREATE INDEX "ClubLibraryFollow_workId_idx" ON "ClubLibraryFollow"("workId");

-- CreateIndex
CREATE INDEX "ClubLibraryFollow_userId_idx" ON "ClubLibraryFollow"("userId");

-- CreateIndex
CREATE INDEX "ClubLibraryFollow_createdAt_idx" ON "ClubLibraryFollow"("createdAt");
