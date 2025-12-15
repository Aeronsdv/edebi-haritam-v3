/*
  Warnings:

  - You are about to drop the column `color` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `glowColor` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `metric` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `threshold` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `artistViews` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `betaLoginUnlocked` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `bookViews` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `collectionViews` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `currentLoginStreak` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `lastLoginAt` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `longestLoginStreak` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `monthlyLoginCount` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `routeViews` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `totalViews` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `xp` on the `UserStat` table. All the data in the column will be lost.
  - Added the required column `name` to the `Achievement` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Achievement` table without a default value. This is not possible if the table is not empty.
  - Made the column `description` on table `Achievement` required. This step will fail if there are existing NULL values in that column.
  - Made the column `icon` on table `Achievement` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `updatedAt` to the `UserAchievement` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Achievement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "rarity" TEXT NOT NULL DEFAULT 'COMMON',
    "points" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Achievement" ("category", "createdAt", "description", "icon", "id", "isActive", "key", "points", "rarity") SELECT "category", "createdAt", "description", "icon", "id", "isActive", "key", "points", "rarity" FROM "Achievement";
DROP TABLE "Achievement";
ALTER TABLE "new_Achievement" RENAME TO "Achievement";
CREATE UNIQUE INDEX "Achievement_key_key" ON "Achievement"("key");
CREATE INDEX "Achievement_key_idx" ON "Achievement"("key");
CREATE INDEX "Achievement_category_idx" ON "Achievement"("category");
CREATE TABLE "new_UserAchievement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "achievementId" TEXT NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "target" INTEGER NOT NULL DEFAULT 1,
    "isUnlocked" BOOLEAN NOT NULL DEFAULT false,
    "unlockedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserAchievement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UserAchievement_achievementId_fkey" FOREIGN KEY ("achievementId") REFERENCES "Achievement" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserAchievement" ("achievementId", "id", "unlockedAt", "userId") SELECT "achievementId", "id", "unlockedAt", "userId" FROM "UserAchievement";
DROP TABLE "UserAchievement";
ALTER TABLE "new_UserAchievement" RENAME TO "UserAchievement";
CREATE INDEX "UserAchievement_userId_idx" ON "UserAchievement"("userId");
CREATE INDEX "UserAchievement_achievementId_idx" ON "UserAchievement"("achievementId");
CREATE UNIQUE INDEX "UserAchievement_userId_achievementId_key" ON "UserAchievement"("userId", "achievementId");
CREATE TABLE "new_UserStat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "score" INTEGER NOT NULL DEFAULT 0,
    "achievementScore" INTEGER NOT NULL DEFAULT 0,
    "level" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserStat_id_fkey" FOREIGN KEY ("id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserStat" ("achievementScore", "createdAt", "id", "level", "score", "updatedAt") SELECT "achievementScore", "createdAt", "id", "level", "score", "updatedAt" FROM "UserStat";
DROP TABLE "UserStat";
ALTER TABLE "new_UserStat" RENAME TO "UserStat";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
