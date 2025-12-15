/*
  Warnings:

  - You are about to drop the column `isHidden` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `slug` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `xp` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `unlockedAt` on the `UserAchievement` table. All the data in the column will be lost.
  - You are about to drop the column `level` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `nextLevelXp` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `viewCounts` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `xp` on the `UserStat` table. All the data in the column will be lost.
  - Added the required column `name` to the `Achievement` table without a default value. This is not possible if the table is not empty.
  - Made the column `condition` on table `Achievement` required. This step will fail if there are existing NULL values in that column.
  - Made the column `icon` on table `Achievement` required. This step will fail if there are existing NULL values in that column.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Achievement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "rarity" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "condition" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Achievement" ("category", "condition", "createdAt", "description", "icon", "id", "points", "rarity", "updatedAt") SELECT "category", "condition", "createdAt", "description", "icon", "id", "points", "rarity", "updatedAt" FROM "Achievement";
DROP TABLE "Achievement";
ALTER TABLE "new_Achievement" RENAME TO "Achievement";
CREATE UNIQUE INDEX "Achievement_name_key" ON "Achievement"("name");
CREATE TABLE "new_UserAchievement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "achievementId" TEXT NOT NULL,
    "earnedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notified" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "UserAchievement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UserAchievement_achievementId_fkey" FOREIGN KEY ("achievementId") REFERENCES "Achievement" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserAchievement" ("achievementId", "id", "userId") SELECT "achievementId", "id", "userId" FROM "UserAchievement";
DROP TABLE "UserAchievement";
ALTER TABLE "new_UserAchievement" RENAME TO "UserAchievement";
CREATE INDEX "UserAchievement_userId_idx" ON "UserAchievement"("userId");
CREATE INDEX "UserAchievement_achievementId_idx" ON "UserAchievement"("achievementId");
CREATE UNIQUE INDEX "UserAchievement_userId_achievementId_key" ON "UserAchievement"("userId", "achievementId");
CREATE TABLE "new_UserStat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "score" INTEGER NOT NULL DEFAULT 0,
    "achievementScore" INTEGER NOT NULL DEFAULT 0,
    "lastLoginAt" DATETIME,
    "consecutiveLoginDays" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserStat_id_fkey" FOREIGN KEY ("id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserStat" ("achievementScore", "createdAt", "id", "score", "updatedAt") SELECT "achievementScore", "createdAt", "id", "score", "updatedAt" FROM "UserStat";
DROP TABLE "UserStat";
ALTER TABLE "new_UserStat" RENAME TO "UserStat";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
