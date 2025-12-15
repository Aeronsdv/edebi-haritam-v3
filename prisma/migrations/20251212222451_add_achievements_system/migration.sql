/*
  Warnings:

  - You are about to drop the column `condition` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `earnedAt` on the `UserAchievement` table. All the data in the column will be lost.
  - You are about to drop the column `notified` on the `UserAchievement` table. All the data in the column will be lost.
  - You are about to drop the column `consecutiveLoginDays` on the `UserStat` table. All the data in the column will be lost.
  - Added the required column `key` to the `Achievement` table without a default value. This is not possible if the table is not empty.
  - Added the required column `metric` to the `Achievement` table without a default value. This is not possible if the table is not empty.
  - Added the required column `threshold` to the `Achievement` table without a default value. This is not possible if the table is not empty.
  - Added the required column `title` to the `Achievement` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Achievement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "metric" TEXT NOT NULL,
    "threshold" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "rarity" TEXT NOT NULL DEFAULT 'COMMON',
    "points" INTEGER NOT NULL DEFAULT 0,
    "icon" TEXT,
    "color" TEXT,
    "glowColor" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Achievement" ("category", "createdAt", "description", "icon", "id", "isActive", "points", "rarity") SELECT "category", "createdAt", "description", "icon", "id", "isActive", "points", "rarity" FROM "Achievement";
DROP TABLE "Achievement";
ALTER TABLE "new_Achievement" RENAME TO "Achievement";
CREATE UNIQUE INDEX "Achievement_key_key" ON "Achievement"("key");
CREATE TABLE "new_UserAchievement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "achievementId" TEXT NOT NULL,
    "unlockedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserAchievement_achievementId_fkey" FOREIGN KEY ("achievementId") REFERENCES "Achievement" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UserAchievement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserAchievement" ("achievementId", "id", "userId") SELECT "achievementId", "id", "userId" FROM "UserAchievement";
DROP TABLE "UserAchievement";
ALTER TABLE "new_UserAchievement" RENAME TO "UserAchievement";
CREATE UNIQUE INDEX "UserAchievement_userId_achievementId_key" ON "UserAchievement"("userId", "achievementId");
CREATE TABLE "new_UserStat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "score" INTEGER NOT NULL DEFAULT 0,
    "achievementScore" INTEGER NOT NULL DEFAULT 0,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "level" INTEGER NOT NULL DEFAULT 1,
    "artistViews" INTEGER NOT NULL DEFAULT 0,
    "bookViews" INTEGER NOT NULL DEFAULT 0,
    "routeViews" INTEGER NOT NULL DEFAULT 0,
    "collectionViews" INTEGER NOT NULL DEFAULT 0,
    "totalViews" INTEGER NOT NULL DEFAULT 0,
    "lastLoginAt" DATETIME,
    "currentLoginStreak" INTEGER NOT NULL DEFAULT 0,
    "longestLoginStreak" INTEGER NOT NULL DEFAULT 0,
    "monthlyLoginCount" INTEGER NOT NULL DEFAULT 0,
    "betaLoginUnlocked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserStat_id_fkey" FOREIGN KEY ("id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserStat" ("achievementScore", "createdAt", "id", "lastLoginAt", "score", "updatedAt") SELECT "achievementScore", "createdAt", "id", "lastLoginAt", "score", "updatedAt" FROM "UserStat";
DROP TABLE "UserStat";
ALTER TABLE "new_UserStat" RENAME TO "UserStat";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
