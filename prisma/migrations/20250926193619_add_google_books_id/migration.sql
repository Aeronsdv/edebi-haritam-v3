/*
  Warnings:

  - You are about to drop the `Achievement` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `UserAchievement` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the column `achievementScore` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `level` on the `UserStat` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Achievement_key_key";

-- DropIndex
DROP INDEX "UserAchievement_userId_achievementId_key";

-- AlterTable
ALTER TABLE "Book" ADD COLUMN "googleBooksId" TEXT;

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "Achievement";
PRAGMA foreign_keys=on;

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "UserAchievement";
PRAGMA foreign_keys=on;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_UserStat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "score" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserStat_id_fkey" FOREIGN KEY ("id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserStat" ("createdAt", "id", "score", "updatedAt") SELECT "createdAt", "id", "score", "updatedAt" FROM "UserStat";
DROP TABLE "UserStat";
ALTER TABLE "new_UserStat" RENAME TO "UserStat";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
