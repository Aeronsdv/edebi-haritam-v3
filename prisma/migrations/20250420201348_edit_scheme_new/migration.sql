/*
  Warnings:

  - You are about to drop the column `gallery` on the `ArtistEdit` table. All the data in the column will be lost.
  - You are about to drop the column `image` on the `ArtistEdit` table. All the data in the column will be lost.
  - You are about to drop the column `map` on the `ArtistEdit` table. All the data in the column will be lost.
  - You are about to drop the column `source` on the `ArtistEdit` table. All the data in the column will be lost.
  - You are about to drop the column `image` on the `BookEdit` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ArtistEdit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "artistId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "content_tr" TEXT,
    "content_en" TEXT,
    "content_edb" TEXT,
    "content_edb_en" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "userNotes" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" DATETIME,
    "reviewNotes" TEXT,
    CONSTRAINT "ArtistEdit_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "Artist" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ArtistEdit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_ArtistEdit" ("artistId", "content_edb", "content_edb_en", "content_en", "content_tr", "createdAt", "id", "name", "reviewNotes", "reviewedAt", "reviewedBy", "status", "userId", "userNotes") SELECT "artistId", "content_edb", "content_edb_en", "content_en", "content_tr", "createdAt", "id", "name", "reviewNotes", "reviewedAt", "reviewedBy", "status", "userId", "userNotes" FROM "ArtistEdit";
DROP TABLE "ArtistEdit";
ALTER TABLE "new_ArtistEdit" RENAME TO "ArtistEdit";
CREATE TABLE "new_BookEdit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "content" TEXT,
    "content_info" TEXT,
    "content_summary" TEXT,
    "content_section" TEXT,
    "content_critism" TEXT,
    "content_edb" TEXT,
    "book_type" TEXT,
    "book_date" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "userNotes" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" DATETIME,
    "reviewNotes" TEXT,
    CONSTRAINT "BookEdit_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "BookEdit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_BookEdit" ("bookId", "book_date", "book_type", "content", "content_critism", "content_edb", "content_info", "content_section", "content_summary", "createdAt", "id", "name", "reviewNotes", "reviewedAt", "reviewedBy", "status", "userId", "userNotes") SELECT "bookId", "book_date", "book_type", "content", "content_critism", "content_edb", "content_info", "content_section", "content_summary", "createdAt", "id", "name", "reviewNotes", "reviewedAt", "reviewedBy", "status", "userId", "userNotes" FROM "BookEdit";
DROP TABLE "BookEdit";
ALTER TABLE "new_BookEdit" RENAME TO "BookEdit";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
