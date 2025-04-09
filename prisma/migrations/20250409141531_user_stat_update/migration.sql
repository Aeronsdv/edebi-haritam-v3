/*
  Warnings:

  - You are about to drop the column `eser_duz` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `eser_onay` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `eser_red` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `yazar_duz` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `yazar_onay` on the `UserStat` table. All the data in the column will be lost.
  - You are about to drop the column `yazar_red` on the `UserStat` table. All the data in the column will be lost.

*/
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
INSERT INTO "new_UserStat" ("createdAt", "id", "updatedAt") SELECT "createdAt", "id", "updatedAt" FROM "UserStat";
DROP TABLE "UserStat";
ALTER TABLE "new_UserStat" RENAME TO "UserStat";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
