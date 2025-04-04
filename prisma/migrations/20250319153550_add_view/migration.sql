-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Artist" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "image" TEXT,
    "gallery" JSONB,
    "content_tr" TEXT,
    "content_en" TEXT,
    "content_edb" TEXT,
    "content_edb_en" TEXT,
    "map" JSONB,
    "source" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "lastUpdateUser" JSONB,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "views" INTEGER NOT NULL DEFAULT 0
);
INSERT INTO "new_Artist" ("content_edb", "content_edb_en", "content_en", "content_tr", "createdAt", "gallery", "id", "image", "isPublished", "lastUpdateUser", "map", "name", "source", "updatedAt") SELECT "content_edb", "content_edb_en", "content_en", "content_tr", "createdAt", "gallery", "id", "image", "isPublished", "lastUpdateUser", "map", "name", "source", "updatedAt" FROM "Artist";
DROP TABLE "Artist";
ALTER TABLE "new_Artist" RENAME TO "Artist";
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
    "views" INTEGER NOT NULL DEFAULT 0,
    "artistId" TEXT NOT NULL,
    CONSTRAINT "Book_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "Artist" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Book" ("artistId", "book_date", "book_type", "content", "content_critism", "content_edb", "content_info", "content_section", "content_summary", "createdAt", "id", "image", "isPublished", "lastUpdateUser", "name", "updatedAt") SELECT "artistId", "book_date", "book_type", "content", "content_critism", "content_edb", "content_info", "content_section", "content_summary", "createdAt", "id", "image", "isPublished", "lastUpdateUser", "name", "updatedAt" FROM "Book";
DROP TABLE "Book";
ALTER TABLE "new_Book" RENAME TO "Book";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
