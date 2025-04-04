/*
  Warnings:

  - You are about to drop the `ArtistWait` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `BookWait` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the column `book_writer` on the `Book` table. All the data in the column will be lost.
  - You are about to drop the column `book_writer_id` on the `Book` table. All the data in the column will be lost.
  - Added the required column `artistId` to the `Book` table without a default value. This is not possible if the table is not empty.

*/
-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "ArtistWait";
PRAGMA foreign_keys=on;

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "BookWait";
PRAGMA foreign_keys=on;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Book" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "image" TEXT,
    "content" TEXT,
    "content_info" TEXT,
    "content_summary" TEXT,
    "content_section" TEXT,
    "content_critism" TEXT,
    "content_edb" TEXT,
    "book_type" TEXT,
    "book_date" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "lastUpdateUser" JSONB,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "artistId" TEXT NOT NULL,
    CONSTRAINT "Book_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "Artist" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Book" ("book_date", "book_type", "content", "content_critism", "content_edb", "content_info", "content_section", "content_summary", "createdAt", "id", "image", "isPublished", "lastUpdateUser", "name", "updatedAt") SELECT "book_date", "book_type", "content", "content_critism", "content_edb", "content_info", "content_section", "content_summary", "createdAt", "id", "image", "isPublished", "lastUpdateUser", "name", "updatedAt" FROM "Book";
DROP TABLE "Book";
ALTER TABLE "new_Book" RENAME TO "Book";
CREATE TABLE "new_UserStat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eser_onay" INTEGER NOT NULL DEFAULT 0,
    "eser_red" INTEGER NOT NULL DEFAULT 0,
    "eser_duz" INTEGER NOT NULL DEFAULT 0,
    "yazar_onay" INTEGER NOT NULL DEFAULT 0,
    "yazar_red" INTEGER NOT NULL DEFAULT 0,
    "yazar_duz" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserStat_id_fkey" FOREIGN KEY ("id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserStat" ("createdAt", "eser_duz", "eser_onay", "eser_red", "id", "updatedAt", "yazar_duz", "yazar_onay", "yazar_red") SELECT "createdAt", "eser_duz", "eser_onay", "eser_red", "id", "updatedAt", "yazar_duz", "yazar_onay", "yazar_red" FROM "UserStat";
DROP TABLE "UserStat";
ALTER TABLE "new_UserStat" RENAME TO "UserStat";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
