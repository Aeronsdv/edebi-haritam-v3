/*
  Warnings:

  - You are about to drop the `SessionData` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `UserActivity` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the column `browser` on the `PageView` table. All the data in the column will be lost.
  - You are about to drop the column `city` on the `PageView` table. All the data in the column will be lost.
  - You are about to drop the column `country` on the `PageView` table. All the data in the column will be lost.
  - You are about to drop the column `device` on the `PageView` table. All the data in the column will be lost.
  - You are about to drop the column `os` on the `PageView` table. All the data in the column will be lost.
  - You are about to drop the column `pagePath` on the `PageView` table. All the data in the column will be lost.
  - Added the required column `path` to the `PageView` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "SessionData_isActive_idx";

-- DropIndex
DROP INDEX "SessionData_startedAt_idx";

-- DropIndex
DROP INDEX "SessionData_userId_idx";

-- DropIndex
DROP INDEX "SessionData_sessionId_key";

-- DropIndex
DROP INDEX "UserActivity_entityType_entityId_idx";

-- DropIndex
DROP INDEX "UserActivity_createdAt_idx";

-- DropIndex
DROP INDEX "UserActivity_action_idx";

-- DropIndex
DROP INDEX "UserActivity_userId_idx";

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "SessionData";
PRAGMA foreign_keys=on;

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "UserActivity";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "Analytics" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pageViews" INTEGER NOT NULL DEFAULT 0,
    "uniqueVisitors" INTEGER NOT NULL DEFAULT 0,
    "newUsers" INTEGER NOT NULL DEFAULT 0,
    "sessions" INTEGER NOT NULL DEFAULT 0,
    "bounceRate" REAL NOT NULL DEFAULT 0,
    "avgSessionDuration" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "UserSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "startTime" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endTime" DATETIME,
    "duration" INTEGER,
    "pageCount" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "UserSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PageView" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "path" TEXT NOT NULL,
    "userId" TEXT,
    "sessionId" TEXT,
    "userAgent" TEXT,
    "ipAddress" TEXT,
    "referrer" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PageView_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_PageView" ("createdAt", "id", "ipAddress", "referrer", "sessionId", "userAgent", "userId") SELECT "createdAt", "id", "ipAddress", "referrer", "sessionId", "userAgent", "userId" FROM "PageView";
DROP TABLE "PageView";
ALTER TABLE "new_PageView" RENAME TO "PageView";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Analytics_date_key" ON "Analytics"("date");

-- CreateIndex
CREATE UNIQUE INDEX "UserSession_sessionId_key" ON "UserSession"("sessionId");
